/**
 * Parameter schemas.
 *
 * Every component declares `static params = { name: spec }`. The schema gives a
 * parameter its default, its limits and its label, so the same declaration
 * validates input, documents the component and builds the controls in the
 * component workshop.
 *
 * spec: { type: 'number'|'integer'|'boolean'|'choice'|'color'|'data',
 *         default, min, max, step, options, label, live }
 *
 * `live: true` means the component can apply a change in `onParam()` without
 * rebuilding its geometry.
 */
export function resolveParams(schema, given = {}) {
  const out = {};
  for (const [key, spec] of Object.entries(schema)) {
    out[key] = key in given ? coerce(key, spec, given[key]) : clone(spec.default);
  }
  for (const key of Object.keys(given)) {
    if (!(key in schema)) console.warn(`[oic] unknown parameter "${key}"`);
  }
  return out;
}

export function coerce(key, spec, value) {
  switch (spec.type) {
    case 'number':
    case 'integer': {
      let v = Number(value);
      if (!Number.isFinite(v)) return clone(spec.default);
      if (spec.type === 'integer') v = Math.round(v);
      if (spec.min !== undefined) v = Math.max(spec.min, v);
      if (spec.max !== undefined) v = Math.min(spec.max, v);
      return v;
    }
    case 'boolean':
      return Boolean(value);
    case 'choice':
      if (spec.options.includes(value)) return value;
      console.warn(`[oic] "${value}" is not an option for "${key}"`);
      return spec.default;
    default:
      return value;
  }
}

const clone = (v) => (v && typeof v === 'object' ? structuredClone(v) : v);
