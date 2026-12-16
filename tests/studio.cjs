// Requires Playwright and local Chrome. No server or network access needed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 940 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => errors.push(r.url()));
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const frame = () =>
      page.evaluate(
        () =>
          new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
      );
    await frame();
    const evaluate = (fn) => page.evaluate(fn);
    const snapshot = () => evaluate(() => HouseStudio.project.snapshot());
    const click = async (selector) => {
      await page.locator(selector).first().click();
      await frame();
    };
    const result = await evaluate(() => {
      const h = HouseStudio;
      return [
        h.objects.size,
        h.walls.size,
        h.rooms.size,
        h.floors.size,
        h.registry.size,
        h.scene.isScene,
        h.camera.isOrthographicCamera,
        !!h.renderer,
      ];
    });
    assert.deepEqual(result, [4843, 56, 15, 2, 4, true, true, true]);
    const initial = await snapshot();
    // A fifth studio can share the model, register its own data and detach cleanly.
    const lifecycle = await evaluate(() => {
      const h = HouseStudio;
      const panel = document.createElement('section'),
        button = document.createElement('button');
      const calls = [];
      const probe = {
        id: 'probe',
        button,
        panel,
        projectFields: { counter: { initial: 0, validate: Number.isInteger } },
        init(core, signal) {
          if (core.scene !== h.scene || core.objects !== h.objects) throw Error('Different model');
          core.events.on('probe:ping', () => calls.push('ping'), signal);
        },
        activate() {
          calls.push('active');
        },
        deactivate() {
          calls.push('inactive');
        },
        dispose() {
          calls.push('disposed');
        },
      };
      const original = h.project.snapshot();
      try {
        h.manager.mount({
          ...probe,
          init() {
            throw Error('init failed');
          },
        });
      } catch (error) {
        calls.push(error.message);
      }
      if (h.registry.has('probe') || 'counter' in h.project.snapshot()) throw Error('Incomplete rollback');
      h.manager.mount(probe);
      button.click();
      h.events.emit('probe:ping');
      h.edit({ counter: 1 });
      h.manager.unmount('probe');
      h.events.emit('probe:ping');
      h.history.undo();
      calls.push(h.project.read('counter'));
      h.history.redo();
      h.manager.mount(probe);
      calls.push(h.project.read('counter'));
      h.project.load(original);
      calls.push(h.project.read('counter'));
      h.manager.unmount('probe');
      h.manager.activate('lights');
      return calls;
    });
    assert.deepEqual(lifecycle, [
      'init failed',
      'active',
      'ping',
      'inactive',
      'disposed',
      0,
      1,
      0,
      'disposed',
    ]);
    await page.reload();
    await frame();
    await assert.rejects(evaluate(() => HouseStudio.edit({ notes: { unknown: 'test' } })));
    await assert.rejects(
      evaluate(() => HouseStudio.project.load({ ...HouseStudio.project.snapshot(), extra: {} })),
    );
    assert.deepEqual(await snapshot(), initial);
    await page.selectOption('#studioChoice', 'electric');
    await frame();
    assert.equal(await page.locator('#esList button').count(), 36);
    await click('#browseTypes');
    assert.equal(
      await page.locator('#typeRows button').count(),
      await evaluate(() => HouseStudio.catalog.types.size),
    );
    await page.selectOption('#typeCategory', 'load');
    await click('[data-type-id="oven"]');
    assert.match(await page.locator('#typeFacts').innerText(), /E-01-031/);
    const image = () => evaluate(() => document.querySelector('#typePreview').toDataURL());
    const beforePreview = await image();
    await page.locator('#typeAngle').fill('140');
    assert.notEqual(beforePreview, await image());
    await click('#typeEvents button');
    assert.equal(await page.locator('#demoState').innerText(), 'Praca');
    await page.selectOption('#typeCategory', 'light');
    await click('[data-type-id="led"]');
    assert.equal(await page.locator('#typeInstance').inputValue(), 'L-01-093');
    await page.selectOption('#typeInstance', 'L-01-095');
    assert.match(await page.locator('#typeFacts').innerText(), /schody LED/);
    await page.selectOption('#typeCategory', 'protection');
    assert(await page.locator('#typeInstance').isDisabled());
    await page.keyboard.press('Escape');
    assert.deepEqual((await snapshot()).circuits, initial.circuits);
    await click('[data-es-view="plan"]');
    await page.selectOption('#esRoom', 'Kuchnia');
    await click('[data-cat="switch"]');
    assert.equal(await page.locator('#esList button').count(), 1);
    await page.fill('#esNote', 'Studio test');
    await page.locator('#esNote').blur();
    assert.equal((await snapshot()).notes['E-01-009'], 'Studio test');
    await click('#esUndo');
    assert.deepEqual((await snapshot()).notes, {});
    await click('[data-es-mode="preview"]');
    assert(await page.locator('#esNote').evaluate((el) => el.readOnly));
    await click('[data-es-mode="simulation"]');
    await click('[data-circuit="4a"]');
    assert.equal((await snapshot()).circuits['4a'], false);
    await click('[data-circuit="4a"]');
    await click('#esShowWall');
    assert.equal(await evaluate(() => wallScope.id), 22);
    await page.locator('#esAlpha').fill('65');
    assert.equal(await evaluate(() => wallOpacity()), 0.35);
    await click('[data-es-view="iso"]');
    for (const id of ['esFurniture', 'esLighting', 'esDevices', 'esWires']) await click('#' + id);
    assert(
      await evaluate(
        () =>
          !obs.some((o) => ['electrical', 'furniture', 'lightFixture'].includes(o.k)) && brightness() === 0,
      ),
    );
    await page.selectOption('#esFloor', '1');
    assert.equal(await page.locator('#esList button').count(), 13);
    await page.selectOption('#esRoom', 'Pomieszczenie D6');
    assert.equal(await page.locator('#esList button').count(), 0);
    assert(await page.locator('[data-es-view="wall"]').isDisabled());
    await page.setViewportSize({ width: 390, height: 844 });
    await click('#esCatalogToggle');
    assert(await page.locator('#esLeft').isVisible());
    await click('#esDetailsToggle');
    assert(await page.locator('#esRight').isVisible());
    await click('#esReturn');
    await page.setViewportSize({ width: 1440, height: 940 });
    await frame();
    assert.deepEqual(await snapshot(), initial);
    assert.equal(await evaluate(() => wallOpacity()), 1);
    await click('#lightNone');
    assert.equal(Object.values((await snapshot()).circuits).filter(Boolean).length, 17);
    await page.keyboard.press('Control+z');
    assert.deepEqual(await snapshot(), initial);
    await page.keyboard.press('Control+y');
    assert.equal((await snapshot()).circuits['1a'], false);
    await click('#lightAll');
    await click('[data-sky=night]');
    await click('[data-tab=model]');
    await click('#doors');
    assert.equal((await snapshot()).layers.doors, false);
    await evaluate(() => HouseStudio.history.undo());
    assert.equal((await snapshot()).layers.doors, true);
    await click('[data-tab=electric]');
    await click('#electrical0');
    await click('[data-eid]');
    await page.fill('#pointNote', 'Test <tekst> 123');
    await page.locator('#pointNote').blur();
    const saved = await snapshot();
    assert.equal(Object.values(saved.notes)[0], 'Test <tekst> 123');
    await click('#project');
    await click('#undo');
    assert.deepEqual((await snapshot()).notes, {});
    await click('#redo');
    assert.deepEqual(await snapshot(), saved);
    const download = page.waitForEvent('download');
    await click('#exportProject');
    const file = await (await download).path();
    assert.deepEqual(JSON.parse(require('node:fs').readFileSync(file, 'utf8')), saved);
    await click('#undo');
    await page.setInputFiles('#importProject', file);
    await page.waitForFunction(() =>
      document.querySelector('#projectStatus').textContent.includes('Wczytano'),
    );
    assert.deepEqual(await snapshot(), saved);
    assert(await evaluate(() => document.querySelector('#undo').disabled));
    await assert.rejects(
      evaluate(() => HouseStudio.project.load({ ...HouseStudio.project.snapshot(), version: 42 })),
    );
    assert.deepEqual(await snapshot(), saved);
    await page.keyboard.press('Escape');
    await evaluate(() => {
      const h = HouseStudio;
      const old = h.registry.get('electric');
      document.getElementById('electrical0').click();
      h.manager.unmount('electric');
      if (electricalPlan || !h.layers.visible('furniture')) throw Error('Stale electrical view');
      h.manager.mount(old);
      h.manager.activate('electric');
      h.openFloor(0);
    });
    await click('#electrical1');
    await click('#back');
    await click('[data-tab=interior]');
    await click('[data-fid]');
    assert(await evaluate(() => !!selected));
    await click('#back');
    await click('[data-tab=lights]');
    await click('#lights summary');
    await click('#lightPlan0');
    await click('#back');
    await click('#points');
    const hit = await evaluate(() => pointHits[0]);
    const box = await page.locator('#stage').boundingBox();
    const previous = (await snapshot()).circuits[hit.id];
    await page.mouse.click(box.x + hit.x, box.y + hit.y);
    assert.equal((await snapshot()).circuits[hit.id], !previous);
    await page.setViewportSize({ width: 390, height: 844 });
    await click('[data-mode="3"]');
    assert.equal((await snapshot()).floor, 3);
    assert.equal(await evaluate(() => document.querySelector('#webgl').getContext('webgl2').getError()), 0);
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : original.call(this, type, ...args);
      };
    });
    await page.reload();
    await frame();
    assert(await evaluate(() => !document.querySelector('#fallback').hidden && obs.length > 0));
    assert.deepEqual(errors, []);
    console.log(
      'Studio registry, history, layers, project files, selection, plans, mobile, WebGL and Canvas OK',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
