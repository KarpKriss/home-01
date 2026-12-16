const icons = {
  pencil: 'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  bolt: 'M14 2 4 14h7l-1 8 10-12h-7z',
  wall: 'M2 5h20v14H2zM2 12h20M12 5v7M7 12v7M17 12v7',
  wire: 'M3 5h4v4H3zM17 15h4v4h-4zM7 7h5v10h5',

  home: 'M2 10 12 2l10 8v11h-7V11H9v10H2Z M6 13v5 M18 13v5',
  layers: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17v.1',
  screen: 'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6',
  cube: 'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10',
  plan: 'M3 3h18v18H3zM11 3v7M11 15v6M11 12h10',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  reset: 'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
  tag: 'M3 3h9l10 10-9 9L3 12zM8 8v.1',
  bulb: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM9 20h6M11 23h2',
  sofa: 'M5 11V7q0-3 3-3h8q3 0 3 3v4M7 14v-2a2.5 2.5 0 0 0-5 0v6h20v-6a2.5 2.5 0 0 0-5 0v2zM5 18v2M19 18v2',
  plug: 'M6 9h12v4a6 6 0 1 1-12 0zM9 3v6M15 3v6M12 19v3',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
  dusk: 'M2 16h20M6 20h12M6 16a6 6 0 1 1 12 0M12 3v3M4 7l2 2M20 7l-2 2',
  moon: 'M21 14A9 9 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  arrow: 'M6 9l6 6 6-6',
  door: 'M3 21h18M6 21V3h12v18M14 12v1',
  kitchen: 'M5 3v6q0 3 3 3t3-3V3M8 3v18M19 3q-5 2-4 11h4zm0 11v7',
  bath: 'M2 11h20M4 11q0 8 5 8h6q5 0 5-8M6 11V5a2 2 0 1 1 4 0M8 19v2M16 19v2',
  bed: 'M3 5v15M21 20v-9H11v5M3 16h18M6 11h2v1H6z',
  desk: 'M3 4h18v12H3zM12 16v4M8 20h8',
  stairs: 'M2 19h5v-5h5V9h5V4h5',
  laundry: 'M5 2h14v20H5zM5 7h14M8 5h1M16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
};
const svg = (key) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[key] + '"/></svg>';
document.querySelectorAll('[data-icon]').forEach((i) => (i.innerHTML = svg(i.dataset.icon)));
const pressed = (button, value) => button.setAttribute('aria-pressed', String(value));
const roomIcon = (name) =>
  Object.entries({
    Wiatro: 'door',
    Gospod: 'laundry',
    Kuch: 'kitchen',
    Jadal: 'kitchen',
    Salon: 'sofa',
    Łazien: 'bath',
    Syp: 'bed',
    Gabinet: 'desk',
    Schody: 'stairs',
    Komuni: 'plan',
    Garder: 'door',
  }).find(([key]) => name.includes(key))?.[1] || 'cube';
let lightsDirty = true,
  sky = 'dusk',
  showPoints = false,
  special = false,
  obs = [],
  pending = false,
  pointHits = [];
const brightness = () => (house.workspace?.active && !$('esLighting').checked ? 0 : +$('level').value / 100);
const daylight = () =>
  ({ day: 1.04, dusk: 0.3, night: 0.062 })[sky] + (lightPlan || electricalPlan || ceilingOnly ? 0.34 : 0);
function lightChanged() {
  lightsDirty = true;

  house.events.emit('lights:changed', { ...lightOn });
  draw();
}
function openDrawing(index, title) {
  $('floorPlanTitle').textContent = title;
  $('floorPlanImage').src = DATA.referenceImages[index];
  $('floorPlanDialog').showModal();
}
$('help').onclick = () => $('guide').showModal();
$('screen').hidden = !document.fullscreenEnabled;
$('screen').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
$('refImg').onclick = () =>
  openDrawing($('refPages').querySelector('.active').dataset.refpage, 'Wizualizacja · ' + selected);

function defaultCamera() {
  yaw = 0.59;
  pitch = 0.78;
  zoom = 1;
  panX = panY = 0;
}
function resetView(m = mode) {
  $('filter').value = '';
  selectFurniture(null);
  if (special || lightPlan || electricalPlan || ceilingOnly || wallScope || focusIds || bathScope) {
    for (const id of ['furniture', 'doors', 'lightFixtures', 'labels', 'highlight'])
      $(id).checked = $(id).defaultChecked;
    setCut(1.05);
  }
  for (const id of ['roof', 'slopes', 'groundCeiling', 'flatCeiling']) $(id).checked = false;
  special = false;
  setMode(m);
  defaultCamera();
  change();
}
for (const id of ['back', 'lightExit', 'wallExit', 'reset']) $(id).onclick = () => resetView();
for (const id of ['focus', 'floor0', 'floor1', 'wallFocus'])
  $(id).addEventListener('click', (e) => {
    if (e.target.closest('button')) special = true;
  });
$('top').onclick = () => {
  yaw = 0;
  pitch = Math.PI / 2;
  zoom = 1;
  panX = panY = 0;
  draw();
};
$('iso').onclick = () => {
  if (special || lightPlan || electricalPlan || ceilingOnly || wallScope || focusIds || bathScope)
    resetView();
  else {
    defaultCamera();
    draw();
  }
};
$('names').onclick = () => $('labels').click();
$('points').onclick = () => {
  if (lightPlan) {
    resetView();
    showPoints = false;
  } else {
    showPoints = !showPoints;
  }
  draw();
};
let noticeTimer;
function notifyCircuit(id) {
  const g = lightGroupById[id];
  const message = $('notice');
  message.textContent = g.room + ' · ' + g.id + ' · ' + (lightOn[id] ? 'Włączono' : 'Wyłączono');
  message.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (message.hidden = true), 1800);
}
function draw() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    if (W < 1 || H < 1) return;
    if (dirty) {
      obs = visible();
      renderer?.build(obs);
      dirty = false;
    }
    const upload = lightsDirty && updateField();
    lightsDirty = false;
    const c = cam();
    if (renderer) renderer.render(c, upload);
    else fallbackDraw(obs, c);
    oc.setTransform(dpr, 0, 0, dpr, 0, 0);
    oc.clearRect(0, 0, W, H);
    house.manager.render(c, obs);
    $('zoomText').textContent = Math.round(zoom * 100) + '%';
    $('back').hidden = !(
      special ||
      lightPlan ||
      ceilingOnly ||
      electricalPlan ||
      wallScope ||
      focusIds ||
      bathScope
    );
    pressed($('names'), on('labels'));
    pressed($('points'), showPoints || lightPlan);
    pressed($('top'), pitch > 1.56);
    pressed($('iso'), pitch <= 1.56 && !ceilingOnly);
  });
}

function magnify(factor, x = W / 2, y = H / 2) {
  const next = Math.max(0.35, Math.min(5, zoom * factor));
  panX += (x - W / 2 - panX) * (1 - next / zoom);
  panY += (y - H / 2 - panY) * (1 - next / zoom);
  zoom = next;
  draw();
}
$('minus').onclick = () => magnify(1 / 1.2);
$('plus').onclick = () => magnify(1.2);
stage.onwheel = (e) => {
  e.preventDefault();
  const r = stage.getBoundingClientRect();
  magnify(Math.exp(-e.deltaY * 0.001), e.clientX - r.left, e.clientY - r.top);
};
stage.oncontextmenu = (e) => e.preventDefault();
const fingers = new Map();
function pair() {
  const [a, b] = [...fingers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
}
stage.onpointerdown = (e) => {
  if (e.target.closest('button,.tools,.view') || fingers.size >= 2) return;
  stage.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey, moved: 0 });
  if (fingers.size > 1) for (const p of fingers.values()) p.moved = 10;
};
stage.onpointermove = (e) => {
  const p = fingers.get(e.pointerId);
  if (!p) return;
  const before = fingers.size === 2 ? pair() : null;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  p.moved += Math.hypot(dx, dy);
  p.x = e.clientX;
  p.y = e.clientY;
  if (before) {
    const after = pair(),
      r = stage.getBoundingClientRect();
    panX += after.x - before.x;
    panY += after.y - before.y;
    magnify(after.d / Math.max(1, before.d), after.x - r.left, after.y - r.top);
  } else if (p.pan || electricalPlan || lightPlan || house.workspace?.locked) {
    panX += dx;
    panY += dy;
  } else {
    yaw -= dx * 0.008;
    pitch = Math.max(ceilingOnly ? -Math.PI / 2 : 0.12, Math.min(Math.PI / 2, pitch + dy * 0.007));
  }
  draw();
};
stage.onpointercancel = stage.onlostpointercapture = (e) => fingers.delete(e.pointerId);
stage.onpointerup = (e) => {
  const p = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (!p || p.moved > 5 || p.pan) return;
  const r = stage.getBoundingClientRect();
  let distance = 15,
    id;
  for (const hit of pointHits) {
    const d = Math.hypot(hit.x - e.clientX + r.left, hit.y - e.clientY + r.top);
    if (d < distance) {
      distance = d;
      id = hit.id;
    }
  }
  if (id) {
    house.switchLights([id], !lightOn[id]);
    notifyCircuit(id);
  }
};
house.openFloor = (m) => {
  if (![0, 1, 2, 3].includes(m)) throw Error('Nieznana kondygnacja');
  resetView(m);
};
house.invalidate = change;
house.draw = draw;
connectProject(house);
for (const studio of [buildingStudio, lightsStudio, electricalStudio, interiorStudio]) {
  studio.button = document.querySelector('[data-tab="' + studio.id + '"]');
  studio.panel = $(studio.id);
  house.manager.mount(studio);
}
house.manager.activate('lights');
muralImg.onload = () => draw();
muralImg.src = DATA.muralPreview;
try {
  renderer = house.renderer = createRenderer($('webgl'));
} catch (error) {
  console.error(error);
}
$('webgl').hidden = !renderer;
canvas.hidden = !!renderer;
$('engine').textContent = renderer ? 'WebGL 2' : 'Canvas 2D · uproszczone oświetlenie';
new ResizeObserver(resize).observe(stage);
resize();
