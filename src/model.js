const stage = document.getElementById('stage'),
  canvas = document.getElementById('fallback'),
  overlay = document.getElementById('overlay'),
  ctx = canvas.getContext('2d'),
  oc = overlay.getContext('2d');
let mode = 0,
  cut = 1.05,
  yaw = 0.59,
  pitch = 0.78,
  zoom = 1,
  panX = 0,
  panY = 0,
  W = 1,
  H = 1,
  dpr = 1,
  renderer = null,
  dirty = true;
const $ = (id) => document.getElementById(id);
const on = (id) => house.workspace?.layer(id) ?? house.layers.visible(id);
const isWallSurface = (o) => o.k === 'wall' || o.k === 'wallFinish' || o.k === 'lintel' || o.wallDetail;
const wallOpacity = () => house.workspace?.opacity ?? 1;
for (const box of document.querySelectorAll('aside input[type=checkbox][id]')) {
  house.layers.register(box.id, box);
  if (box.id === 'roof')
    box.addEventListener('change', () =>
      house.events.emit('layer:changed', { key: box.id, value: box.checked }),
    );
}
const furnitureItems = DATA.catalog;
let lightPlan = false,
  ceilingOnly = false;
let electricalPlan = false;
const lightOn = Object.fromEntries(DATA.lighting.groups.map((g) => [g.id, true]));
const lightGroupById = Object.fromEntries(DATA.lighting.groups.map((g) => [g.id, g]));
function lightColor(o) {
  return o.lightEmitter && o.lightGroup
    ? lightOn[o.lightGroup] && brightness() > 0
      ? lightGroupById[o.lightGroup]?.kelvin === 2700
        ? '#ffe0a6'
        : '#fff0cd'
      : '#666b6b'
    : o.c;
}
let selected = null,
  focusIds = null,
  bathScope = false,
  wallScope = null;
function shift(l) {
  return house.floors.get(l).node.position.y;
}
function isVis(l) {
  return house.floors.get(l).node.visible;
}
const roofLine = (z) => 2.55 + (1.015 / 1.21) * (2.345 - Math.abs(z));
const ceilLine = (z) => Math.min(2.55, roofLine(z));
const wallFaces = [
  [0, 3, 2, 1],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];
function clipWall(o) {
  let x1 = o.x - o.w / 2,
    x2 = o.x + o.w / 2,
    z1 = o.z - o.d / 2,
    z2 = o.z + o.d / 2;
  let cap = cut;
  if (wallScope?.l === 1) {
    if (wallScope.axis === 'x') {
      z1 = Math.max(z1, wallScope.lo);
      z2 = Math.min(z2, wallScope.hi);
    } else {
      x1 = Math.max(x1, wallScope.lo);
      x2 = Math.min(x2, wallScope.hi);
    }
    if (x2 - x1 < 1e-6 || z2 - z1 < 1e-6) return [];
  }
  if (bathScope) {
    x1 = Math.max(x1, -1.882);
    x2 = Math.min(x2, 0.834);
    z1 = Math.max(z1, 1.3);
    z2 = Math.min(z2, 4.0);
    if (x2 - x1 < 1e-5 || z2 - z1 < 1e-5) return [];
    if (o.z < 1.6 || o.x < -1.7) cap = 0.18;
  }
  const outer = on('roof') && !bathScope && Math.abs(o.x) > 3.7 && o.k === 'wall';
  const top = (z) => Math.min(o.y + o.h, cap, ceilLine(z));
  const breaks = [z1, z2, -2.345, 2.345, 0];
  for (const h of [cap, o.y, o.y + o.h]) {
    const k = 2.345 + (2.55 - h) / (1.015 / 1.21);
    breaks.push(-k, k);
  }
  let p = [...new Set(breaks.filter((z) => z >= z1 && z <= z2))].sort((a, b) => a - b),
    out = [];
  for (let i = 1; i < p.length; i++) {
    let a = p[i - 1],
      b = p[i],
      ha = top(a),
      hb = top(b);
    if (b - a < 1e-7 || Math.max(ha, hb) <= o.y + 1e-7) continue;
    ha = Math.max(ha, o.y);
    hb = Math.max(hb, o.y);
    let v = [
      [x1, o.y, a],
      [x2, o.y, a],
      [x2, o.y, b],
      [x1, o.y, b],
      [x1, ha, a],
      [x2, ha, a],
      [x2, hb, b],
      [x1, hb, b],
    ];
    out.push({
      ...o,
      x: (x1 + x2) / 2,
      z: (a + b) / 2,
      w: x2 - x1,
      d: b - a,
      h: Math.max(ha, hb),
      y: 0,
      Y: shift(1),
      verts: v,
      faces: wallFaces,
    });
  }
  return out;
}
function visible() {
  return house
    .visibleObjects()
    .filter((o) => {
      if (o.k === 'electrical' && (!on('electricalVisible') || electricalPlan)) return false;
      if (
        ceilingOnly &&
        !['groundCeiling', 'ceiling', 'flatCeiling', 'roofWindow', 'lightFixture'].includes(o.k)
      )
        return false;
      if (o.k === 'groundCeiling' && !on('groundCeiling')) return false;
      if (o.k === 'lightFixture' && !on('lightFixtures')) return false;
      if (wallScope && !(o.wallViews?.includes(wallScope.id) || wallScope.fids.includes(o.fid))) return false;
      if ((o.k === 'wallFinish' || o.wallDetail) && !on('wallFinish')) return false;
      if (o.skirtingDetail && (!on('skirting') || !on('floorFinish'))) return false;
      if (o.k === 'wallFinish' && o.verts && Math.max(...o.verts.map((p) => p[1])) > cut + 0.0001)
        return false;
      if (focusIds && !focusIds.includes(o.fid)) return false;
      if ((o.k === 'floorFinish' || o.floorDetail) && !on('floorFinish')) return false;
      if (o.k === 'skirting' && (!on('skirting') || !on('floorFinish'))) return false;
      if (o.stairLED && !on('stairLED')) return false;
      if (bathScope) {
        if (o.l !== 1) return false;
        if ((o.k === 'wallFinish' || o.wallDetail) && !o.bath20) return false;
        if (o.k === 'furniture' && !['F-02-21', 'F-02-22', 'F-02-23'].includes(o.fid)) return false;
        if (['floor', 'floorFinish', 'skirting'].includes(o.k) && o.floorZone !== 'kuartz') return false;
        if (['slab', 'stair', 'roof', 'roofwall', 'flatCeiling'].includes(o.k)) return false;
        if (['ceiling', 'roofWindow'].includes(o.k) && !o.bathShell) return false;
      }
      if (o.interiorOnly && !on('interiors')) return false;
      if (o.removableFront && on('interiors')) return false;

      if (o.k === 'furniture' && !on('furniture')) return false;
      if ((o.k === 'door' || o.doorDetail) && !on('doors')) return false;
      if (['roof', 'roofwall'].includes(o.k) && (!on('roof') || mode === 0)) return false;
      if (o.k === 'ceiling' && (!on('slopes') || on('roof'))) return false;
      if (o.k === 'flatCeiling' && (!on('flatCeiling') || on('roof'))) return false;
      if (o.k === 'roofWindow' && (!(on('roof') || on('slopes')) || (o.glassType && !on('glass'))))
        return false;
      if (['glass', 'frame'].includes(o.k) && !on('glass')) return false;
      return true;
    })
    .flatMap((o) => {
      if (o.l === 1 && (['wall', 'lintel', 'glass', 'frame', 'door'].includes(o.k) || o.slopeClip))
        return clipWall(o);
      let h = o.h;
      if (o.cutMesh) {
        if (o.k === 'lintel' && cut < Math.min(...o.verts.map((p) => p[1]))) return [];
        o = { ...o, verts: o.verts.map((p) => [p[0], Math.min(p[1], cut), p[2]]) };
      }
      if (['wall', 'lintel', 'glass', 'frame', 'door', 'wallFinish', 'electrical'].includes(o.k))
        h = Math.min(h, cut - o.y);
      if (h <= 0) return [];
      return [
        {
          ...o,
          c:
            !on('wallFinish') && o.originalWallColor
              ? o.originalWallColor
              : !on('floorFinish') && o.originalColor
                ? o.originalColor
                : lightColor(o),
          h,
          Y: (o.absoluteY ? 0 : o.y) + shift(o.l) - (mode === 1 && o.k === 'stair' ? 3 : 0),
        },
      ];
    });
}
function cam() {
  return house.updateCamera({ yaw, pitch, zoom, panX, panY, W, H, roof: on('roof') });
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function project(x, y, z, c) {
  let v = [x, y - c.targetY, z];
  return [W / 2 + panX + dot(v, c.right) * c.s, H / 2 + panY - dot(v, c.up) * c.s, dot(v, c.dir)];
}
function resize() {
  const r = stage.getBoundingClientRect();
  W = r.width;
  H = r.height;
  dpr = Math.min(devicePixelRatio || 1, 2);
  for (let cv of [canvas, overlay, $('webgl')]) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  draw();
}
function geometry(o) {
  let v, f;
  if (o.verts) {
    v = o.verts.map((p) => [p[0], p[1] + o.Y, p[2]]);
    f = o.faces;
  } else {
    let p = o.poly || [
        [o.x - o.w / 2, o.z - o.d / 2],
        [o.x + o.w / 2, o.z - o.d / 2],
        [o.x + o.w / 2, o.z + o.d / 2],
        [o.x - o.w / 2, o.z + o.d / 2],
      ],
      n = p.length;
    v = p.map((q) => [q[0], o.Y, q[1]]).concat(p.map((q) => [q[0], o.Y + o.h, q[1]]));
    f = [Array.from({ length: n }, (_, i) => i), Array.from({ length: n }, (_, i) => i + n)];
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n;
      f.push([i, j, j + n, i + n]);
    }
  }
  const center = [0, 1, 2].map((a) => v.reduce((sum, p) => sum + p[a], 0) / v.length),
    sub = (a, b) => a.map((x, i) => x - b[i]),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return {
    v,
    faces: f.map((ids) => {
      let n = cross(sub(v[ids[1]], v[ids[0]]), sub(v[ids[2]], v[ids[0]]));
      let len = Math.hypot(...n) || 1;
      n = n.map((x) => x / len);
      if (dot(n, sub(v[ids[0]], center)) < 0) {
        n = n.map((x) => -x);
        ids = [...ids].reverse();
      }
      return { ids, n };
    }),
  };
}
const muralImg = new Image();
function fallbackDraw(obs, c) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const faces = [];
  for (let o of obs) {
    const g = geometry(o),
      pp = g.v.map((v) => project(...v, c));
    for (let { ids, n } of g.faces) {
      if (dot(n, c.dir) < 0.00001) continue;
      const p = ids.map((i) => pp[i]);
      let layer =
        o.k === 'slab'
          ? 0
          : o.k === 'floor'
            ? 1
            : o.k === 'floorFinish'
              ? 1.1
              : o.k === 'roofwall'
                ? 3
                : ceilingOnly && ['groundCeiling', 'ceiling', 'flatCeiling'].includes(o.k)
                  ? 0
                  : o.k === 'ceiling' && wallScope?.id === 49
                    ? 2
                    : ['roof', 'ceiling', 'flatCeiling', 'roofWindow'].includes(o.k)
                      ? 4
                      : 2;
      faces.push({
        p,
        level: o.l,
        layer,
        depth: p.reduce((s, v) => s + v[2], 0) / p.length,
        c: fallbackColor(o, g, ids, n),
        grain:
          o.grainAxis && n[1] > 0.99
            ? { axis: o.grainAxis, x: o.x, z: o.z, w: o.w, d: o.d, y: o.Y + o.h }
            : null,
        mural: o.mural && Math.abs(n[0]) > 0.95 ? { x: o.x, y: o.Y } : null,
        glass: o.k === 'glass' || o.glassType,
        wall: isWallSurface(o),
        edge:
          !o.noEdge &&
          !o.mural &&
          o.k !== 'floor' &&
          o.k !== 'floorFinish' &&
          o.k !== 'slab' &&
          o.partKind !== 'basin',
      });
    }
  }
  faces.sort((a, b) => a.level - b.level || a.layer - b.layer || a.depth - b.depth);
  for (let f of faces) {
    ctx.beginPath();
    f.p.forEach((v, i) => (i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])));
    ctx.closePath();
    ctx.globalAlpha = f.wall ? wallOpacity() : f.glass ? 0.42 : 1;
    ctx.fillStyle = f.c;
    ctx.fill();
    if (f.mural && muralImg.complete && muralImg.naturalWidth) {
      ctx.save();
      ctx.clip();
      const q = f.mural,
        base = project(q.x, q.y + 2.55, -3.558647, c),
        end = project(q.x, q.y + 2.55, 1.300868, c),
        bottom = project(q.x, q.y, -3.558647, c);
      ctx.transform(
        (end[0] - base[0]) / muralImg.width,
        (end[1] - base[1]) / muralImg.width,
        (bottom[0] - base[0]) / muralImg.height,
        (bottom[1] - base[1]) / muralImg.height,
        base[0],
        base[1],
      );
      ctx.drawImage(muralImg, 0, 0);
      ctx.restore();
    }
    if (f.grain) {
      ctx.save();
      ctx.clip();
      const q = f.grain;
      for (let i = 1; i <= 5; i++) {
        const t = i / 6,
          wiggle = Math.sin(q.x * 51 + q.z * 31 + i * 2.7) * 0.07;
        let a, b;
        if (q.axis === 'z') {
          a = project(q.x - q.w / 2 + q.w * (t + wiggle), q.y, q.z - q.d / 2, c);
          b = project(q.x - q.w / 2 + q.w * t, q.y, q.z + q.d / 2, c);
        } else {
          a = project(q.x - q.w / 2, q.y, q.z - q.d / 2 + q.d * (t + wiggle), c);
          b = project(q.x + q.w / 2, q.y, q.z - q.d / 2 + q.d * t, c);
        }
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.strokeStyle = i % 2 ? 'rgba(75,49,28,.085)' : 'rgba(255,244,218,.12)';
        ctx.lineWidth = 0.55;
        ctx.stroke();
      }
      ctx.restore();
    }
    if (f.edge) {
      ctx.strokeStyle = 'rgba(57,67,61,.19)';
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
function change() {
  dirty = true;
  draw();
}
