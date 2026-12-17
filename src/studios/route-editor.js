function createRouteEditor(core, signal, context) {
  const api = core.routing;
  const el = (k) => $('rt' + k);
  const bind = (id, fn, event = 'click') => el(id).addEventListener(event, fn, { signal });
  const mobile = () => matchMedia('(max-width:980px)').matches;
  const meters = (n) =>
    n.toLocaleString('pl-PL', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' m';
  const mm = (v) => +(v * 1000).toFixed(4);
  let network = core.project.read('routing'),
    ports = api.endpoints(core.project.read('placements'));
  let draft = null,
    corridor = false,
    proposal = null,
    drawMode = false,
    hover = null,
    press = null,
    selected = -1;
  let paths = [],
    preview = null;
  const id = () => 'route-' + crypto.randomUUID();
  const current = () => proposal || draft;
  const all = () => [...network.cables, ...network.corridors];
  const saved = () => all().find((c) => c.id === draft?.id);
  const viaName = (anchor) =>
    network.corridors.find((c) => c.id === anchor.corridorId).name + (anchor.reverse ? ' ←' : ' →');
  const mapName = (c) => (c.typeId ? c.circuit + ' · ' + c.id.slice(-5) : c.name);
  const option = (text, id) => new Option(text, id);
  const axes = ['X', 'Y', 'Z'];
  el('Type').replaceChildren(...api.types.map((t) => option(t.name, t.id)));
  function index() {
    const empty = !network.corridors.length;
    for (const key of ['New', 'FromLibrary']) {
      el(key).disabled = empty;
      el(key).title = empty
        ? 'Najpierw zapisz korytarz na ścianie lub suficie.'
        : 'Dodaj przewód w korytarzu';
    }
    el('FromLibrary').textContent = empty ? 'Najpierw zapisz korytarz' : 'Dodaj do korytarza';
    paths = all().map((item) => ({ item, g: api.geometry(item, network, ports) }));
    const cables = paths.filter((a) => a.item.typeId);
    el('List').replaceChildren(
      option('Trasy · ' + cables.length + '   /   Korytarze · ' + network.corridors.length, ''),
      ...paths.map(({ item, g }) =>
        option((item.typeId ? '→ ' : '┄ ') + mapName(item) + ' · ' + meters(g.length), item.id),
      ),
    );
    el('List').hidden = !paths.length;
    const sum = (k) => cables.reduce((a, b) => a + b.g[k], 0);
    el('Totals').textContent = cables.length
      ? 'Geometria ' +
        meters(sum('length')) +
        '\nZapas ' +
        meters(sum('total') - sum('length')) +
        ' · Razem ' +
        meters(sum('total'))
      : empty
        ? 'Najpierw dodaj korytarz na ścianie lub suficie.'
        : '';
  }
  function track(on) {
    drawMode = on;
    press = hover = null;
    stage.classList.toggle('routing', on);
    el('Draw').textContent = corridor
      ? on
        ? 'Zakończ rysowanie'
        : 'Rysuj na modelu'
      : on
        ? 'Koniec wyboru'
        : 'Wskaż A i B';
    el('Back').textContent = corridor ? 'Cofnij punkt' : 'Cofnij korytarz';
    el('Draw').setAttribute('aria-pressed', String(on));
    if (on) delete document.body.dataset.drawer;
    draw();
  }
  function close() {
    if (!draft) return;
    track(false);
    draft = proposal = preview = null;
    el('Editor').hidden = true;
    el('List').value = '';
    if (context.edit()) $('esHint').textContent = 'Edycja · Wybierz punkt lub dodaj komponent';
    context.properties();
  }
  function refresh() {
    el('Tools').hidden = !context.edit();
    if (!context.edit()) close();
    if (!draft) return;
    hover = null;
    if (el('Surface').disabled && context.view() !== 'wall') el('Surface').value = 'auto';
    el('Surface').disabled = context.view() === 'wall';
    if (el('Surface').disabled) el('Surface').value = 'wall';
    values();
    help();
  }
  function help() {
    el('Help').textContent = corridor
      ? !drawMode
        ? 'Rysuj na modelu lub wpisz współrzędne na powierzchni.'
        : selected >= 0
          ? 'Wskaż nową pozycję punktu.'
          : 'Klikaj punkty na ścianach lub suficie. Alt pomija przyciąganie.'
      : 'Wybierz A i B na korytarzu. Dołącz korytarz lub zaakceptuj propozycję.';
    $('esHint').textContent = proposal
      ? 'Propozycja trasy · zaakceptuj lub odrzuć szkic'
      : el('Help').textContent;
  }
  function open(item, isCorridor = false, type = api.types[0]) {
    if (!context.active() || !context.edit()) return;
    if (!item && !isCorridor && !network.corridors.length) return;
    context.closePlacement();
    corridor = item ? !item.typeId : isCorridor;

    draft = item
      ? structuredClone(item)
      : {
          id: id(),
          style: 'xzy',
          route: [],
          ...(corridor
            ? { name: 'Korytarz ' + (network.corridors.length + 1) }
            : {
                typeId: type.id,
                cores: api.defaults(type),
                sectionMm2: null,
                reserveM: 0,
                circuit: '',
                from: '',
                to: '',
              }),
        };
    proposal = null;
    selected = -1;
    el('Visible').checked = true;
    el('Surface').value = 'auto';
    el('Title').textContent = corridor ? 'Korytarz instalacyjny' : 'Trasa przewodu';
    el('Editor').hidden = false;
    el('NameRow').hidden = !corridor;
    el('Name').value = draft.name || '';
    el('List').value = item?.id || '';
    el('Style').value = draft.style;
    el('Delete').hidden = !item;
    el('Suggest').hidden = !network.corridors.length;
    el('Via').replaceChildren(
      option('Najkrótsza przez korytarz', ''),
      ...network.corridors.map((c) => option(c.name, c.id)),
    );
    for (const key of ['From', 'To']) {
      el(key).replaceChildren(
        option('Wskaż na modelu', ''),
        ...[...ports].map(([key, p]) => option(p.name, key)),
      );
      el(key).value = draft[key.toLowerCase()] || '';
    }
    for (const [key, field] of Object.entries({
      Type: 'typeId',
      Size: 'sectionMm2',
      Cores: 'cores',
      Circuit: 'circuit',
      Reserve: 'reserveM',
    }))
      el(key).value = draft[field] ?? '';
    for (const key of ['Style', 'Surface']) el(key).closest('label').hidden = !corridor;
    if (!corridor) {
      draft.source ??= item ? 'Starszy projekt · brak źródła' : 'Wpis użytkownika';
      draft.status ??= 'unverified';
      el('Source').value = draft.source;
      el('Status').value = draft.status;
    }
    track(!item);
    refresh();
    nodes();
    context.properties();
    $('esRight').scrollTop = 0;
    if (mobile()) document.body.dataset.drawer = 'right';
  }
  function values() {
    const p = draft.route[selected];
    el('Values').hidden = !corridor;
    el('Set').hidden = !corridor && !p;
    el('Remove').disabled = !p;
    el('Set').textContent = p?.corridorId ? 'Odwróć' : p ? 'Zmień XYZ' : 'Dodaj XYZ';
    const floor = p?.floor ?? mode;
    el('Floor').textContent = core.floors.get(floor).name + ' · Y nad posadzką';
    for (const a of axes) el(a).value = p && !p.corridorId ? mm(p[a.toLowerCase()]) : a === 'Y' ? 1000 : 0;
  }
  function nodes() {
    el('Nodes').replaceChildren(
      option(corridor ? '＋ Następny punkt' : 'Korytarze trasy · ' + draft.route.length, '-1'),
      ...draft.route.map((p, i) =>
        option(
          i +
            1 +
            '. ' +
            (p.corridorId
              ? viaName(p)
              : core.floors.get(p.floor).name + ' · ' + [p.x, p.y, p.z].map(mm).join(' / ')),
          i,
        ),
      ),
    );
    el('Nodes').value = String(selected);
    el('Back').disabled = !draft.route.length;
    values();
    report();
  }
  function patch() {
    const key = corridor ? 'corridors' : 'cables';
    return {
      ...network,
      [key]: saved() ? network[key].map((c) => (c.id === draft.id ? draft : c)) : [...network[key], draft],
    };
  }
  function report() {
    const item = current();
    preview = api.geometry(item, network, ports);
    const hits = api.collisions(preview);
    const endOK = draft.from && draft.to && draft.from !== draft.to;
    const users = network.cables.filter((c) => c.route.some((p) => p.corridorId === draft.id));
    let reason = preview.error;
    if (corridor) {
      if (!draft.name.trim()) reason = 'Podaj nazwę.';
      else if (!preview.length) reason = 'Dodaj dwa różne punkty na ścianie lub suficie.';
      else if (!reason && users.length) {
        const next = patch();
        if (users.some((c) => api.geometry(c, next, ports).error))
          reason = 'Zmiana odłączyłaby przewód od korytarza. Najpierw zmień trasę przewodu.';
      }
    } else if (!endOK) reason = 'Wybierz dwa różne przyłącza.';
    else if (!reason) {
      if (!draft.circuit.trim()) reason = 'Podaj ID obwodu.';
      else if (
        !(draft.sectionMm2 > 0) ||
        !Number.isSafeInteger(draft.cores) ||
        draft.cores < 1 ||
        !(draft.reserveM >= 0)
      )
        reason = 'Uzupełnij przekrój, żyły i zapas.';
    }
    if (!corridor && !core.installation.provenance(draft)) reason = 'Uzupełnij źródło danych przekroju.';
    el('Review').hidden = !proposal;
    el('Drawing').hidden = !!proposal;
    el('Cable').hidden = corridor || !!proposal;
    el('Propose').disabled = !endOK;
    el('Append').disabled = !el('Via').value;
    el('Insert').hidden = !corridor || selected < 0;
    el('Nodes').title = el('Nodes').selectedOptions[0]?.textContent || '';
    el('From').title = el('From').selectedOptions[0]?.textContent || '';
    el('To').title = el('To').selectedOptions[0]?.textContent || '';
    el('Save').disabled = !!proposal || !!reason;
    el('Delete').disabled = !!proposal;
    el('Summary').textContent = [
      proposal ? viaName(proposal.route[0]) : '',
      'Geometria · ' + meters(preview.length),
      corridor
        ? 'Przewody w korytarzu · ' + users.length
        : 'Zapas ' + meters(item.reserveM || 0) + ' · Razem ' + meters(preview.total),
      hits.length ? '⚠ Możliwe kolizje · ' + hits.length + '\n' + hits[0].name : '',
      reason,
    ]
      .filter(Boolean)
      .join('\n');
    el('Lengths').textContent = preview.segments
      .map((s, i) => 'S' + (i + 1) + ' · ' + meters(s.length))
      .concat(hits.map((h) => '⚠ S' + h.segment + ' · ' + h.name))
      .join('\n');
    help();
    draw();
  }
  function insert(p) {
    if (selected < 0) draft.route.push(p);
    else draft.route[selected] = p;
    selected = -1;
    hover = null;
    nodes();
  }
  function erase(i) {
    if (!draft.route.length) return;
    draft.route.splice(i, 1);
    selected = -1;
    nodes();
  }
  bind('New', () => open());
  bind('FromLibrary', () => {
    const t = core.catalog.types.get($('mountFromType').dataset.typeId);
    if (t?.category === 'cable') {
      $('componentLibrary').close();
      open(null, false, t);
    }
  });
  bind('NewPath', () => open(null, true));
  bind(
    'List',
    () => {
      const item = all().find((c) => c.id === el('List').value);
      if (item) open(item);
      else close();
    },
    'change',
  );
  bind('Close', close);
  bind('Visible', () => draw(), 'change');
  bind(
    'Nodes',
    () => {
      selected = +el('Nodes').value;
      values();
      report();
    },
    'change',
  );
  bind('Draw', () => {
    track(!drawMode);
    help();
  });
  bind('Set', () => {
    const old = draft.route[selected];
    if (old?.corridorId) return insert({ ...old, reverse: !old.reverse });
    if (!corridor) return;
    const [x, y, z] = axes.map((k) => el(k).valueAsNumber / 1000);
    if (![x, y, z].every((v) => Number.isFinite(v) && Math.abs(v) <= 100) || y < 0 || y > 3) {
      el('Summary').textContent = 'Sprawdź współrzędne. Y od 0 do 3000 mm.';
      return;
    }
    const p = api.surfacePoint(
      { floor: old?.floor ?? mode, x, y, z },
      el('Surface').value,
      0.001,
      context.view() === 'wall' ? +$('esWall').value : null,
    );
    if (!p) {
      el('Summary').textContent = 'Punkt musi leżeć na ścianie lub suficie. Sprawdź X, Y i Z.';
      return;
    }
    insert(p);
  });
  bind('Insert', () => {
    const p = draft.route[selected];
    if (!corridor || !p) return;
    draft.route.splice(selected, 0, { ...p });
    nodes();
  });
  bind('Via', report, 'change');
  bind('Append', () => {
    if (el('Via').value) {
      const corridorId = el('Via').value;
      const previous = draft.route.at(-1);
      const best = api.propose(draft, network, ports, corridorId);
      let reverse = best?.route[0].reverse ?? false;
      if (previous) {
        const tail = network.corridors
          .find((c) => c.id === previous.corridorId)
          .route.at(previous.reverse ? 0 : -1);
        const end = network.corridors.find((c) => c.id === corridorId).route.at(-1);
        reverse =
          end.floor === tail.floor && Math.hypot(end.x - tail.x, end.y - tail.y, end.z - tail.z) <= 1e-6;
      }
      draft.route.push({ corridorId, reverse });
      selected = -1;
      nodes();
    }
  });
  bind('Back', () => erase(-1));
  bind('Remove', () => erase(selected));
  for (const key of [
    'Source',
    'Status',
    'Name',
    'Circuit',
    'Reserve',
    'Cores',
    'Size',
    'Style',
    'Type',
    'From',
    'To',
  ]) {
    bind(
      key,
      () => {
        const field = { Size: 'sectionMm2', Type: 'typeId', Reserve: 'reserveM' }[key] || key.toLowerCase();
        draft[field] = el(key).type === 'number' ? el(key).valueAsNumber : el(key).value;
        if (['Type', 'Size', 'Cores', 'Source'].includes(key) && draft.status === 'verified')
          el('Status').value = draft.status = 'unverified';
        if (key === 'Type')
          el('Cores').value = draft.cores = api.defaults(core.catalog.types.get(draft.typeId));
        report();
      },
      'input',
    );
  }
  bind('Propose', () => {
    const best = api.propose(draft, network, ports, el('Via').value);
    if (!best) {
      el('Summary').textContent = 'Brak korytarza obejmującego oba przyłącza. Sprawdź końce A i B.';
      return;
    }
    proposal = { ...draft, route: best.route };
    track(false);
    report();
  });
  bind('Reject', () => {
    proposal = null;
    report();
  });
  bind('Accept', () => {
    draft = proposal;
    proposal = null;
    selected = -1;
    nodes();
  });
  bind('Save', () => {
    if (proposal || !draft) return;
    const next = patch();
    if (!api.valid(next, core.project.read('placements'))) {
      el('Summary').textContent = 'Sprawdź parametry, punkty i długość trasy.';
      return;
    }
    if (!core.installation.valid(core.project.read('installation'), core.project.read('placements'), next)) {
      el('Summary').textContent = 'Trasa ma przypisane żyły. Sprawdź połączenia w rozdzielnicy.';
      return;
    }
    close();
    core.edit({ routing: next });
  });
  bind('Delete', () => {
    if (corridor && network.cables.some((c) => c.route.some((p) => p.corridorId === draft.id))) {
      el('Summary').textContent = 'Korytarz jest używany. Najpierw usuń jego odwołania w trasach.';
      return;
    }
    const key = corridor ? 'corridors' : 'cables';
    const next = { ...network, [key]: network[key].filter((c) => c.id !== draft.id) };
    if (!core.installation.valid(core.project.read('installation'), core.project.read('placements'), next)) {
      el('Summary').textContent = 'Trasa ma przypisane żyły. Sprawdź połączenia w rozdzielnicy.';
      return;
    }
    close();
    core.edit({ routing: next });
  });
  core.events.on(
    'project:changed',
    (state) => {
      const next = api.endpoints(state.placements);
      if (
        JSON.stringify(network) === JSON.stringify(state.routing) &&
        JSON.stringify([...next]) === JSON.stringify([...ports])
      )
        return;
      close();
      network = state.routing;
      ports = next;
      index();
    },
    signal,
  );
  index();

  function locate(e) {
    const r = stage.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top,
      c = cam();
    const wall = context.view() === 'wall' ? core.wallViews.get(+$('esWall').value) : null;
    let best = 14,
      hit = null;
    const markers = new Map(context.markers().map((m) => [m.id, m]));
    if (!e.altKey)
      for (const [id, p] of ports) {
        if (
          p.floor !== mode ||
          (corridor &&
            el('Surface').value !== 'auto' &&
            core.mounts.surfaces.get(p.surfaceId).kind !== el('Surface').value) ||
          (wall && (p.wall ? p.wall !== wall.id : Math.abs(p[wall.axis] - wall.coord) > 0.09))
        )
          continue;
        const [sx, sy] = project(p.x, p.y, p.z, c),
          m = markers.get(id);
        const d = Math.min(Math.hypot(sx - x, sy - y), m ? Math.hypot(m.x - x, m.y - y) : Infinity);
        if (d < best) {
          best = d;
          hit = { id, p: { x: p.x, y: p.y, z: p.z, floor: mode, surfaceId: p.surfaceId } };
        }
      }
    if (corridor && !e.altKey && !hit) {
      for (const path of network.corridors) {
        if (path.id === draft.id) continue;
        for (const p of [path.route[0], path.route.at(-1)]) {
          const s = core.mounts.surfaces.get(p.surfaceId);
          if (
            p.floor !== mode ||
            (wall && !core.mounts.viewOf(s, p, wall.id)) ||
            (el('Surface').value !== 'auto' && s.kind !== el('Surface').value)
          )
            continue;
          const [sx, sy] = project(p.x, p.y, p.z, c);
          const d = Math.hypot(sx - x, sy - y);
          if (d < best) {
            best = d;
            hit = { id: path.id, p: { ...p } };
          }
        }
      }
    }
    if (hit) return hit;
    if (!corridor) return null;
    const k = el('Surface').value;
    const kinds = wall ? ['wall'] : k === 'auto' ? ['wall', 'ceiling'] : [k];
    for (const kind of kinds) {
      const h = el('Y').valueAsNumber / 1000;
      const target = core.mounts.pick(x, y, kind, Number.isFinite(h) ? h : 1, wall?.id, c.s);
      if (target) {
        const { q, s } = target;
        return { p: { floor: mode, x: q.x, y: q.y, z: q.z, surfaceId: s.id } };
      }
    }
    return null;
  }
  function choose(hit) {
    if (!hit) {
      el('Help').textContent = corridor ? 'Wskaż ścianę lub sufit.' : 'Wskaż przyłącze leżące na korytarzu.';
      return;
    }
    if (!corridor) {
      if (!hit.id) return;
      if (draft.from && draft.to) el('From').value = el('To').value = draft.from = draft.to = '';
      const key = draft.from ? 'To' : 'From';
      if (draft.from === hit.id || draft.to === hit.id) return;
      el(key).value = draft[key.toLowerCase()] = hit.id;
      if (draft.to && draft.from) {
        track(false);
        if (mobile()) document.body.dataset.drawer = 'right';
      }
      report();
      return;
    }
    if (selected >= 0 && draft.route[selected].corridorId) return;
    insert(hit.p);
  }
  const on = (key, fn) => stage.addEventListener(key, fn, { signal, capture: true });
  on('pointerdown', (e) => {
    if (!drawMode || e.button !== 0 || e.shiftKey || e.target.closest('button,.tools')) return;
    press = e.pointerId;
    stage.setPointerCapture(press);
    e.stopImmediatePropagation();
  });
  on('pointermove', (e) => {
    if (!drawMode || e.shiftKey || e.target.closest('button,.tools')) return;
    hover = locate(e);
    draw();
  });
  on('pointerup', (e) => {
    if (press !== e.pointerId) return;
    press = hover = null;
    e.stopImmediatePropagation();
    choose(locate(e));
  });
  on('pointerleave', () => {
    if (hover) {
      hover = null;
      draw();
    }
  });
  on('pointercancel', () => {
    press = hover = null;
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (draft && e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (proposal) {
          proposal = null;
          report();
        } else if (drawMode) {
          track(false);
          help();
        } else close();
      }
    },
    { signal },
  );
  function render(c) {
    if (!el('Visible').checked || (!paths.length && !draft)) return;
    const floorY = api.elevation(mode);
    const min = { x: -100, y: floorY, z: -100 },
      max = { x: 100, y: floorY + 3, z: 100 };
    if (context.view() === 'wall') {
      const v = core.wallViews.get(+$('esWall').value);
      if (!v) return;
      const along = v.axis === 'x' ? 'z' : 'x';
      min[v.axis] = v.coord - 0.09;
      max[v.axis] = v.coord + 0.09;
      min[along] = v.lo;
      max[along] = v.hi;
    }
    const screen = (p) => project(p.x, p.y - floorY, p.z, c);
    oc.save();
    oc.lineCap = 'round';
    oc.font = 'bold 11px system-ui';
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    function tag(x, y, text, color) {
      const w = oc.measureText(text).width + 12;
      oc.fillStyle = '#111922';
      oc.fillRect(x - w / 2, y - 9, w, 18);
      oc.fillStyle = color;
      oc.fillText(text, x, y);
    }
    function paint(item, g, active) {
      const channel = !item.typeId;
      const highlighted = context.highlighted(item.id);
      const color = g.error ? '#ff9c87' : active || highlighted ? '#ffcd76' : channel ? '#83e3d5' : '#88dfff';
      let longest = 0,
        label = null;
      oc.globalAlpha = active || highlighted ? 1 : context.focused() ? 0.28 : draft ? 0.48 : 1;
      for (const { a, b } of g.segments) {
        const part = api.clip(a, b, min, max);
        if (!part) continue;
        const [x, y] = screen(part[0]),
          [u, v] = screen(part[1]);
        const d = Math.hypot(u - x, v - y),
          cx = (x + u) / 2,
          cy = (y + v) / 2;
        if (d >= longest) {
          longest = d;
          label = [cx, cy];
        }
        oc.beginPath();
        oc.moveTo(x, y);
        oc.lineTo(u, v);
        oc.setLineDash(channel ? [2, 7] : active && proposal ? [9, 5] : []);
        oc.strokeStyle = '#121a24';
        oc.lineWidth = channel ? 7 : 5;
        oc.stroke();
        oc.strokeStyle = color;
        oc.lineWidth = highlighted ? 5 : channel ? 4 : 2.5;
        oc.stroke();
        oc.setLineDash([]);
        if (!channel && d > 21) {
          oc.save();
          oc.translate(cx, cy);
          oc.rotate(Math.atan2(v - y, u - x));
          oc.beginPath();
          oc.moveTo(-5, -5);
          oc.lineTo(5, 0);
          oc.lineTo(-5, 5);
          oc.closePath();
          oc.fillStyle = color;
          oc.fill();
          oc.strokeStyle = '#122232';
          oc.lineWidth = 1;
          oc.stroke();
          oc.restore();
        }
        if (
          !channel &&
          Math.abs(a.y - b.y) > 1e-6 &&
          Math.min(a.y, b.y) < api.elevation(1) &&
          Math.max(a.y, b.y) >= api.elevation(1)
        ) {
          const [sx, sy] = screen(Math.abs(part[0].y - api.elevation(1)) < 0.001 ? part[0] : part[1]);
          tag(sx, sy + 13, b.y > a.y ? '↑ P1' : '↓ P0', color);
        }
      }
      if (label && (!channel || active))
        tag(label[0], label[1] - 16, channel ? item.name : '→ ' + (item.circuit || 'A → B'), color);
      if (active) {
        oc.globalAlpha = 1;
        const dotPoint = (p, text, chosen) => {
          if (!p || p.floor !== mode || p.x < min.x || p.x > max.x || p.z < min.z || p.z > max.z) return;
          const [x, y] = project(p.x, p.y, p.z, c);
          oc.beginPath();
          oc.arc(x, y, chosen ? 11 : 8, 0, Math.PI * 2);
          oc.fillStyle = chosen ? '#ffcf7c' : '#19232c';
          oc.fill();
          oc.strokeStyle = color;
          oc.lineWidth = 1.5;
          oc.stroke();
          oc.fillStyle = chosen ? '#19232c' : '#fff';
          oc.fillText(text, x, y);
        };
        dotPoint(ports.get(item.from), 'A', false);
        dotPoint(ports.get(item.to), 'B', false);
        item.route.forEach((p, i) => {
          if (!p.corridorId) dotPoint(p, i + 1, i === selected);
        });
        if (hover) dotPoint(hover.p, hover.id ? '◎' : '+', true);
      }
    }
    for (const path of paths) if (path.item.id !== draft?.id) paint(path.item, path.g, false);
    if (draft) {
      let g = preview;
      if (hover && drawMode && corridor) {
        const route = draft.route.slice();
        route[selected < 0 ? route.length : selected] = hover.p;
        g = api.geometry({ ...draft, route }, network, ports);
      }
      paint(current(), g, true);
    }
    oc.restore();
  }
  return {
    get editing() {
      return !!draft;
    },
    close,
    refresh,
    render,
  };
}
