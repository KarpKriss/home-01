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
    const click = (id) => p.click('#ig' + id);
    const choose = (id, v) => p.selectOption('#ig' + id, v);
    const fill = (id, v) => p.fill('#ig' + id, String(v));
    const saved = () => p.evaluate(() => HouseStudio.project.snapshot());
    const state = async () => (await saved()).installation;
    const initial = await saved();
    await p.selectOption('#studioChoice', 'electric');
    await click('Open');
    await fill('Rows', 3);
    await fill('Slots', 10);
    await click('Resize');
    assert.equal(await p.locator('.igRail button').count(), 30);
    await fill('Name', 'Test A');
    await click('Create');
    await choose('Type', 'mcb');
    await fill('Device', 'Q1');
    await fill('Width', 2);
    await p.click('[data-slot="2/2"]');
    await click('Install');
    const first = (await state()).circuits[0];
    const d = first.devices[0];
    assert.equal(d.status, 'unverified');
    assert.equal(d.rating, '');
    assert.equal(d.row, 2);
    await p.click('[data-slot="2/2"]');
    await p.click('[data-slot="1/1"]');
    await fill('Source', 'Próba interfejsu');
    await fill('Rating', 'TEST');
    await choose('Status', 'demo');
    await click('Install');
    assert.equal((await state()).circuits[0].devices[0].row, 1);
    await click('Undo');
    assert.equal((await state()).circuits[0].devices[0].row, 2);
    await click('Redo');
    await fill('Filter', 'E-01-002');
    await click('Assign');
    await fill('Branch', 'J1');
    await click('AddBranch');
    const c = (await state()).circuits[0],
      member = c.members[0],
      source = 'source-' + c.id;
    await p.click('[data-ig="Links"]');
    const link = async (a, b, kind = 'core') => {
      await choose('A', JSON.stringify(a));
      await choose('B', JSON.stringify(b));
      await choose('Kind', kind);
      await click('Connect');
    };
    await link([source, 'L1'], [d.id, 'A']);
    await link([d.id, 'B'], [member, 'A']);
    assert.match(await p.textContent('#igSummary'), /2 bez drogi/);
    await link([d.id, 'A'], [d.id, 'B'], 'internal');
    assert.match(await p.textContent('#igSummary'), /1 bez drogi/);
    await p.click('[data-ig="Diagram"]');
    assert.equal(await p.locator('#igSvg path').count(), 3);
    assert.equal(await p.locator('#igSvg path[stroke-dasharray="5 4"]').count(), 1);
    await click('Show');
    assert.equal(await p.inputValue('#igHighlight'), c.id);
    assert.equal(await p.inputValue('#esFloor'), '0');
    await click('Open');
    await fill('Name', 'Test B');
    await choose('Phase', 'L3');
    await click('Create');
    assert.equal(await p.locator('#igSvg path').count(), 0);
    assert.equal(await p.locator('#igMember option[value="' + member + '"]').count(), 0);
    const file = await saved();
    assert.deepEqual(file.circuits, initial.circuits);
    await p.keyboard.press('Escape');
    await p.evaluate((file) => {
      delete file.installation;
      HouseStudio.project.load(file);
    }, file);
    assert.equal((await state()).circuits.length, 0);
    await p.evaluate((file) => HouseStudio.project.load(file), file);
    assert.deepEqual(await state(), file.installation);
    await assert.rejects(
      p.evaluate((file) => {
        file.installation.circuits[1].edges.push(file.installation.circuits[0].edges.shift());
        HouseStudio.project.load(file);
      }, file),
    );
    assert.deepEqual(await state(), file.installation);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click('#esCatalogToggle');
    await click('Open');
    assert.ok(await p.isVisible('#igDialog'));
    assert.ok(
      await p.evaluate(() => {
        const d = document.querySelector('#igDialog');
        return d.scrollWidth <= d.clientWidth + 1;
      }),
    );
    assert.deepEqual(errors, []);
    console.log('Board, DIN, connections, diagnostics, diagram, highlight, history, import and mobile OK');
  } finally {
    await browser.close();
  }
})();
