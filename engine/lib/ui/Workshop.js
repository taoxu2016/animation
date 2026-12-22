import { Box3, Vector3 } from 'three';
import { catalog, get } from '../core/registry.js';
import { ACCURACY } from '../materials/palette.js';
import { Cutaway } from '../animation/Cutaway.js';
import { cutAxis } from './Player.js';

/**
 * The component workshop: every registered component on the same table, with
 * controls generated from its `static params`. A new component shows up here as
 * soon as it is registered, which makes this the place to build and check one.
 */
const el = (tag, cls, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(attrs)) (k === 'text' ? (e.textContent = v) : e.setAttribute(k, v)); return e; };
const NAMES = { hardware: 'Hardware', electronics: 'Digital electronics', architecture: 'Architecture' };

export class Workshop {
  constructor(root, engine) {
    this.root = root;
    this.engine = engine;
    this.turning = true;
    this.shelf = el('aside', 'shelf', { 'aria-label': 'Components' });
    this.panel = el('section', 'inspector', { 'aria-label': 'Settings' });
    root.append(this.shelf, this.panel);
    this._shelf();
    engine.on('update', (dt) => { if (!root.hidden) this._turn(dt); });
    new ResizeObserver(() => this._layout()).observe(root);
  }

  _shelf() {
    const groups = new Map();
    for (const C of catalog()) if (C.workshop !== false) (groups.get(C.category) || groups.set(C.category, []).get(C.category)).push(C);
    const pick = el('select', '', { 'aria-label': 'Component', id: 'component' });
    this.buttons = new Map();
    const list = el('div', 'shelf-list');
    for (const [cat, all] of groups) {
      const og = el('optgroup', '', { label: NAMES[cat] || cat }), ul = el('ul');
      for (const C of all) {
        og.append(el('option', '', { value: C.id, text: C.info.title }));
        const b = el('button', 'name', { type: 'button', text: C.info.title });
        b.onclick = () => this.show(C.id);
        this.buttons.set(C.id, b);
        const li = el('li'); li.append(b); ul.append(li);
      }
      pick.append(og); list.append(el('h2', '', { text: NAMES[cat] || cat }), ul);
    }
    pick.onchange = () => this.show(pick.value);
    this.pick = pick;
    this.shelf.append(pick, list);
  }

  /** Put one component on the table. */
  show(id = this.id || 'cpu') {
    const C = get(id);
    this.id = id;
    this.pick.value = id;
    for (const [k, b] of this.buttons) b.toggleAttribute('aria-current', k === id);
    this.given = {};
    this._open = 0; this.cut = null; this.cutValue = 0; this.angle = 0;
    this._stage();
    this._panel(C);
    this._layout();
    this._frame(0);
  }

  _stage() {
    const C = get(this.id), probe = new C(this.given);
    probe.updateMatrixWorld(true);
    const r = Math.max(1, probe.sphere().radius);
    probe.dispose();
    this.stage = this.engine.load({
      id: `workshop-${this.id}`, radius: r * 1.9, metresPerUnit: 0.01,
      items: { it: { type: this.id, params: this.given, rotate: C.view.rotate } },
      shots: { a: { position: [r * 2, r * 1.6, r * 3], target: [0, 0, 0] } },
    });
    this.component = this.stage.get('it');
    this.engine.ambient = 1;
  }

  _frame(dur = 0.9) {
    const s = this.stage.sphere('it'), C = get(this.id), rig = this.engine.rig;
    s.radius *= 1 + this._open * 0.25;
    const flat = this._flat(C), size = flat && new Box3().setFromObject(this.component).getSize(new Vector3());
    const shot = rig.frame(s, { direction: C.view.direction, extent: flat ? [size.x / 2, size.y / 2] : undefined, margin: flat ? 1.22 : 1.12, fov: 28, aperture: 0.7 });
    if (dur) rig.goTo(shot, dur); else rig.cut(shot);
  }

  /** Logic diagrams are read from the front, so they only sway on the turntable. */
  _flat(C) { return C.category !== 'hardware' && C.view.rotate[0] === 0; }

  _turn(dt) {
    if (!this.turning || !this.stage) return;
    this.angle += dt * 0.32;
    this.stage.root.rotation.y = this._flat(get(this.id)) ? Math.sin(this.angle) * 0.35 : this.angle;
    this.engine.shadowsDirty = true;
    if (this.cut) this.cut.update();
  }

  _panel(C) {
    const p = this.panel, acc = ACCURACY[C.info.accuracy];
    p.replaceChildren(el('h2', '', { text: C.info.title }), el('p', '', { text: C.info.summary }));
    const form = el('div', 'fields');
    for (const [key, spec] of Object.entries(C.params)) { const f = this._field(key, spec); if (f) form.append(f); }
    const openable = [...this.component.parts.values()].some((q) => q.userData.open.offset.some(Boolean));
    if (openable) form.append(this._slider('Open', 0, 0, 1, 0.01, (v) => { this._open = v; this.component.open = v; this.engine.shadowsDirty = true; }, () => this._frame()));
    form.append(this._slider('Cut away', 0, 0, 1, 0.01, (v) => this._cut(v)));
    form.append(this._check('Turntable', this.turning, (v) => { this.turning = v; }));
    this.code = el('code');
    const pre = el('pre', '', { tabindex: 0, 'aria-label': 'Scene code for this component' }); pre.append(this.code);
    const note = el('p', 'note'); note.append(el('span', 'badge', { text: acc.label }), document.createTextNode(` ${C.info.note || acc.text}`));
    p.append(form, el('h3', '', { text: 'In a scene' }), pre, note);
    this._code();
  }

  _field(key, spec) {
    const label = spec.label || key, value = this.component.params[key];
    const set = (v) => { this.given[key] = v; this._change(key, v); };
    if (spec.type === 'number' || spec.type === 'integer') return this._slider(label, value, spec.min, spec.max, spec.step || (spec.type === 'integer' ? 1 : 0.01), set, null, !spec.live);
    if (spec.type === 'boolean') return this._check(label, value, set);
    if (spec.type === 'color') { const l = el('label', 'field'), i = el('input', '', { type: 'color', value }); i.onchange = () => set(i.value); l.append(el('span', '', { text: label }), i); return l; }
    if (spec.type === 'choice') {
      const l = el('label', 'field'), s = el('select');
      for (const o of spec.options) s.append(el('option', '', { value: o, text: o }));
      s.value = value;
      s.onchange = () => set(spec.options.find((o) => String(o) === s.value));
      l.append(el('span', '', { text: label }), s);
      return l;
    }
    return null; // structured data has no simple control
  }

  /** Rebuilding while a slider moves would stutter, so those wait for the release. */
  _slider(label, value, min, max, step, onValue, onRelease, wait) {
    const l = el('label', 'field slide'), i = el('input', '', { type: 'range', min, max, step, value }), out = el('output', '', { text: value });
    const paint = () => { out.textContent = i.value; i.style.setProperty('--p', `${((i.value - min) / (max - min)) * 100}%`); };
    i.oninput = () => { paint(); if (!wait) onValue(+i.value); };
    i.onchange = () => { if (wait) onValue(+i.value); onRelease?.(); };
    paint();
    l.append(el('span', '', { text: label }), out, i);
    return l;
  }
  _check(label, value, set) {
    const l = el('label', 'field check'), i = el('input', '', { type: 'checkbox' });
    i.checked = value; i.onchange = () => set(i.checked);
    l.append(el('span', '', { text: label }), i);
    return l;
  }

  _change(key, v) {
    this.component.set(key, v);
    this.component.open = this._open;
    if (!this.component.constructor.params[key].live) { this.cut = null; this._cut(this.cutValue); this._frame(); }
    this.engine.shadowsDirty = true;
    this._code();
  }

  _cut(v) {
    this.cutValue = v;
    if (v > 0) this.cut ||= new Cutaway(this.component, cutAxis(this.engine.camera, this.component));
    this.cut?.set(v);
    if (!v) this.cut = null;
    this.engine.shadowsDirty = true;
  }

  _code() {
    const k = Object.entries(this.given).map(([a, b]) => `${a}: ${typeof b === 'string' ? `'${b}'` : b}`).join(', ');
    this.code.textContent = `part: { type: '${this.id}'${k ? `, params: { ${k} }` : ''} }`;
  }

  _layout() {
    if (this.root.hidden) return;
    const W = this.root.clientWidth, H = this.root.clientHeight, wide = W >= 960;
    this.root.classList.toggle('wide', wide);
    this.engine.resize(wide ? { left: this.shelf.offsetWidth + 16, right: this.panel.offsetWidth + 16, top: 50, bottom: 20 }
      : { left: 0, right: 0, top: W > 560 ? 112 : 132, bottom: Math.min(this.panel.offsetHeight, H * 0.48) });
  }
}
