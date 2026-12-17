const electricalStudio = {
  id: 'electric',
  projectFields: {
    placements: { initial: [], validate: (items, core) => core.mounts.valid(items) },
    routing: {
      initial: house.routing.empty,
      validate: (value, core, project) =>
        core.routing.valid(value, project ? project.placements : core.project.read('placements')),
    },
    installation: {
      initial: house.installation.initial,
      validate: (value, core, project) =>
        core.installation.valid(
          value,
          project ? project.placements : core.project.read('placements'),
          project ? project.routing : core.project.read('routing'),
        ),
    },
    notes: {
      initial: {},
      validate(value, core) {
        return (
          !!value &&
          typeof value === 'object' &&
          !Array.isArray(value) &&
          Object.entries(value).every(
            ([id, text]) => core.electrical.has(id) && typeof text === 'string' && text.length <= 500,
          )
        );
      },
    },
  },
  init(core, signal) {
    let electricalSelected = null,
      electricalHits = [];
    const readNotes = () => core.project.read('notes');
    this.render = (c) => (workspace.active ? workspace.render(c) : drawElectrical(c));
    function clearSelection() {
      electricalPlan = false;
      electricalSelected = null;
      $('pointNotes').hidden = true;
      $('electricalInfo').textContent = 'Wybierz ramkę z listy albo kliknij jej punkt na rzucie.';
      refreshElectrical();
    }
    core.events.on('floor:changed', clearSelection, signal);
    core.events.on(
      'lights:changed',
      () => {
        if (electricalSelected) selectElectrical(electricalSelected);
      },
      signal,
    );
    core.events.on(
      'project:changed',
      () => {
        if (electricalSelected) $('pointNote').value = readNotes()[electricalSelected] || '';
      },
      signal,
    );
    $('pointNote').onchange = () => {
      if (!electricalSelected) return;
      const notes = { ...readNotes() };
      if ($('pointNote').value) notes[electricalSelected] = $('pointNote').value;
      else delete notes[electricalSelected];
      core.edit({ notes });
    };
    this.activate = refreshElectrical;
    this.deactivate = () => {
      workspace.close();
      epDown = null;
    };
    this.dispose = () => {
      for (const id of [
        'electrical0',
        'electrical1',
        'electricalExit',
        'eref09',
        'eref10',
        'electricalList',
        'electricalInfo',
        'electricalWall',
        'pointNote',
        'electricalFilter',
        'electricalVisible',
        'electricalLabels',
        'electricalFeeds',
      ]) {
        const el = $(id);
        if (el) {
          el.onclick = null;
          el.onchange = null;
        }
      }
      if (electricalPlan) core.openFloor(core.mode);
      clearSelection();
      core.invalidate();
    };
    const typeNames = Object.fromEntries([...core.catalog.types].map(([id, t]) => [id, t.name]));
    const workspace = createElectricalWorkspace(core, signal, typeNames);
    function escE(s) {
      return String(s ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
    }
    function electricalFiltered() {
      return [...core.electrical.values()].filter(
        (p) =>
          (mode >= 2 || p.l === mode) &&
          ($('electricalFilter').value === 'all' || p.room === $('electricalFilter').value),
      );
    }
    function refreshElectrical() {
      const f = $('electricalFilter'),
        old = f.value;
      const rs = [
        ...new Set([...core.electrical.values()].filter((p) => mode >= 2 || p.l === mode).map((p) => p.room)),
      ];
      f.innerHTML =
        '<option value="all">Wszystkie pomieszczenia</option>' +
        rs.map((r) => `<option value="${escE(r)}">${escE(r)}</option>`).join('');
      f.value = rs.includes(old) ? old : 'all';
      const ps = electricalFiltered();
      $('electricalSummary').textContent =
        ps.length + ' punktów / ramek · ' + ps.reduce((s, p) => s + p.modules.length, 0) + ' funkcji';
      $('electricalList').innerHTML = ps
        .map(
          (p) =>
            `<button data-eid="${p.id}" style="display:block;width:100%;padding:6px;margin:3px 0;text-align:left;font-size:11px;${p.id === electricalSelected ? 'border:2px solid #0066b4' : ''}">${p.id} · ${escE(p.room)}<br>${p.modules.map((m) => escE(m.groups?.join('/') || m.group || typeNames[m.type])).join(' / ')} · ${Math.round(p.y * 100)} cm</button>`,
        )
        .join('');
    }
    function selectElectrical(id) {
      const p = core.electrical.get(id);
      if (!p) return;
      electricalSelected = id;
      $('pointNotes').hidden = false;
      $('pointNote').value = readNotes()[id] || '';
      refreshElectrical();
      $('electricalInfo').innerHTML =
        `<b>${p.id} · ${escE(p.room)}</b><br>Rys. ${p.source.join(', ')} · oś ${Math.round(p.y * 100)} cm${p.heightEstimated ? ' (robocza)' : ''}${p.configurationConflict || p.heightConflict ? ' · DO WERYFIKACJI' : ''}<br>${escE(p.note || p.positionStatus)}<hr>${p.modules.flatMap((m) => (m.group ? (m.groups || [m.group]).map((g) => `<button data-e-group="${escE(g)}" style="margin:2px;padding:5px;font-size:11px">${escE(g)} ${lightOn[g] ? 'ON' : 'OFF'}</button>`) : [`<div>${typeNames[m.type]}</div>`])).join('')}<button id="electricalWall" style="margin-top:6px;width:100%">Pokaż ścianę ${p.wall}</button>`;
      $('electricalWall').onclick = () => {
        $('wallView').value = String(p.wall);
        $('wallFocus').click();
        selectElectrical(id);
        change();
      };
      draw();
    }
    function showElectrical(l) {
      selectFurniture(null);
      setMode(l);
      $('roof').checked = false;
      $('slopes').checked = false;
      $('flatCeiling').checked = false;
      $('groundCeiling').checked = false;
      $('furniture').checked = false;
      $('lightFixtures').checked = false;
      $('labels').checked = false;
      $('electricalVisible').checked = true;
      setCut(0.15);
      electricalPlan = true;
      yaw = 0;
      pitch = Math.PI / 2 - 0.0001;
      zoom = 1.16;
      panX = panY = 0;
      $('viewTag').textContent = 'OSPRZĘT ELEKTRYCZNY · ' + (l ? 'PIĘTRO' : 'PARTER');
      refreshElectrical();
      change();
    }
    function drawElectrical(c) {
      electricalHits = [];
      if (!on('electricalVisible')) return;
      const ps = electricalPlan
        ? electricalFiltered()
        : [...core.electrical.values()].filter(
            (p) => p.id === electricalSelected && isVis(p.l) && (!wallScope || wallScope.id === p.wall),
          );
      if (!electricalPlan && !ps.length) return;
      oc.save();
      oc.setTransform(dpr, 0, 0, dpr, 0, 0);
      oc.font = '600 10px system-ui';
      oc.textAlign = 'center';
      oc.textBaseline = 'middle';
      let placed = [];
      for (const p of ps) {
        let [x, y] = project(p.x, (electricalPlan ? 0.08 : p.y) + shift(p.l), p.z, c);
        if (electricalPlan) {
          const ox = x,
            oy = y;
          let n = 0;
          while (electricalHits.some((q) => Math.hypot(q.x - x, q.y - y) < 14) && n < 10) {
            n++;
            x = ox + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 15;
            y = oy;
          }
          if (n) {
            oc.beginPath();
            oc.moveTo(ox, oy);
            oc.lineTo(x, y);
            oc.strokeStyle = '#65736e';
            oc.lineWidth = 0.8;
            oc.stroke();
          }
        }
        if (x < 0 || x > W || y < 0 || y > H) continue;
        const sel = p.id === electricalSelected;
        oc.beginPath();
        oc.arc(x, y, sel ? 8 : 5.5, 0, Math.PI * 2);
        oc.fillStyle = sel
          ? '#006db7'
          : p.modules.some((m) => m.type === 'switch')
            ? '#1f6592'
            : p.modules.some((m) => m.type.startsWith('feed_'))
              ? '#c78437'
              : p.modules.some((m) => ['socket', 'splash', 'tv', 'rj45'].includes(m.type))
                ? '#eee8d8'
                : '#74787d';
        oc.fill();
        oc.strokeStyle = '#23343c';
        oc.lineWidth = 1;
        oc.stroke();
        electricalHits.push({ id: p.id, x, y });
        if (sel || on('electricalLabels')) {
          const t = electricalPlan ? p.id.split('-').at(-1) : p.id;
          const w = oc.measureText(t).width + 8;
          let yy = y - 14;
          if (placed.some((q) => Math.abs(q.x - x) < (w + q.w) / 2 + 4 && Math.abs(q.y - yy) < 13) && !sel)
            continue;
          placed.push({ x, y: yy, w });
          oc.fillStyle = '#fff';
          oc.fillRect(x - w / 2, yy - 6, w, 12);
          oc.fillStyle = '#183b54';
          oc.fillText(t, x, yy);
        }
      }
      if (electricalPlan && on('electricalFeeds'))
        for (const p of DATA.electrical.feedReferences.filter((p) => p.l === mode)) {
          const [x, y] = project(p.x, 0.08 + shift(p.l), p.z, c);
          oc.strokeStyle = '#a85f14';
          oc.lineWidth = 2;
          oc.beginPath();
          oc.moveTo(x - 4, y - 4);
          oc.lineTo(x + 4, y + 4);
          oc.moveTo(x + 4, y - 4);
          oc.lineTo(x - 4, y + 4);
          oc.stroke();
          oc.fillStyle = '#8c4c0c';
          oc.fillText(p.group, x, y + 12);
        }
      oc.restore();
    }
    $('eref09').onclick = () => openDrawing(109, 'Osprzęt · parter');
    $('eref10').onclick = () => openDrawing(110, 'Osprzęt · piętro');
    $('electricalFilter').onchange = () => {
      refreshElectrical();
      draw();
    };
    $('electricalList').onclick = (e) => {
      const b = e.target.closest('[data-eid]');
      if (b) selectElectrical(b.dataset.eid);
    };
    $('electricalInfo').onclick = (e) => {
      const b = e.target.closest('[data-e-group]');
      if (b) {
        const g = b.dataset.eGroup;
        core.switchLights([g], !lightOn[g]);
      }
    };
    $('electrical0').onclick = () => showElectrical(0);
    $('electrical1').onclick = () => showElectrical(1);
    $('electricalExit').onclick = () => {
      $('lightExit').click();
    };
    for (const id of ['electricalVisible', 'electricalLabels', 'electricalFeeds']) $(id).onchange = change;
    let epDown = null;
    stage.addEventListener(
      'pointerdown',
      (e) => {
        epDown = [e.clientX, e.clientY];
      },
      { signal },
    );
    stage.addEventListener(
      'pointerup',
      (e) => {
        if (
          e.target.closest('button') ||
          core.manager.active !== this ||
          !electricalPlan ||
          !epDown ||
          Math.hypot(e.clientX - epDown[0], e.clientY - epDown[1]) > 5
        )
          return;
        const r = stage.getBoundingClientRect();
        const hit = electricalHits
          .map((p) => ({ ...p, dist: Math.hypot(e.clientX - r.left - p.x, e.clientY - r.top - p.y) }))
          .sort((a, b) => a.dist - b.dist)[0];
        if (hit && hit.dist < 16) selectElectrical(hit.id);
      },
      { signal },
    );
    refreshElectrical();
  },
};
