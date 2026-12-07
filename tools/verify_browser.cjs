// Development-only checks; the game itself has no external dependencies.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright-core')); }
catch {
  const cache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache/_npx');
  const candidates = [process.env.PLAYWRIGHT_CORE_PATH,
    ...(fs.existsSync(cache) ? fs.readdirSync(cache).map(name => path.join(cache, name, 'node_modules/playwright-core')) : [])].filter(Boolean);
  const installed = candidates.find(candidate => fs.existsSync(path.join(candidate, 'package.json')));
  if (!installed) throw new Error('Development browser checks require an installed playwright-core runtime. Playing the game does not.');
  ({ chromium } = require(installed));
}
const root = path.resolve(__dirname, '..');
const out = path.join(root, '.verification');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const smoke = process.argv.includes('--smoke');
  const cache = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const installations = fs.existsSync(cache) ? fs.readdirSync(cache).filter(name => name.startsWith('chromium_headless_shell-')).reverse() : [];
  const candidates = [process.env.RIGGED_MENU_BROWSER, ...installations.map(name => path.join(cache, name, 'chrome-headless-shell-win64/chrome-headless-shell.exe'))].filter(Boolean);
  const executablePath = candidates.find(candidate => fs.existsSync(candidate)) || chromium.executablePath();
  const browser = await chromium.launch({ executablePath, headless: true, timeout: 30000 });
  const errors = [], checks = [], paths = [], captured = new Set();
  let currentViewport = '';
  try {
    const page = await browser.newPage();
    await page.clock.install();
    page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(path.join(root, 'index.html')).href;
    const click = selector => page.locator(selector).first().click();
    const contains = async text => assert.ok((await page.locator('main').innerText()).includes(text), 'Missing text: ' + text);
    const layout = async name => {
      const result = await page.evaluate(() => ({
        viewport: innerWidth, width: document.documentElement.scrollWidth,
        overflow: [...document.querySelectorAll('main *, header *, .journey *')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width && (r.right > innerWidth + 1 || r.left < -1);
        }).map(el => el.tagName + '.' + el.className).slice(0, 10),
        focus: document.activeElement.tagName, heading: document.querySelector('main h1').innerText
      }));
      assert.ok(result.width <= result.viewport + 1, name + ': horizontal overflow');
      assert.deepEqual(result.overflow, [], name + ': overflowing elements');
      checks.push({ name, ...result });
    };
    const shot = name => page.screenshot({ path: path.join(out, name + '.png'), fullPage: true, animations: 'disabled' });
    const doTask = async () => {
      const before = await page.evaluate(() => getRestaurantState().phase);
      await click('#walk-button');
      await page.clock.runFor(8000);
      assert.notEqual(await page.evaluate(() => getRestaurantState().phase), before, 'Walking to the task must trigger the physical interaction.');
    };
    const serveTable = async () => {
      await doTask(); // Physically collect a tray at the kitchen pass.
      assert.equal(await page.evaluate(() => getRestaurantState().tray), true);
      if (!captured.has(currentViewport)) { await shot(currentViewport + '-gameplay'); captured.add(currentViewport); }
      await doTask(); // Walk to this table, deliver the meal, and start the encounter.
      assert.equal(await page.evaluate(() => getRestaurantState().tray), false);
      assert.equal(await page.evaluate(() => getRestaurantState().phase), 'encounter');
    };
    for (const [width, height, label] of [[1365, 950, 'desktop'], [390, 844, 'mobile']]) {
      currentViewport = label;
      await page.setViewportSize({ width, height });
      await page.goto(url);
      await click('#sound-button');
      assert.equal(await page.locator('#sound-button').getAttribute('aria-pressed'), 'true');
      await click('#sound-button');
      await layout(label + '-welcome');
      await shot(label + '-welcome');
      for (const [appearance, expected] of (smoke ? [['bare', '$90.00']] : [['bare', '$90.00'], ['makeup', '$104.00']])) {
        await click('[data-action=start]');
        await doTask(); // Rosa must reach the mirror before choosing her appearance.
        await layout(label + '-choice');
        await click('#appearance-form button[type=submit]');
        await contains('At the mirror.');
        await click('input[value=' + appearance + ']');
        if (appearance === 'bare') await click('#hide-comment');
        await click('#appearance-form button[type=submit]');
        await serveTable();
        await contains('The window table');
        assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1');
        await click('[data-action=next]');
        await serveTable();
        if (appearance === 'bare') {
          await contains('Appearance comment hidden');
          assert.ok(!(await page.locator('main').innerText()).includes('You look tired'));
        }
        await layout(label + '-shift');
        await click('#sources-button');
        await contains('The readings behind the rules.');
        await layout(label + '-sources');
        await click('[data-action=return]');
        await contains('The corner booth');
        await click('[data-action=next]');
        await serveTable();
        await click('[data-action=next]');
        await contains(expected);
        await layout(label + '-baseline');
        if (appearance === 'bare') await shot(label + '-baseline');
        for (const policy of (smoke ? ['support'] : ['guarantee', 'optional', 'support'])) {
          await click('[data-action=manager]');
          assert.equal(await page.evaluate(() => getRestaurantState().role), 'manager');
          await doTask();
          await layout(label + '-policies');
          if (appearance === 'bare' && policy === 'guarantee') await shot(label + '-policies');
          await click('input[value=' + policy + ']');
          await click('#policy-form button[type=submit]');
          assert.equal(await page.evaluate(() => getRestaurantState().role), 'rosa');
          await serveTable();
          await click('[data-action=next]');
          await serveTable();
          await contains('The corner booth');
          if (policy === 'support') await contains('The manager steps in.');
          await click('[data-action=next]');
          await serveTable();
          await click('[data-action=next]');
          await contains('Same choice.');
          await contains(expected);
          if (policy === 'guarantee') {
            await contains('$110.00');
            await contains(appearance === 'bare' ? '$20.00' : '$6.00');
          } else assert.ok(!(await page.locator('.receipt').nth(1).innerText()).includes('$110.00'));
          await layout(label + '-' + appearance + '-' + policy);
          if (appearance === 'bare' && policy === 'guarantee') await shot(label + '-comparison');
          await click('[data-action=debrief]');
          await contains('Additional reading: beyond the assigned Bartky excerpt');
          await contains('Required reading.');
          await contains('You have finished the game.');
          await layout(label + '-debrief');
          if (appearance === 'bare' && policy === 'guarantee') await shot(label + '-debrief');
          paths.push({ viewport: label, appearance, policy, complete: true });
          console.log('Completed: ' + label + ' / ' + appearance + ' / ' + policy);
        }
        await click('#restart-button');
        await contains('Clock in as Rosa');
        await click('[data-action=start]');
        await doTask();
        assert.equal(await page.locator('input[type=radio]:checked').count(), 0);
        assert.equal(await page.locator('#hide-comment').isChecked(), false);
        await click('#restart-button');
      }
    }
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(url);
    await layout('320px-welcome');
    await click('[data-action=start]');
    await doTask();
    await layout('320px-choice');
    await page.setViewportSize({ width: 1365, height: 950 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await layout('200-percent-text-choice');
    await page.goto(url);
    await page.locator('[data-action=start]').focus();
    await page.keyboard.press('Enter');
    await contains('Before the first table.');
    const startX = await page.evaluate(() => getRestaurantState().x);
    await page.locator('canvas').focus();
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(500);
    await page.keyboard.up('ArrowRight');
    assert.ok(await page.evaluate(() => getRestaurantState().x) > startX + 20, 'Keyboard controls move the actual character.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.ok(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, smoke ? 'browser-smoke-report.json' : 'browser-report.json'), JSON.stringify({ result: 'passed', mode: 'offline file in installed headless Chromium', paths, layoutChecks: checks, errors }, null, 2));
    console.log(JSON.stringify({ result: 'passed', completedPaths: paths.length, layoutChecks: checks.length, runtimeErrors: errors.length }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
