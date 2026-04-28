const { chromium } = require('playwright');

let browser = null;
let context = null;
let capturedEvents = [];
let sessionTimeout = null;
let isRecording = false;

const SESSION_TIMEOUT_MS = 10 * 60 * 1000; // auto-kill after 10 minutes

// ── Safely close the browser and reset all state ──────────────────────────
async function forceClose() {
  if (sessionTimeout) { clearTimeout(sessionTimeout); sessionTimeout = null; }
  isRecording = false;
  if (browser) {
    await browser.close().catch(() => {});
    browser = null;
    context = null;
  }
  capturedEvents = [];
}

// ── Script injected into the target page ──────────────────────────────────
const RECORDER_SCRIPT = `
(function () {
  if (window.__ctstr_active) return;
  window.__ctstr_active = true;

  function getSelector(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    if (el.getAttribute('data-testid')) return '[data-testid="' + el.getAttribute('data-testid') + '"]';
    if (el.name) return el.tagName.toLowerCase() + '[name="' + el.name + '"]';
    const parts = [];
    let cur = el;
    while (cur && cur.tagName && cur !== document.body) {
      let seg = cur.tagName.toLowerCase();
      const safeClasses = [...cur.classList].filter(c => !/^(active|hover|focus|open|is-)/.test(c)).slice(0, 2);
      if (safeClasses.length) seg += '.' + safeClasses.join('.');
      parts.unshift(seg);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  function label(el) {
    return (el.textContent || '').trim().substring(0, 60)
      || el.getAttribute('aria-label')
      || el.getAttribute('placeholder')
      || el.getAttribute('title')
      || el.tagName.toLowerCase();
  }

  document.addEventListener('click', e => {
    const el = e.target;
    if (el.tagName === 'BODY' || el.tagName === 'HTML') return;
    window.__ctstrEvent({ type: 'click', selector: getSelector(el), label: label(el), tag: el.tagName.toLowerCase(), ts: Date.now() });
  }, true);

  document.addEventListener('change', e => {
    const el = e.target;
    const masked = el.type === 'password';
    window.__ctstrEvent({ type: 'input', selector: getSelector(el), label: label(el), tag: el.tagName.toLowerCase(), inputType: el.type, value: masked ? '****' : el.value, placeholder: el.placeholder || '', ts: Date.now() });
  }, true);

  document.addEventListener('submit', e => {
    window.__ctstrEvent({ type: 'submit', selector: getSelector(e.target), label: 'Form submit', ts: Date.now() });
  }, true);
})();
`;

async function startRecording(targetUrl, onEvent) {
  // Fix 1: close any leaked/previous browser before starting a new session
  await forceClose();

  isRecording = true;
  capturedEvents = [];

  // Fix 3: memory-reduction flags — browser stays fully visible to the user
  browser = await chromium.launch({
    headless: false,
    args: [
      '--start-maximized',
      '--disable-infobars',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-dev-shm-usage',
      '--no-sandbox',
      '--js-flags=--max-old-space-size=256',
    ]
  });

  // Fix 2: auto-kill after 10 min if /stop is never called (e.g. tab closed)
  sessionTimeout = setTimeout(async () => {
    console.warn('[recorder] session timeout — force closing browser');
    await forceClose();
  }, SESSION_TIMEOUT_MS);

  context = await browser.newContext({ viewport: null });

  // Inject recorder script into every new page/frame before any script runs
  await context.addInitScript(RECORDER_SCRIPT);

  const page = await context.newPage();

  // Expose callback so injected script can send events to Node
  await page.exposeFunction('__ctstrEvent', (evt) => {
    capturedEvents.push(evt);
    onEvent({ type: 'event', data: evt });
  });

  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) {
      onEvent({ type: 'navigate', url: frame.url() });
    }
  });

  await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  return { page };
}

async function stopRecording() {
  const events = [...capturedEvents];
  await forceClose();
  return events;
}

module.exports = { startRecording, stopRecording, forceClose, get isRecording() { return isRecording; } };
