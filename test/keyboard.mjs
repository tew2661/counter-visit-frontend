import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const { QA_ORIGIN, TEST_ADMIN_PASSWORD, QA_EVIDENCE } = process.env;
assert.match(QA_ORIGIN ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
assert(TEST_ADMIN_PASSWORD, 'Set TEST_ADMIN_PASSWORD for a local test database');
if (QA_EVIDENCE) await mkdir(QA_EVIDENCE, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 920 } });
page.setDefaultTimeout(6000);
const errors = [];
const results = [];
let requests = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.route('**/*', (route) =>
  new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
);
page.on('response', (response) => {
  const url = new URL(response.url());
  if (url.pathname.startsWith('/api/')) {
    requests.push([response.request().method(), url.pathname + url.search, response.status()]);
  }
});

const button = (name) => page.getByRole('button', { name, exact: true });
const add = button('เพิ่มเว็บไซต์');
const dialog = page.getByRole('dialog');
const key = (name) => page.keyboard.press(name);
async function check(id, target) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  const state = await target.evaluate((node) => {
    const active = document.activeElement;
    return {
      width: innerWidth,
      height: innerHeight,
      expected: node.getAttribute('aria-label') || node.textContent.trim(),
      actual: active.getAttribute('aria-label') || active.textContent.trim().slice(0, 35),
      element: active.tagName,
      focused: node === active,
      visibleRing: node.matches(':focus-visible') && getComputedStyle(node).outlineStyle !== 'none',
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  if (QA_EVIDENCE) await page.screenshot({ path: QA_EVIDENCE + '/' + id + '.png' });
  const pass = state.focused && state.visibleRing && !state.overflow;
  results.push({ id, ...state, requests, pass });
  requests = [];
  console.log(id, pass ? 'PASS' : 'FAIL', state.element, state.focused, state.visibleRing);
}

async function changePage(control, number) {
  await control.press('Enter');
  await page.locator('.pager [aria-current="page"][aria-label="หน้า ' + number + '"]').waitFor();
}

try {
  await page.goto(QA_ORIGIN + '/#sites');
  await page.locator('input[type=password]').fill(TEST_ADMIN_PASSWORD);
  await key('Enter');
  await add.waitFor();
  for (const [width, height] of [
    [1440, 920],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [820, 460],
  ]) {
    await page.setViewportSize(width === 820 ? { width: 1440, height: 920 } : { width, height });
    await add.press('Enter');
    await button('บันทึกและรับโค้ด').press('Enter');
    await page.locator('input[name=name][aria-invalid=true]').waitFor();
    if (width === 820) await page.setViewportSize({ width, height });
    await key('Escape');
    await dialog.waitFor({ state: 'detached' });
    await check('escape-' + width, add);
  }
  await page.setViewportSize({ width: 1440, height: 920 });
  await add.press('Space');
  await button('ยกเลิก').press('Enter');
  await dialog.waitFor({ state: 'detached' });
  await check('cancel', add);
  const install = button('โค้ดติดตั้ง').first();
  await install.press('Enter');
  await button('ปิด').press('Enter');
  await dialog.waitFor({ state: 'detached' });
  await check('install', install);

  await page.locator('a[href="#history"]').first().press('Enter');
  // Use a local fixture with three pages (41–60 visits in the last 14 days).
  const next = button('หน้าถัดไป');
  const prev = button('หน้าก่อน');
  await button('หน้า 3').waitFor();
  await changePage(next, 2);
  await check('middle', next);
  await changePage(next, 3);
  assert(await next.isDisabled());
  await check('last', button('หน้า 3'));
  await changePage(prev, 2);
  await changePage(prev, 1);
  assert(await prev.isDisabled());
  await check('first', button('หน้า 1'));

  await changePage(button('หน้า 2'), 2);
  // Hold the real read until the user has moved away. Do not substitute a response.
  const held = Promise.withResolvers();
  await page.route('**/api/admin/history?*', held.resolve, { times: 1 });
  await next.press('Enter');
  const route = await held.promise;
  await key('Shift+Tab');
  await key('Shift+Tab');
  const previousFocus = await page.evaluateHandle(() => document.activeElement);
  await route.fallback();
  await page.locator('.pager [aria-current="page"][aria-label="หน้า 3"]').waitFor();
  assert(await page.evaluate((before) => document.activeElement === before, previousFocus));
  await check('tab-away', button('หน้า 2'));
  await button('เมนูผู้ดูแลระบบ').press('Enter');
  await button('ออกจากระบบ').press('Enter');
  await page.locator('input[type=password]').waitFor();
  assert.deepEqual(errors, []);
  assert(
    !results
      .flatMap((r) => r.requests)
      .some(([method, url]) => method === 'POST' && url.endsWith('/sites')),
  );
  assert.deepEqual(
    results.filter((r) => !r.pass).map((r) => r.id),
    [],
  );
} finally {
  if (QA_EVIDENCE) await writeFile(QA_EVIDENCE + '/results.json', JSON.stringify(results, null, 2));
  await browser.close();
}
