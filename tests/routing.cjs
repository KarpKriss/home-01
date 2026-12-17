const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 940 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(pathToFileURL(process.cwd() + '/index.html').href);
    const click = (id) => p.click('#' + id);
    const select = (id, v) => p.selectOption('#rt' + id, v);
    const fill = (id, v) => p.fill('#rt' + id, String(v));
    const read = () => p.evaluate(() => HouseStudio.project.read('routing'));
    const saved = () => p.evaluate(() => HouseStudio.project.snapshot());
    const point = async (x, y, z) => {
      const [a, b] = await p.evaluate(([x, y, z]) => project(x, y, z, cam()), [x, y, z]);
      const r = await p.locator('#stage').boundingBox();
      await p.mouse.click(r.x + a, r.y + b);
    };
    const xyz = async (x, y, z) => {
      await fill('X', x);
      await fill('Y', y);
      await fill('Z', z);
      await click('rtSet');
    };
    const params = async (circuit) => {
      await select('Type', 'cable');
      await fill('Circuit', circuit);
      await fill('Size', 1.23);
      await fill('Reserve', 0.57);
    };
    const measures = () =>
      p.evaluate(() => {
        const api = house.routing,
          n = house.project.read('routing'),
          ports = api.endpoints(house.project.read('placements'));
        return n.cables.map((c) => api.geometry(c, n, ports));
      });
    const initial = await saved();
    await p.selectOption('#studioChoice', 'electric');
    await p.click('[data-es-view="wall"]');
    assert.ok(await p.isDisabled('#rtNew'));
    await click('browseTypes');
    await p.click('[data-type-id="cable"]');
    assert.ok(await p.isDisabled('#rtFromLibrary'));
    assert.ok(await p.isHidden('#mountFromType'));
    await p.keyboard.press('Escape');
    assert.equal(
      await p
        .locator(
          '#mountType option[value=wire],#mountType option[value=cable],#rtSurface option[value=floor]',
        )
        .count(),
      0,
    );
    await click('rtNewPath');
    await point(-0.985, 1, 3.06184);
    await point(-0.985, 0.3, 3.365);
    await click('rtSave');
    const [channel] = (await read()).corridors;
    assert.ok(channel.route.every((p) => p.surfaceId === 'obj-00060/x1'));
    for (const i of [1, 2]) {
      await click('rtNew');
      await params('TEST' + i);
      assert.ok(await p.isHidden('#rtValues'));
      await point(-1.01, 1.63, 3.2);
      assert.equal(await p.locator('#rtNodes option').count(), 1);
      const a = [-0.985, 1, 3.06184],
        b = [-0.985, 0.3, 3.365];
      await point(...(i === 1 ? a : b));
      await point(...(i === 1 ? b : a));
      assert.ok(await p.isDisabled('#rtSave'));
      const before = await read();
      if (i === 1) {
        await select('Via', channel.id);
        await click('rtAppend');
      } else {
        await click('rtPropose');
        assert.ok(await p.isDisabled('#rtSave'));
        await click('rtReject');
        assert.deepEqual(await read(), before);
        await click('rtPropose');
        await click('rtAccept');
      }
      assert.deepEqual(await read(), before);
      await click('rtSave');
      const cable = (await read()).cables.at(-1);
      assert.deepEqual(cable.route, [{ corridorId: channel.id, reverse: i === 2 }]);
      assert.equal(cable.cores, 3);
      assert.equal(cable.sectionMm2, 1.23);
    }
    const before = await measures();
    for (const g of before) {
      assert.ok(Math.abs(g.length - 1.00316) < 1e-8);
      assert.equal(g.total, g.length + 0.57);
    }
    await select('List', channel.id);
    await click('rtDelete');
    assert.equal((await read()).corridors.length, 1);
    await select('Style', 'direct');
    await click('rtSave');
    for (const g of await measures()) assert.ok(Math.abs(g.length - Math.hypot(0.30316, 0.7)) < 1e-8);
    await click('esUndo');
    assert.deepEqual(await measures(), before);
    await click('esRedo');
    await click('rtNewPath');
    await xyz(0, 0, 0);
    assert.equal(await p.locator('#rtNodes option').count(), 1);
    await xyz(-1010, 1000, 3200);
    await xyz(-1010, 1000, 1800);
    assert.ok(await p.isDisabled('#rtSave'));
    assert.match(await p.textContent('#rtSummary'), /poza/);
    await click('rtClose');
    await p.click('[data-es-view="plan"]');
    await click('rtNewPath');
    await select('Surface', 'ceiling');
    await xyz(-2600, 2680, 0);
    await xyz(-2500, 2680, 0);
    await click('rtSave');
    const roof = (await read()).corridors.at(-1);
    assert.ok(roof.route.every((p) => p.surfaceId.endsWith('/ceiling')));
    await select('List', roof.id);
    await p.selectOption('#esFloor', '1');
    await xyz(-2500, 2550, 0);
    assert.ok(await p.isDisabled('#rtSave'));
    await click('rtClose');
    const file = await saved();
    // Two connected parts, both on the same mounting face. No shortcut between disconnected parts.
    const chain = await p.evaluate(() => {
      const n = house.project.read('routing');
      const [a, b] = n.corridors[0].route,
        mid = { ...a, y: 1.75 };
      const make = (route) => ({ ...n.corridors[0], id: 'route-' + crypto.randomUUID(), route });
      const first = make([a, mid]),
        second = make([mid, b]);
      const cable = {
        ...n.cables[0],
        route: [first, second].map((c) => ({ corridorId: c.id, reverse: false })),
      };
      const network = { version: 1, corridors: [first, second], cables: [cable] };
      const valid = () => house.routing.valid(network, []);
      const joined = valid();
      second.route[0] = { ...mid, y: 1.76 };
      const broken = valid();
      const long = make([{ ...a, y: 1.5 }, a, b, { ...b, y: 0.1 }]);
      const partial = house.routing.geometry(
        { ...cable, route: [{ corridorId: long.id, reverse: false }] },
        { corridors: [long] },
        house.routing.endpoints([]),
      );
      return [joined, broken, partial.length, Math.hypot(a.z - b.z, a.y - b.y)];
    });
    assert.deepEqual(chain.slice(0, 2), [true, false]);
    assert.ok(Math.abs(chain[2] - chain[3]) < 1e-8);
    assert.deepEqual(file.circuits, initial.circuits);
    await p.evaluate((s) => {
      delete s.routing;
      house.project.load(s);
    }, file);
    assert.equal((await read()).cables.length, 0);
    await p.evaluate((s) => house.project.load(s), file);
    assert.deepEqual(await read(), file.routing);
    for (const change of [
      { from: 'missing' },
      { route: [] },
      { route: [channel.route[0]] },
      { route: [{ corridorId: channel.id, reverse: false }, channel.route[0]] },
      { route: [{ corridorId: roof.id, reverse: false }] },
      {
        route: [
          { corridorId: channel.id, reverse: false },
          { corridorId: roof.id, reverse: false },
        ],
      },
      { sectionMm2: -1 },
      { cores: 1.5 },
      { reserveM: -3 },
      { route: [{ corridorId: 'missing', reverse: false }] },
      { route: [{ x: 0, z: 0, y: 1, floor: 3 }] },
    ]) {
      await assert.rejects(
        p.evaluate((change) => {
          const file = house.project.snapshot();
          Object.assign(file.routing.cables[0], change);
          house.project.load(file);
        }, change),
      );
    }
    assert.deepEqual(await read(), file.routing);
    const floor = await p.evaluate(() => {
      const s = [...house.mounts.surfaces.values()].find((s) => s.kind === 'floor');
      return { x: s.o.x, y: 0, z: s.o.z, surfaceId: s.id, floor: s.o.l };
    });
    for (const bad of [floor, { ...channel.route[0], surfaceId: null }, { ...channel.route[0], x: 0 }]) {
      await assert.rejects(
        p.evaluate((bad) => {
          const file = house.project.snapshot();
          file.routing.corridors[1].route[0] = bad;
          house.project.load(file);
        }, bad),
      );
    }
    await assert.rejects(
      p.evaluate(
        (f) =>
          house.edit({
            placements: [
              {
                ...f,
                id: 'mount-' + crypto.randomUUID(),
                modules: ['wire'],
                angle: 0,
                roomId: house.floors.get(f.floor).rooms[0].id,
              },
            ],
          }),
        floor,
      ),
    );
    assert.deepEqual(await read(), file.routing);
    await click('browseTypes');
    await p.click('[data-type-id="wire"]');
    await click('rtFromLibrary');
    assert.equal(await p.inputValue('#rtType'), 'wire');
    await click('rtClose');
    const cable = file.routing.cables[0];
    assert.equal(cable.status, 'unverified');
    assert.ok(cable.source);
    assert.deepEqual(file.installation.circuits, []);
    await click('igOpen');
    await p.fill('#igName', 'Test fizycznej żyły');
    await click('igCreate');
    for (const port of [cable.from, cable.to]) {
      await p.fill('#igFilter', port);
      await click('igAssign');
    }
    const circuit = (await saved()).installation.circuits[0];
    await p.click('[data-ig="Links"]');
    await p.selectOption('#igA', JSON.stringify([circuit.members[0], 'A']));
    await p.selectOption('#igB', JSON.stringify([circuit.members[1], 'A']));
    await p.selectOption('#igCable', cable.id);
    await p.fill('#igCore', '2');
    await click('igConnect');
    const [edge] = (await saved()).installation.circuits[0].edges;
    assert.equal(edge.cableId, cable.id);
    assert.equal(edge.core, 2);
    await click('igShow');
    await select('List', cable.id);
    await click('rtDelete');
    assert.match(await p.textContent('#rtSummary'), /przypisane/);
    await fill('Cores', 1);
    await click('rtSave');
    assert.deepEqual(await read(), file.routing);
    await click('rtClose');
    await p.setViewportSize({ width: 390, height: 844 });
    await click('esCatalogToggle');
    await click('rtNew');
    assert.ok(await p.isVisible('#rtType'));
    await click('rtClose');
    assert.deepEqual(errors, []);
    console.log(
      'Cable routing: wall and ceiling only, gaps, no free cables, lengths, reserve, shared corridors, proposals, history, file validation, mobile OK',
    );
  } finally {
    await browser.close();
  }
})();
