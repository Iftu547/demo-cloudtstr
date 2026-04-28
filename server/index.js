const express = require('express');
const cors = require('cors');
const http = require('http');
const { WebSocketServer } = require('ws');
const { startRecording, stopRecording, forceClose } = require('./recorder');
const recorder = require('./recorder');

// ── Global crash guards — keep the server alive on unhandled errors ──────────
process.on('uncaughtException', (err) => {
  console.error('[server] uncaughtException:', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('[server] unhandledRejection:', reason);
});

// ── Graceful shutdown — close browser before Node exits ──────────────────────
async function shutdown() {
  console.log('[server] shutting down...');
  await forceClose().catch(() => {});
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);




const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

let activeWs = null;
let activeSession = null;

wss.on('connection', (ws) => {
  // Close any previous connection — prevents flood from hot-reload
  if (activeWs && activeWs !== ws && activeWs.readyState < 2) {
    activeWs.terminate();
  }
  activeWs = ws;
  console.log('Angular connected via WebSocket');
  ws.on('close', () => { if (activeWs === ws) activeWs = null; });
  ws.on('error', () => { if (activeWs === ws) activeWs = null; });
});

function push(payload) {
  if (activeWs && activeWs.readyState === 1) {
    activeWs.send(JSON.stringify(payload));
  }
}

app.post('/start', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });
  // Guard: prevent double-launch if already recording
  if (recorder.isRecording) return res.status(409).json({ error: 'Already recording — call /stop first' });
  try {
    activeSession = await startRecording(url, push);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/stop', async (req, res) => {
  try {
    const events = await stopRecording();
    activeSession = null;
    res.json({ events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── /ai/generate-steps — proxy to Groq, key never leaves server ─────────────
app.post('/ai/generate-steps', async (req, res) => {
  const { name, businessScenario, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const prompt = `You are a QA automation engineer. Generate executable Puppeteer test steps.
Test Case Name: ${name}
Business Scenario: ${businessScenario || '(not provided)'}
Description: ${description || '(not provided)'}

RULES — follow exactly:
1. action must be one of: navigate, click, type, assert, wait
2. navigate: target must be a full URL like https://example.com/login (use https://example.com as placeholder if unknown)
3. type/click/hover: target must be a CSS selector like input[type="email"], #password, button[type="submit"], .btn-login
4. assert: target is a CSS selector, expectedResult is the text to find
5. NEVER use plain English as target. Always use a real URL or CSS selector.

Return ONLY valid JSON array, no markdown:
[{"stepNumber":1,"action":"navigate","target":"https://example.com/login","testData":"","expectedResult":"Login page loads"}]
Produce 5-7 steps.`;

  try {
    const groqRes = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await groqRes.json();
    const raw = data.choices?.[0]?.message?.content ?? '[]';
    const cleaned = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const steps = JSON.parse(cleaned);
    res.json({ steps: Array.isArray(steps) ? steps : [] });
  } catch (err) {
    res.status(500).json({ error: 'AI generation failed: ' + err.message });
  }
});

// ── /ai/label-steps — refine recorder events into professional labels ────────
app.post('/ai/label-steps', async (req, res) => {
  const { draft } = req.body;
  if (!Array.isArray(draft) || !draft.length) return res.json({ steps: [] });

  const prompt = `You are a QA engineer. Improve the action and expectedResult wording of these test steps to be professional and human-readable. Return ONLY the same JSON array with improved text, no markdown, no extra text:
${JSON.stringify(draft)}`;

  try {
    const groqRes = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        max_tokens: 1500,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await groqRes.json();
    const raw = data.choices?.[0]?.message?.content ?? '[]';
    const cleaned = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const steps = JSON.parse(cleaned);
    res.json({ steps: Array.isArray(steps) ? steps : draft });
  } catch (err) {
    res.json({ steps: draft }); // fallback to unrefined
  }
});

// ── /execute — run a test case via Puppeteer, stream results over WebSocket ──
const { executeTestCase } = require('./executor');

app.post('/execute', async (req, res) => {
  const { testCase } = req.body;
  if (!testCase) return res.status(400).json({ error: 'testCase is required' });

  const runId = `run-${Date.now()}`;
  push({ type: 'run-start', runId, testCaseId: testCase.id, startedAt: new Date().toISOString() });
  res.json({ ok: true, runId });

  executeTestCase(testCase, (stepResult) => {
    push({ type: 'step-result', runId, ...stepResult });
  }).then((result) => {
    push({ type: 'run-end', runId, status: result.status, finishedAt: new Date().toISOString() });
  }).catch((err) => {
    push({ type: 'run-end', runId, status: 'error', error: err.message, finishedAt: new Date().toISOString() });
  });
});

server.listen(3001, () => console.log('Recorder server ready on http://localhost:3001'));
