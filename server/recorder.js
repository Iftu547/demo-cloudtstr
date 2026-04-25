const { chromium } = require('playwright');

let browser = null;
let context = null;
let capturedEvents = [];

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
  capturedEvents = [];
  browser = await chromium.launch({
    headless: false,
    args: ['--start-maximized', '--disable-infobars']
  });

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
  capturedEvents = [];
  if (browser) {
    await browser.close().catch(() => {});
    browser = null;
    context = null;
  }
  return events;
}

module.exports = { startRecording, stopRecording };
