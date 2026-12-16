// Coordinates are in metres relative to the finished floor of each storey.
function createMountingSurfaces(core) {
  const V = HouseThree.Vector3,
    raycaster = new HouseThree.Raycaster();
  const surfaces = new Map(),
    obstacles = [],
    openings = [];
  const views = [...core.wallViews.values()];
  const vector = (p) => new V(p.x, p.y, p.z);
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  function add(o, kind, normal, corners, extra = {}) {
    const id = o.uid + '/' + (extra.axis ? extra.axis + extra.sign : kind);
    surfaces.set(id, { id, o, kind, normal, corners, ...extra });
  }
  for (const o of core.objects.values()) {
    const x = o.x - o.w / 2,
      X = o.x + o.w / 2,
      z = o.z - o.d / 2,
      Z = o.z + o.d / 2;
    if (['furniture', 'door', 'glass', 'roofWindow', 'lightFixture', 'electrical'].includes(o.k)) {
      const box = new HouseThree.Box3(new V(x, o.y, z), new V(X, o.y + o.h, Z));
      if (o.verts) box.setFromPoints(o.verts.map((v) => new V(...v)));
      const entry = { o, box };
      obstacles.push(entry);
      if (['door', 'glass', 'roofWindow'].includes(o.k)) openings.push(entry);
    }
    if (['wall', 'lintel'].includes(o.k) && !o.verts) {
      const axis = o.w > o.d ? 'z' : 'x',
        along = axis === 'z' ? 'x' : 'z';
      const lo = axis === 'z' ? x : z,
        hi = axis === 'z' ? X : Z;
      for (const sign of [-1, 1]) {
        const coord = o[axis] + (sign * (axis === 'z' ? o.d : o.w)) / 2;
        const at = (u, y) => (axis === 'z' ? new V(u, y, coord) : new V(coord, y, u));
        const matches = views.filter(
          (v) =>
            (v.l ?? 0) === o.l &&
            v.axis === axis &&
            v.sign === sign &&
            Math.abs(v.coord - coord) < 0.035 &&
            v.lo < hi &&
            v.hi > lo,
        );
        const top = o.y + o.h;
        add(
          o,
          'wall',
          axis === 'z' ? new V(0, 0, sign) : new V(sign, 0, 0),
          [at(lo, o.y), at(hi, o.y), at(hi, top), at(lo, top)],
          { axis, along, lo, hi, coord, sign, matches },
        );
      }
    } else if (['floor', 'groundCeiling', 'ceiling', 'flatCeiling'].includes(o.k)) {
      const floor = o.k === 'floor',
        y = floor ? 0 : o.y;
      const corners = o.verts
        ? o.verts.slice(0, 4).map((a) => new V(...a))
        : [new V(x, y, z), new V(X, y, z), new V(X, y, Z), new V(x, y, Z)];
      const n = new V()
        .subVectors(corners[1], corners[0])
        .cross(new V().subVectors(corners[3], corners[0]))
        .normalize();
      if (n.y > 0 !== floor) n.negate();
      add(o, floor ? 'floor' : 'ceiling', n, corners, { loX: x, hiX: X, loZ: z, hiZ: Z });
    }
  }
  function viewOf(s, p, id) {
    return s.matches?.find(
      (v) => (!id || id === v.id) && p[s.along] >= v.lo - 0.001 && p[s.along] <= v.hi + 0.001,
    );
  }
  function projectOnto(s, p) {
    const q = vector(p);
    if (s.axis) q[s.axis] = s.coord;
    else q.y -= q.clone().sub(s.corners[0]).dot(s.normal) / s.normal.y;
    return q;
  }
  function contains(s, p) {
    if (s.axis)
      return (
        near(s.coord, p[s.axis]) &&
        p[s.along] >= s.lo &&
        p[s.along] <= s.hi &&
        p.y >= s.o.y &&
        p.y <= Math.min(s.o.y + s.o.h, s.o.l ? ceilLine(p.z) : 2.68)
      );
    return p.x >= s.loX && p.x <= s.hiX && p.z >= s.loZ && p.z <= s.hiZ && near(p.y, projectOnto(s, p).y);
  }
  function roomFor(s, p) {
    const rooms = core.floors.get(s.o.l).rooms;
    const code = viewOf(s, p)?.code.slice(0, -1);
    const match = code && rooms.find((r) => r.name.split(' · ')[0] === code.padStart(2, '0'));
    if (match) return match.id;
    const candidates = rooms.filter((r) =>
      s.o.room?.split(' · ')[0].split('/').includes(r.id.split('-').at(-1)),
    );
    const dist = (r) => Math.hypot(r.x - p.x, r.z - p.z);
    return (candidates.length ? candidates : [...rooms]).sort((a, b) => dist(a) - dist(b))[0].id;
  }
  // Plan and near-edge hits use the closest projected wall at the requested elevation.
  function pick(x, y, kind, height, viewId, scale) {
    raycaster.setFromCamera({ x: (2 * x) / W - 1, y: 1 - (2 * y) / H }, core.camera);
    const ray = raycaster.ray;
    let best = null,
      score = Infinity;
    for (const s of surfaces.values()) {
      if (s.o.l !== mode || s.kind !== kind) continue;
      if (viewId && !s.matches?.some((v) => v.id === viewId)) continue;
      const [a, b, c, d] = s.corners;
      const hit =
        ray.intersectTriangle(a, b, c, false, new V()) || ray.intersectTriangle(a, c, d, false, new V());
      function consider(q, value) {
        if (value >= score || !contains(s, q) || (viewId && !viewOf(s, q, viewId))) return;
        score = value;
        best = { s, q };
      }
      if (hit && (!s.axis || viewId || (hit.y <= cut && ray.direction.dot(s.normal) < 0)))
        consider(hit, ray.origin.distanceTo(hit));
      if (s.axis && !viewId && Math.abs(ray.direction.y) > 0.01) {
        const t = (Math.min(height, cut) - ray.origin.y) / ray.direction.y;
        const at = ray.at(t, new V()),
          q = projectOnto(s, at);
        q[s.along] = Math.max(s.lo, Math.min(s.hi, q[s.along]));
        const distance = q.distanceTo(at);
        q.y = height;
        if (distance * scale <= 16) consider(q, 100 + distance);
      }
    }
    return best;
  }
  function manual(kind, p, viewId, preferred) {
    let best = null,
      score = Infinity;
    for (const s of surfaces.values()) {
      if (s.kind !== kind || s.o.l !== mode || (viewId && !viewOf(s, p, viewId))) continue;
      const q = projectOnto(s, p),
        distance = s.axis ? Math.abs(q[s.axis] - p[s.axis]) : 0;
      if ((s.axis && distance > 0.25) || !contains(s, q)) continue;
      const rank = distance + (preferred === s.id ? 0 : 1e-7);
      if (rank < score) {
        score = rank;
        best = { s, q };
      }
    }
    return best;
  }
  function multi(id) {
    return ['socket', 'switch'].includes(core.catalog.types.get(id)?.category);
  }
  function valid(items) {
    const ids = new Set();
    return (
      Array.isArray(items) &&
      items.every((p) => {
        const s = surfaces.get(p?.surfaceId);
        if (!s || typeof p.id !== 'string' || !/^mount-[a-f0-9-]{36}$/.test(p.id) || ids.has(p.id))
          return false;
        ids.add(p.id);
        return (
          p.floor === s.o.l &&
          core.rooms.get(p.roomId)?.floor === p.floor &&
          [p.x, p.y, p.z, p.angle].every(Number.isFinite) &&
          Math.abs(p.angle) <= 360 &&
          contains(s, p) &&
          Array.isArray(p.modules) &&
          p.modules.length > 0 &&
          p.modules.length <= 8 &&
          p.modules.every(
            (id) =>
              core.catalog.types.has(id) &&
              core.catalog.types.get(id).category !== 'cable' &&
              (p.modules.length === 1 || multi(id)),
          )
        );
      })
    );
  }
  function geometry(p) {
    const s = surfaces.get(p.surfaceId),
      n = s.normal;
    const u = (s.axis ? new V(0, 1, 0).cross(n) : new V(1, 0, 0)).applyAxisAngle(
      n,
      (p.angle * Math.PI) / 180,
    );
    const v = new V().crossVectors(n, u);
    const types = p.modules.map((id) => core.catalog.types.get(id));
    const size = types.map((t) => t.geometry.sizeMm.map((mm) => mm / 1000));
    const width = size.reduce((a, b) => a + b[0], 0) + (size.length > 1 ? 0.01 * size.length : 0);
    const height = Math.max(...size.map((m) => m[s.axis ? 1 : 2])) + (size.length > 1 ? 0.01 : 0);
    const depth = Math.max(...size.map((m) => m[s.axis ? 2 : 1]));
    const at = (a, b, c) => vector(p).addScaledVector(u, a).addScaledVector(v, b).addScaledVector(n, c);
    const corners = [0, depth].flatMap((h) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => at((i * width) / 2, (j * height) / 2, h)),
    );
    return { corners, at, width, height, depth, box: new HouseThree.Box3().setFromPoints(corners) };
  }
  function inspect(p, items) {
    const s = surfaces.get(p.surfaceId),
      g = geometry(p),
      v = viewOf(s, p);
    const conflict = obstacles.find(({ o, box }) => o.l === p.floor && box.intersectsBox(g.box));
    const other = items.find(
      (a) => a.id !== p.id && a.floor === p.floor && geometry(a).box.intersectsBox(g.box),
    );
    const warning = conflict
      ? conflict.o.name || conflict.o.eid || conflict.o.uid
      : other
        ? core.catalog.types.get(other.modules[0]).name
        : '';
    const openingsHere = openings.filter(
      ({ o }) =>
        o.l === p.floor &&
        (!s.axis || (v ? o.wallViews?.includes(v.id) : Math.abs(o[s.axis] - s.coord) < 0.26)),
    );
    const distance = (door) =>
      Math.min(
        ...openingsHere
          .filter(({ o }) => (o.k === 'door') === door)
          .map(({ box }) => {
            const q = vector(p);
            if (s.axis) q[s.axis] = box.min[s.axis];
            return box.distanceToPoint(q);
          }),
      );
    const edges = s.axis
      ? [p[s.along] - (v || s).lo, (v || s).hi - p[s.along]]
      : [
          Math.min(
            ...views
              .filter((w) => (w.l ?? 0) === p.floor)
              .flatMap((w) =>
                [w.lo, w.hi].map((u) => Math.hypot(p[w.axis] - w.coord, p[w.axis === 'x' ? 'z' : 'x'] - u)),
              ),
          ),
        ];
    return { warning, edges, door: distance(true), window: distance(false), view: v };
  }
  return { surfaces, pick, manual, contains, roomFor, valid, geometry, inspect, multi, viewOf, projectOnto };
}

house.mounts = createMountingSurfaces(house);
