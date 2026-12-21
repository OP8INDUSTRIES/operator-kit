// Optional end-to-end test. Requires Node and Playwright with Chromium installed.
// Run from the repository root with node tests/dashboard.cjs. Uses a temporary browser profile.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const url = pathToFileURL(path.resolve(__dirname, '../START-HERE.html')).href;
    const first = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } });
    const outbound = [];
    const track = (r) => {
      if (/^https?:/.test(r.url())) outbound.push(r.url());
    };
    first.on('request', track);
    // Capture the explicit copy without changing the user's clipboard.
    await first.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => (window.copied = text) },
      });
    });
    await first.goto(url);
    const button = (name) => first.getByRole('button', { name, exact: true }).click();
    await button('Add preference');
    await first.getByLabel('Preference', { exact: true }).fill('Give me the short answer first.');
    await button('Save preference');
    await button('Share context');
    await first.selectOption('#client', 'Claude');
    const preview = await first.locator('#preview').textContent();
    assert.match(preview, /Give me the short answer first\./);
    assert.equal(await first.evaluate(() => window.copied), undefined);
    await button('Copy for chat');
    assert.equal(await first.evaluate(() => window.copied), preview);
    await first.close();
    console.log('Passed the first preference and manual copy check.');

    const context = await browser.newContext({ offline: true });
    const page = await context.newPage();
    page.on('request', track);
    await page.goto(url);
    const field = (id) => page.locator('#' + id);
    const click = (act) =>
      page
        .locator('[data-act="' + act + '"]:visible')
        .first()
        .click();
    await click('interview');
    await field('fromChat').fill(
      'Preference: Keep it brief.\nProject: Learn guitar.\nProject: Private recital.\nProject: Never approved.',
    );
    await click('parseLines');
    for (const i of [0, 1, 2]) await field('inc' + i).check();
    await field('projectName').fill('Music');
    await click('keepLines');
    await click('share');
    await page.locator('#projectItems input').last().uncheck();
    await click('close');
    await page.reload();
    await click('share');
    assert.doesNotMatch(await field('preview').innerText(), /recital|Never approved/);
    await click('close');
    await click('stage');
    await field('suggestion').fill('Preference: One hint at a time.');
    await click('saveSuggestion');
    await field('replace').selectOption({ index: 1 });
    await click('approve');
    await click('stage');
    await field('suggestion').fill('Project: Start on Saturday.');
    await click('saveSuggestion');
    await page.locator('[data-act=view][data-v=home]').click();
    await click('new');
    await field('projectName').fill('Trip');
    await field('projectFirst').fill('Plan a weekend away.');
    await click('saveProject');
    assert.doesNotMatch(await page.locator('main').innerText(), /Saturday/);
    await page.reload();
    await click('share');
    const result = await field('preview').innerText();
    assert.match(result, /One hint at a time/);
    assert.match(result, /weekend away/);
    assert.doesNotMatch(result, /guitar|brief|Music|Saturday|recital|Never approved/);
    assert.deepEqual(outbound, []);
    console.log('Passed the offline project switch and correction check.');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
