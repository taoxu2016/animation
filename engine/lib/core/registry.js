/**
 * The component catalogue. Scenes ask for components by id, so a component can
 * be improved or replaced without touching any scene that uses it.
 */
const classes = new Map();

export function define(Class) {
  if (!Class.id) throw new Error('A component needs a static id');
  classes.set(Class.id, Class);
  return Class;
}

export function create(id, params) {
  const Class = classes.get(id);
  if (!Class) throw new Error(`No component "${id}". Known: ${[...classes.keys()].join(', ')}`);
  return new Class(params);
}

export const get = (id) => classes.get(id);
export const catalog = () => [...classes.values()];
