// Run from the project root with: node tests/lighting.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = ['assets/model.js', 'src/lighting.js'].map((path) => fs.readFileSync(path, 'utf8')).join('\n');
const { DATA, sources, addSource, fieldSum, lightField, updateField, bandSize, lightOn, columnsFor } =
  vm.compileFunction(
    code +
      `
const lightOn=Object.fromEntries(circuits.map(g=>[g.id,false]));
return ({DATA,sources,addSource,fieldSum,lightField,updateField,bandSize,lightOn,columnsFor})`,
    ['on', 'isVis'],
  )(
    () => true,
    () => true,
  );
const { groups, points } = DATA.lighting;
assert.equal(points.length, 108);
assert.equal(groups.length, 39);
for (const point of points) {
  const source = sources.find((p) => p.id === point.id);
  assert.ok(source, point.id);
  assert.equal(source.l, groups.find((g) => g.id === point.group).floor);
}
for (const p of sources) {
  fieldSum.fill(0);
  addSource(p);
  assert.ok(
    fieldSum.some((x) => x > 0),
    p.id,
  );
}
assert.equal(updateField(), 15);
assert.equal(updateField(), 0);
for (const g of groups) {
  lightOn[g.id] = true;
  assert.ok(updateField());
  const expected = g.floor * 2 + Number(g.kelvin === 2700);
  for (let b = 0; b < 4; b++) {
    const values = lightField.subarray(b * bandSize, (b + 1) * bandSize);
    let lit = false;
    for (let i = 3; i < values.length; i += 4)
      if (values[i]) {
        lit = true;
        break;
      }
    assert.equal(lit, b === expected, g.id);
  }
  lightOn[g.id] = false;
}
// A spot in the study cannot light the bathroom through its partition.
const spot = sources.find((p) => p.group === '7a');
const columns = columnsFor(spot);
function reaches(x, z) {
  for (let i = 0; i < columns.length; i += 4) {
    if (Math.hypot(spot.x - columns[i + 1] - x, spot.z - columns[i + 2] - z) < 0.08) return true;
  }
  return false;
}
assert.ok(reaches(-2.6, -2.1));
assert.ok(!reaches(-2.6, 0));
for (const file of Object.values(DATA.referenceImages)) assert.ok(fs.existsSync(file), file);
console.log(
  groups.length,
  'circuits,',
  points.length,
  'points,',
  sources.length,
  'light samples,',
  Object.keys(DATA.referenceImages).length,
  'drawings OK',
);
