const test = require('node:test');
const assert = require('node:assert/strict');
const create = require('../src/studios/graph.js');
const types = new Map([
  ['load', { name: 'Odbiornik', category: 'load', terminals: ['A', 'B', 'PE'] }],
  ['breaker', { name: 'Aparat', category: 'protection', terminals: ['A', 'B'] }],
]);
const api = create({ catalog: { instances: new Map(), types } });
const placements = ['one', 'two', 'three'].map((id) => ({ id, modules: ['load'] }));
const pin = api.pin;
const load = (id, phase = 'L1') => ({ id, phase, name: id, members: [], devices: [], edges: [] });
const board = (...circuits) => ({ ...api.initial, circuits });
const edge = (id, a, b, role = 'L1', kind = 'core') => ({ id, a, b, role, kind });
const breaker = {
  id: 'Q',
  name: 'Q',
  kind: 'protection',
  typeId: 'breaker',
  row: 1,
  slot: 1,
  width: 2,
  rating: '',
  source: 'test',
  status: 'unverified',
};
const setup = () => {
  const c = load('test');
  c.members = ['one'];
  c.devices = [breaker];
  c.edges = [
    edge('input', pin('source-test', 'L1'), pin('Q', 'A')),
    edge('output', pin('Q', 'B'), pin('one', 'A')),
  ];
  return c;
};
test('An open device does not bridge terminals, an explicit internal connection does', () => {
  const c = setup();
  const build = () => api.build(board(c), placements).graphs.get(c.id);
  assert.deepEqual(
    build().disconnected.map((d) => d.id),
    ['one'],
  );
  assert.equal(build().reached.has(pin('one', 'A')), false);
  c.edges.push(edge('bridge', pin('Q', 'A'), pin('Q', 'B'), 'L1', 'internal'));
  const g = build();
  assert.ok(g.reached.has(pin('one', 'A')));
  assert.equal(g.disconnected.length, 0);
  assert.ok(g.free.some((n) => n.owner === 'one' && n.terminal === 'B'));
  assert.ok(!g.reached.has(pin('one', 'B')));
});
test('A cyclic branch is traversed once and an island has no path to a source', () => {
  const c = load('x');
  c.devices = ['j', 'k', 'l'].map((id) => ({ kind: 'junction', name: id, id }));
  const j = (id) => pin(id, 'J');
  c.edges = [edge('a', j('j'), j('k')), edge('b', j('k'), j('l')), edge('c', j('l'), j('j'))];
  const graph = () => api.build(board(c)).graphs.get('x');
  assert.equal(graph().disconnected.length, 3);
  c.edges.push(edge('link', pin('source-x', 'L1'), j('j')));
  assert.equal(graph().reached.size, 6);
  assert.equal(graph().disconnected.length, 0);
});
test('Two circuits on one phase have separate sources, terminals and membership', () => {
  const a = setup(),
    b = load('other');
  b.members = ['two'];
  const build = () => api.build(board(a, b), placements);
  assert.ok(!build().graphs.get('test').nodes.has(pin('two', 'A')));
  assert.ok(!build().graphs.get('other').reached.has(pin('source-test', 'N')));
  b.edges.push(edge('cross', pin('source-test', 'N'), pin('two', 'B'), 'N'));
  assert.throws(build, /zaciski/);
  b.edges = [];
  b.members = ['one'];
  assert.throws(build, /identyfikator/);
});
test('L1/L2/L3, N and PE remain distinct, including on internal links', () => {
  const c = load('test', '3F');
  c.members = ['one', 'two'];
  c.edges = [
    edge('l', pin('source-test', 'L3'), pin('one', 'A'), 'L3'),
    edge('n', pin('source-test', 'N'), pin('one', 'B'), 'N'),
    edge('p', pin('source-test', 'PE'), pin('one', 'PE'), 'PE'),
  ];
  const build = () => api.build(board(c), placements);
  assert.equal(build().graphs.get('test').reached.size, 8);
  c.edges.push(edge('mix', pin('one', 'A'), pin('one', 'B'), 'N', 'internal'));
  assert.throws(build, /rola/);
  c.edges.pop();
  c.phase = 'L2';
  assert.throws(build);
  c.phase = '3F';
  c.edges[2].role = 'N';
  assert.throws(build, /rola/);
});
test('DIN occupancy is global, resizing, provenance and verified ratings are checked', () => {
  const a = setup(),
    b = load('B');
  b.devices = [{ ...breaker, id: 'Q2', slot: 2 }];
  const build = () => api.build(board(a, b), placements);
  assert.throws(build, /Zajęty/);
  b.devices[0].slot = 12;
  assert.throws(build, /poza/);
  b.devices[0].row = 2;
  b.devices[0].slot = 1;
  assert.equal(build().occupied.size, 4);
  b.devices[0].source = '';
  assert.throws(build, /źródło/);
  b.devices[0].source = 'wpis';
  b.devices[0].status = 'verified';
  assert.throws(build, /parametry/);
});
test('A route creates no edges. An explicit core needs matching endpoints and is exclusive', () => {
  const c = load('test');
  c.members = ['one', 'two', 'three'];
  const routing = { cables: [{ id: 'r', from: 'one', to: 'two', cores: 2 }] };
  const build = () => api.build(board(c), placements, routing);
  assert.equal(build().graphs.get('test').disconnected.length, 3);
  const link = { ...edge('e', pin('one', 'A'), pin('two', 'A')), cableId: 'r', core: 1 };
  c.edges = [link];
  build();
  c.edges.push({ ...edge('f', pin('one', 'B'), pin('two', 'B'), 'N'), cableId: 'r', core: 1 });
  assert.throws(build, /zajęta/);
  c.edges[1].core = 3;
  assert.throws(build, /żyły/);
  c.edges[1].core = 2;
  build();
  c.edges[1].b = pin('three', 'B');
  assert.throws(build, /trasy/);
});
test('Invalid and duplicate edge references are rejected before saving', () => {
  const c = setup();
  c.edges.push({ ...c.edges[0], id: 'dup', a: c.edges[0].b, b: c.edges[0].a });
  assert.equal(api.valid(board(c), placements), false);
  c.edges.pop();
  c.edges[0].b = pin('one', 'missing');
  assert.equal(api.valid(board(c), placements), false);
  assert.equal(api.valid({ ...api.initial, version: 9 }), false);
});
