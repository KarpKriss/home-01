// World coordinates are in metres. Two colour bands on each floor share a 3D texture.
// The first three channels accumulate incoming direction, the fourth stores energy.
const gridSize = 112,
  gridHeight = 32,
  stepXZ = 9 / gridSize,
  stepY = 0.1;
const slice = gridSize * gridSize,
  bandSize = slice * gridHeight * 4;
const lightField = new Uint8Array(bandSize * 4);
const fieldSum = new Float32Array(bandSize);
const circuits = DATA.lighting.groups;
const emitters = DATA.objects.filter((o) => o.lightEmitter);
const obstacles = DATA.objects.filter(
  (o) => (o.k === 'wall' && o.h > 1.3) || (o.k === 'door' && !o.glassType),
);
const sources = DATA.lighting.points.flatMap((p) => {
  const group = circuits.find((g) => g.id === p.group);
  const band = p.l * 2 + Number(group.kelvin === 2700);
  const strip = p.type.includes('Istniejąca');
  // Furniture LEDs are represented by a single centre in the schedule.
  // Place their light along the individual emitting surfaces instead.
  if (strip) {
    const parts = emitters.filter((o) => o.lightGroup === p.group);
    if (parts.length)
      return parts.flatMap((o) => {
        const count = Math.ceil(Math.max(o.w, o.d, o.h) / 0.48) || 1;
        return Array.from({ length: count }, (_, i) => {
          const offset = (i + 0.5) / count - 0.5;
          const length = Math.max(o.w, o.d, o.h);
          const axis = length === o.w ? 'x' : length === o.d ? 'z' : 'y';
          return {
            ...p,
            x: o.x + (axis === 'x' ? o.w * offset : 0),
            z: o.z + (axis === 'z' ? o.d * offset : 0),
            y: o.y + o.h / 2 + (axis === 'y' ? o.h * offset : 0),
            band,
            power: Math.max(0.16, Math.min(0.6, length * 0.7)) / count,
            range: 1.55,
            beam: 0,
          };
        });
      });
  }
  const spot = /BASICSTERN|TINOS|LASER|STICK|FOURTY/.test(p.type);
  return [
    {
      ...p,
      band,
      power: spot ? (p.type.includes('TINOS') ? 5 : 3.6) : 4.4,
      range: spot ? 4.7 : 4,
      beam: spot ? 1 : 0,
    },
  ];
});

// Horizontal ray/box intersections, independent of the display cut height.
// Cache the unobstructed columns for each fixture so changing circuits is cheap.
function columnsFor(p) {
  const columns = [];
  const walls = obstacles
    .filter((o) => o.l === p.l)
    .map((o) => [o.x - o.w / 2 - p.x, o.x + o.w / 2 - p.x, o.z - o.d / 2 - p.z, o.z + o.d / 2 - p.z])
    .filter(([a, b, c, d]) => a > 0 || b < 0 || c > 0 || d < 0);
  const r = p.beam ? 3 : p.range;
  const cell = (x) => Math.min(gridSize - 1, Math.max(0, Math.floor((x + 4.5) / stepXZ)));
  for (let j = cell(p.z - r); j <= cell(p.z + r); j++) {
    next: for (let i = cell(p.x - r); i <= cell(p.x + r); i++) {
      const dx = p.x + 4.5 - (i + 0.5) * stepXZ,
        dz = p.z + 4.5 - (j + 0.5) * stepXZ;
      const distance = dx * dx + dz * dz;
      if (distance > r * r) continue;
      const tx = -1 / (dx || 1e-8),
        tz = -1 / (dz || 1e-8);
      for (const wall of walls) {
        const a = wall[0] * tx,
          b = wall[1] * tx,
          c = wall[2] * tz,
          d = wall[3] * tz;
        if (Math.max(0, Math.min(a, b), Math.min(c, d)) < Math.min(1, Math.max(a, b), Math.max(c, d)))
          continue next;
      }
      columns.push((j * gridSize + i) * 4, dx, dz, distance);
    }
  }
  return new Float32Array(columns);
}
function addSource(p, sign = 1) {
  const columns = (p.columns ??= columnsFor(p));
  const min = Math.max(0, Math.floor((p.y - p.range) / stepY)),
    max = Math.min(gridHeight - 1, Math.ceil((p.y + p.range) / stepY));
  for (let k = 0; k < columns.length; k += 4) {
    const dx = columns[k + 1],
      dz = columns[k + 2],
      xz = columns[k + 3];
    for (let y = min; y <= max; y++) {
      const dy = p.y - y * stepY,
        dist2 = xz + dy * dy;
      if (dist2 >= p.range * p.range) continue;
      const inv = 1 / Math.sqrt(dist2 + 0.0001);
      const cosine = Math.max(0, dy * inv);
      const squared = cosine * cosine;
      const beam = p.beam ? 0.018 + 0.982 * squared * squared * squared : 1;
      const fade = 1 - (dist2 / (p.range * p.range)) ** 2;
      const value = (sign * p.power * beam * fade * fade) / (dist2 + 0.16);
      const index = columns[k] + y * slice * 4;
      fieldSum[index] += dx * inv * value;
      fieldSum[index + 1] += dy * inv * value;
      fieldSum[index + 2] += dz * inv * value;
      fieldSum[index + 3] += value;
    }
  }
}
// Keep one working sum. A typical switch edit only adds or removes its own
// samples. Rebuild on band changes and periodically to bound rounding error.
const previous = [];
let workingBand = -1,
  edits = 0;
function updateField() {
  let changed = 0;
  for (let band = 3; band >= 0; band--) {
    if (!isVis(Math.floor(band / 2))) continue;
    const active = sources.filter(
      (p) => p.band === band && lightOn[p.group] && (p.group !== 'schody LED' || on('stairLED')),
    );
    const old = previous[band];
    if (old && old.length === active.length && active.every((p, i) => p === old[i])) continue;
    if (workingBand === band && edits < 64 && active.length > 0) {
      for (const p of old) if (!active.includes(p)) addSource(p, -1);
      for (const p of active) if (!old.includes(p)) addSource(p);
      edits++;
    } else {
      fieldSum.fill(0);
      for (const p of active) addSource(p);
      workingBand = band;
      edits = 0;
    }
    previous[band] = active;
    const start = band * bandSize;
    for (let i = 0; i < bandSize; i += 4) {
      const v = fieldSum[i + 3];
      const scale = 127 / Math.max(1, v / 5) / 5;
      for (let a = 0; a < 3; a++) lightField[start + i + a] = Math.round(128 + fieldSum[i + a] * scale);
      lightField[start + i + 3] = Math.max(0, Math.min(255, Math.round(v * 51)));
    }
    changed |= 1 << band;
  }
  return changed;
}

function fallbackColor(o, g, ids, n) {
  if (on('highlight') && o.fid && o.fid === selected) return '#007bdc';
  if (o.lightEmitter) return lightColor(o);
  const centre = [0, 1, 2].map((a) => ids.reduce((sum, id) => sum + g.v[id][a], 0) / ids.length);
  const cell = (x) => Math.max(0, Math.min(gridSize - 1, Math.floor((x + 4.5) / stepXZ)));
  const h = Math.min(gridHeight - 1, Math.max(0, Math.round((centre[1] - shift(o.l)) / stepY)));
  const idx =
    4 * (cell(centre[0] + n[0] * 0.05) + cell(centre[2] + n[2] * 0.05) * gridSize + h * slice) +
    2 * o.l * bandSize;
  const ambient = daylight() * (0.65 + 0.35 * Math.max(0, dot(n, [-0.3, 0.9, 0.3])));
  let v = [ambient, ambient, ambient * 1.1];
  for (let b = 0; b < 2; b++) {
    const i = idx + b * bandSize;
    const power =
      brightness() *
      0.68 *
      Math.max(
        0,
        (lightField[i + 3] * 0.28 +
          dot(
            n,
            [0, 1, 2].map((a) => (lightField[i + a] - 128) * 1.45),
          )) /
          51,
      );
    v = v.map((x, a) => x + power * (b ? [1, 0.58, 0.26] : [1, 0.74, 0.46])[a]);
  }
  const c = parseInt(o.c.slice(1), 16);
  return (
    'rgb(' +
    v
      .map((x, a) =>
        Math.min(
          255,
          ((c >> (16 - a * 8)) & 255) *
            Math.sqrt((x * 1.22) / (1 + (0.87 * x * ((c >> (16 - a * 8)) & 255) ** 2) / 65025)),
        ),
      )
      .join(',') +
    ')'
  );
}
