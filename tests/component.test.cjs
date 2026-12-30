const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { chromium } = require('playwright');
let browser;
before(async () => {
  browser = await chromium.launch({ headless: true, ...(process.env.WAITLIST_BROWSER_CHANNEL ? { channel: process.env.WAITLIST_BROWSER_CHANNEL } : {}) });
});
after(async () => { await browser?.close(); });

async function fixture(t, options = {}) {
  const { startServer } = await import('./waitlist-server.mjs');
  const server = await startServer();
  const page = await browser.newPage({ viewport: { width: 1000, height: 850 }, ...options });
  const errors = [];
  const submissions = [];
  page.on('request', request => { if (request.method() !== 'GET') submissions.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.origin);
  const first = page.locator('#first');
  await first.locator('#name').waitFor();
  t.after(async () => { await page.close(); await server.close(); assert.deepEqual(errors, []); assert.deepEqual(submissions, []); });
  return { server, page, first, second: page.locator('#second') };
}
async function identity(component, name = 'Ada Lovelace') {
  await component.locator('#name').fill(name);
  await component.locator('#email').fill('ada@example.org');
  await component.getByLabel('Both', { exact: true }).check();
}
async function join(component) {
  await identity(component);
  await component.getByRole('button', { name: 'Join the reviewer waitlist' }).click();
  await component.locator('.optional').waitFor({ state: 'visible' });
}
async function saved(component) {
  await component.getByRole('button', { name: 'Save', exact: true }).click();
  await component.getByRole('heading', { name: "All done! We'll email you when we launch.", exact: true }).waitFor();
}

test('required fields validate locally without an endpoint or preview flag', async t => {
  const { first } = await fixture(t);
  assert.equal(await first.locator('[data-submit]').isEnabled(), true);
  await first.locator('[data-submit]').click();
  assert.equal(await first.locator('#name').evaluate(el => el.matches(':invalid')), true);
  assert.equal(await first.locator('[data-success]').isVisible(), false);
  await first.locator('#name').fill('   ');
  await first.locator('#email').fill('ada@example.org');
  await first.getByLabel('Both', { exact: true }).check();
  await first.locator('[data-submit]').click();
  assert.equal(await first.locator('[data-success]').isVisible(), false);
});

test('signup confirmation disappears before interests; focus follows each step and instances stay isolated', async t => {
  const { first, second } = await fixture(t);
  await identity(first);
  await first.locator('[data-submit]').click();
  await first.locator('[data-confirmation]').waitFor({ state: 'visible' });
  assert.equal(await first.locator('.success-icon').isVisible(), true);
  assert.equal(await first.locator('.optional').isVisible(), false);
  assert.equal(await first.locator('[data-confirmation]').evaluate(el => el.getRootNode().activeElement === el), true);
  await first.locator('.optional').waitFor({ state: 'visible' });
  assert.equal(await first.locator('[data-success]').isVisible(), false);
  assert.equal(await first.locator('.success-icon').isVisible(), false);
  assert.equal(await first.locator('#interests-title').evaluate(el => el.getRootNode().activeElement === el), true);
  await first.locator('[data-category="climate-science"]').check();
  await join(second);
  assert.equal(await second.locator('[data-category="climate-science"]').isChecked(), false);
  await saved(first);
  assert.equal(await second.locator('.optional').isVisible(), true);
});

test('independent categories, subfields, chips and clear preserve selections and focus', async t => {
  const { page, first } = await fixture(t);
  await join(first);
  const category = first.locator('[data-category="climate-science"]');
  await category.check();
  assert.equal(await first.locator('[data-field]:checked').count(), 0);
  assert.equal(await category.evaluate(el => el.getRootNode().activeElement === el), true);
  const expand = first.locator('[data-expand="medicine-clinical"]');
  await expand.focus();
  await page.keyboard.press('Enter');
  assert.equal(await expand.getAttribute('aria-expanded'), 'true');
  assert.match(await expand.textContent(), /Hide subfields/);
  const oncology = first.locator('[data-field="oncology"]');
  await oncology.check();
  assert.equal(await oncology.evaluate(el => el.getRootNode().activeElement === el), true);
  await first.locator('[data-remove="oncology"]').click();
  assert.equal(await oncology.isChecked(), false);
  assert.equal(await first.locator('[data-remove="climate-science"]').evaluate(el => el.getRootNode().activeElement === el), true);
  await expand.click();
  assert.equal(await expand.getAttribute('aria-expanded'), 'false');
  assert.match(await expand.textContent(), /Show subfields/);
  await first.locator('[data-clear]').click();
  assert.equal(await first.locator('[data-category]:checked, [data-field]:checked').count(), 0);
  assert.equal(await first.locator('#interests-title').evaluate(el => el.getRootNode().activeElement === el), true);
  await saved(first);
});

test('typing preserves caret; save completes the flow; reload resets', async t => {
  const { first, page } = await fixture(t);
  await join(first);
  await first.locator('#other').fill('Synthetic biology');
  await first.locator('#other').evaluate(el => el.setSelectionRange(9, 9));
  await page.keyboard.type(' experimental');
  assert.equal(await first.locator('#other').evaluate(el => el.selectionStart), 22);
  await saved(first);
  assert.equal(await first.locator('#other').inputValue(), 'Synthetic experimental biology');
  assert.equal(await first.locator('.optional').isVisible(), false);
  assert.equal(await first.locator('.success-icon').isVisible(), true);
  assert.equal(await first.locator('[data-confirmation]').evaluate(el => el.getRootNode().activeElement === el), true);
  assert.equal(await first.locator('[data-step-interests] .step-number').textContent(), '✓');
  await first.locator('.success-icon').evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));
  assert.equal(await first.locator('[data-confirmation]').isVisible(), true, 'final confirmation remains visible');
  await page.reload();
  assert.equal(await first.locator('[data-submit]').isVisible(), true);
  assert.equal(await first.locator('#name').inputValue(), '');
  assert.equal(await first.locator('#other').inputValue(), '');
});

test('mobile layout, keyboard submission and reduced motion', async t => {
  const { page, first } = await fixture(t, { viewport: { width: 320, height: 740 }, reducedMotion: 'reduce' });
  await mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/waitlist-mobile-signup.png', fullPage: true });
  assert.equal(await first.locator('.steps').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await identity(first);
  await first.locator('[data-submit]').focus();
  await page.keyboard.press('Enter');
  await first.locator('.optional').waitFor({ state: 'visible' });
  await first.locator('[data-expand="health-nutrition-food"]').click();
  assert.equal(await first.evaluate(el => el.shadowRoot.getAnimations().length), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: 'test-results/waitlist-mobile-interests.png', fullPage: true });
  await first.getByRole('button', { name: 'Save', exact: true }).focus();
  await page.keyboard.press('Enter');
  await first.getByRole('heading', { name: "All done! We'll email you when we launch.", exact: true }).waitFor();
  assert.equal(await first.evaluate(el => el.shadowRoot.getAnimations().length), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: 'test-results/waitlist-mobile-done.png', fullPage: true });
});

test('frontend flow completes without requests or removed UI dependencies', async t => {
  const { server, page, first } = await fixture(t);
  await join(first);
  assert.equal(await first.locator('#search, [data-save-status], [data-results], [data-empty], .widget-footer, .eyebrow, .widget-title').count(), 0);
  await first.locator('[data-category="climate-science"]').check();
  await first.locator('[data-expand="medicine-clinical"]').click();
  await first.locator('[data-field="oncology"]').check();
  await first.locator('#other').fill('Materials science');
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await saved(first);
  assert.equal(Object.keys(await server.rows()).length, 0);
  assert.equal(await first.locator('.optional').isVisible(), false);
  assert.ok(await first.locator('.success-icon').evaluate(el => el.getAnimations({ subtree: true }).length) > 0, 'checkmark animation restarts for final confirmation');
});

test('save completes even with no interests selected', async t => {
  const { first } = await fixture(t, { reducedMotion: 'reduce' });
  await join(first);
  await saved(first);
  assert.equal(await first.locator('[data-category]:checked, [data-field]:checked').count(), 0);
  assert.equal(await first.locator('.optional').isVisible(), false);
});
