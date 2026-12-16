const rooms = [...new Set(furnitureItems.map((o) => o.room))];
$('fidList').innerHTML = rooms
  .map(
    (room) =>
      `<div class="roomheading">${room}</div>` +
      furnitureItems
        .filter((o) => o.room === room)
        .map((o) => `<button class="pill" data-fid="${o.fid}">${o.fid} · ${o.name}</button>`)
        .join(''),
  )
  .join('');
function showReference(page) {
  $('refImg').src = DATA.referenceImages[page];
  $('refImg').alt =
    'NORMY – strona / rysunek ' + (page >= 200 ? page - 200 : page >= 100 ? page - 100 : page);
  document
    .querySelectorAll('[data-refpage]')
    .forEach((b) => b.classList.toggle('active', +b.dataset.refpage === page));
}

function selectFurniture(id) {
  wallScope = null;
  focusIds = null;
  bathScope = false;
  const o = house.furniture.get(id) || furnitureItems.find((x) => x.aliases.includes(id));
  selected = o ? o.fid : null;
  document.querySelectorAll('[data-fid]').forEach((b) => {
    b.classList.toggle('selected', b.dataset.fid === selected);
    b.setAttribute('aria-pressed', String(b.dataset.fid === selected));
  });
  if (o) {
    special = true;
    defaultCamera();
    $('groundCeiling').checked = false;
    $('selectedInfo').innerHTML =
      `<b>${o.fid} · ${o.name}</b><div class="refdesc">${o.room} · ${o.dimensionsCm ? `${o.dimensionsCm.width} × ${o.dimensionsCm.depth} × ${o.dimensionsCm.height} cm (szer. × gł. × wys.)` : `${o.w.toFixed(2)} × ${o.d.toFixed(2)} m`} (${o.dimensionStatus || 'orientacyjnie'})<br>${o.description}${o.aliases.length ? '<br>Poprzednie ID: ' + o.aliases.join(', ') : ''}</div>`;
    $('refPanel').hidden = false;
    $('refPages').innerHTML = o.pages
      .map(
        (p) => `<button data-refpage="${p}">${p >= 55 ? 'Rys.' : 'Str.'} ${p >= 200 ? p - 200 : p}</button>`,
      )
      .join('');
    showReference(o.pages[0]);
    $('furniture').checked = true;
    $('roof').checked = false;
    $('slopes').checked = false;
    $('flatCeiling').checked = false;
    setCut(0.65);
    setMode(o.l);
  } else {
    $('selectedInfo').textContent = 'Kliknij identyfikator, aby wskazać mebel na modelu.';
    $('refPanel').hidden = true;
    change();
  }
}

function focusRoom(x, z, az, ids, floor = 0) {
  selectFurniture(null);
  $('roof').checked = false;
  $('slopes').checked = false;
  $('flatCeiling').checked = false;
  $('furniture').checked = true;
  $('labels').checked = false;
  setCut(0.15);
  setMode(floor);
  focusIds = ids;
  yaw = az;
  pitch = 0.23;
  zoom = 2.3;
  dirty = true;
  const c = cam();
  const p = project(x, 1.28, z, c);
  panX = W / 2 - p[0];
  panY = H / 2 - p[1];
  draw();
}

function focusDetail(id, az, zoomLevel, pitchLevel, ids) {
  const o = DATA.catalog.find((x) => x.fid === id);
  focusRoom(o.x, o.z, az, ids || [id]);
  zoom = zoomLevel;
  pitch = pitchLevel;
  panX = panY = 0;
  const c = cam();
  const p = project(o.x, o.h / 2, o.z, c);
  panX = W / 2 - p[0];
  panY = H / 2 - p[1];
  draw();
}

function focusUpper(ids, x, y, z, az, pi, zz) {
  focusRoom(x, z, az, ids, 1);
  yaw = az;
  pitch = pi;
  zoom = zz;
  panX = panY = 0;
  const c = cam();
  const p = project(x, y, z, c);
  panX = W / 2 - p[0];
  panY = H / 2 - p[1];
  draw();
}

function drawSelection(c, obs) {
  const group = obs.filter((x) => x.fid && x.fid === selected);
  if (!group.length) return;
  const o = group[0];
  const p = group.flatMap((o) => geometry(o).v.map((v) => project(...v, c)));
  const x0 = Math.min(...p.map((v) => v[0])),
    x1 = Math.max(...p.map((v) => v[0])),
    y0 = Math.min(...p.map((v) => v[1])),
    y1 = Math.max(...p.map((v) => v[1]));
  oc.save();
  oc.strokeStyle = '#005fb4';
  oc.lineWidth = 2;
  oc.setLineDash([6, 3]);
  oc.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
  oc.setLineDash([]);
  oc.font = 'bold 12px system-ui';
  let txt = o.fid,
    w = oc.measureText(txt).width + 14,
    x = (x0 + x1) / 2,
    y = y0 - 19;
  oc.fillStyle = '#005fb4';
  oc.beginPath();
  oc.roundRect(x - w / 2, y - 9, w, 19, 4);
  oc.fill();
  oc.fillStyle = 'white';
  oc.textAlign = 'center';
  oc.textBaseline = 'middle';
  oc.fillText(txt, x, y);
  oc.restore();
}

const interiorStudio = {
  id: 'interior',
  render: drawSelection,
  init(core, signal) {
    $('refPages').onclick = (e) => {
      let b = e.target.closest('[data-refpage]');
      if (b) showReference(+b.dataset.refpage);
    };
    $('clearSelection').onclick = () => selectFurniture(null);
    $('highlight').onchange = () => change();
    $('interiors').onchange = () => change();
    $('entryFocus').onclick = () => focusRoom(0.38, 2.51, -1.68, ['F-01-36']);
    $('utilityFocus').onclick = () => focusRoom(-2.45, 2.9, 2.25, ['F-01-35', 'F-01-10', 'F-01-11']);
    $('bathFocus').onclick = () => focusDetail('F-01-13', 0.25, 3.2, 0.35);
    $('officeFocus').onclick = () => focusDetail('F-01-01', 1.57, 2.7, 0.2);
    $('stairsFocus').onclick = () => focusDetail('F-01-42', -1.05, 3.2, 0.35);
    $('bedFocus').onclick = () =>
      focusUpper(['F-02-15', 'F-02-39', 'F-02-40', 'F-02-41'], -2.36, 0.9, -1.8, -1.07, 0.38, 1.92);
    $('closetFocus').onclick = () => focusUpper(['F-02-19', 'F-02-20'], -2.81, 1.19, 2.49, 3.0, 0.72, 2.48);
    $('closetWhite').onclick = () => focusUpper(['F-02-20'], -2.36, 1.22, 2.45, -1.15, 0.22, 2.8);
    $('closetBlack').onclick = () => focusUpper(['F-02-19'], -3.44, 1.22, 2.27, 1.23, 0.22, 3.0);
    $('livingFocus').onclick = () => {
      selectFurniture(null);
      $('roof').checked = false;
      $('furniture').checked = true;
      $('labels').checked = false;
      setCut(0.15);
      setMode(0);
      yaw = 1.27;
      pitch = 0.36;
      zoom = 2.6;
      const c = cam();
      const p = project(0.55, 1.25, -1.3, c);
      panX = W / 2 - p[0];
      panY = H / 2 - p[1];
      draw();
    };
    $('kitchenFocus').onclick = () => {
      $('roof').checked = false;
      $('furniture').checked = true;
      $('highlight').checked = false;
      setCut(0.15);
      setMode(0);
      yaw = 2.35;
      pitch = 0.57;
      zoom = 2.1;
      const c = cam();
      const p = project(2.28, 1.35, 2.38, c);
      panX = W / 2 - p[0];
      panY = H / 2 - p[1];
      draw();
    };
    $('upperSlopes').onclick = () => {
      selectFurniture(null);
      $('roof').checked = false;
      $('slopes').checked = true;
      $('flatCeiling').checked = false;
      $('labels').checked = false;
      setCut(2.7);
      setMode(1);
      yaw = 0.48;
      pitch = 0.7;
      zoom = 0.95;
      panX = panY = 0;
      change();
    };
    $('upperBath').onclick = () => {
      selectFurniture(null);
      $('roof').checked = false;
      $('slopes').checked = true;
      $('flatCeiling').checked = false;
      $('furniture').checked = true;
      $('labels').checked = false;
      setCut(2.7);
      setMode(1);
      bathScope = true;
      $('viewTag').textContent = 'ŁAZIENKA PIĘTRO · SKOS I OKNO';
      yaw = -2.8;
      pitch = 0.28;
      zoom = 2.8;
      panX = panY = 0;
      const c = cam();
      const p = project(-0.52, 1.26, 2.45, c);
      panX = W / 2 - p[0];
      panY = H / 2 - p[1];
      change();
    };
    signal.addEventListener('abort', () => {
      $('refPages').onclick = null;
      $('clearSelection').onclick = null;
      $('highlight').onchange = null;
      $('interiors').onchange = null;
      $('entryFocus').onclick = null;
      $('utilityFocus').onclick = null;
      $('bathFocus').onclick = null;
      $('officeFocus').onclick = null;
      $('stairsFocus').onclick = null;
      $('bedFocus').onclick = null;
      $('closetFocus').onclick = null;
      $('closetWhite').onclick = null;
      $('closetBlack').onclick = null;
      $('livingFocus').onclick = null;
      $('kitchenFocus').onclick = null;
      $('upperSlopes').onclick = null;
      $('upperBath').onclick = null;
    });

    $('fidList').addEventListener(
      'click',
      (e) => {
        const b = e.target.closest('[data-fid]');
        if (b) selectFurniture(b.dataset.fid);
      },
      { signal },
    );
  },

  dispose() {
    selectFurniture(null);
  },
};
