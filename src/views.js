function setMode(m) {
  lightsDirty = true;
  $('groundCeiling').checked = false;
  lightPlan = false;
  ceilingOnly = false;
  wallScope = null;
  focusIds = null;
  bathScope = false;
  mode = m;
  house.syncFloors(m);
  document
    .querySelectorAll('[data-mode]')
    .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.mode === m)));
  $('viewTag').textContent = [
    'PARTER · ±0,00 m',
    'PIĘTRO · +3,00 m',
    'BUDYNEK · 2 KONDYGNACJE',
    'WIDOK ROZSTRZELONY',
  ][m];
  panX = panY = 0;

  change();
}
function setCut(v) {
  cut = +v;
  if (cut < 2.7) $('roof').checked = false;
  $('cut').value = cut;
  $('hval').textContent = cut.toFixed(2).replace('.', ',') + ' m';
  change();
}
document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => resetView(+b.dataset.mode)));
$('cut').oninput = (e) => setCut(e.target.value);
$('low').onclick = () => setCut(1.05);
$('full').onclick = () => setCut(2.7);
for (let id of ['furniture', 'doors', 'glass', 'slopes', 'flatCeiling', 'floorFinish', 'skirting'])
  $(id).onchange = change;
$('stairLED').onchange = () => {
  lightsDirty = true;
  change();
};
for (let id of ['labels', 'fids']) $(id).onchange = () => draw();
$('roof').onchange = () => {
  if (on('roof')) {
    special = true;
    selectFurniture(null);
    setCut(2.7);
    setMode(mode === 0 ? 2 : mode);
    yaw = 0.65;
    pitch = 0.65;
    zoom = 0.88;
    panX = panY = 0;
  }
  change();
};
