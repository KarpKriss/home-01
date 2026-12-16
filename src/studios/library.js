function createComponentLibrary(core, signal) {
  const catalog = core.catalog;
  const dialog = $('componentLibrary');
  let type,
    item,
    state,
    meshes = [];
  const bind = (id, event, fn) => $(id).addEventListener(event, fn, { signal });
  const category = $('typeCategory'),
    search = $('typeSearch'),
    select = $('typeInstance');
  const status = { demo: 'Demonstracyjne', unverified: 'Niezweryfikowane', verified: 'Zweryfikowane' };
  category.replaceChildren(
    new Option('Wszystkie kategorie', ''),
    ...Object.entries(catalog.categories).map(([id, name]) => new Option(name, id)),
  );
  function open(typeId, instanceId) {
    category.value = '';
    search.value = '';
    listTypes(typeId, instanceId);
    dialog.showModal();
    $('typeRows')
      .querySelector('[aria-pressed=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function listTypes(id, instanceId) {
    const q = search.value.trim().toLowerCase();
    const found = [...catalog.types.values()].filter(
      (t) =>
        (!category.value || t.category === category.value) &&
        [
          t.id,
          t.name,
          t.manufacturer,
          t.model,
          catalog.categories[t.category],
          ...catalog.byType
            .get(t.id)
            .flatMap((x) => [x.id, x.pointId, x.room, x.label, x.manufacturer, x.model]),
        ]
          .join(' ')
          .toLowerCase()
          .includes(q),
    );
    const rows = $('typeRows');
    rows.replaceChildren();
    $('typeCard').hidden = !found.length;
    if (!found.length) {
      rows.textContent = 'Brak pasujących komponentów.';
      return;
    }
    for (const t of found) {
      const button = document.createElement('button');
      button.dataset.typeId = t.id;
      const title = document.createElement('span'),
        count = document.createElement('small');
      title.textContent = t.name;
      count.textContent = catalog.byType.get(t.id).length + ' szt.';
      button.append(title, count);
      rows.append(button);
    }
    chooseType(found.find((t) => t.id === id) || found[0], instanceId);
  }
  function chooseType(t, id) {
    type = t;
    $('mountFromType').dataset.typeId = t.id;
    const edit = !$('esHistory').hidden;
    $('mountFromType').hidden = !edit || t.category === 'cable';
    $('rtFromLibrary').hidden = !edit || t.category !== 'cable';
    for (const b of $('typeRows').children) pressed(b, b.dataset.typeId === type.id);
    $('typeTitle').textContent = type.name;
    $('typeStatus').textContent = status[type.verification];
    $('typeDesc').textContent = catalog.categories[type.category] + ' · ' + type.description;
    $('typeSymbol').setAttribute('d', type.symbol2d);
    const choices = catalog.byType.get(type.id);
    select.replaceChildren(
      ...choices.map(
        (x) =>
          new Option(
            [x.id, x.floor ? 'Piętro' : 'Parter', x.room || core.electrical.get(x.pointId)?.room, x.label]
              .filter(Boolean)
              .join(' · '),
            x.id,
          ),
      ),
    );
    if (!choices.length) select.add(new Option('Typ bez instancji · podgląd demonstracyjny', ''));
    select.disabled = !choices.length;
    if (id) select.value = id;
    else {
      const q = search.value.trim().toLowerCase();
      const match = choices.find((x) =>
        [x.id, x.pointId, x.label, x.model, x.room].some((s) => s?.toLowerCase().includes(q)),
      );
      if (match) select.value = match.id;
    }
    showInstance();
    $('typeCard').scrollTop = 0;
  }
  function showInstance() {
    item = catalog.instances.get(select.value);
    const parts = item ? item.objectIds.map((uid) => core.objects.get(uid)) : [sample(type)];
    meshes = parts.map((o) => ({ ...geometry({ ...o, Y: o.absoluteY ? 0 : o.y }), color: o.c }));
    state = item?.state ?? type.states[0];
    const vertices = meshes.flatMap((m) => m.v);
    const dims = [0, 1, 2].map((axis) => {
      const coords = vertices.map((v) => v[axis]);
      return Math.round(1000 * (Math.max(...coords) - Math.min(...coords)));
    });
    const facts = $('typeFacts');
    facts.replaceChildren();
    function fact(key, value) {
      const row = document.createElement('div'),
        label = document.createElement('span'),
        data = document.createElement('span');
      label.textContent = key;
      data.textContent = value;
      row.append(label, data);
      facts.append(row);
    }
    fact('Typ', type.id);
    fact(item ? 'Obrys modelu X × Y × Z' : 'Bryła demonstracyjna', dims.join(' × ') + ' mm');
    if (item)
      fact('Geometria', parts.length + ' brył · ' + item.objectIds[0] + (parts.length > 1 ? ' …' : ''));
    const product = [item?.manufacturer ?? type.manufacturer, item?.model ?? type.model].filter(Boolean);
    if (product.length) fact('Oznaczenie z projektu', product.join(' '));
    if (item?.feedId) fact('Punkt przyłącza', catalog.instances.get(item.feedId).pointId);
    if (item?.groups?.length) {
      fact('Obwody', item.groups.join(', '));
      if (type.category === 'light')
        fact('W modelu', item.groups.map((g) => (lightOn[g] ? 'Włączone' : 'Wyłączone')).join(' · '));
    }
    fact(
      type.verification === 'demo' ? 'Zaciski · demo' : 'Zaciski',
      type.terminals.join(' · ') || 'Brak / nieustalone',
    );
    const ratings = Object.entries(type.ratings).filter(([, v]) => v !== null);
    fact(
      'Dane znamionowe',
      ratings.map(([name, v]) => name + ' ' + v).join(', ') || 'Brak potwierdzonych danych',
    );
    const price = item?.unitPrice ?? type.unitPrice;
    if (price) fact('Cena jednostkowa', price.amount + ' ' + price.currency);
    fact('Źródło', type.source);
    fact('Stany', type.states.join(' · '));
    $('typeAngle').value = dims[0] < dims[2] * 1.2 ? 65 : 25;
    preview();
    showState();
  }
  function showState() {
    $('demoState').textContent = state;
    const actions = $('typeEvents');
    actions.replaceChildren();
    for (const rule of type.transitions.filter((r) => r.before === state)) {
      const b = document.createElement('button');
      b.textContent = rule.event + ' → ' + rule.after;
      b.onclick = () => {
        state = catalog.transition(type.id, state, rule.event);
        showState();
      };
      actions.append(b);
    }
  }
  function sample(type) {
    const [w, h, d] = type.geometry.sizeMm.map((n) => n / 1000);
    const box = { x: 0, y: 0, z: 0, w, h, d, c: '#e0bd88' };
    if (type.model3d.primitive === 'cylinder')
      box.poly = Array.from({ length: 36 }, (_, i) => [
        (w / 2) * Math.cos((i * Math.PI) / 18),
        (d / 2) * Math.sin((i * Math.PI) / 18),
      ]);
    return box;
  }
  // Orthographic thumbnail of the original mesh faces, independent of the house camera.
  function preview() {
    const cv = $('typePreview'),
      ctx = cv.getContext('2d');
    const a = (Number($('typeAngle').value) * Math.PI) / 180;
    const sin = Math.sin(a),
      cos = Math.cos(a),
      e = 0.4;
    const axes = [
      [cos, 0, -sin],
      [-sin * Math.sin(e), Math.cos(e), -cos * Math.sin(e)],
      [sin * Math.cos(e), Math.sin(e), cos * Math.cos(e)],
    ];
    const faces = [],
      xs = [],
      ys = [];
    for (const m of meshes) {
      const pts = m.v.map((v) => axes.map((axis) => dot(v, axis)));
      for (const [x, y] of pts) {
        xs.push(x);
        ys.push(y);
      }
      for (const { ids, n } of m.faces) {
        if (dot(n, axes[2]) < 0.00001) continue;
        const poly = ids.map((i) => pts[i]);
        faces.push({
          poly,
          color: m.color,
          shade: 0.6 + 0.52 * Math.max(0, dot(n, [0.55, 0.8, 0.25])),
        });
      }
    }
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    const scale = 0.86 * Math.min(cv.width / (x1 - x0 || 1), cv.height / (y1 - y0 || 1));
    // Interpolate depth per pixel so panels and details occlude each other correctly.
    const { width, height } = cv;
    const frame = ctx.createImageData(width, height);
    const depth = new Float32Array(width * height).fill(-Infinity);
    for (const face of faces) {
      const rgb = parseInt(face.color.slice(1), 16);
      const color = [16, 8, 0].map((shift) => ((rgb >> shift) & 255) * face.shade);
      const poly = face.poly.map(([x, y, z]) => [
        width / 2 + (x - (x1 + x0) / 2) * scale,
        height / 2 - (y - (y1 + y0) / 2) * scale,
        z,
      ]);
      const rows = poly.map((p) => p[1]);
      for (let y = Math.ceil(Math.min(...rows)); y < Math.max(...rows); y++) {
        const cuts = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i],
            b = poly[(i + 1) % poly.length];
          if (a[1] > y === b[1] > y) continue;
          const t = (y - a[1]) / (b[1] - a[1]);
          cuts.push([a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])]);
        }
        cuts.sort((a, b) => a[0] - b[0]);
        for (let j = 1; j < cuts.length; j += 2) {
          const [left, z0] = cuts[j - 1],
            [right, z1] = cuts[j];
          for (let x = Math.ceil(left); x < right; x++) {
            const offset = y * width + x;
            const z = z0 + ((x - left) * (z1 - z0)) / (right - left);
            if (z < depth[offset]) continue;
            depth[offset] = z;
            for (let channel = 0; channel < 3; channel++) frame.data[4 * offset + channel] = color[channel];
            frame.data[4 * offset + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  bind('browseTypes', 'click', () => open());
  bind('typeSearch', 'input', () => listTypes());
  bind('typeCategory', 'change', () => listTypes());
  bind('typeRows', 'click', (e) => {
    const b = e.target.closest('button');
    if (b) chooseType(catalog.types.get(b.dataset.typeId));
  });
  bind('typeInstance', 'change', showInstance);
  bind('typeAngle', 'input', preview);
  const close = () => dialog.close();
  signal.addEventListener('abort', close);
  return { open, close };
}
