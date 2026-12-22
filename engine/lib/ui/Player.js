import { Engine } from '../core/Engine.js';
import { Callouts } from '../annotations/Callouts.js';
import { SIGNAL, ACCURACY } from '../materials/palette.js';
import { Cutaway } from '../animation/Cutaway.js';
import * as THREE from 'three';

/**
 * Everything around the picture: transport, parts list, connections, information
 * card, captions and readouts. It reads all of that from the scene definition and
 * the components, so an episode gets a complete interface without writing any.
 */
const ICON = {
  play: '<path d="M7 4.5v15l12-7.5z"/>', pause: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>',
  eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.7"/>',
  hidden: '<path d="M4 4l16 16M9.5 6.2A9 9 0 0112 5.8c6 0 9.5 6.2 9.5 6.2a16 16 0 01-3 3.6M6 8.2A16 16 0 002.5 12S6 18.2 12 18.2c1 0 2-.2 2.9-.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  list: '<path d="M4 7h16M4 12h16M4 17h10" fill="none" stroke="currentColor" stroke-width="1.8"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${ICON[k]}</svg>`;
const el = (tag, cls, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(attrs)) (k === 'text' ? (e.textContent = v) : k === 'html' ? (e.innerHTML = v) : e.setAttribute(k, v)); return e; };

export class Player {
  /** onDive(sceneId) is called when the viewer goes inside a part, or a film leads into the next scene. */
  constructor(root, { manual = false, pixelRatio, onDive } = {}) {
    this.onDive = onDive;
    this.root = root;
    this.canvas = root.querySelector('canvas') || root.appendChild(el('canvas'));
    this.engine = new Engine({ canvas: this.canvas, container: root, manual, pixelRatio });
    this.selected = null;
    this.labelsOn = true;
    this._build();
    this.callouts = new Callouts(this.engine, this.layer);
    this.engine.on('stage', (s) => { if (!root.hidden) this._bind(s); });
    this.engine.on('update', () => { if (!root.hidden) this._sync(); });
    this.engine.rig.onModeChange = () => { this.root.dataset.camera = this.engine.rig.mode; };
    new ResizeObserver(() => this._layout()).observe(root);
    this._pointer();
    this._keys();
  }

  // ---- DOM -------------------------------------------------------------------

  _build() {
    this.layer = el('div', 'callouts');
    this.parts = el('aside', 'parts', { 'aria-label': 'Parts and connections' });
    this.card = el('section', 'card', { 'aria-live': 'polite', hidden: '' });
    this.caption = el('p', 'caption');
    this.readout = el('div', 'readout');
    this.scaleBar = el('span', 'scale'); this.scaleText = el('span'); this.slowText = el('span'); this.accText = el('span', 'badge');
    this.readout.append(this.scaleBar, this.scaleText, this.slowText, this.accText);
    this.bar = el('footer', 'bar');
    this.playBtn = el('button', 'icon', { type: 'button', id: 'play', 'aria-label': 'Play', html: svg('play') });
    const track = el('div', 'track');
    this.scrub = el('input', '', { type: 'range', id: 'scrub', min: 0, max: 1000, value: 0, 'aria-label': 'Film position' });
    this.chapters = el('div', 'chapters');
    track.append(this.scrub, this.chapters);
    this.explodeBtn = el('button', 'pill', { type: 'button', id: 'explode', text: 'Take apart' });
    this.labelBtn = el('button', 'pill quiet', { type: 'button', id: 'labels', 'aria-pressed': 'true', text: 'Labels' });
    this.filmCam = el('button', 'pill quiet film-cam', { type: 'button', id: 'filmcam', text: 'Film camera' });
    this.listBtn = el('button', 'icon list', { type: 'button', id: 'list', 'aria-label': 'Parts list', 'aria-expanded': 'false', html: svg('list') });
    const actions = el('div', 'actions');
    actions.append(this.filmCam, this.labelBtn, this.explodeBtn, this.listBtn);
    this.bar.append(this.playBtn, track, actions);
    this.root.append(this.layer, this.readout, this.caption, this.card, this.parts, this.bar);

    this.playBtn.onclick = () => this.toggle();
    this.explodeBtn.onclick = () => this.explode(!this._isApart());
    this.labelBtn.onclick = () => { this.labelsOn = !this.labelsOn; this.labelBtn.setAttribute('aria-pressed', this.labelsOn); };
    this.filmCam.onclick = () => { this.select(null); this.engine.rig.returnToFilm(); };
    this.listBtn.onclick = () => { const o = this.root.classList.toggle('list-open'); this.listBtn.setAttribute('aria-expanded', o); this._layout(); };
    this.scrub.oninput = () => this.seek((this.scrub.value / 1000) * this.film.duration);
  }

  _bind(stage) {
    this.stage = stage;
    this.film = stage.film;
    this.selected = null; this.card.hidden = true; this.cut = null;
    this.engine.ambient = 1;
    this.callouts.clear();
    const v = new THREE.Vector3();
    this.labelGroup = new Map();
    for (const [id, given] of Object.entries(stage.def.labels || {})) {
      const spec = typeof given === 'string' ? { at: given } : given;
      const [item, name] = spec.at.split(':'), g = stage.groups.get(stage.items.get(item).group), info = g.items[0].component.constructor.info;
      this.labelGroup.set(id, g);
      this.callouts.add(id, { title: spec.title || g.title, sub: spec.sub ?? info.short ?? '', anchor: (out) => stage.get(item).getAnchor(name).getWorldPosition(out), onClick: () => this.select(g.id) });
    }
    this.v = v;
    // chapters
    this.chapters.replaceChildren(...this.film.chapters.map((c, i, all) => {
      const next = all[i + 1]?.at ?? this.film.duration, b = el('button', '', { type: 'button', text: c.title });
      b.style.flexGrow = next - c.at;
      b.title = c.title;
      b.onclick = () => { this.seek(c.at + 0.01); this.play(); };
      return b;
    }));
    // parts and connections
    const list = el('ul');
    for (const g of stage.groups.values()) {
      const li = el('li'), name = el('button', 'name', { type: 'button', text: g.title }), eye = el('button', 'icon small', { type: 'button', 'aria-pressed': 'true', 'aria-label': `Show ${g.title}`, html: svg('eye') });
      name.onclick = () => this.select(this.selected === g.id ? null : g.id);
      eye.onclick = () => { stage.setHidden(g.id, !g.hidden); eye.setAttribute('aria-pressed', !g.hidden); eye.innerHTML = svg(g.hidden ? 'hidden' : 'eye'); li.classList.toggle('off', g.hidden); };
      li.dataset.id = g.id; li.append(name, eye); list.append(li);
    }
    const wires = el('ul', 'wires');
    for (const c of stage.circuits.values()) {
      const li = el('li'), b = el('button', 'wire', { type: 'button', 'aria-pressed': 'false' }), sw = el('i', c.kind);
      sw.style.setProperty('--c', c.color || SIGNAL[c.kind]);
      b.append(sw, el('span', '', { text: c.title }));
      b.onclick = () => { stage.toggleCircuit(c.id, c.level < 0.5); this.engine.ambient = 1; };
      li.append(b); wires.append(li); c.button = b;
    }
    this.parts.replaceChildren(el('h2', '', { text: 'Parts' }), list);
    if (stage.circuits.size) this.parts.append(el('h2', '', { text: 'Connections' }), wires);
    this.film.onEnd = () => { if (stage.def.next && this.onDive) this.onDive(stage.def.next); };
    this.explodeBtn.hidden = !stage.canExplode && ![...stage.items.values()].some((i) => openable(i.component));
    this._layout();
  }

  _isApart() { const s = this.stage; return s.canExplode ? s.explode > 0.5 : [...s.items.values()].some((i) => i.component.open > 0.5); }

  // ---- actions -----------------------------------------------------------------

  toggle() { this.film.playing ? this.pause() : this.play(); }

  play() {
    this.select(null);
    this.stage.releaseCircuits();
    this.engine.cancel('explode');
    this.stage.focus(null);
    this.film.play();
    this.film.evaluate();
    this.engine.rig.returnToFilm(1.4);
    this.engine.ambient = 1;
  }
  pause() { this.film.pause(); this.engine.ambient = 0; }

  seek(t) {
    const { rig } = this.engine;
    if (this.selected) this.select(null, { camera: false });
    this.engine.cancel('explode');
    this.stage.releaseCircuits();
    rig.mode = 'film'; rig.blend = null; this.root.dataset.camera = 'film';
    this.film.evaluate(t);
  }

  /** Take the whole scene apart, or put it back, outside the film. */
  explode(apart, { duration = 3.4 } = {}) {
    this.film.pause();
    this.engine.ambient = 1;
    this.select(null, { camera: false });
    const s = this.stage;
    if (!s.canExplode) { for (const id of s.groups.keys()) this._openTo(id, apart ? 1 : 0); return; }
    this.engine.tween('explode', { from: s.explode, to: apart ? 1 : 0, dur: duration, ease: 'smooth', on: (v) => { s.explode = v; } });
    for (const [id, g] of s.groups) { const c = g.items[0].component; if (c.open > 0) this._openTo(id, 0); }
    const shot = s.def.explodeShots?.[apart ? 0 : 1];
    if (shot) this.engine.rig.goTo(s.shots[shot], duration * 0.9);
  }

  _openTo(id, to) {
    const items = this.stage.groups.get(id).items;
    this.engine.tween(`open:${id}`, { from: items[0].component.open, to, dur: 1.5, on: (v) => { for (const i of items) i.component.open = v; } });
  }

  select(id, { camera = true } = {}) {
    if (id === this.selected) return;
    const s = this.stage, prev = this.selected;
    if (prev) { this._light(prev, 0); this._setCut(0); this._openTo(prev, 0); }
    this.selected = id;
    for (const li of this.parts.querySelectorAll('li[data-id]')) li.classList.toggle('on', li.dataset.id === id);
    if (!id) {
      this.card.hidden = true; s.focus(null); s.clearView(null); this._layout();
      return;
    }
    this.film.pause(); this.engine.ambient = 1;
    const g = s.groups.get(id);
    if (g.hidden) this.parts.querySelector(`li[data-id="${id}"] .small`).click();
    if ((g.film ?? 1) < 0.5) s.setReveal(id, 1); // the film may not have brought it on yet
    s.focus([id], 0.75);
    this._light(id, 1);
    this._card(g);
    this._layout();
    const shot = this.engine.rig.frame(s.sphere(id), { margin: 1.12, aperture: 1.0 });
    s.clearView(id, camera ? shot.position : this.engine.camera.position.toArray());
    if (camera) this.engine.rig.goTo(shot, 1.6);
  }

  _light(id, to) {
    const items = this.stage.groups.get(id).items;
    this.engine.tween(`light:${id}`, { from: to ? 1.6 : items[0].component.highlight, to: to ? 0.28 : 0, dur: to ? 1.3 : 0.3, ease: 'out', on: (v) => { for (const i of items) i.component.highlight = v; } });
  }

  _setCut(v) {
    if (!this.cut) return;
    for (const c of this.cut) c.set(v);
    if (!v) this.cut = null;
    this.engine.shadowsDirty = true;
  }

  _card(g) {
    const C = g.items[0].component.constructor, info = C.info, acc = ACCURACY[info.accuracy];
    const c = this.card;
    c.replaceChildren();
    const head = el('header'), x = el('button', 'icon small', { type: 'button', 'aria-label': 'Close', html: svg('close') });
    x.onclick = () => this.select(null);
    head.append(el('h2', '', { text: g.title }), x);
    const dl = el('dl');
    for (const [k, v] of info.facts || []) dl.append(el('dt', '', { text: k }), el('dd', '', { text: v }));
    const acts = el('div', 'acts');
    const inside = this.stage.def.dives?.[g.id];
    if (inside && this.onDive) {
      const b = el('button', 'pill', { type: 'button', text: inside.label });
      b.onclick = () => this.onDive(inside.to);
      acts.append(b);
    }
    if (openable(g.items[0].component)) {
      const b = el('button', inside ? 'pill quiet' : 'pill', { type: 'button', text: 'Open it up' });
      b.onclick = () => {
        const to = g.items[0].component.open < 0.5 ? 1 : 0;
        this._openTo(g.id, to); b.textContent = to ? 'Close it' : 'Open it up';
        const sp = this.stage.sphere(g.id); if (to) sp.radius *= 1.35;
        this.engine.rig.goTo(this.engine.rig.frame(sp, { margin: 1.05 }), 1.5);
      };
      acts.append(b);
    }
    const lab = el('label', 'cut'), r = el('input', '', { type: 'range', id: 'cut', min: 0, max: 100, value: 0 });
    lab.append(el('span', '', { text: 'Cut away' }), r);
    r.oninput = () => {
      this.cut ||= g.items.map((i) => new Cutaway(i.component, cutAxis(this.engine.camera, i.component)));
      this._setCut(r.value / 100);
    };
    acts.append(lab);
    const note = el('p', 'note');
    note.append(el('span', 'badge', { text: acc.label }), document.createTextNode(' ' + (info.note || acc.text)));
    c.append(head, el('p', '', { text: info.summary }), dl, acts, note);
    c.hidden = false;
  }

  // ---- per frame ------------------------------------------------------------------

  _sync() {
    const f = this.film, s = this.stage, { rig } = this.engine;
    if (!s) return;
    if (this._playing !== f.playing) { this._playing = f.playing; this.playBtn.innerHTML = svg(f.playing ? 'pause' : 'play'); this.playBtn.setAttribute('aria-label', f.playing ? 'Pause' : 'Play'); }
    if (document.activeElement !== this.scrub || f.playing) this.scrub.value = (f.time / f.duration) * 1000;
    this.scrub.style.setProperty('--p', `${(f.time / f.duration) * 100}%`);
    const ch = f.chapterAt();
    if (ch !== this._ch) { this._ch = ch; [...this.chapters.children].forEach((b, i) => b.classList.toggle('now', f.chapters[i] === ch)); }
    const filmic = rig.mode === 'film' && !this.selected, cap = filmic ? f.captionAt() : null;
    if (cap !== this._cap) { this._cap = cap; if (cap) this.caption.textContent = cap.text; this.caption.classList.toggle('on', !!cap); }
    const apart = this._isApart();
    if (apart !== this._apart) { this._apart = apart; this.explodeBtn.textContent = apart ? 'Put together' : 'Take apart'; }
    for (const c of s.circuits.values()) { const on = c.level > 0.5; if (c.on !== on) { c.on = on; c.button.setAttribute('aria-pressed', on); } }
    // labels
    let ids = [];
    if (this.labelsOn && !(this.root.classList.contains('list-open') && !this.root.classList.contains('wide'))) {
      if (this.selected) ids = [];
      else if (filmic) ids = s.filmLabels || [];
      else if (s.explode > 0.75 || s.def.alwaysLabel) ids = [...this.callouts.items.keys()];
      if (this.engine.width < 620 && ids.length > 4) ids = ids.slice(0, 4);
    }
    this.callouts.show(ids.filter((id) => { const g = this.labelGroup.get(id); return g && !g.hidden && (g.film ?? 1) > 0.5; }));
    // readouts
    const real = s.metresPerUnit !== null;
    this.scaleBar.hidden = !real;
    const cam = this.engine.camera, w = 2 * rig.lens.focus * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * s.metresPerUnit;
    const bar = nice(w * 0.14), px = (bar / w) * this.engine.width;
    if (Math.abs(px - (this._px || 0)) > 0.4) { this._px = px; this.scaleBar.style.width = `${px.toFixed(1)}px`; }
    const label = real ? metres(bar) : 'Diagram, not to scale';
    if (label !== this._sl) { this._sl = label; this.scaleText.textContent = label; }
    const live = !s.circuits.size || [...s.circuits.values()].some((c) => c.level > 0.3), slow = live ? slowness(s.def.slowMotion ?? 1e9, s.pace) : '';
    if (slow !== this._slow) { this._slow = slow; this.slowText.textContent = slow; }
    const acc = ACCURACY[this.selected ? s.groups.get(this.selected).items[0].component.constructor.info.accuracy : ch?.accuracy || 'simplified'];
    if (acc !== this._acc) { this._acc = acc; this.accText.textContent = acc.label; this.accText.title = acc.text; }
  }

  _layout() {
    const W = this.root.clientWidth, H = this.root.clientHeight, wide = W >= 960;
    this.root.classList.toggle('wide', wide);
    // many chapters: name only the current one, and leave the rest as marks
    this.root.classList.toggle('tight', this.film ? this.chapters.clientWidth / this.film.chapters.length < 78 : false);
    this.root.classList.toggle('busy', !this.card.hidden || this.root.classList.contains('list-open'));
    const side = wide ? this.parts.offsetWidth + 16 : 0;
    const cardSide = !this.card.hidden && wide ? this.card.offsetWidth + 16 : 0;
    const cardBottom = !this.card.hidden && !wide ? Math.min(this.card.offsetHeight, H * 0.45) : 0;
    this.callouts.top = wide ? 62 : 10; // stay clear of the readouts
    this.engine.resize({ left: cardSide, right: side, top: wide ? 40 : W > 560 ? 56 : 84, bottom: this.bar.offsetHeight + cardBottom + (cardBottom ? 0 : 34) });
  }

  // ---- input ------------------------------------------------------------------------

  _ray(e) {
    const r = this.canvas.getBoundingClientRect(), rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.engine.camera);
    return rc.ray;
  }

  _pointer() {
    let down = null, last = 0;
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    c.addEventListener('pointerup', (e) => {
      if (this.root.hidden || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const it = this.stage.pick(this._ray(e));
      this.select(it ? it.group : null, { camera: !!it });
      down = null;
    });
    c.addEventListener('pointermove', (e) => {
      if (this.root.hidden || e.buttons || e.timeStamp - last < 70 || e.pointerType === 'touch') return;
      last = e.timeStamp;
      const it = this.stage?.pick(this._ray(e)), id = it?.group || null;
      c.style.cursor = id ? 'pointer' : 'grab';
      if (id === this.hover) return;
      const set = (g, v) => { if (g && g !== this.selected) for (const i of this.stage.groups.get(g)?.items || []) i.component.highlight = v; };
      set(this.hover, 0); set(id, 0.4);
      this.hover = id;
    });
    c.addEventListener('pointerleave', () => { if (this.hover && this.hover !== this.selected) for (const i of this.stage.groups.get(this.hover)?.items || []) i.component.highlight = 0; this.hover = null; });
  }

  _keys() {
    addEventListener('keydown', (e) => {
      if (!this.stage || this.root.hidden || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return;
      if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.toggle(); }
      else if (e.key === 'Escape') this.select(null);
      else if (e.key === 'ArrowRight') this.seek(this.film.time + 5);
      else if (e.key === 'ArrowLeft') this.seek(this.film.time - 5);
    });
  }
}

const openable = (c) => [...c.parts.values()].some((p) => p.userData.open.offset.some(Boolean));

/** Cut along the component axis that faces the camera most, so the opening is visible. */
export function cutAxis(camera, component) {
  const d = camera.position.clone().sub(component.getWorldPosition(new THREE.Vector3())).normalize()
    .applyQuaternion(component.getWorldQuaternion(new THREE.Quaternion()).invert());
  const a = d.toArray(), i = a.map(Math.abs).indexOf(Math.max(...a.map(Math.abs)));
  return [0, 1, 2].map((k) => (k === i ? Math.sign(a[i]) : 0));
}

/** Clips change the pace, so the note has to follow: 1e9 at a quarter speed is "4 billion". */
export function slowness(by, pace = 1) {
  if (typeof by === 'string') return by;
  const n = +(by / pace).toPrecision(1);
  for (const [word, size] of [['trillion', 1e12], ['billion', 1e9], ['million', 1e6], ['thousand', 1e3]]) if (n >= size) return `Signals slowed about ${n === size ? 'a' : n / size} ${word} times`;
  return n > 1 ? `Signals slowed about ${n} times` : '';
}

const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p; };
/** 0.05 -> "5 cm", 3e-8 -> "30 nm" */
export function metres(v) {
  for (const [u, s] of [['m', 1], ['cm', 1e-2], ['mm', 1e-3], ['µm', 1e-6], ['nm', 1e-9]]) if (v >= s * 0.999) return `${+(v / s).toPrecision(2)} ${u}`;
  return `${+(v / 1e-10).toPrecision(2)} Å`;
}
