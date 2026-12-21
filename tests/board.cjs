// Optional offline UI test. Run node tests/board.cjs with Playwright and Chromium installed.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const url = pathToFileURL(path.resolve(__dirname, '../START-HERE.html')).href;
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1280]) {
      const phone = width < 780;
      const page = await browser.newPage({
        viewport: { width, height: 845 },
        isMobile: phone,
        hasTouch: phone,
        offline: true,
        acceptDownloads: true,
      });
      const failures = [];
      page.on('request', (r) => {
        if (/^https?:/.test(r.url())) failures.push('Unexpected request');
      });
      page.on('pageerror', (err) => failures.push(err.message));
      page.setDefaultTimeout(4000);
      const one = (s) => page.locator(s).first();
      const click = (s) => one(s).click();
      const act = (name) => click('[data-act="' + name + '"]:visible');
      const nav = async (name) => {
        if (phone) await click('#hamburger');
        await click('#rail [data-v="' + name + '"]');
      };
      const add = async (title, detail = '') => {
        await click('#tb-add');
        await page.fill('.taskBoard dialog input', title);
        await page.fill('.taskBoard dialog textarea', detail);
        await click('.taskBoard dialog .primary');
      };
      const project = async (name) => {
        await click('.tb-heading button:has-text("New project")');
        await page.fill('#projectName', name);
        await page.fill('#projectFirst', 'Private plan');
        await act('saveProject');
      };
      const openBackup = async (obj) => {
        await page.setInputFiles('#restoreFile', {
          name: 'backup.json',
          mimeType: 'application/json',
          buffer: Buffer.from(JSON.stringify(obj)),
        });
        await act('confirmImport');
      };
      await page.goto(url);
      await nav('settings');
      await page.selectOption('#defaultClient', 'Claude');
      await nav('board');
      await project('Family picnic');
      await add('Plan the menu', 'Bring fruit.\nChoose snacks.');
      await add('Keep out of chat');
      await page.locator('.tb-todo .tb-tools button.quiet').nth(1).press('Enter');
      assert.equal(await one('.tb-todo .tb-title').innerText(), 'Keep out of chat');
      await page.reload();
      await nav('board');
      assert.equal(await one('.tb-todo .tb-title').innerText(), 'Keep out of chat');
      await page.locator('.tb-task').last().locator('.tb-share').click();
      assert.equal(await page.inputValue('#client'), 'Claude');
      const brief = await one('#preview').textContent();
      assert.match(brief, /Plan the menu/);
      assert.match(brief, /Bring fruit.\nChoose snacks\./);
      assert.doesNotMatch(brief, /Keep out|Private plan|Family picnic/);
      assert.equal(await one('#requestUpdate').isChecked(), false);
      await page.check('#useProject');
      assert.match(await one('#preview').textContent(), /Family picnic/);
      assert.doesNotMatch(await one('#preview').textContent(), /Private plan/);
      await page.check('#projectItems input');
      assert.match(await one('#preview').textContent(), /Private plan/);
      await page.uncheck('#useProject');
      assert.doesNotMatch(await one('#preview').textContent(), /Private plan|Family picnic/);
      assert.equal(await one('#aiAction a').getAttribute('href'), 'https://claude.ai/new');
      await page.selectOption('#client', 'LM Studio');
      assert.equal(await page.locator('#findModels').count(), 0);
      await act('close');
      await act('share');
      assert.match(await one('#preview').textContent(), /Private plan/);
      assert.doesNotMatch(await one('#preview').textContent(), /Plan the menu|Keep out/);
      await act('close');
      await click('.tb-check');
      assert.equal(await page.locator('.tb-done article').count(), 1);
      await project('Drawing');
      assert.equal(await page.locator('.tb-task').count(), 0);
      await page.selectOption('.tb-picker select', { label: 'Family picnic' });
      assert.equal(await page.locator('.tb-done article').count(), 1);
      await nav('settings');
      const [download] = await Promise.all([page.waitForEvent('download'), act('backup')]);
      const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
      assert.equal(backup.projects[0].cards.length, 2);
      // Restore a pre-board file, then move the full backup back in.
      const old = JSON.parse(JSON.stringify(backup));
      delete old.client;
      for (const item of [old, ...old.history.map((h) => h.before)])
        for (const p of item.projects) delete p.cards;
      await openBackup(old);
      await nav('board');
      assert.equal(await page.locator('.tb-task').count(), 0);
      await openBackup(backup);
      await nav('board');
      assert.equal(await page.locator('.tb-done article').count(), 1);
      await click('.tb-done .tb-check');
      await nav('history');
      await act('undo');
      await act('restoreVersion');
      await nav('board');
      assert.equal(await page.locator('.tb-done article').count(), 1);
      assert.deepEqual(failures, []);
      await page.close();
      console.log('Passed board, privacy, app selection and backup checks at width', width);
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
