import * as THREE from 'three';
import { create } from './registry.js';
import { clamp, remap, ease } from './math.js';
import { Studio } from '../render/studio.js';
import { Link } from '../animation/Link.js';
import { DigitalClock } from '../animation/Clock.js';
import { Timeline } from '../animation/Timeline.js';
import { CameraRig } from '../camera/CameraRig.js';

/**
 * Builds a scene from a plain description. This is the layer an episode is
 * written against; see docs/NEW-EPISODE.md for the full format.
 *
 *   items     { id: { type, params, mount | at, rotate, group, explode } }
 *   circuits  { id: { title, kind, traces: ['item:signal'], links: [{ from, to }] } }
 *   shots     { name: { position, target, fov, aperture, focusOn, drift } }
 *   film      (tl, stage) => { ...moves on named channels }
 *   next      id of the scene that follows; dives { group: { to, label } } go inside a part
 *   slowMotion      how many times slower than life signals are shown (1e9), or a sentence
 *   metresPerUnit   size of one scene unit: 0.01 for hardware, 1e-8 for a transistor, null for a diagram
 */
export class Stage {
  constructor(engine, def) {
    this.engine = engine;
    this.def = def;
    this.scene = new THREE.Scene();
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.radius = def.radius ?? 40;
    this.studio = new Studio(engine.renderer, this.scene, { radius: this.radius, ...def.studio });
    this.clock = new DigitalClock(def.clock);
    this.items = new Map();
    this.groups = new Map();
    this.circuits = new Map();
    this.shots = def.shots || {};
    this.manualCircuits = new Set(); // circuits the viewer has taken over from the film
    this.metresPerUnit = def.metresPerUnit === undefined ? 0.01 : def.metresPerUnit;
    this.pace = 1; // speed of signals and clocks; the film changes it during a clip
    this._explode = 0;
    this._ticks = [];

    for (const [id, spec] of Object.entries(def.items)) this.add(id, spec);
    this.root.updateMatrixWorld(true);
    for (const [id, spec] of Object.entries(def.circuits || {})) this._addCircuit(id, spec);
    this.canExplode = [...this.items.values()].some((i) => i.explode.offset);
    def.setup?.(this);
    this.film = this._buildFilm();
  }

  // ---- composition ---------------------------------------------------------

  /** Put a component on stage, on another component's mount or at a position. */
  add(id, spec) {
    const component = create(spec.type, spec.params);
    const holder = new THREE.Group();
    holder.name = id;
    if (spec.mount) {
      const a = this.anchor(spec.mount);
      a.updateWorldMatrix(true, false);
      a.matrixWorld.decompose(holder.position, holder.quaternion, new THREE.Vector3());
    }
    if (spec.at) holder.position.add(new THREE.Vector3(...spec.at));
    if (spec.rotate) holder.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...spec.rotate)));
    if (spec.scale) holder.scale.setScalar(spec.scale);
    holder.add(component);
    this.root.add(holder);
    holder.updateMatrixWorld(true);

    const e = spec.explode || {};
    const path = (e.path || (e.offset ? [e.offset] : [])).map((p) => new THREE.Vector3(...p));
    const item = {
      id, spec, component, holder, group: spec.group || id, pickable: spec.pickable !== false,
      rest: { p: holder.position.clone(), q: holder.quaternion.clone() },
      explode: {
        curve: path.length > 1 ? new THREE.CatmullRomCurve3([new THREE.Vector3(), ...path], false, 'centripetal') : null,
        offset: path[0] || null, turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(...(e.rotate || [0, 0, 0]))),
        from: e.from ?? 0, to: e.to ?? 1, turnFrom: e.turnFrom ?? 0.35, fade: !!e.fade,
      },
      route: spec.type === 'cable' && spec.from ? { from: this.anchor(spec.from), to: this.anchor(spec.to), via: spec.via || [] } : null,
      boxes: null, reveal: 1,
    };
    this.items.set(id, item);
    if (!this.groups.has(item.group)) this.groups.set(item.group, { id: item.group, title: spec.title || component.constructor.info.title, items: [] });
    const group = this.groups.get(item.group);
    if (spec.title) group.title = spec.title;
    group.items.push(item);
    return component;
  }

  get(id) {
    const i = this.items.get(id);
    if (!i) throw new Error(`No item "${id}" on this stage. It has: ${[...this.items.keys()].join(', ')}`);
    return i.component;
  }

  /** 'item:anchor' to an Object3D. */
  anchor(ref) {
    const [id, name] = ref.split(':');
    return this.get(id).getAnchor(name);
  }

  _addCircuit(id, spec) {
    const color = spec.color;
    const traces = (spec.traces || []).map((ref) => {
      const [item, name] = ref.split(':');
      const s = this.get(item).signals.get(name);
      if (!s) throw new Error(`"${item}" has no signal "${name}". It has: ${[...this.get(item).signals.keys()].join(', ')}`);
      return s;
    });
    const links = (spec.links || []).map((l) => {
      const link = new Link(this.anchor(l.from), this.anchor(l.to), { kind: spec.kind, color, ...l });
      this.root.add(link.mesh);
      return link;
    });
    this.circuits.set(id, { id, title: spec.title || id, kind: spec.kind || 'data', note: spec.note, traces, links, level: 0 });
  }

  /** The viewer switches a circuit; the film leaves it alone until releaseCircuits(). */
  toggleCircuit(id, on) {
    this.manualCircuits.add(id);
    this.engine.tween(`circuit:${id}`, { from: this.circuits.get(id).level, to: on ? 1 : 0, dur: 0.7, on: (v) => this.setCircuit(id, v) });
  }
  releaseCircuits() { for (const id of this.manualCircuits) this.engine.cancel(`circuit:${id}`); this.manualCircuits.clear(); }

  /** Switch a circuit's light on or off, 0..1. */
  setCircuit(id, level) {
    const c = this.circuits.get(id);
    c.level = level;
    for (const t of c.traces) { t.material.uniforms.uLevel.value = level; t.visible = level > 0.004; }
    for (const l of c.links) l.level = level;
  }

  // ---- assembly --------------------------------------------------------------

  /** 0 = assembled, 1 = every item at the end of its explode path. */
  get explode() { return this._explode; }
  set explode(v) {
    v = clamp(v);
    this._explode = v;
    for (const it of this.items.values()) {
      const e = it.explode;
      if (!e.offset) continue;
      const raw = remap(v, e.from, e.to), k = ease.inOut(raw);
      const d = e.curve ? e.curve.getPoint(k) : e.offset.clone().multiplyScalar(k);
      it.holder.position.copy(it.rest.p).add(d);
      if (e.fade) { it.fade = 1 - ease.smooth(remap(raw, 0.45, 0.95)); this._applyReveal(this.groups.get(it.group)); }
      it.holder.quaternion.copy(it.rest.q).premultiply(new THREE.Quaternion().slerp(e.turn, ease.inOut(remap(raw, e.turnFrom, 1))));
    }
    this.engine.shadowsDirty = true;
  }

  // ---- attention ---------------------------------------------------------------

  /** The film's own fade for a group. The viewer's choice in setHidden() is applied on top. */
  setReveal(group, v) {
    const g = this.groups.get(group);
    g.film = v;
    this._applyReveal(g);
  }

  /** The viewer hides or shows a group. Survives scrubbing. */
  setHidden(group, hidden) {
    const g = this.groups.get(group);
    g.hidden = hidden;
    this.engine.tween(`reveal:${group}`, { from: g.user ?? 1, to: hidden ? 0 : 1, dur: 0.5, on: (v) => { g.user = v; this._applyReveal(g); } });
  }

  /** Fade whatever stands between the camera position and a group. clearView(null) brings it all back. */
  clearView(group, from) {
    const block = new Set();
    if (group) {
      const box = new THREE.Box3(), c = new THREE.Vector3(), p = new THREE.Vector3(), eye = new THREE.Vector3(...from);
      for (const it of this.groups.get(group).items) box.union(new THREE.Box3().setFromObject(it.component));
      box.getCenter(c);
      const hosts = new Set(); // what the part is plugged into stays
      for (const it of this.groups.get(group).items) for (let m = it.spec.mount; m; ) { const id = m.split(':')[0]; hosts.add(id); m = this.items.get(id).spec.mount; }
      const aims = [c.clone()];
      for (let i = 0; i < 8; i++) aims.push(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).lerp(c, 0.25));
      const inv = new THREE.Matrix4(), ray = new THREE.Ray(), b = new THREE.Box3();
      for (const it of this.items.values()) {
        if (it.group === group || hosts.has(it.id) || block.has(it.group)) continue;
        if (box.containsPoint(new THREE.Box3().setFromObject(it.component).getCenter(p))) continue; // so do its own contents
        it.boxes ??= partBoxes(it.component);
        for (const { node, box: part } of it.boxes) {
          inv.copy(node.matrixWorld).invert();
          if (b.copy(part).applyMatrix4(node.matrixWorld).containsPoint(c)) continue; // the case around it is not in the way
          if (aims.some((a) => { ray.set(eye, p.copy(a).sub(eye).normalize()); const L = eye.distanceTo(a), hit = ray.applyMatrix4(inv).intersectBox(part, new THREE.Vector3()); return hit && hit.applyMatrix4(node.matrixWorld).distanceTo(eye) < L * 0.985; })) { block.add(it.group); break; }
        }
      }
    }
    for (const g of this.groups.values()) {
      const to = block.has(g.id) ? 0 : 1;
      if ((g.clear ?? 1) !== to) this.engine.tween(`clear:${g.id}`, { from: g.clear ?? 1, to, dur: 0.7, on: (v) => { g.clear = v; this._applyReveal(g); } });
    }
  }

  _applyReveal(g) {
    const v = (g.film ?? 1) * (g.user ?? 1) * (g.clear ?? 1);
    for (const it of g.items) it.component.reveal = v * (it.fade ?? 1);
    this.engine.shadowsDirty = true;
  }

  /** Dim everything except the named groups. amount 0 restores the scene. */
  focus(groups, amount = 1) {
    const keep = new Set([].concat(groups || []));
    for (const it of this.items.values()) it.component.dim = keep.size && !keep.has(it.group) ? amount : 0;
  }

  // ---- picking -----------------------------------------------------------------

  /** Nearest item under a ray, tested against each part's own box. Cheap enough for hover. */
  pick(ray) {
    let best = null, near = Infinity;
    const inv = new THREE.Matrix4(), local = new THREE.Ray(), hit = new THREE.Vector3();
    for (const it of this.items.values()) {
      if (!it.pickable || it.component.reveal < 0.5) continue;
      it.boxes ??= partBoxes(it.component);
      for (const { node, box } of it.boxes) {
        inv.copy(node.matrixWorld).invert();
        local.copy(ray).applyMatrix4(inv);
        if (!local.intersectBox(box, hit)) continue;
        const d = hit.applyMatrix4(node.matrixWorld).distanceTo(ray.origin);
        if (d < near) { near = d; best = it; }
      }
    }
    return best;
  }

  sphere(group) {
    const b = new THREE.Box3();
    for (const it of this.groups.get(group).items) b.union(new THREE.Box3().setFromObject(it.component));
    return b.getBoundingSphere(new THREE.Sphere());
  }

  // ---- film --------------------------------------------------------------------

  _shot(s) { return typeof s === 'string' ? this.shots[s] : s; }

  _buildFilm() {
    const tl = new Timeline();
    const first = this._shot(this.def.opening || Object.keys(this.shots)[0]);
    tl.channel('camera', first, (pose) => { this.engine.rig.filmPose = pose; }, (a, b, k, ageA, ageB) => {
      const A = CameraRig.drifted(this._shot(a), ageA), B = CameraRig.drifted(this._shot(b), ageB);
      return CameraRig.mix(A, B, ease.smooth(k));
    });
    tl.shot = (at, dur, shot) => tl.move('camera', { at, dur, to: shot, ease: 'linear' });
    tl.channel('explode', 0, (v) => { this.explode = v; });
    for (const id of this.circuits.keys()) tl.channel(`circuit:${id}`, 0, (v) => { if (!this.manualCircuits.has(id)) this.setCircuit(id, v); });
    tl.channel('pace', 1, (v) => { this.pace = v; });
    tl.channel('labels', [], (ids) => { this.filmLabels = ids; }, (a, b) => b);
    tl.labels = (at, ids) => tl.move('labels', { at, dur: 0.01, to: ids });
    for (const id of this.groups.keys()) {
      tl.channel(`reveal:${id}`, 1, (v) => this.setReveal(id, v));
      tl.channel(`open:${id}`, 0, (v) => { for (const it of this.groups.get(id).items) it.component.open = v; });
      tl.channel(`dim:${id}`, 0, (v) => { for (const it of this.groups.get(id).items) it.component.dim = v; });
    }
    // any component parameter can be animated: tl.param(at, dur, 'item.parameter', value)
    tl.param = (at, dur, ref, to, e = 'inOut') => {
      const [id, key] = ref.split('.'), c = this.get(id), name = `param:${ref}`;
      if (!(key in c.params)) throw new Error(`"${id}" has no parameter "${key}". It has: ${Object.keys(c.params).join(', ')}`);
      if (!tl.channels.has(name)) {
        const number = typeof c.params[key] === 'number';
        tl.channel(name, c.params[key], (v) => { if (c.params[key] !== v) c.set(key, v); }, number ? undefined : (a, b, k) => (k > 0 ? b : a));
      }
      return tl.move(name, { at, dur, to, ease: e });
    };
    this.def.film?.(tl, this);
    return tl;
  }

  // ---- frame --------------------------------------------------------------------

  onTick(fn) { this._ticks.push(fn); }

  /** dt and time are the ambient clock: fans, pulses and digital logic. */
  update(dt, time) {
    this.clock.update(dt);
    for (const it of this.items.values()) if (it.component.visible) it.component.update(dt, time);
    for (const fn of this._ticks) fn(dt, time, this);
    this.root.updateMatrixWorld(true);
    for (const it of this.items.values()) if (it.route) it.component.route(it.route.from, it.route.to, this._via(it.route));
    for (const c of this.circuits.values()) {
      if (c.level <= 0.004 && !c.links.some((l) => l.mesh.visible)) continue;
      for (const t of c.traces) t.material.uniforms.uTime.value = time;
      for (const l of c.links) l.update(time);
    }
    this.studio.update(time);
  }

  /** Cable waypoints: { rest: [x,y,z], apart: [x,y,z] } for the assembled and the exploded pose. */
  _via({ via }) {
    const k = ease.smooth(remap(this._explode, 0.12, 0.88));
    return via.map(({ rest, apart }) => new THREE.Vector3(...rest).lerp(new THREE.Vector3(...(apart || rest)), k));
  }

  dispose() {
    for (const it of this.items.values()) it.component.dispose();
    for (const c of this.circuits.values()) for (const l of c.links) l.dispose();
    this.studio.dispose();
  }
}

function partBoxes(component) {
  const out = [], inv = new THREE.Matrix4(), b = new THREE.Box3();
  component.updateWorldMatrix(true, true);
  for (const node of component.parts.size ? component.parts.values() : [component]) {
    const box = new THREE.Box3();
    inv.copy(node.matrixWorld).invert();
    node.traverse((o) => {
      if (!o.isMesh || o.name.startsWith('signal:')) return;
      if (o.isInstancedMesh) { o.computeBoundingBox(); b.copy(o.boundingBox); }
      else { o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox); }
      box.union(b.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
    });
    if (!box.isEmpty()) out.push({ node, box });
  }
  return out;
}
