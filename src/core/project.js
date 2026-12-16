// Edits are atomic batches. Keep transient camera gestures out of history.
class EditHistory {
  constructor(events) {
    this.events = events;
    this.undoStack = [];
    this.redoStack = [];
  }
  execute(command) {
    command.redo();
    this.undoStack.push(command);
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack.length = 0;
    this.notify();
  }
  move(from, to, action) {
    const command = from.at(-1);
    if (!command) return;
    command[action]();
    from.pop();
    to.push(command);
    this.notify();
  }
  undo() {
    this.move(this.undoStack, this.redoStack, 'undo');
  }
  redo() {
    this.move(this.redoStack, this.undoStack, 'redo');
  }
  clear() {
    this.undoStack.length = this.redoStack.length = 0;
    this.notify();
  }
  notify() {
    this.events.emit('history:changed', { undo: this.undoStack.length, redo: this.redoStack.length });
  }
}
function connectProject(core) {
  const { events, layers } = core;
  core.committedBrightness = +$('level').value;
  const history = (core.history = new EditHistory(events));
  const layerState = () => Object.fromEntries([...layers.controls].map(([key, box]) => [key, box.checked]));
  // Schemas stay available after unmount so undo and export keep a studio's data.
  const fields = new Map();
  const values = new Map();
  const reserved = new Set([
    'format',
    'version',
    'building',
    'floor',
    'cut',
    'circuits',
    'layers',
    'sky',
    'brightness',
  ]);
  function registerFields(studio) {
    const entries = Object.entries(studio.projectFields ?? {});
    for (const [key, field] of entries) {
      if (
        !/^[a-z][a-zA-Z0-9]*$/.test(key) ||
        reserved.has(key) ||
        (fields.has(key) && fields.get(key).owner !== studio.id)
      )
        throw Error('Konflikt pola projektu ' + key);
      if (!field.validate(values.has(key) ? values.get(key) : field.initial, core))
        throw Error('Nieprawidłowa wartość pola ' + key);
    }
    const defaults = new Map(entries.map(([key, field]) => [key, structuredClone(field.initial)]));
    const added = [];
    for (const [key, field] of entries) {
      if (!fields.has(key)) {
        added.push(key);
        fields.set(key, { ...field, owner: studio.id });
        values.set(key, defaults.get(key));
      }
    }
    return () => {
      for (const key of added) {
        fields.delete(key);
        values.delete(key);
      }
    };
  }
  const settings = () => ({
    circuits: { ...lightOn },
    layers: layerState(),
    brightness: +$('level').value,
    sky,
    ...structuredClone(Object.fromEntries(values)),
  });
  const snapshot = () => ({
    format: 'house-studio',
    version: 1,
    building: 'dom-v23',
    floor: mode,
    cut,
    ...settings(),
  });
  function validate(p) {
    const record = (o) => o && typeof o === 'object' && !Array.isArray(o);
    const flags = (o, expected) =>
      record(o) &&
      Object.keys(o).length === Object.keys(expected).length &&
      Object.keys(expected).every((k) => typeof o[k] === 'boolean');
    if (
      !record(p) ||
      Object.keys(p).some((key) => !reserved.has(key) && !fields.has(key)) ||
      p.format !== 'house-studio' ||
      p.version !== 1 ||
      p.building !== 'dom-v23' ||
      ![0, 1, 2, 3].includes(p.floor) ||
      !Number.isFinite(p.cut) ||
      p.cut < 0.15 ||
      p.cut > 2.7 ||
      !['day', 'dusk', 'night'].includes(p.sky) ||
      !Number.isInteger(p.brightness) ||
      p.brightness < 0 ||
      p.brightness > 180 ||
      !flags(p.circuits, lightOn) ||
      !flags(p.layers, layerState()) ||
      [...fields].some(
        ([key, field]) => !field.validate(Object.hasOwn(p, key) ? p[key] : field.initial, core, p),
      )
    )
      throw Error('Nieprawidłowe dane, wersja lub model projektu.');
  }
  function apply(p) {
    const lightsChanged =
      Object.keys(lightOn).some((id) => p.circuits[id] !== lightOn[id]) ||
      layers.visible('stairLED') !== p.layers.stairLED;
    const rebuild = Object.entries(p.layers).some(([id, value]) => layers.visible(id) !== value);
    Object.assign(lightOn, p.circuits);
    for (const [key, value] of Object.entries(p.layers)) {
      const control = layers.controls.get(key);
      if (control.checked !== value) {
        control.checked = value;
        events.emit('layer:changed', { key, value });
      }
    }
    for (const key of fields.keys())
      values.set(key, structuredClone(Object.hasOwn(p, key) ? p[key] : fields.get(key).initial));
    sky = p.sky;
    document.querySelectorAll('[data-sky]').forEach((b) => pressed(b, b.dataset.sky === sky));
    core.committedBrightness = p.brightness;
    $('level').value = p.brightness;
    $('percent').value = p.brightness + '%';
    if (lightsChanged) lightChanged();
    if (rebuild) change();
    else draw();
    events.emit('project:changed', settings());
  }
  core.project = {
    registerFields,
    read(key) {
      return structuredClone(values.get(key));
    },
    snapshot,
    validate,
    load(p) {
      validate(p);
      resetView(p.floor);
      setCut(p.cut);
      apply(p);
      history.clear();
      events.emit('project:loaded', p.version);
    },
  };
  function edit(patch) {
    const before = settings();
    if (Object.keys(patch).some((k) => !Object.hasOwn(before, k))) throw Error('Nieznane pole');
    const after = { ...before, ...structuredClone(patch) };
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    validate({ ...snapshot(), ...after });
    // Restore only edited keys so later navigation remains independent.
    const applyPatch = (state) => {
      const current = settings();
      for (const key of Object.keys(patch)) {
        if (key === 'layers' || key === 'circuits') {
          for (const id of Object.keys(state[key]))
            if (before[key][id] !== after[key][id]) current[key][id] = state[key][id];
        } else current[key] = state[key];
      }
      apply(current);
    };
    history.execute({ redo: () => applyPatch(after), undo: () => applyPatch(before) });
  }
  core.edit = edit;
  for (const [key, box] of layers.controls) {
    // Roof selection is a navigation preset that also switches floors.
    if (key === 'roof') continue;
    box.addEventListener(
      'change',
      () => {
        const next = box.checked;
        box.checked = !next;
        edit({ layers: { ...layerState(), [key]: next } });
      },
      { capture: true },
    );
  }

  core.switchLights = (ids, value) =>
    edit({ circuits: { ...lightOn, ...Object.fromEntries(ids.map((id) => [id, value])) } });
  const undo = $('undo'),
    redo = $('redo');
  events.on('history:changed', (counts) => {
    undo.disabled = !counts.undo;
    redo.disabled = !counts.redo;
  });
  undo.onclick = () => history.undo();
  redo.onclick = () => history.redo();
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches('input,textarea,select,[contenteditable]')) return;
    const key = e.key.toLowerCase();
    if (key === 'z' || key === 'y') {
      e.preventDefault();
      if (key === 'y' || e.shiftKey) history.redo();
      else history.undo();
    }
  });
  $('exportProject').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' }),
    );
    link.download = 'house-studio.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  $('importProject').onchange = async (e) => {
    const input = e.target,
      file = input.files[0];
    if (!file) return;
    try {
      core.project.load(JSON.parse(await file.text()));
      $('projectStatus').textContent = 'Wczytano projekt.';
    } catch (error) {
      $('projectStatus').textContent = 'Nie udało się wczytać projektu. Sprawdź plik JSON i wersję.';
    }
    input.value = '';
  };
  $('pickProject').onclick = () => $('importProject').click();
  $('project').onclick = () => $('projectDialog').showModal();
}
