// The two documents have separate identities. No geometry is added to the scene.
function createComponentCatalog(typesDoc, placements, objects) {
  const check = (condition, id) => {
    if (!condition) throw Error('Nieprawidłowy katalog komponentów · ' + id);
  };
  const text = (v) => typeof v === 'string' && v.trim().length > 0;
  const validId = (v) => text(v) && /^[A-Za-z0-9._-]+$/.test(v);
  check(typesDoc.format === 'house-studio/types' && typesDoc.version === 1, 'types');
  check(
    placements.format === 'house-studio/instances' &&
      placements.version === 1 &&
      placements.building === 'dom-v23',
    'instances',
  );
  const types = new Map(),
    instances = new Map(),
    byObject = new Map(),
    byType = new Map(),
    byPoint = new Map();
  const push = (map, key, value) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  };
  const price = (p) =>
    p == null || (Number.isFinite(p.amount) && p.amount >= 0 && /^[A-Z]{3}$/.test(p.currency));
  for (const type of typesDoc.types) {
    const { id, category, geometry, model3d, states, transitions, terminals } = type;
    check(
      validId(id) &&
        !types.has(id) &&
        Object.hasOwn(typesDoc.categories, category) &&
        text(type.name) &&
        text(type.description),
      id,
    );
    check(
      geometry?.sizeMm?.length === 3 &&
        geometry.sizeMm.every((n) => Number.isFinite(n) && n > 0) &&
        ['box', 'cylinder'].includes(model3d?.primitive),
      id,
    );
    check(
      text(type.symbol2d) &&
        text(type.source) &&
        ['demo', 'unverified', 'verified'].includes(type.verification) &&
        price(type.unitPrice),
      id,
    );
    check(
      Array.isArray(terminals) && terminals.every(text) && new Set(terminals).size === terminals.length,
      id,
    );
    check(
      type.ratings &&
        typeof type.ratings === 'object' &&
        !Array.isArray(type.ratings) &&
        Object.values(type.ratings).every((v) => v === null || Number.isFinite(v) || text(v)),
      id,
    );
    check(
      Array.isArray(states) &&
        states.length &&
        states.every(text) &&
        new Set(states).size === states.length &&
        Array.isArray(transitions),
      id,
    );
    const keys = new Set();
    for (const rule of transitions) {
      const key = JSON.stringify([rule.before, rule.event]);
      check(
        text(rule.event) && states.includes(rule.before) && states.includes(rule.after) && !keys.has(key),
        id,
      );
      keys.add(key);
    }
    types.set(id, type);
    byType.set(id, []);
  }
  for (const row of placements.instances) {
    const { id, typeId, objectIds } = row;
    const type = types.get(typeId);
    check(
      validId(id) &&
        !instances.has(id) &&
        type &&
        Array.isArray(objectIds) &&
        objectIds.length &&
        price(row.unitPrice),
      id,
    );
    const parts = objectIds.map((key) => objects.get(key));
    check(parts.every((o) => o && o.l === parts[0].l) && new Set(objectIds).size === parts.length, id);
    const instance = { ...row, floor: parts[0].l, state: row.state ?? type.states[0] };
    check(type.states.includes(instance.state), id);
    instances.set(id, instance);
    push(byType, typeId, instance);
    if (row.pointId) push(byPoint, row.pointId, instance);
    for (const key of objectIds) push(byObject, key, instance);
  }
  for (const item of instances.values())
    if (item.feedId) check(types.get(instances.get(item.feedId)?.typeId)?.category === 'feed', item.id);
  function transition(typeId, state, event) {
    const type = types.get(typeId);
    check(type?.states.includes(state), typeId);
    return type.transitions.find((r) => r.before === state && r.event === event)?.after ?? state;
  }
  return {
    types,
    instances,
    byObject,
    byType,
    byPoint,
    transition,
    categories: typesDoc.categories,
    filters: typesDoc.filters,
  };
}
