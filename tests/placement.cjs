const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 940 } });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(pathToFileURL(process.cwd() + '/index.html').href);
    const click = (id) => p.click('#' + id);
    const read = () => p.evaluate(() => HouseStudio.project.read('placements'));
    const move = async (x, y, z) => {
      const [a, b] = await p.evaluate(([x, y, z]) => project(x, y, z, cam()), [x, y, z]),
        r = await p.locator('#stage').boundingBox();
      await p.mouse.move(a + r.x, b + r.y);
    };
    async function place(...args) {
      await move(...args);
      await p.mouse.down();
      await p.mouse.up();
    }
    await p.selectOption('#studioChoice', 'electric');
    await p.click('[data-es-view="wall"]');
    await click('mountNew');
    await move(-1.01, 1.203, 3.21);
    assert.equal((await read()).length, 0);
    assert.match(await p.textContent('#mountInfo'), /Drzwi \d+ mm/);
    await place(-1.01, 1.203, 3.21);
    const [first] = await read();
    assert.equal(first.surfaceId, 'obj-00060/x1');
    assert.equal(first.roomId, 'room-0-01');
    assert.equal(first.y, 1.2);
    await p.mouse.down();
    await move(-1.01, 1.67, 3.2);
    await p.mouse.up();
    assert.equal((await read())[0].y, 1.67);
    await p.fill('#mountY', '1212.75');
    await p.fill('#mountAngle', '33.5');
    await p.selectOption('#mountAdd', 'switch');
    await click('mountSave');
    const [frame] = await read();
    assert.equal(frame.y, 1.21275);
    assert.equal(frame.angle, 33.5);
    assert.deepEqual(frame.modules, ['socket', 'switch']);
    await click('mountCopy');
    await place(-1.01, 1.56, 3.1);
    const [, copy] = await read();
    assert.notEqual(copy.id, first.id);
    await click('mountMove');
    await place(-1.01, 1, 3.06184);
    assert.equal((await read())[1].z, 3.06184);
    await p.selectOption('#mountAdd', first.id);
    await click('mountSave');
    assert.equal((await read())[0].modules.length, 4);
    await click('esUndo');
    assert.equal((await read()).length, 2);
    await click('esRedo');
    assert.equal((await read()).length, 1);
    await click('mountDelete');
    assert.deepEqual(await read(), []);
    await click('esUndo');
    await p.click('[data-es-view="plan"]');
    await click('mountNew');
    await p.selectOption('#mountKind', 'floor');
    await place(-2.87, 0, -2.62);
    assert.equal((await read())[1].y, 0);
    assert.match(await p.textContent('#mountInfo'), /kolizja/);
    await click('mountClose');
    await click('mountNew');
    await p.selectOption('#mountKind', 'ceiling');
    await place(-2.87, 2.68, -2.62);
    assert.equal((await read())[2].y, 2.68);
    await p.selectOption('#esFloor', '1');
    await click('browseTypes');
    await p.click('[data-type-id="spot"]');
    await click('mountFromType');
    await place(-2.6, 2, 3);
    const slope = (await read())[3];
    assert.equal(slope.floor, 1);
    assert.equal(slope.surfaceId, 'obj-01302/ceiling');
    assert.ok(slope.y > 1.5 && slope.y < 2.55);
    const saved = await p.evaluate(() => JSON.parse(JSON.stringify(HouseStudio.project.snapshot())));
    await p.evaluate((s) => {
      delete s.placements;
      HouseStudio.project.load(s);
    }, saved);
    assert.deepEqual(await read(), []);
    await p.evaluate((s) => HouseStudio.project.load(s), saved);
    assert.deepEqual(await read(), saved.placements);
    for (const patch of [
      { roomId: 'room-1-1.1' },
      { surfaceId: 'missing' },
      { modules: ['bad'] },
      { y: 8 },
      { id: slope.id },
    ]) {
      await assert.rejects(
        p.evaluate((patch) => {
          const s = HouseStudio.project.snapshot();
          Object.assign(s.placements[0], patch);
          HouseStudio.project.load(s);
        }, patch),
      );
    }
    assert.deepEqual(await read(), saved.placements);
    await p.click('[data-es-mode="preview"]');
    assert.equal(await p.isVisible('#mountNew'), false);
    await p.click('[data-es-mode="edit"]');
    await p.click('[data-es-view="iso"]');
    await click('mountNew');
    await p.selectOption('#mountKind', 'floor');
    await p.fill('#mountStep', '0');
    await p.uncheck('#mountSnap');
    await place(-2.12345, 0, -1.87654);
    const iso = (await read()).at(-1);
    assert.ok(Math.abs(iso.x + 2.12345) < 0.001);
    assert.ok(Math.abs(iso.z + 1.87654) < 0.001);
    assert.deepEqual(errors, []);
    console.log(
      'Placement, wall distances, snapping, frames, history, collisions, floor, ceiling, slope and JSON OK',
    );
  } finally {
    await browser.close();
  }
})();
