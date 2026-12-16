const visibleGroups = () => circuits.filter((g) => isVis(g.floor));
const expanded = new Set();
function refreshLightPanel() {
  const groups = visibleGroups(),
    query = $('filter').value.trim().toLowerCase();
  $('lightSummary').textContent =
    groups.filter((g) => lightOn[g.id]).length + ' z ' + groups.length + ' włączonych';
  const panel = $('lightGroups');
  const scroll = $('lights').scrollTop;
  const last = document.activeElement?.dataset;
  const matches = groups.filter((g) => (g.room + ' ' + g.name + ' ' + g.id).toLowerCase().includes(query));
  panel.replaceChildren();
  if (!matches.length) panel.textContent = 'Brak pasujących obwodów';
  for (const name of new Set(matches.map((g) => g.room))) {
    const list = matches.filter((g) => g.room === name);
    const count = list.filter((g) => lightOn[g.id]).length;
    const open = expanded.has(name) || !!query;
    const block = document.createElement('div');
    block.innerHTML = `<div class="room ${count ? 'lit' : ''}"><button data-room="${name}" aria-expanded="${open}"><i>${svg(roomIcon(name))}</i><span>${name}<span class="count">${count} / ${list.length} wł.</span></span><i>${svg('arrow')}</i></button><input type="checkbox" data-switch="${name}" aria-label="Przełącz obwody: ${name}"></div>
 <div class="branch" ${open ? '' : 'hidden'}>${list.map((g) => `<label><span><strong>${g.id} · ${g.kelvin} K</strong>${g.name}${g.uncertain ? ' *' : ''}</span><input type="checkbox" data-light="${g.id}" ${lightOn[g.id] ? 'checked' : ''}></label>`).join('')}</div>`;
    const master = block.querySelector('input');
    master.checked = count === list.length;
    master.indeterminate = count > 0 && !master.checked;
    master.onchange = () => {
      house.switchLights(
        list.map((g) => g.id),
        master.checked,
      );
    };
    const button = block.querySelector('button');
    button.onclick = () => {
      const branch = block.lastElementChild;
      branch.hidden = !branch.hidden;
      if (branch.hidden) expanded.delete(name);
      else expanded.add(name);
      button.setAttribute('aria-expanded', !branch.hidden);
    };
    panel.append(block);
  }
  $('lights').scrollTop = scroll;
  if (last?.light || last?.switch)
    panel
      .querySelector(last.light ? '[data-light="' + last.light + '"]' : '[data-switch="' + last.switch + '"]')
      ?.focus({ preventScroll: true });
}
function showLightPlan(l) {
  selectFurniture(null);
  setMode(l);
  $('roof').checked = false;
  $('slopes').checked = false;
  $('flatCeiling').checked = false;
  $('groundCeiling').checked = false;
  $('lightFixtures').checked = true;
  $('furniture').checked = false;
  $('labels').checked = false;
  setCut(0.15);
  lightPlan = true;
  ceilingOnly = false;
  yaw = 0;
  pitch = Math.PI / 2 - 0.0001;
  zoom = 1.15;
  panX = panY = 0;
  $('viewTag').textContent = 'RZUT OŚWIETLENIA · ' + (l ? 'PIĘTRO' : 'PARTER');
  change();
}
function showCeiling() {
  let l = mode === 1 ? 1 : 0;
  selectFurniture(null);
  setMode(l);
  $('roof').checked = false;
  $('groundCeiling').checked = l === 0;
  $('slopes').checked = l === 1;
  $('flatCeiling').checked = l === 1;
  $('lightFixtures').checked = true;
  lightPlan = false;
  ceilingOnly = true;
  yaw = 0;
  pitch = -Math.PI / 2 + 0.001;
  zoom = 1.15;
  panX = panY = 0;
  $('viewTag').textContent = 'SUFIT OD SPODU · ' + (l ? 'PIĘTRO' : 'PARTER');
  change();
}
function drawLightLabels(c) {
  if (!lightPlan || !on('lightLabels')) return;
  oc.save();
  oc.font = 'bold 10px system-ui';
  oc.textAlign = 'center';
  oc.textBaseline = 'middle';
  let placed = [];
  for (const p of DATA.lighting.points.filter((p) => isVis(p.l))) {
    let q = project(p.x, p.y + shift(p.l), p.z, c);
    let x = q[0],
      y = q[1];
    oc.beginPath();
    oc.arc(x, y, 3.8, 0, Math.PI * 2);
    oc.fillStyle = lightOn[p.group] ? '#ffcf74' : '#6d777c';
    oc.fill();
    oc.strokeStyle = '#49534d';
    oc.lineWidth = 0.85;
    oc.stroke();
    if (placed.some((a) => a.g === p.group && Math.hypot(a.x - x, a.y - y) < 24)) continue;
    placed.push({ x, y, g: p.group });
    let t = p.group,
      w = oc.measureText(t).width + 10;
    oc.beginPath();
    oc.roundRect(x - w / 2, y - 19, w, 14, 4);
    oc.fillStyle = lightOn[t] ? '#ffedc5' : '#e0e3e3';
    oc.fill();
    oc.strokeStyle = '#7d807b';
    oc.stroke();
    oc.fillStyle = '#28332e';
    oc.fillText(t, x, y - 12);
  }
  oc.restore();
}
function drawPoints(c) {
  pointHits = [];
  if (electricalPlan || ceilingOnly || wallScope || focusIds || (!lightPlan && !showPoints)) return;
  for (const p of DATA.lighting.points.filter((p) => isVis(p.l))) {
    const [x, y] = project(p.x, p.y + shift(p.l), p.z, c);
    pointHits.push({ x, y, id: p.group });
    if (lightPlan && on('lightLabels')) continue;
    const lit = lightOn[p.group] && brightness() > 0;
    oc.save();
    oc.shadowColor = lit ? '#ffb33f' : '#161616';
    oc.shadowBlur = lit ? 13 : 3;
    oc.beginPath();
    oc.arc(x, y, 4.3, 0, Math.PI * 2);
    oc.fillStyle = lit ? '#ffbf57' : '#383d47';
    oc.fill();
    oc.strokeStyle = lit ? '#fff5ce' : '#a2abb9';
    oc.lineWidth = 1.3;
    oc.stroke();
    oc.restore();
  }
}

const lightsStudio = {
  id: 'lights',
  render(c) {
    drawPoints(c);
    drawLightLabels(c);
  },
  init(core, signal) {
    $('filter').oninput = refreshLightPanel;
    $('lightGroups').addEventListener(
      'change',
      (e) => {
        const id = e.target.dataset.light;
        if (id) {
          house.switchLights([id], e.target.checked);
        }
      },
      { signal },
    );
    for (const id of ['lightAll', 'lightNone'])
      $(id).onclick = () => {
        house.switchLights(
          visibleGroups().map((g) => g.id),
          id === 'lightAll',
        );
      };
    $('level').oninput = () => {
      $('percent').value = $('level').value + '%';
      draw();
    };
    document
      .querySelectorAll('[data-sky]')
      .forEach((button) => (button.onclick = () => house.edit({ sky: button.dataset.sky })));
    $('level').onchange = () => {
      const next = +$('level').value;
      $('level').value = core.committedBrightness;
      core.edit({ brightness: next });
    };
    for (let id of ['groundCeiling', 'lightFixtures', 'lightLabels']) $(id).onchange = change;
    $('lightPlan0').onclick = () => showLightPlan(0);
    $('lightPlan1').onclick = () => showLightPlan(1);
    $('ceilingInspect').onclick = showCeiling;
    for (let l = 0; l < 2; l++)
      $('lightDoc' + l).onclick = () => {
        $('floorPlanImage').src = DATA.referenceImages[107 + l];
        $('floorPlanTitle').textContent = 'Rysunek ' + (7 + l) + ' · Sufity i oświetlenie';
        $('floorPlanDialog').showModal();
      };

    core.events.on('lights:changed', refreshLightPanel, signal);
    core.events.on('floor:changed', refreshLightPanel, signal);
  },
  activate: refreshLightPanel,
  dispose() {
    if (lightPlan || ceilingOnly) house.openFloor(house.mode);
    for (const id of [
      'filter',
      'lightAll',
      'lightNone',
      'level',
      'lightPlan0',
      'lightPlan1',
      'lightDoc0',
      'lightDoc1',
      'ceilingInspect',
      'lightFixtures',
      'groundCeiling',
      'lightLabels',
    ]) {
      const el = $(id);
      el.onclick = null;
      el.oninput = null;
      el.onchange = null;
    }
    this.panel.querySelectorAll('[data-sky]').forEach((button) => (button.onclick = null));
    pointHits = [];
    $('lightGroups').replaceChildren();
  },
};
