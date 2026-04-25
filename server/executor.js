/**
 * executor.js — Playwright-based test case runner.
 * Handles both CSS selectors AND natural-language targets like "Email field".
 */

const { chromium } = require('playwright');

// page.waitForTimeout removed in Puppeteer v22+
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Smart element finder — tries multiple strategies so AI-generated targets
 * like "Email field", "Password", "Login button" all work automatically.
 */
async function findElement(page, target) {
  if (!target) return null;

  const strategies = [
    // 1. Exact CSS selector (starts with #, ., [, or is a tag)
    () => page.$(target),

    // 2. Placeholder contains target text
    () => page.$(`[placeholder*="${target}" i]`),

    // 3. aria-label contains target text
    () => page.$(`[aria-label*="${target}" i]`),

    // 4. name attribute contains target text
    () => page.$(`[name*="${target}" i]`),

    // 5. id contains target text
    () => page.$(`[id*="${target}" i]`),

    // 6. Input/textarea/select near a label whose text matches
    async () => {
      return page.evaluateHandle((text) => {
        const labels = Array.from(document.querySelectorAll('label'));
        const label = labels.find(l => l.textContent.trim().toLowerCase().includes(text.toLowerCase()));
        if (label) {
          if (label.htmlFor) return document.getElementById(label.htmlFor);
          return label.querySelector('input, textarea, select') ||
                 label.nextElementSibling;
        }
        return null;
      }, target).then(h => {
        const el = h.asElement();
        return el || null;
      }).catch(() => null);
    },

    // 7. Button or link whose text matches
    () => page.evaluateHandle((text) => {
      const els = Array.from(document.querySelectorAll('button, a, [role="button"]'));
      return els.find(el => el.textContent.trim().toLowerCase().includes(text.toLowerCase())) || null;
    }, target).then(h => h.asElement() || null).catch(() => null),

    // 8. Any element whose text content matches (for assertions)
    () => page.evaluateHandle((text) => {
      const all = Array.from(document.querySelectorAll('*'));
      return all.find(el =>
        el.children.length === 0 &&
        el.textContent.trim().toLowerCase().includes(text.toLowerCase())
      ) || null;
    }, target).then(h => h.asElement() || null).catch(() => null),
  ];

  for (const strategy of strategies) {
    try {
      const el = await strategy();
      if (el) return el;
    } catch (_) {}
  }
  return null;
}

/**
 * Wait for an element using smart finder, throw with clear message on timeout.
 */
async function waitForElement(page, target, timeout = 10000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const el = await findElement(page, target);
    if (el) return el;
    await sleep(300);
  }
  throw new Error(`Could not find element: "${target}" (tried CSS, placeholder, aria-label, label text, button text)`);
}

async function runStep(page, step) {
  const action = (step.action || '').toLowerCase().trim();
  const target = (step.target || '').trim();
  const data = (step.testData || '').trim();

  if (/^(navigate|goto|open|url|launch|open the|go to)/.test(action)) {
    // If target looks like a URL use it, otherwise check testData, otherwise skip navigate
    const url = (target.startsWith('http') ? target : null) ||
                (data.startsWith('http') ? data : null);
    if (url) {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    }
    // If no URL, step is descriptive ("Launch the application → Login page") — pass silently

  } else if (/^click/.test(action)) {
    const el = await waitForElement(page, target);
    await el.click();

  } else if (/^(type|input|fill|enter|enter the|type the)/.test(action)) {
    const el = await waitForElement(page, target);
    await el.fill(data);

  } else if (/^(assert|verify|check|validate|confirm)/.test(action)) {
    // Use target as selector OR search page text
    const el = await findElement(page, target);
    const expected = (step.expectedResult || data).toLowerCase();
    if (expected) {
      const pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
      if (!pageText.includes(expected)) {
        const elText = el ? await el.evaluate(e => e.textContent || e.value || '') : '';
        if (!elText.toLowerCase().includes(expected)) {
          throw new Error(`Assertion failed — expected "${expected}" not found on page`);
        }
      }
    }

  } else if (/^(wait|pause|sleep|delay)/.test(action)) {
    const ms = parseInt(data) || parseInt(target) || 1000;
    await sleep(ms);

  } else if (/^select/.test(action)) {
    const el = await waitForElement(page, target);
    try {
      await el.selectOption(data);
    } catch (_) {
      // fallback: set value directly via evaluate
      await el.evaluate((e, val) => {
        e.value = val;
        e.dispatchEvent(new Event('change', { bubbles: true }));
      }, data);
    }

  } else if (/^hover/.test(action)) {
    const el = await waitForElement(page, target);
    await el.hover();

  } else if (/^(press|key|hit)/.test(action)) {
    await page.keyboard.press(data || target);

  } else {
    // Descriptive/unknown step — just sleep briefly and pass
    await sleep(300);
  }
}

async function executeTestCase(testCase, onStepResult) {
  const steps = testCase.savedSteps || [];
  if (!steps.length) {
    throw new Error('Test case has no saved steps to execute.');
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  let overallStatus = 'passed';

  try {
    for (const step of steps) {
      const start = Date.now();

      onStepResult({
        stepId: step.id,
        stepNumber: step.stepNumber,
        action: step.action,
        target: step.target,
        testData: step.testData,
        expectedResult: step.expectedResult,
        status: 'running'
      });

      let status = 'passed';
      let error = null;
      let screenshot = null;

      try {
        await runStep(page, step);
      } catch (err) {
        status = 'failed';
        error = err.message;
      }

      try {
        const buf = await page.screenshot({ type: 'jpeg', quality: 60 });
        screenshot = `data:image/jpeg;base64,${buf.toString('base64')}`;
      } catch (_) {}

      onStepResult({
        stepId: step.id,
        stepNumber: step.stepNumber,
        action: step.action,
        target: step.target,
        testData: step.testData,
        expectedResult: step.expectedResult,
        status,
        error,
        screenshot,
        durationMs: Date.now() - start
      });

      if (status === 'failed') {
        overallStatus = 'failed';
        break;
      }
    }
  } finally {
    await browser.close();
  }

  return { status: overallStatus };
}

module.exports = { executeTestCase };
