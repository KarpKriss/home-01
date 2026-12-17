function createBoard(core, signal, context) {
  const api = core.installation,
    el = (k) => $('ig' + k),
    value = (k) => el(k).value.trim(),
    num = (k) => el(k).valueAsNumber;
  const on = (k, cb, event = 'click') => el(k).addEventListener(event, cb, { signal });
  const id = () => crypto.randomUUID();
  const statuses = {
    demo: 'demonstracyjne',
    unverified: 'niezweryfikowane',
    verified: 'weryfikacja użytkownika',
  };
  const message = (text) => (el('Message').textContent = text);
  let state,
    model,
    cables,
    active = '',
    selected = '',
    highlight = '',
    tab = 'Members';
  const graph = () => model.graphs.get(active);
  const choose = (key, values, preferred = el(key).value) => {
    el(key).replaceChildren(...values.map(([k, label]) => new Option(label, k)));
    if (values.some(([k]) => k === preferred)) el(key).value = preferred;
  };
  const action = (title, fn) => {
    const b = document.createElement('button');
    b.textContent = title;
    b.onclick = fn;
    return b;
  };
  const row = (text, ...buttons) => {
    const div = document.createElement('div'),
      label = document.createElement('span');
    div.className = 'igItem';
    label.textContent = text;
    div.append(label, ...buttons);
    return div;
  };
  function changeGraph(fn, focus = active) {
    const next = structuredClone(state);
    fn(
      next,
      next.circuits.find((c) => c.id === active),
    );
    try {
      api.build(next, core.project.read('placements'), core.project.read('routing'));
    } catch (e) {
      message(e.message);
      return false;
    }
    active = focus;
    selected = '';
    message('');
    core.edit({ installation: next });
    return true;
  }
  function refresh() {
    state = core.project.read('installation');
    const routing = core.project.read('routing');
    cables = routing.cables;
    model = api.build(state, core.project.read('placements'), routing);
    if (!graph()) active = state.circuits[0]?.id || '';
    if (!model.graphs.has(highlight)) highlight = '';
    const names = state.circuits.map((c) => [c.id, c.name + ' · ' + c.phase]);
    choose('Highlight', [['', 'Podświetl obwód…'], ...names], highlight);
    el('Highlight').hidden = !names.length;
    if (!el('Dialog').open) return;
    choose('Circuits', names, active);
    el('Circuits').hidden = !active;
    el('Rows').value = state.rows;
    el('Slots').value = state.slots;
    const g = graph(),
      c = g?.circuit;
    el('Name').value = c?.name || '';
    el('Phase').value = c?.phase || 'L1';
    el('Intro').hidden = !!g;
    for (const key of ['Update', 'Drop', 'Protection', 'Content', 'Show']) el(key).hidden = !g;
    el('Active').textContent = c ? c.name + ' · ' + c.phase : 'Pierwszy obwód';
    rails();
    editDevice(null);
    if (!g) return;
    el('Summary').textContent =
      'Elementy ' +
      (g.devices.size - 1) +
      ' · Połączenia ' +
      c.edges.length +
      ' · ' +
      g.disconnected.length +
      ' bez drogi do źródła';
    el('Issues').textContent = 'Diagnostyka · wolne zaciski ' + g.free.length;
    const displayName = (d) =>
      d.name + ([...g.devices.values()].filter((x) => x.name === d.name).length > 1 ? ' · ' + d.id : '');
    const pname = (k) => {
      const n = g.nodes.get(k);
      return displayName(g.devices.get(n.owner)) + ' / ' + n.terminal;
    };
    el('Warnings').textContent =
      [
        ...g.disconnected.map((d) => '⚠ Bez drogi do źródła · ' + d.name),
        ...g.free.map((n) => '○ Wolny · ' + pname(n.key)),
      ].join('\n') || 'Wszystkie zaciski mają połączenie.';
    filter();
    el('Devices').replaceChildren();
    for (const d of g.devices.values()) {
      const orphan = g.disconnected.includes(d);
      const desc =
        d.kind === 'protection'
          ? ' · ' +
            core.catalog.types.get(d.typeId).name +
            ' · ' +
            (d.rating || 'brak parametrów') +
            ' · ' +
            d.source +
            ' · ' +
            statuses[d.status]
          : '';
      const buttons = [];
      if (d.kind === 'protection') buttons.push(action('Edytuj', () => editDevice(d)));
      if (d.kind !== 'source')
        buttons.push(
          action('Usuń', () => {
            if (c.edges.some((e) => [e.a, e.b].some((k) => g.nodes.get(k).owner === d.id)))
              return message('Najpierw usuń połączenia tego elementu.');
            changeGraph((_, x) => {
              x.members = x.members.filter((m) => m !== d.id);
              x.devices = x.devices.filter((m) => m.id !== d.id);
            });
          }),
        );
      el('Devices').append(
        row((orphan ? '⚠ ' : '') + displayName(d) + desc + '\n' + d.terminals.join(' · '), ...buttons),
      );
    }
    choose(
      'Role',
      g.allowed.map((k) => [k, k]),
    );
    const pins = [...g.nodes.keys()].map((k) => [k, pname(k)]);
    choose('A', pins);
    choose('B', pins);
    if (value('A') === value('B')) el('B').selectedIndex = 1;
    connections();
    el('Edges').replaceChildren(
      ...c.edges.map((e, i) => {
        const cable = cables.find((k) => k.id === e.cableId);
        const desc = cable
          ? cable.circuit + ' · żyła ' + e.core
          : e.kind === 'internal'
            ? 'wewnętrzne'
            : 'żyła logiczna';
        return row(
          i + 1 + '. ' + e.role + ' · ' + desc + '\n' + pname(e.a) + ' ↔ ' + pname(e.b),
          action('Usuń', () =>
            changeGraph((_, x) => {
              x.edges = x.edges.filter((link) => link.id !== e.id);
            }),
          ),
        );
      }),
    );
    diagram(g);
  }
  function filter() {
    const q = value('Filter').toLowerCase();
    const list = [...model.available.values()].filter(
      (d) => !model.used.has(d.id) && (d.name + ' ' + d.id).toLowerCase().includes(q),
    );
    choose(
      'Member',
      list.map((d) => [d.id, d.name + ' · ' + d.id]),
    );
    el('Assign').disabled = !list.length;
    if (!list.length) el('Member').replaceChildren(new Option('Brak wolnych elementów', ''));
  }
  function connections() {
    const g = graph();
    if (!g) return;
    const owner = (k) => g.devices.get(g.nodes.get(value(k))?.owner);
    const a = owner('A')?.point,
      b = owner('B')?.point;
    const list = cables.filter((c) => (c.from === a && c.to === b) || (c.from === b && c.to === a));
    el('Physical').hidden = value('Kind') === 'internal';
    choose('Cable', [['', 'Tylko logiczna'], ...list.map((c) => [c.id, c.circuit + ' · ' + c.id.slice(-5)])]);
    const cable = !el('Physical').hidden && list.find((c) => c.id === value('Cable'));
    el('Core').disabled = !cable;
    el('Spec').textContent = cable
      ? cable.cores +
        ' × ' +
        cable.sectionMm2 +
        ' mm² · ' +
        (cable.source || 'Starszy projekt') +
        ' · ' +
        statuses[cable.status || 'unverified']
      : 'Powiązanie z trasą jest opcjonalne. Lista obejmuje przewody między wybranymi punktami.';
  }
  function rails() {
    const host = el('Rails');
    host.replaceChildren();
    for (let r = 1; r <= state.rows; r++) {
      const line = document.createElement('div');
      line.className = 'igRail';
      line.style.gridTemplateColumns = 'repeat(' + state.slots + ', minmax(30px,1fr))';
      for (let s = 1; s <= state.slots; s++) {
        const hit = model.occupied.get(r + '/' + s),
          d = hit?.device;
        if (d && d.slot !== s) continue;
        const b = action(d?.name || String(s), () => {
          if (hit && active !== hit.circuit) {
            active = hit.circuit;
            refresh();
          }
          if (!active) return message('Najpierw dodaj obwód.');
          if (d) editDevice(d);
          else {
            el('Row').value = r;
            el('Slot').value = s;
          }
        });
        b.title =
          'Rząd ' +
          r +
          ' · moduł ' +
          s +
          (d ? ' · ' + d.name + ' · ' + model.graphs.get(hit.circuit).circuit.name : '');
        b.setAttribute('aria-label', b.title);
        b.dataset.slot = r + '/' + s;
        b.style.gridColumn = 'span ' + (d?.width || 1);
        if (d) {
          b.className = 'igOccupied';
          b.setAttribute('aria-pressed', String(hit.circuit === active));
        }
        line.append(b);
      }
      host.append(line);
    }
  }
  function editDevice(d) {
    selected = d?.id || '';
    el('Heading').textContent = d ? 'Edycja · ' + d.name : 'Nowe zabezpieczenie';
    el('Install').textContent = d ? 'Zapisz aparat' : 'Dodaj aparat';
    const free = el('Rails').querySelector('button:not(.igOccupied)')?.dataset.slot.split('/') || ['1', '1'];
    el('Type').value = d?.typeId || '';
    el('Device').value = d?.name || '';
    el('Row').value = d?.row ?? free[0];
    el('Slot').value = d?.slot ?? free[1];
    el('Width').value = d?.width ?? 1;
    el('Rating').value = d?.rating || '';
    el('Source').value = d?.source || 'Wpis użytkownika';
    el('Status').value = d?.status || 'unverified';
  }
  function diagram(g) {
    const make = (key, attrs = {}, text = '') => {
      const n = document.createElementNS('http://www.w3.org/2000/svg', key);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      n.textContent = text;
      return n;
    };
    const ys = new Map(),
      edges = g.circuit.edges,
      labels = [];
    const width = Math.max(445, 330 + edges.length * 58);
    const svg = make('svg', {
      role: 'img',
      'aria-label': 'Schemat zacisków obwodu ' + g.circuit.name,
      width,
    });
    let y = 6;
    const ordered = new Set([...g.reached].map((k) => g.nodes.get(k).owner));
    for (const owner of g.devices.keys()) ordered.add(owner);
    for (const owner of ordered) {
      const d = g.devices.get(owner);
      const h = d.terminals.length * 27 + 32;
      svg.append(make('rect', { x: 4, y, width: 274, height: h, rx: 6, fill: '#242a31', stroke: '#526070' }));
      const title = make(
        'text',
        { x: 14, y: y + 19, fill: '#fbd08b' },
        d.name.length > 37 ? d.name.slice(0, 35) + '…' : d.name,
      );
      title.append(make('title', {}, d.name));
      svg.append(title);
      d.terminals.forEach((t, i) => {
        const key = api.pin(d.id, t),
          py = y + 41 + i * 27,
          role = g.nodes.get(key).role;
        ys.set(key, py);
        const status = !g.adjacency.get(key).size
          ? 'wolny'
          : g.reached.has(key)
            ? 'połączony'
            : 'brak źródła';
        svg.append(
          make('text', { x: 14, y: py + 4 }, t + (t === role ? '' : ' · ' + (role || '—')) + ' · ' + status),
          make('circle', { cx: 278, cy: py, r: 4, fill: '#ffc875' }),
        );
      });
      y += h + 10;
    }
    edges.forEach((e, i) => {
      const x = 315 + 58 * i,
        a = ys.get(e.a),
        b = ys.get(e.b),
        mid = Math.min(a, b) + 13.5;
      svg.append(
        make('path', {
          d: 'M282 ' + a + ' H' + x + ' V' + b + ' H282',
          stroke: e.kind === 'internal' ? '#ffcd81' : '#92dced',
          'stroke-dasharray': e.kind === 'internal' ? '5 4' : 'none',
          'stroke-width': 2,
          fill: 'none',
        }),
      );
      labels.push(
        make('rect', { x: x - 25, y: mid - 10, width: 50, height: 20, rx: 4, fill: '#11151a' }),
        make('text', { x, y: mid + 4, 'text-anchor': 'middle' }, i + 1 + ' · ' + e.role),
      );
    });
    svg.append(...labels);
    svg.setAttribute('height', y);
    el('Svg').replaceChildren(svg);
  }

  function selectTab(key) {
    tab = key;
    for (const b of el('Dialog').querySelectorAll('[data-ig]')) {
      b.setAttribute('aria-pressed', String(b.dataset.ig === tab));
      el(b.dataset.ig).hidden = b.dataset.ig !== tab;
    }
  }
  for (const b of el('Dialog').querySelectorAll('[data-ig]'))
    b.addEventListener('click', () => selectTab(b.dataset.ig), { signal });
  choose('Type', [
    ['', 'Wybierz…'],
    ...[...core.catalog.types.values()].filter((t) => t.category === 'protection').map((t) => [t.id, t.name]),
  ]);
  on('Open', () => {
    if (!context.edit()) return;
    active = highlight || active;
    message('');
    el('Dialog').showModal();
    refresh();
    selectTab(tab);
  });
  on(
    'Circuits',
    () => {
      active = value('Circuits');
      message('');
      refresh();
    },
    'change',
  );
  on('Create', () => {
    const circuit = {
      id: id(),
      name: value('Name'),
      phase: value('Phase'),
      members: [],
      devices: [],
      edges: [],
    };
    changeGraph((data) => data.circuits.push(circuit), circuit.id);
  });
  on('Update', () =>
    changeGraph((_, c) => {
      c.name = value('Name');
      c.phase = value('Phase');
    }),
  );
  on('Drop', () => {
    const c = graph().circuit;
    if (c.members.length || c.devices.length || c.edges.length)
      return message('Najpierw usuń elementy i połączenia obwodu.');
    changeGraph((data) => {
      data.circuits = data.circuits.filter((x) => x.id !== active);
    }, '');
  });
  on('Resize', () =>
    changeGraph((data) => {
      data.rows = num('Rows');
      data.slots = num('Slots');
    }),
  );
  on('Reset', () => editDevice(null));
  for (const k of ['Type', 'Source', 'Rating', 'Width'])
    on(
      k,
      () => {
        if (value('Status') === 'verified') el('Status').value = 'unverified';
      },
      'input',
    );
  on('Install', () => {
    const d = {
      id: selected || id(),
      kind: 'protection',
      name: value('Device'),
      typeId: value('Type'),
      row: num('Row'),
      slot: num('Slot'),
      width: num('Width'),
      rating: value('Rating'),
      source: value('Source'),
      status: value('Status'),
    };
    changeGraph((_, c) => {
      if (selected) c.devices = c.devices.map((old) => (old.id === selected ? d : old));
      else c.devices.push(d);
    });
  });
  on('Filter', filter, 'input');
  on('Assign', () => changeGraph((_, c) => c.members.push(value('Member'))));
  on('AddBranch', () => {
    if (changeGraph((_, c) => c.devices.push({ kind: 'junction', name: value('Branch'), id: id() })))
      el('Branch').value = '';
  });
  for (const key of ['A', 'B', 'Kind', 'Cable']) on(key, connections, 'change');
  on('Connect', () => {
    const edge = { id: id(), kind: value('Kind'), role: value('Role'), a: value('A'), b: value('B') };
    if (edge.kind === 'core' && value('Cable')) {
      edge.cableId = value('Cable');
      edge.core = num('Core');
    }
    changeGraph((_, c) => c.edges.push(edge));
  });
  on('Undo', () => core.history.undo());
  on('Redo', () => core.history.redo());
  const history = () => {
    el('Undo').disabled = !core.history.undoStack.length;
    el('Redo').disabled = !core.history.redoStack.length;
  };
  core.events.on('history:changed', history, signal);
  history();
  core.events.on('project:changed', refresh, signal);
  function close() {
    if (el('Dialog').open) el('Dialog').close();
  }
  function focus(key) {
    highlight = key;
    el('Highlight').value = key;
    const g = model.graphs.get(key);
    if (g) {
      const floors = [...g.devices.values()].map((d) => d.floor).filter(Number.isInteger);
      $('rtVisible').checked = true;
      context.show(floors.includes(mode) ? mode : (floors[0] ?? mode));
    }
    draw();
  }
  on('Highlight', () => focus(value('Highlight')), 'change');
  on('Show', () => {
    close();
    focus(active);
  });
  signal.addEventListener('abort', close);
  function render(c) {
    const g = model.graphs.get(highlight);
    if (!g) return;
    oc.save();
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    oc.font = 'bold 11px system-ui';
    const located = new Set();
    const brokenGroups = new Set(g.disconnected.map((d) => d.point || d.id));
    for (const d of g.devices.values()) {
      if (d.floor !== mode) continue;
      const p = core.electrical.get(d.point) || core.fixtures.get(d.point) || d;
      if (context.view() === 'wall') {
        const w = core.wallViews.get(+$('esWall').value);
        if (!w || Math.abs(p[w.axis] - w.coord) > 0.1) continue;
      }
      const [x, y] = project(p.x, p.y, p.z, c);
      const broken = brokenGroups.has(d.point || d.id);
      const group = d.point || d.id;
      if (located.has(group)) continue;
      located.add(group);
      oc.beginPath();
      oc.arc(x, y, 18, 0, Math.PI * 2);
      oc.lineWidth = 5;
      oc.strokeStyle = '#131b23';
      oc.stroke();
      oc.lineWidth = 3;
      oc.strokeStyle = '#ffd07e';
      oc.setLineDash(broken ? [4, 4] : []);
      oc.stroke();
      oc.setLineDash([]);
      oc.fillStyle = '#19232c';
      oc.fillRect(x - 13, y - 35, 26, 17);
      oc.fillStyle = '#ffe3a2';
      oc.fillText(broken ? '!' : g.circuit.phase, x, y - 26);
    }
    const text =
      g.circuit.name +
      ' · ' +
      g.circuit.phase +
      ' · ' +
      located.size +
      ' pkt · bez drogi do źródła ' +
      g.disconnected.length;
    const w = Math.min(W - 20, oc.measureText(text).width + 18);
    oc.fillStyle = '#161d26';
    oc.fillRect(10, 10, w, 26);
    oc.fillStyle = '#ffd184';
    oc.fillText(text, 10 + w / 2, 23, w - 10);
    oc.restore();
  }
  refresh();
  return {
    render,
    close,
    get focused() {
      return !!highlight;
    },
    highlighted: (id) => model.graphs.get(highlight)?.circuit.edges.some((e) => e.cableId === id),
  };
}
