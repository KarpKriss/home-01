// The graph is rebuilt from the project. Device ownership never bridges terminals.
function createInstallationGraph(core) {
  const initial = { version: 1, rows: 2, slots: 12, circuits: [] };
  const phases = ['L1', 'L2', 'L3'];
  const roles = [...phases, 'N', 'PE'];
  const pin = (owner, terminal) => JSON.stringify([owner, terminal]);
  const label = (s, n = 80) => typeof s === 'string' && s.trim().length > 0 && s.length <= n;
  const integer = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;
  const provenance = (p) => label(p?.source, 240) && ['demo', 'unverified', 'verified'].includes(p.status);
  function inventory(placements = []) {
    const result = new Map();
    for (const entry of core.catalog.instances.values()) {
      const t = core.catalog.types.get(entry.typeId);
      if (!t.terminals.length || t.category === 'cable') continue;
      const point =
        entry.pointId || core.fixtures.get(entry.id)?.id || core.catalog.instances.get(entry.feedId)?.pointId;
      const pos = core.objects.get(entry.objectIds[0]);
      result.set(entry.id, {
        id: entry.id,
        kind: t.category,
        name: [t.name, point || entry.id, entry.room].filter(Boolean).join(' · '),
        terminals: t.terminals,
        point,
        objectIds: entry.objectIds,
        floor: entry.floor,
        x: pos.x,
        y: pos.y + pos.h / 2,
        z: pos.z,
      });
    }
    for (const p of placements) {
      const types = p.modules.map((id) => core.catalog.types.get(id));
      const terminals = types.flatMap((t, i) =>
        t.terminals.map((k) => (types.length === 1 ? k : i + 1 + ' · ' + t.name + ' · ' + k)),
      );
      if (terminals.length)
        result.set(p.id, {
          ...p,
          kind: types[0].category,
          point: p.id,
          terminals,
          name: types.map((t) => t.name).join(' + ') + ' · ' + p.id.slice(-6),
        });
    }
    return result;
  }
  function build(data, placements = [], routing = { cables: [] }) {
    const check = (v, msg) => {
      if (!v) throw Error(msg);
    };
    check(
      data?.version === 1 &&
        integer(data.rows, 24) &&
        integer(data.slots, 72) &&
        Array.isArray(data.circuits),
      'Sprawdź rozmiar rozdzielnicy.',
    );
    const available = inventory(placements),
      used = new Set(),
      names = new Set(),
      occupied = new Map(),
      wires = new Set(),
      graphs = new Map();
    const cables = new Map(routing.cables.map((c) => [c.id, c]));
    const unique = (id) => {
      check(
        typeof id === 'string' && /^[a-z0-9._-]{1,100}$/i.test(id) && !used.has(id),
        'Nieprawidłowy lub powtórzony identyfikator.',
      );
      used.add(id);
    };
    for (const c of data.circuits) {
      unique(c.id);
      check(label(c.name, 60) && !names.has(c.name.trim().toLowerCase()), 'Podaj unikalną nazwę obwodu.');
      names.add(c.name.trim().toLowerCase());
      check(
        (phases.includes(c.phase) || c.phase === '3F') &&
          Array.isArray(c.members) &&
          Array.isArray(c.devices) &&
          Array.isArray(c.edges),
        'Nieprawidłowe dane obwodu.',
      );
      const devices = new Map(),
        nodes = new Map(),
        adjacency = new Map(),
        pairs = new Set();
      const allowed = c.phase === '3F' ? roles : [c.phase, 'N', 'PE'];
      function add(device) {
        unique(device.id);
        devices.set(device.id, device);
        for (const terminal of device.terminals) {
          const key = pin(device.id, terminal);
          const tag = terminal.split(' · ').at(-1);
          const role = roles.includes(tag) ? tag : null;
          nodes.set(key, { key, terminal, owner: device.id, role });
          adjacency.set(key, new Set());
        }
      }
      const source = 'source-' + c.id;
      add({ id: source, name: 'Zasilanie · ' + c.phase, kind: 'source', terminals: allowed });
      for (const id of c.members) {
        check(available.has(id), 'Brak przypisanego komponentu lub jego zacisków.');
        add(available.get(id));
      }
      for (const d of c.devices) {
        check(label(d.name), 'Podaj oznaczenie elementu.');
        if (d.kind === 'junction') {
          add({ id: d.id, name: d.name, kind: d.kind, terminals: ['J'] });
          continue;
        }
        const t = core.catalog.types.get(d.typeId);
        check(d.kind === 'protection' && t?.category === 'protection', 'Wybierz zabezpieczenie z katalogu.');
        check(
          integer(d.row, data.rows) &&
            integer(d.slot, data.slots) &&
            integer(d.width, data.slots) &&
            d.slot + d.width - 1 <= data.slots,
          'Urządzenie wychodzi poza szynę DIN.',
        );
        check(
          provenance(d) &&
            typeof d.rating === 'string' &&
            d.rating.length <= 120 &&
            (d.status !== 'verified' || label(d.rating, 120)),
          'Podaj źródło i parametry przed potwierdzeniem weryfikacji.',
        );
        for (let i = d.slot; i < d.slot + d.width; i++) {
          const cell = d.row + '/' + i;
          check(!occupied.has(cell), 'Zajęty moduł DIN ' + cell + '.');
          occupied.set(cell, { device: d, circuit: c.id });
        }
        add({
          id: d.id,
          kind: d.kind,
          name: d.name,
          typeId: d.typeId,
          rating: d.rating,
          status: d.status,
          source: d.source,
          row: d.row,
          slot: d.slot,
          width: d.width,
          terminals: t.terminals,
        });
      }
      for (const e of c.edges) {
        unique(e.id);
        const a = nodes.get(e.a),
          b = nodes.get(e.b);
        check(a && b && a !== b, 'Wybierz dwa różne zaciski tego obwodu.');
        check(allowed.includes(e.role), 'Rola żyły nie pasuje do faz obwodu.');
        const internal = e.kind === 'internal';
        check(
          internal ? a.owner === b.owner : e.kind === 'core' && a.owner !== b.owner,
          'Mostek wewnętrzny wymaga jednego elementu, a żyła dwóch różnych.',
        );
        const pair = JSON.stringify([e.a, e.b].sort());
        check(!pairs.has(pair), 'Takie połączenie już istnieje.');
        pairs.add(pair);
        for (const n of [a, b]) {
          check(!n.role || n.role === e.role, 'Na tym zacisku jest już inna rola żyły.');
          n.role = e.role;
        }
        if (e.cableId != null || e.core != null) {
          const cable = cables.get(e.cableId);
          check(!internal && cable && integer(e.core, cable.cores), 'Brak przewodu lub wskazanej żyły.');
          const x = devices.get(a.owner).point,
            y = devices.get(b.owner).point;
          check(
            (cable.from === x && cable.to === y) || (cable.from === y && cable.to === x),
            'Końce fizycznej trasy nie pasują do komponentów.',
          );
          const key = e.cableId + '/' + e.core;
          check(!wires.has(key), 'Żyła jest już zajęta.');
          wires.add(key);
        }
        adjacency.get(e.a).add(e.b);
        adjacency.get(e.b).add(e.a);
      }
      const reached = new Set(allowed.map((k) => pin(source, k)));
      for (const key of reached) for (const next of adjacency.get(key)) reached.add(next);
      const free = [...nodes.values()].filter((n) => !adjacency.get(n.key).size);
      const disconnected = [...devices.values()].filter(
        (d) => d.id !== source && !d.terminals.some((k) => reached.has(pin(d.id, k))),
      );
      // A parent vertex owns terminals, but is never a conducting shortcut between them.
      const vertices = new Map(devices);
      for (const [key, n] of nodes) vertices.set(key, { ...n, kind: 'terminal' });
      graphs.set(c.id, {
        circuit: c,
        allowed,
        devices,
        nodes,
        vertices,
        adjacency,
        reached,
        free,
        disconnected,
      });
    }
    return { available, occupied, graphs, used };
  }
  function valid(data, placements, routing) {
    try {
      build(data, placements, routing);
      return true;
    } catch {
      return false;
    }
  }
  return { initial, build, valid, provenance, pin, roles };
}
if (typeof module !== 'undefined' && module.exports) module.exports = createInstallationGraph;
else house.installation = createInstallationGraph(house);
