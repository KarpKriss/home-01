const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const scripts = ['assets/model.js', 'assets/types.v1.js', 'assets/instances.v1.js', 'src/core/catalog.js'];
const { data, definitions, placements, create } = vm.compileFunction(
  scripts.map((path) => fs.readFileSync(path, 'utf8')).join('\n') +
    '\nreturn {data:DATA,definitions:COMPONENT_TYPES,placements:COMPONENT_INSTANCES,create:createComponentCatalog}',
)();
const objects = new Map(data.objects.map((o) => [o.uid, o]));
const catalog = create(definitions, placements, objects);
for (const category of ['socket', 'switch', 'light', 'cable', 'protection', 'load', 'accessory']) {
  assert.ok(
    [...catalog.types.values()].some((t) => t.category === category),
    category,
  );
}
for (const point of data.electrical.points) {
  const placed = catalog.byPoint.get(point.id);
  assert.deepEqual(
    placed.map((x) => x.typeId),
    ['frame', ...point.modules.map((m) => m.type)],
  );
  for (const instance of placed) {
    assert.equal(instance.floor, point.l);
    for (const id of instance.objectIds) assert.equal(objects.get(id).eid, point.id);
  }
}
for (const p of data.lighting.points) {
  const x = catalog.instances.get(p.id);
  assert.equal(catalog.types.get(x.typeId).category, 'light');
  assert.equal(x.floor, p.l);
  assert.ok(
    x.objectIds.some((id) => objects.get(id).lightEmitter),
    p.id,
  );
  for (const key of x.objectIds) assert.equal(objects.get(key).lightGroup, p.group);
}
for (const part of data.objects.filter((o) => o.eid || o.lightGroup || o.stairLED || o.partKind === 'led')) {
  assert.equal(catalog.byObject.get(part.uid)?.length, 1, part.uid);
}
const loads = [...catalog.instances.values()].filter((x) => catalog.types.get(x.typeId).category === 'load');
assert.equal(loads.length, 8);
for (const appliance of loads)
  assert.equal(catalog.instances.get(appliance.feedId).typeId, 'feed_' + appliance.typeId);
for (const t of catalog.types.values()) {
  for (const rule of t.transitions)
    assert.equal(catalog.transition(t.id, rule.before, rule.event), rule.after);
}
const extra = { ...definitions.types[0], id: 'sample_extension', name: 'Przykład testowy' };
const extend = (t) => create({ ...definitions, types: [...definitions.types, t] }, placements, objects);
assert.equal(extend(extra).types.get(extra.id).name, extra.name);
assert.throws(() => extend(definitions.types[0]));
assert.throws(() => extend({ ...extra, terminals: ['A', 'A'] }));
assert.throws(() => extend({ ...extra, transitions: [{ before: '?', event: 'a', after: '?' }] }));
assert.throws(() => create({ ...definitions, version: 2 }, placements, objects));
assert.throws(() => create(definitions, placements, new Map()));
console.log(
  catalog.types.size,
  'types,',
  catalog.instances.size,
  'instances,',
  catalog.byObject.size,
  'original parts,',
  loads.length,
  'appliances OK',
);
