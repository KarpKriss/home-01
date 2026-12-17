// Physical cable geometry only. Circuit labels never change the electrical graph.
function createCableRouting(core) {
  const axes = ['x', 'y', 'z'];
  const styles = ['xzy', 'yzx', 'direct'];
  const empty = { version: 1, cables: [], corridors: [] };
  const types = [...core.catalog.types.values()].filter((t) => t.category === 'cable');
  const defaults = (t) => Math.max(1, t.terminals.filter((k) => /^A\d+$/.test(k)).length);
  const elevation = (f) => core.floors.get(f).elevation;
  const world = (p) => ({ x: p.x, y: p.y + elevation(p.floor), z: p.z });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const supports = [...core.mounts.surfaces.values()].filter(
    (s) => s.kind === 'wall' || s.kind === 'ceiling',
  );
  function surfacePoint(p, kind = 'auto', limit = 0.001, viewId) {
    let best = null,
      nearest = limit;
    for (const s of supports) {
      if (
        s.o.l !== p.floor ||
        (kind !== 'auto' && s.kind !== kind) ||
        (viewId && !core.mounts.viewOf(s, p, viewId))
      )
        continue;
      const q = core.mounts.projectOnto(s, p),
        d = distance(p, q);
      if (d > nearest || !core.mounts.contains(s, q)) continue;
      nearest = d;
      best = { floor: p.floor, x: q.x, y: q.y, z: q.z, surfaceId: s.id };
    }
    return best;
  }
  function endpoints(placements) {
    const map = new Map();
    for (const p of [...core.electrical.values(), ...core.fixtures.values(), ...placements]) {
      const floor = p.l ?? p.floor;
      const name =
        p.l != null
          ? p.id + ' · ' + (p.room || p.group)
          : p.modules.map((k) => core.catalog.types.get(k).name).join(' + ') + ' · ' + p.id.slice(-6);
      // A fixture centre can be offset from its mounting face. No spur is added.
      const raw = { x: p.x, y: p.y, z: p.z, floor };
      const anchor = p.surfaceId
        ? core.mounts.surfaces.get(p.surfaceId)?.kind === 'floor'
          ? null
          : { ...raw, surfaceId: p.surfaceId }
        : p.wall
          ? surfacePoint(raw, 'wall', 0.1, p.wall)
          : surfacePoint(raw, 'auto', 0.35);
      if (!anchor) continue;
      map.set(p.id, {
        ...anchor,
        name: core.floors.get(floor).name + ' · ' + name,
        wall: p.wall,
      });
    }
    return map;
  }
  // Clip a finite segment to an axis-aligned volume. A tangent alone is not a penetration.
  function clip(a, b, min, max) {
    let low = 0,
      high = 1;
    for (const k of axes) {
      const delta = b[k] - a[k];
      if (Math.abs(delta) < 1e-10) {
        if (a[k] < min[k] || a[k] > max[k]) return null;
        continue;
      }
      const t = (min[k] - a[k]) / delta,
        u = (max[k] - a[k]) / delta;
      low = Math.max(low, Math.min(t, u));
      high = Math.min(high, Math.max(t, u));
      if (high - low < 1e-9) return null;
    }
    const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
    return [at(low), at(high)];
  }
  const kinds = {
    wall: 'Ściana',
    door: 'Drzwi',
    glass: 'Okno',
    slab: 'Strop',
    lintel: 'Nadproże',
    stair: 'Schody',
    roofWindow: 'Okno dachowe',
    frame: 'Rama',
    groundCeiling: 'Sufit',
    flatCeiling: 'Sufit',
    ceiling: 'Skos',
  };
  const obstacles = [];
  for (const o of core.objects.values()) {
    if (!kinds[o.k]) continue;
    const offset = o.absoluteY ? 0 : elevation(o.l);
    const corners = o.verts || [
      [o.x - o.w / 2, o.y, o.z - o.d / 2],
      [o.x + o.w / 2, o.y + o.h, o.z + o.d / 2],
    ];
    const bound = (fn, epsilon) =>
      Object.fromEntries(
        axes.map((k, i) => [k, fn(...corners.map((v) => v[i])) + (i === 1 ? offset : 0) + epsilon]),
      );
    obstacles.push({
      min: bound(Math.min, 1e-6),
      max: bound(Math.max, -1e-6),
      name: kinds[o.k] + ' ' + o.uid,
    });
  }
  // The entire segment must be covered by coplanar faces. Merge intervals so
  // adjacent ceiling panels work, but a gap (e.g. a doorway) cannot be crossed.
  function supported(a, b, floor) {
    const eps = 1e-6,
      ranges = [];
    for (const s of supports) {
      if (s.o.l !== floor) continue;
      const local = (p) => ({ ...p, y: p.y - elevation(floor) });
      const inPlane = (p) => distance(local(p), core.mounts.projectOnto(s, local(p))) <= eps;
      if (!inPlane(a) || !inPlane(b)) continue;
      const min = {},
        max = {};
      for (const k of axes) {
        const values = s.corners.map((v) => v[k] + (k === 'y' ? elevation(floor) : 0));
        min[k] = Math.min(...values) - eps;
        max[k] = Math.max(...values) + eps;
      }
      const part = clip(a, b, min, max);
      if (!part) continue;
      if (s.axis && part.some((p) => local(p).y > (floor ? ceilLine(p.z) : 2.68) + 2 * eps)) continue;
      ranges.push(part.map((p) => distance(a, p)));
    }
    let covered = 0;
    for (const [lo, hi] of ranges.sort((x, y) => x[0] - y[0])) {
      if (lo > covered + eps) return false;
      covered = Math.max(covered, hi);
    }
    return ranges.length > 0 && covered + eps >= distance(a, b);
  }
  function measure(points, error = '') {
    const segments = points.slice(1).map((b, i) => ({ a: points[i], b, length: distance(points[i], b) }));
    const length = segments.reduce((n, s) => n + s.length, 0);
    return { points, segments, length, total: length, error };
  }
  // Return the station of a port on the polyline, never an off-corridor connector.
  function station(line, port) {
    if (!port) return null;
    const p = world(port);
    let offset = 0;
    for (const { a, b, length } of line.segments) {
      const t = Math.max(
        0,
        Math.min(1, axes.reduce((sum, k) => sum + (p[k] - a[k]) * (b[k] - a[k]), 0) / (length * length)),
      );
      const q = Object.fromEntries(axes.map((k) => [k, a[k] + (b[k] - a[k]) * t]));
      if (distance(p, q) <= 0.001) return { q, offset: offset + t * length };
      offset += length;
    }
    return null;
  }
  function cableGeometry(item, network, ports) {
    const points = [];
    for (const ref of item.route) {
      const channel = network.corridors.find((c) => c.id === ref.corridorId);
      if (!channel) return measure([], 'Wybierz zapisany korytarz.');
      const path = geometry(channel, network, ports).points;
      if (ref.reverse) path.reverse();
      if (points.length && distance(points.at(-1), path[0]) > 1e-6)
        return measure([], 'Końce korytarzy muszą się stykać. Sprawdź kierunek.');
      points.push(...path.slice(points.length ? 1 : 0));
    }
    if (!points.length) return measure([], 'Dodaj korytarz lub zaakceptuj propozycję.');
    const line = measure(points),
      start = station(line, ports.get(item.from)),
      end = station(line, ports.get(item.to));
    if (!start || !end) return measure([], 'Oba przyłącza muszą leżeć na wybranej trasie.');
    if (start.offset >= end.offset) return measure([], 'Sprawdź kierunek korytarza i kolejność A → B.');
    const path = [start.q];
    let offset = 0;
    for (const segment of line.segments) {
      offset += segment.length;
      if (offset > start.offset + 1e-9 && offset < end.offset - 1e-9) path.push(segment.b);
    }
    path.push(end.q);
    const g = measure(path);
    g.total += item.reserveM || 0;
    return g;
  }
  function geometry(item, network, ports) {
    if (item.typeId) return cableGeometry(item, network, ports);
    const points = [];
    function append(p, style) {
      const previous = points.at(-1);
      if (!previous) {
        points.push(p);
        return;
      }
      if (style === 'direct') {
        if (distance(previous, p) > 1e-9) points.push(p);
        return;
      }
      for (const axis of style) {
        const last = points.at(-1);
        if (Math.abs(last[axis] - p[axis]) > 1e-9) points.push({ ...last, [axis]: p[axis] });
      }
    }
    for (const anchor of item.route) append(world(anchor), item.style);
    const g = measure(points),
      floor = item.route[0]?.floor;
    if (item.route.some((p) => p.floor !== floor) || g.segments.some(({ a, b }) => !supported(a, b, floor))) {
      g.error =
        'Odcinek wychodzi poza ścianę lub sufit. Dodaj punkt na styku powierzchni albo zmień prowadzenie.';
    }
    return g;
  }
  function collisions(geometry) {
    const result = [];
    geometry.segments.forEach(({ a, b }, i) => {
      for (const o of obstacles) if (clip(a, b, o.min, o.max)) result.push({ segment: i + 1, name: o.name });
    });
    return result;
  }
  function propose(cable, network, ports, filter) {
    let best = null;
    for (const c of network.corridors) {
      if (filter && c.id !== filter) continue;
      for (const reverse of [false, true]) {
        const route = [{ corridorId: c.id, reverse }];
        const g = geometry({ ...cable, route }, network, ports);
        if (g.length && (!best || g.length < best.length)) best = { route, length: g.length };
      }
    }
    return best;
  }
  const label = (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= 60;
  const point = (p) =>
    p &&
    core.floors.has(p.floor) &&
    axes.every((k) => Number.isFinite(p[k]) && Math.abs(p[k]) <= 100) &&
    p.y >= 0 &&
    p.y <= 3 &&
    core.mounts.surfaces.get(p.surfaceId)?.o.l === p.floor &&
    core.mounts.surfaces.get(p.surfaceId).kind !== 'floor' &&
    core.mounts.contains(core.mounts.surfaces.get(p.surfaceId), p);
  function valid(n, placements = []) {
    if (
      n?.version !== 1 ||
      !Array.isArray(n.cables) ||
      !Array.isArray(n.corridors) ||
      !Array.isArray(placements)
    )
      return false;
    const ids = new Set(),
      corridors = new Set();
    const ports = endpoints(placements);
    for (const c of [...n.corridors, ...n.cables]) {
      if (
        typeof c?.id !== 'string' ||
        !/^route-[a-f0-9-]{36}$/.test(c.id) ||
        ids.has(c.id) ||
        !styles.includes(c.style) ||
        !Array.isArray(c.route)
      )
        return false;
      ids.add(c.id);
    }
    for (const c of n.corridors) {
      if (
        'typeId' in c ||
        !label(c.name) ||
        'from' in c ||
        'to' in c ||
        c.route.length < 2 ||
        !c.route.every((p) => point(p) && !('corridorId' in p))
      )
        return false;
      const g = geometry(c, n, ports);
      if (!g.length || g.error) return false;
      corridors.add(c.id);
    }
    return n.cables.every(
      (c) =>
        label(c.circuit) &&
        ports.has(c.from) &&
        ports.has(c.to) &&
        c.from !== c.to &&
        types.some((t) => t.id === c.typeId) &&
        Number.isSafeInteger(c.cores) &&
        c.cores > 0 &&
        ((!('source' in c) && !('status' in c)) || core.installation.provenance(c)) &&
        Number.isFinite(c.sectionMm2) &&
        c.sectionMm2 > 0 &&
        Number.isFinite(c.reserveM) &&
        c.reserveM >= 0 &&
        c.route.length > 0 &&
        c.route.every(
          (p) =>
            p &&
            typeof p === 'object' &&
            corridors.has(p.corridorId) &&
            typeof p.reverse === 'boolean' &&
            Object.keys(p).length === 2,
        ) &&
        geometry(c, n, ports).length > 0,
    );
  }
  return {
    surfacePoint,
    empty,
    types,
    defaults,
    endpoints,
    elevation,
    geometry,
    collisions,
    clip,
    propose,
    valid,
  };
}
house.routing = createCableRouting(house);
