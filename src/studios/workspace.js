// Electrical design workspace. The underlying building and its camera are shared.
function createElectricalWorkspace(core, signal, typeNames) {
  const listen = (target, type, fn, options = {}) =>
    target.addEventListener(type, fn, { ...options, signal });
  const bind = (id, type, fn) => listen($(id), type, fn);
  const points = [...core.electrical.values()];
  const catalog = core.catalog;
  const categories = [
    ['all', 'Wszystkie punkty', 'layers', '•', () => true],
    ...catalog.filters.map(([id, icon, mark]) => [
      id,
      catalog.categories[id],
      icon,
      mark,
      (t) => catalog.types.get(t)?.category === id,
    ]),
  ];
  const library = createComponentLibrary(core, signal);
  const groups = (p) => [...new Set(p.modules.flatMap((m) => m.groups || (m.group ? [m.group] : [])))];
  const symbol = (p) => categories.slice(1).find((cat) => p.modules.some((m) => cat[4](m.type)))?.[3] || '?';
  let active = false,
    tool = 'edit',
    view = 'iso',
    category = 'all',
    current = null,
    home = null,
    hits = [],
    down = null;
  const board = createBoard(core, signal, {
    edit: () => tool === 'edit',
    view: () => view,
    show: (floor) => {
      routeEditor.close();
      view = 'iso';
      chooseFloor(floor);
    },
  });
  const routeEditor = createRouteEditor(core, signal, {
    active: () => active,
    edit: () => tool === 'edit',
    view: () => view,
    properties,
    closePlacement: () => placement.close(),
    markers: () => hits,
    highlighted: (id) => board.highlighted(id),
    focused: () => board.focused,
  });
  const placement = createPlacementEditor(core, signal, {
    routing: () => routeEditor.editing,
    closeRouting: routeEditor.close,
    active: () => active,
    edit: () => tool === 'edit',
    view: () => view,
    properties,
  });
  const room = () => $('esRoom').value;
  const floorPoints = () => points.filter((p) => p.l === mode);
  const roomPoints = () => floorPoints().filter((p) => !room() || p.room === room());
  const visiblePoints = () => {
    const match = categories.find((c) => c[0] === category)[4];
    const query = $('esSearch').value.toLowerCase().trim();
    return roomPoints().filter(
      (p) =>
        (view !== 'wall' || p.wall === +$('esWall').value) &&
        p.modules.some((m) => match(m.type)) &&
        [p.id, p.room, ...p.modules.map((m) => typeNames[m.type]), ...groups(p)]
          .join(' ')
          .toLowerCase()
          .includes(query),
    );
  };
  const studio = (core.workspace = {
    get active() {
      return active;
    },
    get locked() {
      return active && view !== 'iso';
    },
    get opacity() {
      return active ? 1 - Number($('esAlpha').value) / 100 : 1;
    },
    layer(key) {
      if (!active) return;
      return {
        furniture: $('esFurniture').checked,
        lightFixtures: $('esLighting').checked && view !== 'wall',
        electricalVisible: $('esDevices').checked,
        labels: false,
        fids: false,
      }[key];
    },
    render,
    close,
  });
  const controls = [
    'furniture',
    'doors',
    'glass',
    'wallFinish',
    'slopes',
    'flatCeiling',
    'groundCeiling',
    'roof',
    'labels',
    'highlight',
    'lightFixtures',
  ];
  function open() {
    if (active) return;
    const previous = core.manager.active?.id;
    home = {
      previous: previous === 'electric' ? 'lights' : previous,
      floor: mode,
      cut,
      showPoints,
      settings: controls.map((id) => [id, $(id).checked]),
    };
    core.manager.activate('electric');
    active = true;
    document.body.classList.add('design');
    $('studioChoice').value = 'electric';
    showPoints = false;
    resize();
    tool = 'edit';
    view = 'iso';
    chooseFloor(mode === 1 ? 1 : 0);
  }
  function close() {
    board.close();
    library.close();
    routeEditor.close();
    placement.close();
    if (!active) return;
    active = false;
    document.body.classList.remove('design');
    delete document.body.dataset.drawer;
    $('studioChoice').value = 'home';
    showPoints = home.showPoints;
    resetView(home.floor);
    setCut(home.cut);
    for (const [id, value] of home.settings) $(id).checked = value;
    resize();
    change();
  }
  function leave() {
    if (!active) return;
    close();
    core.manager.activate(core.registry.has(home.previous) ? home.previous : 'lights');
  }
  function chooseFloor(floor) {
    delete document.body.dataset.drawer;
    resetView(floor);
    $('esFloor').value = String(floor);
    const names = [...new Set(floorPoints().map((p) => p.room))];
    for (const r of core.floors.get(floor).rooms) {
      const name = r.name.split(' · ').at(-1);
      if (!names.some((n) => n.startsWith(name))) names.push(name);
    }
    $('esRoom').replaceChildren(
      new Option('Wszystkie pomieszczenia', ''),
      ...names.map((n) => new Option(n, n)),
    );
    clearFilter();
    current = null;
    walls();
    navigate(view);
  }
  function clearFilter() {
    category = 'all';
    $('esSearch').value = '';
  }
  function walls() {
    const options = [...core.wallViews.values()].filter(
      (w) => (w.l ?? 0) === mode && (!room() || room() === w.room),
    );
    document.querySelector('[data-es-view="wall"]').disabled = !options.length;
    $('esWall').replaceChildren(...options.map((w) => new Option(w.code + ' · ' + w.room, w.id)));
    if (current && options.some((w) => w.id === current.wall)) $('esWall').value = current.wall;
    else if (options.length) {
      const first = roomPoints().find((p) => options.some((w) => w.id === p.wall));
      if (first) $('esWall').value = first.wall;
    }
  }
  function navigate(next) {
    placement.close();
    view = next;
    const target = $('esWall').value;
    if (view === 'wall' && target) {
      $('wallView').value = target;
      $('wallFocus').click();
    } else {
      view = next === 'plan' ? 'plan' : 'iso';
      resetView(mode);
      setCut(view === 'plan' ? 0.15 : 1.05);
      if (view === 'plan') {
        yaw = 0;
        pitch = Math.PI / 2;
        zoom = 1.18;
      }
      if (room()) {
        const list = roomPoints();
        const anchor = core.floors.get(mode).rooms.find((r) => r.name.endsWith(room()));
        const x = list.length ? list.reduce((s, p) => s + p.x, 0) / list.length : anchor.x;
        const z = list.length ? list.reduce((s, p) => s + p.z, 0) / list.length : anchor.z;
        zoom = 1.85;
        const [cx, cy] = project(x, 1, z, cam());
        panX = W / 2 - cx;
        panY = H / 2 - cy;
      }
    }
    $('esWall').disabled = !target;
    if (!target) $('esWall').replaceChildren(new Option('Brak widoków', ''));
    document.querySelectorAll('[data-es-view]').forEach((b) => pressed(b, b.dataset.esView === view));
    update();
    change();
  }
  function update() {
    $('igOpen').hidden = tool !== 'edit';
    routeEditor.refresh();
    placement.refresh();
    const list = visiblePoints();
    if (!list.includes(current)) current = list[0] || null;
    if (view !== 'wall' && current) $('esWall').value = current.wall;
    const available = roomPoints().filter((p) => view !== 'wall' || p.wall === +$('esWall').value);
    $('esCategories').innerHTML = categories
      .map(([id, label, icon, mark, test]) => {
        const count = available.filter((p) => p.modules.some((m) => test(m.type))).length;
        return `<button data-cat="${id}" aria-pressed="${category === id}">${svg(icon)}<span>${label}</span><small>${count}</small></button>`;
      })
      .join('');
    $('esCount').textContent = list.length + ' / ' + floorPoints().length;
    $('esList').innerHTML =
      list
        .map(
          (p) =>
            `<button data-point="${p.id}" aria-pressed="${current === p}"><b>${symbol(p)}</b><span>${p.id}<small>${p.room}</small></span>${current === p ? '✓' : ''}</button>`,
        )
        .join('') || '<p>Brak pasujących punktów.</p>';
    document.querySelectorAll('[data-es-mode]').forEach((b) => pressed(b, b.dataset.esMode === tool));
    $('esStats').textContent =
      (mode ? 'Piętro' : 'Parter') +
      ' · Punkty ' +
      list.length +
      ' · Moduły ' +
      list.reduce((s, p) => s + p.modules.length, 0) +
      ' · Obwody ' +
      new Set(list.flatMap(groups)).size;
    $('esHint').textContent = {
      edit: 'Edycja · Wybierz punkt lub dodaj komponent',
      preview: 'Podgląd · Tylko odczyt',
      simulation: 'Symulacja światła · Bez obliczeń elektrycznych',
    }[tool];
    if (routeEditor.editing) $('esHint').textContent = $('rtHelp').textContent;
    properties();
    draw();
  }
  function properties() {
    const p = current;
    $('esHistory').hidden = tool !== 'edit';
    $('esUndo').disabled = !core.history.undoStack.length;
    $('esRedo').disabled = !core.history.redoStack.length;
    $('esProperties').hidden = routeEditor.editing || placement.editing;
    $('esNotes').hidden = routeEditor.editing || placement.editing || !p || tool === 'simulation';
    if (!p) {
      $('esProperties').innerHTML = '<p>Wybierz inny filtr lub widok ściany.</p>';
      return;
    }
    const ids = groups(p);
    $('esProperties').innerHTML =
      `<div class="esIdentity"><b>${symbol(p)}</b><div><strong>${p.id}</strong><small>${p.room}</small></div></div>
 <dl><dt>Ściana</dt><dd>${core.wallViews.get(p.wall)?.code || p.wall} · rys. ${p.wall}</dd><dt>Wysokość osi</dt><dd>${Math.round(p.y * 100)} cm${p.heightEstimated ? ' (szac.)' : ''}</dd></dl>
 ${p.configurationConflict || p.heightConflict ? '<p>⚠ Do weryfikacji</p>' : ''}
 <div class="esModules"></div>
 ${view !== 'wall' ? '<button id="esShowWall">' + svg('wall') + 'Pokaż na ścianie</button>' : ''}
 ${ids.length ? '<h2>Obwody</h2>' + ids.map((g) => `<button data-circuit="${g}" aria-pressed="${!!lightOn[g]}" ${tool === 'simulation' ? '' : 'disabled'}>${svg('bulb')}${g} · ${lightOn[g] ? 'Włączony' : 'Wyłączony'}</button>`).join('') : tool === 'simulation' ? '<p>Brak przypisanej lampy. Wybierz łącznik.</p>' : ''}`;
    const modules = $('esProperties').querySelector('.esModules');
    modules.replaceChildren();
    const parts = catalog.byPoint.get(p.id) || [];
    for (const instance of parts) {
      const type = catalog.types.get(instance.typeId);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = type.name;
      button.title = 'Pokaż kartę komponentu ' + instance.id;
      button.onclick = () => library.open(type.id, instance.id);
      modules.append(button);
      const appliance = [...catalog.instances.values()].find((x) => x.feedId === instance.id);
      if (appliance) {
        const related = document.createElement('button');
        related.textContent = 'AGD · ' + catalog.types.get(appliance.typeId).name;
        related.onclick = () => library.open(appliance.typeId, appliance.id);
        modules.append(related);
      }
    }
    const linked = [...catalog.instances.values()].find(
      (x) => x.groups?.some((g) => ids.includes(g)) && catalog.types.get(x.typeId).category === 'light',
    );
    if (linked) {
      const button = document.createElement('button');
      button.textContent = 'Oprawa · ' + linked.groups[0];
      button.onclick = () => library.open(linked.typeId, linked.id);
      modules.append(button);
    }
    $('esNote').readOnly = tool !== 'edit';
    $('esNote').value = core.project.read('notes')[p.id] || '';
    $('esNote').placeholder = tool === 'edit' ? 'Dodaj notatkę…' : 'Brak notatki';
  }
  function choose(id) {
    placement.close();
    routeEditor.close();
    current = core.electrical.get(id);
    if (!current) return;
    if (view !== 'wall') $('esWall').value = current.wall;
    update();
    if (matchMedia('(max-width:980px)').matches) document.body.dataset.drawer = 'right';
    $('esRight').scrollTop = 0;
  }
  function render(c) {
    hits = [];
    const list = visiblePoints();
    const pos = (p) => project(p.x, p.y + shift(p.l), p.z, c);
    oc.save();
    oc.setTransform(dpr, 0, 0, dpr, 0, 0);
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    if (board.focused) oc.globalAlpha = 0.35;
    if (view !== 'wall') {
      const links = new Map();
      for (const p of list)
        for (const id of groups(p)) {
          if (!links.has(id)) links.set(id, []);
          links.get(id).push(p);
        }
      for (const light of core.fixtures.values()) {
        if (light.l !== mode) continue;
        const [x, y] = pos(light);
        if ($('esWires').checked)
          for (const source of links.get(light.group) || []) {
            const [sx, sy] = pos(source),
              chosen = source === current;
            oc.beginPath();
            oc.moveTo(sx, sy);
            oc.lineTo(x, y);
            oc.setLineDash(chosen ? [] : [4, 5]);
            oc.lineWidth = chosen ? 3 : 1.4;
            oc.strokeStyle = chosen ? '#432606' : '#0e2037a8';
            oc.stroke();
            if (chosen) {
              oc.strokeStyle = '#ffcb66';
              oc.lineWidth = 1.6;
              oc.stroke();
            }
            oc.setLineDash([]);
          }
        if ($('esLighting').checked) {
          oc.beginPath();
          oc.arc(x, y, 3.8, 0, Math.PI * 2);
          oc.fillStyle = lightOn[light.group] ? '#ffda82' : '#41454c';
          oc.fill();
          oc.strokeStyle = '#302715';
          oc.lineWidth = 1;
          oc.stroke();
          oc.fillStyle = '#272321';
          oc.fillRect(x - 2, y - 0.5, 4, 1);
          if (lightOn[light.group]) oc.fillRect(x - 0.5, y - 2, 1, 4);
        }
      }
    }
    if ($('esDevices').checked) {
      for (const p of list) {
        const [sx, sy] = pos(p);
        let x = sx,
          y = sy;
        for (let i = 1; i < 15 && hits.some((h) => Math.hypot(x - h.x, y - h.y) < 21); i++)
          x = sx + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 22;
        if (x !== sx) {
          oc.beginPath();
          oc.moveTo(sx, sy);
          oc.lineTo(x, y);
          oc.strokeStyle = '#444';
          oc.stroke();
        }
        const sel = p === current;
        hits.push({ x, y, id: p.id });
        oc.beginPath();
        oc.arc(x, y, sel ? 12 : 9, 0, Math.PI * 2);
        oc.fillStyle = sel ? '#ffd18a' : '#202832';
        oc.fill();
        oc.lineWidth = sel ? 2 : 1.2;
        oc.strokeStyle = sel ? '#34240a' : '#ecf1fa';
        oc.stroke();
        oc.font = 'bold 11px system-ui';
        oc.fillStyle = sel ? '#13171a' : '#fff';
        oc.fillText(symbol(p), x, y);
      }
      const hit = hits.find((h) => h.id === current?.id);
      if (hit && !placement.editing && !routeEditor.editing) {
        oc.fillStyle = '#171b22';
        oc.beginPath();
        oc.roundRect(hit.x - 36, hit.y - 36, 72, 20, 5);
        oc.fill();
        oc.fillStyle = '#ffcf80';
        oc.fillText(hit.id, hit.x, hit.y - 26);
      }
    }
    placement.render(c);
    oc.globalAlpha = 1;
    routeEditor.render(c);
    board.render(c);
    oc.restore();
  }
  bind('studioChoice', 'change', () => {
    if ($('studioChoice').value === 'electric') open();
    else leave();
  });
  bind('openElectrical', 'click', open);
  bind('esReturn', 'click', leave);
  bind('esUndo', 'click', () => core.history.undo());
  bind('esRedo', 'click', () => core.history.redo());
  core.events.on(
    'history:changed',
    (counts) => {
      $('esUndo').disabled = !counts.undo;
      $('esRedo').disabled = !counts.redo;
    },
    signal,
  );
  bind('esFloor', 'change', () => chooseFloor(+$('esFloor').value));
  bind('esRoom', 'change', () => {
    clearFilter();
    current = null;
    walls();
    navigate(view);
    delete document.body.dataset.drawer;
  });
  bind('esWall', 'change', () => {
    clearFilter();
    navigate('wall');
  });
  bind('esBar', 'click', (e) => {
    const b = e.target.closest('[data-es-view]');
    if (b) {
      if (current) $('esWall').value = current.wall;
      navigate(b.dataset.esView);
    }
  });
  bind('esModes', 'click', (e) => {
    const b = e.target.closest('[data-es-mode]');
    if (!b) return;
    tool = b.dataset.esMode;
    if (tool === 'simulation') {
      $('esLighting').checked = true;
      if (!current || !groups(current).length)
        current = visiblePoints().find((p) => groups(p).length) || current;
    }
    update();
    change();
  });
  bind('esCategories', 'click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (b) {
      category = b.dataset.cat;
      update();
    }
  });
  bind('esSearch', 'input', update);
  bind('esList', 'click', (e) => {
    const b = e.target.closest('[data-point]');
    if (b) choose(b.dataset.point);
  });
  bind('esProperties', 'click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'esShowWall') {
      $('esWall').value = current.wall;
      navigate('wall');
      delete document.body.dataset.drawer;
    }
    if (b.dataset.circuit && tool === 'simulation') {
      core.switchLights([b.dataset.circuit], !lightOn[b.dataset.circuit]);
      $('esHint').textContent =
        'Obwód ' + b.dataset.circuit + ' · ' + (lightOn[b.dataset.circuit] ? 'Włączony' : 'Wyłączony');
    }
  });
  bind('esNote', 'change', () => {
    if (tool !== 'edit' || !current) return;
    const notes = core.project.read('notes');
    if ($('esNote').value) notes[current.id] = $('esNote').value;
    else delete notes[current.id];
    core.edit({ notes });
  });
  bind('esAlpha', 'input', () => {
    $('esPercent').value = $('esAlpha').value + '%';
    draw();
  });
  for (const id of ['esFurniture', 'esLighting', 'esDevices', 'esWires']) bind(id, 'change', change);
  for (const [id, panel] of [
    ['esCatalogToggle', 'left'],
    ['esDetailsToggle', 'right'],
  ])
    bind(id, 'click', () => {
      document.body.dataset.drawer = document.body.dataset.drawer === panel ? '' : panel;
    });
  listen(stage, 'pointerdown', (e) => {
    if (active && !e.target.closest('button')) down = [e.clientX, e.clientY];
  });
  listen(stage, 'pointerup', (e) => {
    if (!active || !down || routeEditor.editing) return;
    const [x, y] = down;
    down = null;
    if (Math.hypot(e.clientX - x, e.clientY - y) > 5) return;
    const rect = stage.getBoundingClientRect();
    const hit = hits.find((h) => Math.hypot(h.x - x + rect.left, h.y - y + rect.top) < 13);
    if (hit) choose(hit.id);
  });
  listen(
    $('reset'),
    'click',
    (e) => {
      if (active) {
        e.stopImmediatePropagation();
        navigate(view);
      }
    },
    { capture: true, signal },
  );
  core.events.on(
    'project:changed',
    () => {
      if (active) properties();
    },
    signal,
  );
  core.events.on(
    'project:loaded',
    () => {
      if (!active) return;
      routeEditor.close();
      home.floor = mode;
      home.cut = cut;
      home.settings = controls.map((id) => [id, $(id).checked]);
      chooseFloor(mode === 1 ? 1 : 0);
    },
    signal,
  );
  const selector = $('studioChoice').querySelector('[value="electric"]');
  selector.disabled = false;
  signal.addEventListener('abort', () => {
    close();
    selector.disabled = true;
    delete core.workspace;
  });
  return studio;
}
