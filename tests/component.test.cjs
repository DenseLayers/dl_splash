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
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${server.origin}/?endpoint=${encodeURIComponent(server.origin + '/api')}`);
  const first = page.locator('#first');
  await first.locator('#name').waitFor();
  t.after(async () => { await page.close(); await server.close(); assert.deepEqual(errors, []); });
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
  await component.locator('[data-confirmation]').waitFor({ state: 'visible' });
}
async function saved(component) {
  await component.page().waitForFunction(el => el.shadowRoot.querySelector('[data-save-status]').textContent === 'Saved', await component.elementHandle());
}

test('configuration and required-field validation never simulate signup', async t => {
  const { server, page, first } = await fixture(t);
  await first.getByRole('button', { name: 'Join the reviewer waitlist' }).click();
  assert.equal(Object.keys(await server.rows()).length, 0);
  assert.equal(await first.locator('#name').evaluate(el => el.matches(':invalid')), true);
  await first.evaluate(el => el.removeAttribute('endpoint'));
  assert.equal(await first.locator('[data-submit]').isDisabled(), true);
  assert.match(await first.locator('[data-signup-status]').textContent(), /unavailable/);
  await first.evaluate(el => el.setAttribute('endpoint', 'javascript:alert(1)'));
  assert.equal(await first.locator('[data-submit]').isDisabled(), true);
  assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).fontFamily), 'Georgia, serif');
});

test('pending signup prevents duplicates; unreadable acknowledgement retries same identity; instances stay isolated', async t => {
  const { server, page, first, second } = await fixture(t);
  await page.evaluate(() => { window.events = []; document.addEventListener('reviewer-waitlist:signup', e => window.events.push({ detail:e.detail, id:e.target.id })); });
  await identity(first);
  server.controls.createDelay = 250;
  server.controls.loseCreateResponse = true;
  await first.locator('[data-submit]').click();
  assert.equal(await first.locator('[data-submit]').isDisabled(), true);
  await first.getByRole('button', { name: 'Retry signup' }).waitFor();
  assert.equal(Object.keys(await server.rows()).length, 1);
  await first.getByRole('button', { name: 'Retry signup' }).click();
  await first.locator('[data-confirmation]').waitFor({ state:'visible' });
  assert.equal(Object.keys(await server.rows()).length, 1);
  assert.equal(await first.locator('[data-confirmation]').evaluate(el => el.getRootNode().activeElement === el), true);
  assert.equal(await second.locator('[data-success]').isVisible(), false);
  await join(second);
  assert.equal(Object.keys(await server.rows()).length, 2);
  const events = await page.evaluate(() => window.events);
  assert.deepEqual(events.map(e=>e.id), ['first','second']);
  assert.ok(events.every(e=>Object.keys(e.detail).join() === 'signupId'));
});

test('independent categories, search expansion, fields, chips and clear preserve focus and save', async t => {
  const { server, page, first } = await fixture(t);
  await join(first);
  const category = first.locator('[data-category="climate-science"]');
  await category.check();
  await saved(first);
  let row = Object.values(await server.rows())[0];
  assert.deepEqual(row.category_ids, ['climate-science']);
  assert.deepEqual(row.field_ids, []);
  assert.equal(await category.evaluate(el=>el.getRootNode().activeElement === el), true);
  await first.locator('#search').fill('chemotherapy');
  const oncology = first.locator('[data-field="oncology"]');
  assert.equal(await oncology.isVisible(), true);
  assert.equal(await first.getByRole('checkbox', { name: 'Cancer and oncology', exact: true }).count(), 1);
  await oncology.check();
  await saved(first);
  assert.equal(await oncology.evaluate(el=>el.getRootNode().activeElement === el), true);
  await first.locator('#search').fill('no field matches this query');
  assert.equal(await first.locator('[data-empty]').isVisible(), true);
  assert.equal(await first.locator('[data-remove="oncology"]').isVisible(), true);
  await first.locator('[data-remove="oncology"]').click();
  await saved(first);
  assert.equal(await first.locator('[data-remove="climate-science"]').evaluate(el=>el.getRootNode().activeElement === el), true);
  await first.locator('#search').fill('');
  assert.equal(await oncology.isVisible(), false);
  const expand = first.locator('[data-expand="medicine-clinical"]');
  await expand.focus(); await page.keyboard.press('Enter');
  assert.equal(await expand.getAttribute('aria-expanded'), 'true');
  assert.equal(await expand.evaluate(el=>el.getRootNode().activeElement===el), true);
  await first.locator('#search').fill('oncology');
  await expand.click();
  assert.equal(await expand.getAttribute('aria-expanded'), 'false');
  await first.locator('#search').fill('');
  assert.equal(await expand.getAttribute('aria-expanded'), 'false');
  await first.locator('[data-clear]').click();
  await saved(first);
  row = Object.values(await server.rows())[0];
  assert.deepEqual(row.category_ids, []);
  assert.deepEqual(row.field_ids, []);
  assert.equal(await first.locator('#search').evaluate(el=>el.getRootNode().activeElement===el), true);
});

test('typing keeps caret, debounces, queues newest edits, and retries actual storage failure', async t => {
  const { server, first, page } = await fixture(t);
  await join(first);
  await first.locator('#other').fill('Synthetic biology');
  await first.locator('#other').evaluate(el=>el.setSelectionRange(9,9));
  await page.keyboard.type(' experimental');
  assert.equal(await first.locator('#other').evaluate(el=>el.selectionStart), 22);
  assert.equal(Object.values(await server.rows())[0].other_interests, '');
  await saved(first);
  assert.equal(Object.values(await server.rows())[0].other_interests, 'Synthetic experimental biology');
  server.controls.saveDelay = 300;
  await first.locator('[data-category="climate-science"]').check();
  await first.locator('[data-category="agriculture"]').check();
  await first.locator('[data-category="climate-science"]').uncheck();
  await saved(first);
  assert.deepEqual(Object.values(await server.rows())[0].category_ids, ['agriculture']);
  server.controls.failSave = true;
  await first.locator('#other').fill('Keep this unsaved text');
  await first.getByRole('button', { name:'Retry saving interests' }).waitFor({state:'visible'});
  assert.equal(await first.locator('#other').inputValue(), 'Keep this unsaved text');
  server.controls.failSave = false;
  await first.getByRole('button', {name:'Retry saving interests'}).click();
  await saved(first);
  assert.equal(Object.values(await server.rows())[0].other_interests, 'Keep this unsaved text');
  await page.reload();
  assert.equal(Object.values(await server.rows())[0].other_interests, 'Keep this unsaved text', 'storage outlives the page');
});

test('pagehide flushes latest edits even while an earlier request is pending', async t => {
  const { server, page, first } = await fixture(t);
  await join(first);
  server.controls.saveDelay = 400;
  await first.locator('[data-category="agriculture"]').check();
  await first.locator('#other').fill('Latest before leaving');
  await page.goto('about:blank');
  await new Promise(resolve=>setTimeout(resolve,900));
  const row = Object.values(await server.rows())[0];
  assert.equal(row.other_interests, 'Latest before leaving');
  assert.deepEqual(row.category_ids, ['agriculture']);
});

test('persisted-pageshow recovery restarts a failed leave-time save', async t => {
  const { server, page, first } = await fixture(t);
  await join(first);
  server.controls.failSave = true;
  await first.locator('#other').fill('Recover after returning');
  // Exercise the lifecycle handler directly; this does not assert browser BFCache eligibility.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted:true })));
  await first.getByRole('button', { name:'Retry saving interests' }).waitFor({state:'visible'});
  server.controls.failSave = false;
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted:true })));
  await saved(first);
  assert.equal(Object.values(await server.rows())[0].other_interests,'Recover after returning');
});

test('mobile layout, keyboard submission and reduced motion; screenshots for visual review', async t => {
  const { page, first } = await fixture(t, { viewport: {width:390,height:844}, reducedMotion:'reduce' });
  await mkdir('test-results',{recursive:true});
  await page.screenshot({path:'test-results/waitlist-mobile-signup.png', fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
  await identity(first);
  await first.locator('[data-submit]').focus();
  await page.keyboard.press('Enter');
  await first.locator('[data-confirmation]').waitFor({state:'visible'});
  await first.locator('[data-expand="health-nutrition-food"]').click();
  assert.equal(await first.locator('[data-expand="health-nutrition-food"]').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
  assert.equal(await first.evaluate(el=>el.shadowRoot.getAnimations().length),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
  await page.screenshot({path:'test-results/waitlist-mobile-interests.png',fullPage:true});
  await page.setViewportSize({width:1000,height:850});
  await page.screenshot({path:'test-results/waitlist-desktop.png',fullPage:true});
});

test('frontend preview confirms signup, reveals interests, and saves only on click without requests', async t => {
  const { server, page, first } = await fixture(t);
  const requests = [];
  page.on('request', request => { if (request.method() === 'POST') requests.push(request.url()); });
  await first.evaluate(el => { el.outerHTML = '<reviewer-waitlist id="first" preview></reviewer-waitlist>'; });
  await join(first);
  assert.equal(await first.locator('.optional').isVisible(), false, 'confirmation appears before the next step');
  await first.locator('.optional').waitFor({ state: 'visible' });
  await first.locator('[data-category="climate-science"]').check();
  await first.locator('#search').fill('oncology');
  await first.locator('[data-field="oncology"]').check();
  await first.locator('#other').fill('Materials science');
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  assert.equal(await first.locator('[data-save-status]').textContent(), 'Unsaved changes');
  await first.getByRole('button', { name: 'Save interests', exact: true }).click();
  await first.getByRole('button', { name: 'Interests saved ✓', exact: true }).waitFor();
  assert.match(await first.locator('[data-save-status]').textContent(), /Nothing was submitted/);
  assert.deepEqual(requests, []);
  assert.equal(Object.keys(await server.rows()).length, 0);
  await page.setViewportSize({ width: 320, height: 740 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await first.locator('#search').fill('');
  await first.locator('[data-category="climate-science"]').uncheck();
  assert.equal(await first.getByRole('button', { name: 'Save interests', exact: true }).isVisible(), true);
  assert.equal(await first.locator('[data-save-status]').textContent(), 'Unsaved changes');
});

test('explicit save acknowledges empty interests', async t => {
  const { server, first } = await fixture(t, { reducedMotion: 'reduce' });
  await join(first);
  await first.getByRole('button', { name: 'Save interests', exact: true }).click();
  await saved(first);
  const row = Object.values(await server.rows())[0];
  assert.equal(row.revision, 1);
  assert.deepEqual(row.category_ids, []);
  assert.deepEqual(row.field_ids, []);
});
