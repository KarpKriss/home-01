function createPlacementEditor(core, signal, context) {
  const api = core.mounts,
    types = core.catalog.types;
  const el = (id) => $('mount' + id),
    bind = (id, fn, event = 'click') => el(id).addEventListener(event, fn, { signal });
  const id = () => 'mount-' + crypto.randomUUID();
  const wallId = () => (context.view() === 'wall' ? +$('esWall').value : 0);
  const kind = () => el('Kind').value;
  const mm = (n) => Number((n * 1000).toFixed(5));
  const format = (n) => (Number.isFinite(n) ? Math.round(n * 1000) + ' mm' : '—');
  const mobile = () => matchMedia('(max-width:980px)').matches;
  const name = (p) => p.modules.map((t) => types.get(t).name).join(' + ');
  const pointList = [...core.electrical.values(), ...core.fixtures.values()];
  let snapLabel = '';
  let items = core.project.read('placements'),
    draft = null,
    moving = false,
    valid = false,
    hits = [],
    pointer = null,
    press = null,
    merge = null;
  const assigned = (id) => core.project.read('installation').circuits.some((c) => c.members.includes(id));
  const connected = (id) =>
    assigned(id) || core.project.read('routing').cables.some((c) => c.from === id || c.to === id);
  const existing = () => items.find((a) => a.id === draft?.id);
  const visible = (p) =>
    p.floor === mode && (!wallId() || api.viewOf(api.surfaces.get(p.surfaceId), p, wallId()));
  const options = () =>
    [...types.values()].filter((t) => t.category !== 'cable').map((t) => new Option(t.name, t.id));
  el('Type').replaceChildren(...options());
  function refresh() {
    const edit = context.edit();
    el('Tools').hidden = el('FromType').hidden = !edit;
    const list = items.filter(visible);
    el('List').replaceChildren(
      new Option('Rozmieszczone · ' + list.length, ''),
      ...list.map(
        (p, i) => new Option(i + 1 + ' · ' + name(p) + ' · ' + core.rooms.get(p.roomId).name, p.id),
      ),
    );
    el('List').hidden = !list.length;
    if (existing()) el('List').value = draft.id;
    if (!edit && draft) close();
  }
  function track(state) {
    moving = state;
    stage.classList.toggle('mounting', state);
    if (state) delete document.body.dataset.drawer;
    if (context.active() && context.edit())
      $('esHint').textContent = state
        ? 'Wskaż powierzchnię · Shift + przeciągnij, aby przesunąć widok · Esc anuluje'
        : 'Edycja · Wybierz punkt lub dodaj komponent';
  }
  function close() {
    draft = merge = pointer = null;
    track(false);
    el('Editor').hidden = true;
    el('List').value = '';
    if (context.active()) context.properties();
    draw();
  }
  function frame() {
    el('Frame').hidden = !api.multi(draft.modules[0]);
    const canJoin = (a) =>
      a.id !== draft.id &&
      !connected(a.id) &&
      visible(a) &&
      a.modules.every(api.multi) &&
      a.modules.length + draft.modules.length <= 8;
    el('Add').replaceChildren(
      new Option('＋ Dodaj moduł', ''),
      ...options().filter((o) => api.multi(o.value)),
      ...items.filter(canJoin).map((a) => new Option('Połącz · ' + name(a) + ' · ' + a.id.slice(-5), a.id)),
    );
    el('Add').disabled = draft.modules.length >= 8 || !!merge;
    el('Parts').replaceChildren();
    if (draft.modules.length > 1)
      draft.modules.forEach((t, i) => {
        const b = document.createElement('button');
        b.textContent = types.get(t).name + ' ×';
        b.disabled = !!merge;
        b.onclick = () => {
          draft.modules.splice(i, 1);
          el('Type').value = draft.modules[0];
          frame();
          report();
        };
        el('Parts').append(b);
      });
  }
  function coordinates() {
    for (const a of ['X', 'Y', 'Z']) el(a).value = mm(draft[a.toLowerCase()]);
  }
  function setup() {
    el('LockLabel').hidden = kind() !== 'wall';
    el('Y').disabled = kind() !== 'wall';
    el('Kind').disabled = !!wallId();
    el('Move').textContent = existing() ? 'Przesuń' : 'Wskaż myszą';
    el('Copy').hidden = el('Delete').hidden = !existing();
    el('Save').textContent = existing() ? 'Zastosuj' : 'Umieść';
    el('Title').textContent = existing() ? 'Edycja punktu' : 'Nowy punkt';
    el('List').value = existing()?.id || '';
    frame();
  }
  function open(p, type = 'socket') {
    if (!context.edit() || !context.active() || types.get(type)?.category === 'cable') return;
    context.closeRouting();
    merge = null;
    snapLabel = '';
    draft = p ? structuredClone(p) : { id: id(), modules: [type], floor: mode, angle: 0, x: 0, y: 1, z: 0 };
    el('Editor').hidden = false;
    el('Type').value = draft.modules[0];
    el('Kind').value = p
      ? api.surfaces.get(p.surfaceId).kind
      : wallId()
        ? 'wall'
        : types.get(type).category === 'light'
          ? 'ceiling'
          : types.get(type).category === 'load'
            ? 'floor'
            : 'wall';
    el('Room').replaceChildren(
      new Option('Automatycznie', ''),
      ...core.floors.get(mode).rooms.map((r) => new Option(r.name, r.id)),
    );
    el('Room').value = p?.roomId || '';
    el('Angle').value = draft.angle;
    el('Lock').checked = false;
    coordinates();
    setup();
    valid = !!p;
    track(!p);
    context.properties();
    $('esRight').scrollTop = 0;
    if (p && mobile()) document.body.dataset.drawer = 'right';
    report();
  }
  function report(reason = 'Wskaż powierzchnię lub wpisz współrzędne.') {
    const ready = valid && api.valid([draft]);
    el('Save').disabled = !ready;
    const info = el('Info');
    info.textContent = reason;
    if (ready) {
      const {
        edges,
        door,
        window: win,
        warning,
        view,
      } = api.inspect(
        draft,
        items.filter((a) => a.id !== merge),
      );
      info.textContent = [
        (view?.code || draft.surfaceId) + ' · ' + core.rooms.get(draft.roomId).name,
        (edges.length === 2 ? (view ? 'Do narożników' : 'Do końców odcinka') : 'Najbliższy narożnik') +
          ' · ' +
          edges.map(format).join(' / '),
        'Drzwi ' + format(door) + ' · Okno ' + format(win),
        warning ? '⚠ Możliwa kolizja · ' + warning : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    draw();
  }
  function applyHit(hit, write) {
    valid = !!hit;
    if (hit) {
      const { s, q } = hit;
      Object.assign(draft, {
        surfaceId: s.id,
        roomId: el('Room').value || api.roomFor(s, q),
        x: q.x,
        y: q.y,
        z: q.z,
      });
      if (write) coordinates();
      else if (!s.axis) el('Y').value = mm(q.y);
    }
    report('Poza powierzchnią. Sprawdź położenie i wysokość.');
  }
  function manual() {
    track(false);
    const [x, y, z] = ['X', 'Y', 'Z'].map((k) => el(k).valueAsNumber / 1000);
    applyHit(
      [x, y, z].every(Number.isFinite) && api.manual(kind(), { x, y, z }, wallId(), draft.surfaceId),
      false,
    );
  }
  function locate(e) {
    const r = stage.getBoundingClientRect(),
      c = cam();
    const h = el('Y').valueAsNumber / 1000;
    const hit = api.pick(e.clientX - r.left, e.clientY - r.top, kind(), h, wallId(), c.s);
    if (!hit) return applyHit(null);
    const { s, q } = hit,
      fixed = s.axis && (el('Lock').checked || context.view() === 'plan');
    if (fixed) q.y = h;
    const axes = s.axis ? (fixed ? [s.along] : [s.along, 'y']) : ['x', 'z'];
    snapLabel = '';
    if (!e.altKey) {
      const step = el('Step').valueAsNumber / 1000;
      let nearest = null,
        distance = Math.min(0.14, 12 / c.s);
      if (el('Snap').checked)
        for (const p of [...pointList, ...items]) {
          if ((p.floor ?? p.l) !== mode || p.id === draft.id || p.id === merge) continue;
          if (s.axis ? Math.abs(p[s.axis] - s.coord) > 0.065 : Math.abs(p.y - q.y) > 0.25) continue;
          const d = Math.hypot(...axes.map((a) => p[a] - q[a]));
          if (d < distance) {
            nearest = p;
            distance = d;
          }
        }
      if (nearest) snapLabel = 'Punkt';
      else if (step > 0) snapLabel = 'Siatka';
      for (const a of axes)
        if (nearest) q[a] = nearest[a];
        else if (step > 0) q[a] = Math.round(q[a] / step) * step;
    }
    const pos = api.projectOnto(s, q);
    applyHit(
      api.contains(s, pos) && (!wallId() || api.viewOf(s, pos, wallId())) ? { s, q: pos } : null,
      true,
    );
  }
  function save() {
    if (!draft || !valid || !context.edit() || !api.valid([draft])) return;
    const all = items.filter((a) => a.id !== merge);
    const placements = existing() ? all.map((a) => (a.id === draft.id ? draft : a)) : [...all, draft];
    if (!core.routing.valid(core.project.read('routing'), placements)) {
      el('Info').textContent = 'Przyłącze przewodu musi pozostać na jego korytarzu.';
      return;
    }
    if (assigned(draft.id) && JSON.stringify(existing().modules) !== JSON.stringify(draft.modules)) {
      el('Info').textContent = 'Przed zmianą modułów usuń przypisanie w rozdzielnicy.';
      return;
    }
    core.edit({ placements });
    if (moving) open(existing());
  }
  bind('New', () => open());
  bind('FromType', () => {
    $('componentLibrary').close();
    open(null, el('FromType').dataset.typeId);
  });
  bind(
    'List',
    () => {
      const p = items.find((a) => a.id === el('List').value);
      if (p) open(p);
      else close();
    },
    'change',
  );
  bind('Close', close);
  bind('Cancel', close);
  bind('Save', save);
  bind('Move', () => {
    el('Room').value = '';
    track(true);
    report();
  });
  bind('Delete', () => {
    if (connected(draft.id)) {
      el('Info').textContent =
        'Punkt jest używany. Najpierw usuń przypisanie w rozdzielnicy lub zmień trasę przewodu.';
      return;
    }
    const placements = items.filter((p) => p.id !== draft.id);
    close();
    core.edit({ placements });
  });
  bind('Copy', () => {
    draft.id = id();
    merge = null;
    el('Room').value = '';
    setup();
    track(true);
    report();
  });
  bind(
    'Kind',
    () => {
      valid = false;
      setup();
      track(true);
      report();
    },
    'change',
  );
  bind(
    'Room',
    () => {
      if (valid) draft.roomId = el('Room').value || api.roomFor(api.surfaces.get(draft.surfaceId), draft);
      report();
    },
    'change',
  );
  bind(
    'Type',
    () => {
      draft.modules[0] = el('Type').value;
      if (!api.multi(draft.modules[0])) {
        draft.modules.length = 1;
        merge = null;
      }
      frame();
      report();
    },
    'change',
  );
  bind(
    'Add',
    () => {
      const key = el('Add').value;
      if (!key) return;
      if (types.has(key)) draft.modules.push(key);
      else {
        merge = key;
        draft.modules.push(...items.find((a) => a.id === key).modules);
      }
      frame();
      report();
    },
    'change',
  );
  for (const k of ['X', 'Y', 'Z'])
    bind(
      k,
      () => {
        if (k === 'Y' && moving) {
          el('Lock').checked = true;
          if (!valid) return;
        }
        manual();
      },
      'input',
    );
  bind(
    'Angle',
    () => {
      draft.angle = el('Angle').valueAsNumber;
      report('Sprawdź położenie i kąt od −360 do 360°.');
    },
    'input',
  );
  bind('Rotate', () => {
    draft.angle = ((draft.angle || 0) + 90) % 360;
    el('Angle').value = draft.angle;
    report();
  });
  const listen = (target, type, fn) => target.addEventListener(type, fn, { capture: true, signal });
  listen(window, 'keydown', (e) => {
    if (e.key === 'Escape' && draft && !document.querySelector('dialog[open]')) close();
  });
  listen(stage, 'pointerdown', (e) => {
    if (
      context.routing() ||
      !context.active() ||
      !context.edit() ||
      e.button !== 0 ||
      e.shiftKey ||
      e.target.closest('button,.tools')
    )
      return;
    const r = stage.getBoundingClientRect();
    const hit = hits.find((a) => Math.hypot(a.x - e.clientX + r.left, a.y - e.clientY + r.top) < 13);
    if (!moving && !hit) return;
    e.stopImmediatePropagation();
    pointer = e.pointerId;
    stage.setPointerCapture(pointer);
    press = null;
    if (!moving) {
      open(hit.p);
      press = [e.clientX, e.clientY];
      return;
    }
    locate(e);
  });
  listen(stage, 'pointermove', (e) => {
    if (press && pointer === e.pointerId && Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 4) {
      press = null;
      el('Room').value = '';
      track(true);
    }
    if (moving && (!e.buttons || pointer === e.pointerId) && !e.target.closest('button,.tools')) locate(e);
  });
  listen(stage, 'pointercancel', () => {
    pointer = null;
  });
  listen(stage, 'pointerup', (e) => {
    if (pointer !== e.pointerId) return;
    pointer = press = null;
    e.stopImmediatePropagation();
    if (moving) {
      locate(e);
      save();
    }
  });
  core.events.on(
    'project:changed',
    (state) => {
      if (JSON.stringify(items) === JSON.stringify(state.placements)) return;
      items = state.placements;
      const selected = existing();
      if (draft && context.active()) {
        if (selected && visible(selected)) open(selected);
        else close();
      }
      refresh();
    },
    signal,
  );
  function render(c) {
    hits = [];
    const projectPoint = (p) => project(p.x, p.y, p.z, c);
    function polygon(ps, fill, stroke) {
      oc.beginPath();
      for (const p of ps) {
        const [x, y] = projectPoint(p);
        oc.lineTo(x, y);
      }
      oc.closePath();
      oc.fillStyle = fill;
      oc.fill();
      oc.strokeStyle = stroke;
      oc.stroke();
    }
    function dimensions(s, p, x, y) {
      const view = api.viewOf(s, p, wallId());
      if (!view) return;
      const lineY = y > 65 ? y - 48 : y + 48;
      oc.save();
      oc.font = '12px system-ui';
      oc.textAlign = 'center';
      oc.textBaseline = 'middle';
      for (const edge of [view.lo, view.hi]) {
        const [ex] = projectPoint({ ...p, [s.along]: edge });
        oc.strokeStyle = '#282117';
        oc.lineWidth = 1;
        oc.beginPath();
        oc.moveTo(x, y);
        oc.lineTo(x, lineY);
        oc.lineTo(ex, lineY);
        oc.moveTo(ex, lineY - 5);
        oc.lineTo(ex, lineY + 5);
        oc.stroke();
        const text = format(Math.abs(edge - p[s.along])),
          w = oc.measureText(text).width + 10;
        if (Math.abs(x - ex) < w + 6) continue;
        const cx = (x + ex) / 2;
        oc.fillStyle = '#192028';
        oc.fillRect(cx - w / 2, lineY - 10, w, 20);
        oc.fillStyle = '#fff4dc';
        oc.fillText(text, cx, lineY);
      }
      oc.restore();
    }
    function paint(p, ghost) {
      const s = api.surfaces.get(p.surfaceId),
        t = types.get(p.modules[0]);
      if (
        !ghost &&
        !$(t.category === 'light' ? 'esLighting' : t.category === 'cable' ? 'esWires' : 'esDevices').checked
      )
        return;
      const g = api.geometry(p),
        [x, y] = projectPoint(p);
      oc.save();
      if (ghost) {
        oc.setLineDash([6, 4]);
        polygon(s.corners, '#ffc25a14', '#ffce7e');
        oc.setLineDash([]);
        if (wallId() && !moving) dimensions(s, p, x, y);
        oc.globalAlpha = moving ? 0.65 : 0.92;
      }
      const fill = ghost ? '#ffcb71aa' : '#eee9df';
      if (t.model3d.primitive === 'cylinder') {
        const ring = (h) =>
          Array.from({ length: 24 }, (_, i) =>
            g.at(
              (Math.cos((i * Math.PI) / 12) * g.width) / 2,
              (Math.sin((i * Math.PI) / 12) * g.height) / 2,
              h,
            ),
          );
        const base = ring(0),
          top = ring(g.depth);
        polygon(base, fill, '#28241c');
        base.forEach((v, i) => {
          const j = (i + 1) % 24;
          polygon([v, base[j], top[j], top[i]], fill, '#28241c55');
        });
        polygon(top, fill, '#28241c');
      } else
        for (const f of wallFaces)
          polygon(
            f.map((i) => g.corners[i]),
            fill,
            '#28241c',
          );
      const [a, b] = projectPoint(g.at(g.width / 2, 0, 0)),
        angle = Math.atan2(b - y, a - x);
      oc.translate(x, y);
      oc.rotate(angle);
      const width = Math.max(24 * p.modules.length, g.width * c.s);
      p.modules.forEach((key, i) => {
        const dx = ((i - (p.modules.length - 1) / 2) * width) / p.modules.length;
        oc.save();
        oc.translate(dx, 0);
        oc.beginPath();
        oc.roundRect(-11, -11, 22, 22, 5);
        oc.fillStyle = ghost ? '#ffd18a' : '#192931';
        oc.fill();
        oc.strokeStyle = ghost ? '#281f16' : '#f8deb4';
        oc.lineWidth = 1.5;
        oc.stroke();
        oc.scale(0.7, 0.7);
        oc.translate(-12, -12);
        oc.lineWidth = 2;
        oc.stroke(new Path2D(types.get(key).symbol2d));
        oc.restore();
        if (!ghost || existing())
          hits.unshift({ x: x + dx * Math.cos(angle), y: y + dx * Math.sin(angle), p });
      });
      oc.restore();
      if (ghost && moving) {
        const text = [snapLabel, name(p), format(p.y)].filter(Boolean).join(' · ');
        oc.font = '12px system-ui';
        oc.textAlign = 'center';
        oc.textBaseline = 'middle';
        const w = oc.measureText(text).width + 16;
        oc.fillStyle = '#171b22';
        oc.fillRect(x - w / 2, y - 42, w, 22);
        oc.fillStyle = '#ffcf80';
        oc.fillText(text, x, y - 31);
      }
    }
    const showDraft = draft && valid && api.valid([draft]);
    for (const p of items)
      if (visible(p) && (!showDraft || (draft.id !== p.id && merge !== p.id))) paint(p, false);
    if (showDraft) paint(draft, true);
  }
  return {
    close,
    refresh,
    render,
    get editing() {
      return !!draft;
    },
  };
}
