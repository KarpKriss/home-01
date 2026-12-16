$('floorLegend').innerHTML = Object.values(DATA.flooring.materials)
  .map(
    (m) =>
      `<div style="display:flex;align-items:flex-start;gap:7px;margin:6px 0"><span style="background:${m.color};border:1px solid #aaa;width:15px;height:15px;flex-shrink:0;border-radius:3px"></span><span>${m.name}<br><span class="small">${m.sizeCm.join(' × ')} cm · ${m.note}</span></span></div>`,
  )
  .join('');
function floorView(l) {
  selectFurniture(null);
  for (const id of ['furniture', 'doors', 'roof', 'slopes', 'flatCeiling', 'labels']) $(id).checked = false;
  for (const id of ['floorFinish', 'skirting']) $(id).checked = true;
  setCut(0.15);
  setMode(l);
  yaw = 0;
  pitch = Math.PI / 2 - 0.0001;
  zoom = 1.16;
  panX = panY = 0;
  change();
}

function openFloorPlan(n) {
  const dlg = $('floorPlanDialog');
  $('floorPlanImage').src = DATA.referenceImages[n];
  $('floorPlanTitle').textContent = 'Rysunek ' + (n - 100) + ' · projekt posadzek';
  dlg.showModal();
}

$('closeFloorPlan').onclick = () => $('floorPlanDialog').close();

const wallList = [...house.wallViews.values()];
$('wallView').innerHTML = wallList
  .map((v) => `<option value="${v.id}">${v.id} · ${v.code} · ${v.room}</option>`)
  .join('');
function wallInfo() {
  const v = DATA.wallViews[$('wallView').value];
  $('wallStatus').textContent = v.note;
  return v;
}

wallInfo();

function drawLabels(c) {
  let placed = [];
  let labs = [];
  if (focusIds || bathScope || wallScope || ceilingOnly) return;
  if (on('roof') && mode !== 0 && mode !== 3) return;
  if (on('labels')) labs = labs.concat(DATA.labels.filter((l) => !l.type));
  if (on('fids') && on('furniture'))
    labs = labs.concat(DATA.labels.filter((l) => l.type === 'fid' && l.n !== selected));
  labs = labs
    .filter((l) => isVis(l.l))
    .map((l) => ({ l, p: project(l.x, shift(l.l) + 0.12, l.z, c) }))
    .sort((a, b) => b.p[2] - a.p[2]);
  oc.font = '600 11px system-ui';
  oc.textAlign = 'center';
  oc.textBaseline = 'middle';
  for (let { l, p } of labs) {
    let x = p[0],
      y = p[1],
      w = oc.measureText(l.n).width + 18,
      h = 24;
    if (x - w / 2 < 0 || x + w / 2 > W || y < 25 || y > H - 20) continue;
    if (placed.some((a) => Math.abs(a.x - x) < (a.w + w) / 2 + 4 && Math.abs(a.y - y) < 23)) continue;
    placed.push({ x, y, w });
    oc.beginPath();
    oc.roundRect(x - w / 2, y - h / 2, w, h, 5);
    oc.fillStyle = l.type === 'fid' ? 'rgba(233,242,239,.96)' : 'rgba(23,26,32,.85)';
    oc.fill();
    oc.strokeStyle = 'rgba(255,255,255,.23)';
    oc.stroke();
    oc.fillStyle = l.type === 'fid' ? '#243235' : '#fff';
    oc.fillText(l.n, x, y);
  }
}

const buildingStudio = {
  id: 'model',
  render: drawLabels,
  init(core, signal) {
    $('floor0').onclick = () => floorView(0);
    $('floor1').onclick = () => floorView(1);
    $('plan0').onclick = () => openFloorPlan(105);
    $('plan1').onclick = () => openFloorPlan(106);
    $('wallView').onchange = wallInfo;
    $('wallFinish').onchange = change;
    $('wallDoc').onclick = () => {
      const v = wallInfo();
      $('floorPlanImage').src = DATA.referenceImages[v.reference];
      $('floorPlanTitle').textContent = 'Rysunek ' + v.id + ' · Widok ' + v.code;
      $('floorPlanDialog').showModal();
    };
    $('wallFocus').onclick = () => {
      const v = wallInfo();
      selectFurniture(null);
      setMode(v.l ?? 0);
      setCut(2.7);
      $('roof').checked = false;
      $('slopes').checked = [49, 53].includes(v.id);
      $('flatCeiling').checked = false;
      $('furniture').checked = true;
      $('doors').checked = true;
      $('glass').checked = true;
      $('wallFinish').checked = true;
      wallScope = v;
      focusIds = null;
      yaw = v.axis === 'z' ? (v.sign > 0 ? 0 : Math.PI) : v.sign > 0 ? Math.PI / 2 : -Math.PI / 2;
      pitch = 0.025;
      zoom = Math.min(
        3.1,
        Math.min(W / (v.hi - v.lo + 0.65), H / (v.id >= 28 && v.id <= 30 ? 4.7 : 3.4)) /
          Math.min(W / 13.2, H / 11.2),
      );
      panX = panY = 0;
      const c = cam(),
        u = (v.lo + v.hi) / 2,
        p = project(
          v.axis === 'z' ? u : v.coord,
          v.id >= 28 && v.id <= 30 ? 1.95 : 1.34,
          v.axis === 'z' ? v.coord : u,
          c,
        );
      panX = W / 2 - p[0];
      panY = H / 2 - p[1];
      $('viewTag').textContent = 'WIDOK ' + v.code + ' · ' + v.room;
      change();
    };
    signal.addEventListener('abort', () => {
      $('floor0').onclick = null;
      $('floor1').onclick = null;
      $('plan0').onclick = null;
      $('plan1').onclick = null;
      $('wallView').onchange = null;
      $('wallFinish').onchange = null;
      $('wallDoc').onclick = null;
      $('wallFocus').onclick = null;
    });
    core.events.on('layer:changed', () => core.draw(), signal);
  },
  activate: wallInfo,
};
