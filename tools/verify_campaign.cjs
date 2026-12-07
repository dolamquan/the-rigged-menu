const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright-core')); }
catch {
  const cache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache/_npx');
  const candidates = [process.env.PLAYWRIGHT_CORE_PATH, ...(fs.existsSync(cache) ? fs.readdirSync(cache).map(name => path.join(cache, name, 'node_modules/playwright-core')) : [])].filter(Boolean);
  const installed = candidates.find(candidate => fs.existsSync(path.join(candidate, 'package.json')));
  if (!installed) throw new Error('Development checks need an installed playwright-core runtime; playing does not.');
  ({ chromium } = require(installed));
}
const root = path.resolve(__dirname, '..'), out = path.join(root, '.verification');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const cache = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const installs = fs.existsSync(cache) ? fs.readdirSync(cache).filter(name => name.startsWith('chromium_headless_shell-')).reverse() : [];
  const candidates = [process.env.RIGGED_MENU_BROWSER, ...installs.map(name => path.join(cache, name, 'chrome-headless-shell-win64/chrome-headless-shell.exe'))].filter(Boolean);
  const browser = await chromium.launch({ executablePath: candidates.find(candidate => fs.existsSync(candidate)) || chromium.executablePath(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], checks = [], paths = [];
  const uiOnly = process.argv.includes('--capture-only');
  const fixOnly = process.argv.includes('--review-fix');
  const diagnostics = [];
  try {
    for (const [width, height, label] of [[1365, 950, 'desktop'], [390, 844, 'mobile']]) {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      // Virtual-clock walking still runs every update. Suppress redundant GPU work
      // only during those advances; screenshots and portraits use the real renderer.
      await page.addInitScript(() => {
        let three;
        Object.defineProperty(window, 'THREE', {
          configurable: true, get: () => three,
          set(value) {
            three = value; let renderer;
            Object.defineProperty(value, 'WebGLRenderer', {
              configurable: true, get: () => renderer,
              set(Base) {
                renderer = class extends Base {
                  constructor(...args) {
                    super(...args); const draw = this.render;
                    this.render = (scene, camera) => {
                      if (!window.__advancingClock || this.getRenderTarget()) return draw.call(this, scene, camera);
                    };
                  }
                };
              }
            });
          }
        });
      });
      await page.clock.install();
      page.on('pageerror', error => { errors.push(error.message); console.error('Browser runtime:', error.message); });
      page.on('console', message => { if (message.text().includes('could not initialize')) console.error(message.text()); });
      await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
      await page.clock.runFor(40);
      try { await page.waitForFunction(() => window.getRestaurantState?.().draws > 0); }
      catch (error) { console.error(await page.evaluate(() => ({ state: window.getRestaurantState?.(), three: typeof THREE, errors: document.getElementById('camera-fallback')?.hidden }))); throw error; }
      await page.evaluate(() => { window.__advancingClock = true; });
      assert.equal(await page.evaluate(() => getRestaurantState().is3D), true, 'The game must initialize a genuine 3D renderer.');
      assert.equal(await page.evaluate(() => getRestaurantState().perspective), 'rosa');
      const state = async () => {
        const snapshot = await page.evaluate(() => getRestaurantState());
        assert.equal(snapshot.perspective, 'rosa', 'Every chapter must remain in Rosa’s view.');
        assert.equal(snapshot.is3D, true);
        assert.equal(snapshot.eyeHeight, 1.64);
        return snapshot;
      };
      const advance = async duration => {
        await page.evaluate(() => { window.__advancingClock = true; });
        try { await page.clock.runFor(duration); }
        finally { await page.evaluate(() => { window.__advancingClock = true; }); }
      };
      const action = async (name, value) => {
        const selector = `[data-action="${name}"]${value === undefined ? '' : `[data-value="${value}"]`}`;
        await page.locator(selector).filter({ visible: true }).first().click();
      };
      const layout = async name => {
        const result = await page.evaluate(() => ({
          viewport: innerWidth, pageWidth: document.documentElement.scrollWidth,
          overflow: [...document.querySelectorAll('main *, #notebook[open] *')].filter(el => {
            if (!el.getClientRects().length) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > innerWidth + 2 || r.left < -2);
          }).map(el => el.tagName + '.' + el.className).slice(0, 8)
        }));
        assert.ok(result.pageWidth <= width + 2, name + ': page overflow');
        assert.deepEqual(result.overflow, [], name + ': overflowing content');
        checks.push({ name, ...result });
      };
      const shot = async name => {
        await page.evaluate(() => { window.__advancingClock = false; });
        await page.clock.runFor(40);
        await layout(name);
        await page.screenshot({ path: path.join(out, 'campaign-' + label + '-' + name + '.png'), fullPage: true, animations: 'disabled' });
        await page.evaluate(() => { window.__advancingClock = true; });
      };
      const visit = async id => {
        const before = await state();
        await page.locator('.mission-tray summary').click();
        await page.locator(`[data-go="${id}"]`).click();
        await advance(4200);
        let after = await state();
        if (!after.dialog) { await advance(4200); after = await state(); }
        assert.ok(after.dialog, `Walking to ${id} must open its encounter; ${JSON.stringify(after)}`);
        const locations = { maya: [310, 417], mirror: [458, 184], board: [855, 188], kitchen: [350, 190], window: [307, 342], booth: [610, 320], regular: [610, 466], rosa: [492, 496], roster: [615, 184], phone: [550, 184], bench: [145, 467] };
        const currentGoal = await page.evaluate(id => window.RestaurantSpace?.goals[id] || null, id);
        const [x, y] = currentGoal ? [currentGoal.x, currentGoal.y] : locations[id];
        assert.ok(Math.hypot(after.x - x, after.y - y) <= 55, 'The character must be at the interaction point.');
        if (Math.hypot(before.x - x, before.y - y) > 55) assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 2, 'A distant interaction requires movement.');
        return after;
      };
      const close = () => action('continue');
      const serve = async (id, response) => {
        await visit('kitchen'); await action('dish', id);
        assert.equal((await state()).trayId, id);
        await visit(id);
        assert.equal((await state()).dialog, 'encounter');
        await action('response', response);
        assert.equal((await state()).trayId, null);
        await advance(3200); // Allow the scheduled manager to visibly reach the table.
      };
      const finish = async () => {
        await action('finish-table');
        if ((await state()).dialog === 'break') {
          await action('break', 'together'); await visit('maya'); await close();
        }
      };
      await shot('title');
      if (uiOnly) { await context.close(); continue; }
      if (fixOnly) {
        await action('start'); await visit('mirror');
        await action('appearance', label === 'desktop' ? 'no' : 'yes'); await action('motive', 'pleasure'); await close();
        await visit('kitchen'); await action('dish', 'window'); await shot('carrying-tray');
        if (label === 'mobile') {
          const rects = await page.evaluate(() => {
            const speech = document.getElementById('world-speech').getBoundingClientRect();
            const pad = document.getElementById('touch-controls').getBoundingClientRect();
            return { speechBottom: speech.bottom, padTop: pad.top, visible: !document.getElementById('world-speech').hidden };
          });
          assert.ok(rects.visible && rects.speechBottom <= rects.padTop - 8, 'Visible pickup speech must clear the whole touch pad.');
          const before = await state(), move = await page.locator('[data-move=s]').boundingBox();
          await page.mouse.move(move.x + move.width / 2, move.y + move.height / 2);
          await page.mouse.down(); await advance(350); await page.mouse.up();
          assert.ok(Math.hypot((await state()).x - before.x, (await state()).y - before.y) > 10, 'The movement button must work while speech is visible.');
          assert.equal(await page.locator('#world-speech').isVisible(), true);
        }
        await page.locator('#pause-button').click(); await action('reset'); await action('demo'); await action('leave-plan');
        await visit('rosa'); await shot('staff-meeting');
        // Hide only the dialogue for a diagnostic view, preserving its layout.
        await page.locator('#game-ui').evaluate(el => { el.style.visibility = 'hidden'; });
        await shot('staff-meeting-view');
        diagnostics.push({ viewport: label, state: await state() });
        await page.locator('#game-ui').evaluate(el => { el.style.visibility = ''; });
        await context.close(); continue;
      }
      await action('start');
      await visit('maya'); await shot('coworker'); await action('maya', 'record'); await close();
      await visit('board'); await close();
      await visit('mirror'); await shot('appearance');
      await action('appearance', label === 'desktop' ? 'no' : 'yes'); await action('motive', 'pleasure'); await close();
      await shot('floor');
      // Real movement, wrong-order correction, and pause/resume while carrying a tray.
      await visit('kitchen'); await action('dish', 'window'); await shot('carrying-tray'); await visit('booth');
      assert.equal((await state()).dialog, 'wrong-order'); await close();
      const trayBefore = (await state()).trayId;
      await page.locator('#notebook-button').click(); await shot('notes'); await page.locator('#close-notebook').click();
      assert.equal((await state()).trayId, trayBefore);
      await visit('kitchen'); await action('return-tray');
      const route = ['regular', 'window', 'booth'];
      for (const id of route) {
        await serve(id, id === 'regular' ? 'collective' : 'backup');
        if (id === 'window') await shot('encounter');
        await finish();
      }
      assert.equal((await state()).stage, 'receipt'); await shot('first-ledger');
      const first = (await state()).campaign.first;
      await action('manager'); await close();
      assert.equal((await state()).role, 'manager');
      await visit('rosa'); await shot('staff-meeting'); await action('hear', label === 'desktop' ? 'listen' : 'dismiss'); await close();
      await visit('board'); await action('read-rule'); await close();
      await visit('roster'); await action('staffing', 'yes'); await close();
      await visit('board');
      const setPlan = async (key, value) => {
        if (key === 'support') await page.locator(`[data-plan="support"][value="${value}"]`).check();
        else await page.locator(`[data-plan="${key}"]`).setChecked(value);
      };
      await setPlan('optional', true); await setPlan('guarantee', true); await setPlan('support', 'funded'); await setPlan('breaks', true);
      assert.equal(await page.locator('[data-action=publish]').isDisabled(), true, 'An over-budget plan cannot be published.');
      await shot('budget-constraint');
      await action('owner'); await advance(4200);
      if ((await state()).dialog !== 'funding') await advance(4200);
      assert.equal((await state()).dialog, 'funding'); await action('funding', 'reallocate'); await close(); await visit('board');
      assert.equal(await page.locator('[data-action=publish]').isEnabled(), true);
      await shot('funded-plan');
      await action('publish'); await close();
      assert.equal((await state()).role, 'rosa');
      for (const id of route) {
        await serve(id, id === 'regular' ? 'collective' : 'backup');
        if (id === 'window') await shot('replay-support');
        await finish();
      }
      assert.equal((await state()).stage, 'reflection'); await visit('mirror'); await action('reflect', 'conditions');
      const end = (await state()).campaign;
      assert.equal(end.chapter, 'ending'); assert.deepEqual(end.first, first); assert.deepEqual(end.replay.route, route);
      assert.deepEqual(end.replay.responses, first.responses); assert.equal(end.replay.breakChoice, first.breakChoice);
      await shot('ending');
      const result = await page.evaluate(() => MenuCampaign.result(getRestaurantState().campaign));
      assert.equal(result.takeHome, 11000); assert.equal(result.managerHandled, 2); assert.equal(result.rosaBreak, 5); assert.equal(result.mayaBreak, 5);
      assert.equal(result.concernsHeard, label === 'desktop');
      await action('notes'); await page.locator('[data-reading=sources]').click(); await shot('sources'); await page.locator('#close-notebook').click();
      await action('home'); await action('resume'); assert.equal((await state()).chapter, 'ending');
      await action('replan');
      await setPlan('support', 'promise'); await setPlan('coverage', false); await shot('promise-plan');
      // Reload a checkpoint with the draft plan still intact.
      await page.reload(); await action('resume');
      assert.equal((await state()).campaign.plan.support, 'promise');
      await page.locator('#pause-button').click(); await action('reset'); assert.equal((await state()).chapter, 'title');
      await action('demo'); assert.equal((await state()).campaign.demo, true); assert.equal((await state()).stage, 'planning');
      paths.push({ viewport: label, originalAppearance: label === 'mobile', combinedPlan: true, completed: true, sameDecisions: true, voiceRecognized: result.concernsHeard });
      console.log('Completed full branching campaign: ' + label);
      if (label === 'desktop') {
        await page.locator('#pause-button').click(); await action('reset'); await action('start');
        const x = (await state()).x; await page.locator('canvas#restaurant').focus(); await page.keyboard.down('d'); await advance(500); await page.keyboard.up('d');
        assert.ok((await state()).x > x + 20, 'Keyboard input must move the character.');
        const yaw = (await state()).yaw;
        await page.keyboard.down('ArrowRight'); await advance(500); await page.keyboard.up('ArrowRight');
        assert.ok(Math.abs((await state()).yaw - yaw) > .3, 'Arrow keys turn the first-person camera.');
        const beforeLook = await state();
        const box = await page.locator('canvas#restaurant').boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down({ button: 'right' });
        await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2 + 45, { steps: 4 });
        await page.mouse.up({ button: 'right' });
        assert.ok(Math.abs((await state()).yaw - beforeLook.yaw) > .2, 'Right-drag must look horizontally.');
        assert.ok(Math.abs((await state()).pitch - beforeLook.pitch) > .08, 'Right-drag must look vertically.');
        await page.keyboard.down('PageUp'); await advance(250); await page.keyboard.up('PageUp');
        assert.ok((await state()).pitch > beforeLook.pitch, 'Keyboard vertical looking is available.');
        await page.keyboard.down('w'); await advance(15000); await page.keyboard.up('w');
        const atWall = await state();
        assert.ok(await page.evaluate(s => RestaurantSpace.free(s.x, s.y), atWall), 'Walking cannot enter solid furniture or leave the room.');
        await page.locator('#pause-button').click(); await action('reset'); await action('start');
        await shot('first-person-room');
      } else {
        await page.locator('#pause-button').click(); await action('reset'); await action('start');
        const beforeTouch = await state();
        const box = await page.locator('canvas#restaurant').boundingBox();
        const cdp = await context.newCDPSession(page);
        const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x - 90, y: point.y + 40 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        assert.ok(Math.abs((await state()).yaw - beforeTouch.yaw) > .15, 'Touch drag must rotate the camera.');
        const move = await page.locator('[data-move=d]').boundingBox();
        await page.mouse.move(move.x + move.width / 2, move.y + move.height / 2);
        await page.mouse.down(); await advance(500); await page.mouse.up();
        assert.ok(Math.hypot((await state()).x - beforeTouch.x, (await state()).y - beforeTouch.y) > 20, 'Holding a touch movement button must walk.');
        await shot('first-person-room');
      }
      await context.close();
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, uiOnly ? 'campaign-capture-report.json' : fixOnly ? 'first-person-fix-report.json' : 'campaign-browser-report.json'), JSON.stringify({ result: 'passed', paths, layoutChecks: checks, errors, ...(fixOnly ? { diagnostics } : {}) }, null, 2));
    console.log(JSON.stringify({ result: 'passed', completeCampaigns: paths.length, layoutChecks: checks.length, runtimeErrors: errors.length }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
