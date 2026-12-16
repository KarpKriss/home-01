class StudioRegistry extends Map {
  register(studio) {
    if (!studio.id || this.has(studio.id)) throw Error('Powtórzony lub pusty identyfikator Studio');
    this.set(studio.id, studio);
    return studio;
  }
}
class StudioManager {
  constructor(core) {
    this.core = core;
    this.active = null;
    this.mounted = new Map();
  }
  mount(studio) {
    const { registry, events, project } = this.core;
    if (!studio.button || !studio.panel) throw Error('Moduł wymaga przycisku i panelu');
    registry.register(studio);
    const controller = new AbortController();
    const { button, panel, id } = studio;
    const initial = { button: button.hidden, panel: panel.hidden };
    let rollbackFields;
    try {
      rollbackFields = project.registerFields(studio);
      this.mounted.set(id, controller);
      button.addEventListener('click', () => this.activate(id), { signal: controller.signal });
      panel.hidden = true;
      button.hidden = false;
      studio.init?.(this.core, controller.signal);
    } catch (error) {
      controller.abort();
      this.mounted.delete(id);
      registry.delete(id);
      rollbackFields?.();
      button.hidden = initial.button;
      panel.hidden = initial.panel;
      throw error;
    }
    button.setAttribute('aria-pressed', 'false');
    events.emit('studio:mounted', id);
    this.core.draw?.();
  }
  activate(id) {
    const next = this.core.registry.get(id);
    if (!next) throw Error('Nieznane Studio');
    if (this.active === next) return;
    const previous = this.active;
    previous?.deactivate?.();
    this.active = next;
    next.panel.hidden = false;
    try {
      next.activate?.();
    } catch (error) {
      next.panel.hidden = true;
      this.active = previous;
      previous?.activate?.();
      throw error;
    }
    if (previous) {
      previous.panel.hidden = true;
      previous.button.setAttribute('aria-pressed', 'false');
    }
    next.button.setAttribute('aria-pressed', 'true');
    this.core.events.emit('studio:active', id);
  }
  render(c, obs) {
    // Switching tools does not hide a plan or selection.
    for (const studio of this.core.registry.values()) {
      studio.render?.(c, obs);
    }
  }
  unmount(id) {
    const item = this.core.registry.get(id);
    if (!item) return;
    try {
      if (item === this.active) {
        this.active = null;
        item.deactivate?.();
      }
    } finally {
      this.mounted.get(id).abort();
      this.mounted.delete(id);
      try {
        item.dispose?.();
      } finally {
        item.panel.hidden = true;
        item.button.hidden = true;
        item.button.setAttribute('aria-pressed', 'false');
        this.core.registry.delete(id);
        this.core.events.emit('studio:unmounted', id);
        if (!this.active && this.core.registry.size) this.activate(this.core.registry.keys().next().value);
        this.core.draw?.();
      }
    }
  }
}
class Events extends EventTarget {
  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
  on(type, fn, signal) {
    const handler = (e) => fn(e.detail);
    this.addEventListener(type, handler, { signal });
    return () => this.removeEventListener(type, handler);
  }
}
function indexBy(items, key) {
  const map = new Map();
  for (const item of items) {
    const id = key(item);
    if (id == null || map.has(id)) throw Error('Nieprawidłowy identyfikator ' + id);
    map.set(id, item);
  }
  return map;
}
function createHouse(data, three) {
  const events = new Events();
  const scene = new three.Scene(),
    camera = new three.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  scene.add(camera);
  const objects = indexBy(data.objects, (o) => o.uid);
  const walls = indexBy(
    data.objects.filter((o) => o.k === 'wall'),
    (o) => o.uid,
  );
  const rooms = new Map();
  for (const label of data.labels.filter((l) => !l.type)) {
    const code = label.n.split(' · ')[0].split(' ').at(-1);
    const id = 'room-' + label.l + '-' + code;
    if (rooms.has(id)) throw Error(id);
    rooms.set(id, { id, floor: label.l, name: label.n, x: label.x, z: label.z });
  }
  const floors = new Map();
  for (const [id, name] of ['Parter', 'Piętro'].entries()) {
    const node = new three.Group();
    node.name = name;
    scene.add(node);
    const items = data.objects.filter((o) => o.l === id);
    node.userData.objects = items;
    floors.set(id, {
      id,
      name,
      node,
      elevation: id * 3,
      rooms: [...rooms.values()].filter((r) => r.floor === id),
      walls: items.filter((o) => walls.has(o.uid)),
    });
  }
  const activeLayers = new Map();
  const layers = {
    register(id, control) {
      if (activeLayers.has(id)) throw Error(id);
      activeLayers.set(id, control);
    },
    visible(id) {
      return activeLayers.get(id)?.checked ?? true;
    },
    set(id, value) {
      const box = activeLayers.get(id);
      if (!box || typeof value !== 'boolean') throw Error('Nieprawidłowa warstwa ' + id);
      if (value !== box.checked) box.click();
    },
    controls: activeLayers,
  };
  const core = {
    events,
    scene,
    camera,
    objects,
    catalog: createComponentCatalog(COMPONENT_TYPES, COMPONENT_INSTANCES, objects),
    rooms,
    walls,
    floors,
    layers,
    registry: new StudioRegistry(),
    wallViews: indexBy(Object.values(data.wallViews), (v) => v.id),
    electrical: indexBy(data.electrical.points, (p) => p.id),
    fixtures: indexBy(data.lighting.points, (p) => p.id),
    furniture: indexBy(data.catalog, (p) => p.fid),
    mode: 0,
    syncFloors(m) {
      if (![0, 1, 2, 3].includes(m)) throw Error('Nieznana kondygnacja');
      core.mode = m;
      for (const f of floors.values()) {
        f.node.visible = m >= 2 || f.id === m;
        f.node.position.y = m === 1 ? 0 : m === 3 ? 4.65 * f.id : f.elevation;
      }
      events.emit('floor:changed', m);
    },
    visibleObjects() {
      // Preserve source order for transparent and coplanar faces. Stairs span both levels.
      return [...objects.values()].filter(
        (o) => floors.get(o.l).node.visible || (core.mode === 1 && o.k === 'stair'),
      );
    },
    updateCamera({ yaw, pitch, zoom, panX, panY, W, H, roof }) {
      const mode = core.mode;
      const targetY = mode >= 2 ? (mode === 3 ? 4.1 : 3.2) : roof && mode === 1 ? 2.2 : 1.1;
      const scale =
        Math.min(W / (mode >= 2 ? 16.2 : 13.2), H / (mode === 3 ? 19 : mode >= 2 ? 15.5 : 12.85)) * zoom;
      const cy = Math.cos(yaw),
        sy = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch);
      const right = new three.Vector3(cy, 0, -sy),
        up = new three.Vector3(-sy * sp, cp, -cy * sp),
        dir = new three.Vector3(sy * cp, sp, cy * cp);
      camera.position
        .set(0, targetY, 0)
        .addScaledVector(right, -panX / scale)
        .addScaledVector(up, panY / scale)
        .addScaledVector(dir, 38);
      camera.quaternion.setFromRotationMatrix(new three.Matrix4().makeBasis(right, up, dir));
      camera.right = W / 2 / scale;
      camera.left = -camera.right;
      camera.top = H / 2 / scale;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      scene.updateMatrixWorld();
      const axis = (i) => new three.Vector3().setFromMatrixColumn(camera.matrixWorld, i).toArray();
      return { right: axis(0), up: axis(1), dir: axis(2), targetY, s: H / (2 * camera.top) };
    },
  };
  core.manager = new StudioManager(core);
  core.syncFloors(0);
  return core;
}
const house = createHouse(DATA, HouseThree);
window.HouseStudio = house;
