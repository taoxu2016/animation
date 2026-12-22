import * as THREE from 'three';
import { resolveParams, coerce } from './params.js';
import { clamp, remap, ease } from './math.js';
import { createFx } from '../materials/fx.js';
import { createMaterial } from '../materials/library.js';
import { traceMaterial } from '../materials/signal.js';

/**
 * Base class of everything the library can put on screen.
 *
 * A subclass declares four statics and one method:
 *
 *   static id       = 'ram';                 // stable name used by scenes
 *   static category = 'hardware';            // hardware | electronics | architecture
 *   static params   = { ... };               // see core/params.js
 *   static info     = { title, short, summary, facts, accuracy, note };
 *   build(p) { ... }                         // makes parts and anchors
 *
 * Conventions
 *  - The origin is the mating face: where the component touches what it plugs
 *    into. +Z points away from that surface.
 *  - `part()` registers a piece that can separate; `open` (0..1) opens the
 *    component up into those pieces.
 *  - `anchor()` registers a named point with a direction. Labels, mounts, cables
 *    and signals all attach to anchors, never to raw coordinates.
 *  - `mat()` hands out materials that share this component's effect uniforms, so
 *    reveal, dim, highlight and cutaway work on every component for free.
 *  - Do not use instance class fields in a subclass: build() runs inside the
 *    base constructor, before subclass fields would be set.
 */
export class Component extends THREE.Group {
  static id = '';
  static category = 'misc';
  static params = {};
  static info = { title: '', summary: '', facts: [], accuracy: 'illustrative', note: '' };

  /** How the workshop shows the part: rotation on the table and camera direction. */
  static view = { rotate: [-Math.PI / 2, 0, 0], direction: [0.7, 0.55, 1] };

  constructor(params = {}) {
    super();
    this.isComponent = true;
    this.name = this.constructor.id;
    this.params = resolveParams(this.constructor.params, params);
    this.fx = createFx();
    this._open = 0;
    this._reset();
    this.build(this.params);
  }

  _reset() {
    this.parts = new Map();
    this.anchors = new Map();
    this.signals = new Map();
    this._materials = new Map();
    this._ticks = [];
    this.children_ = [];
  }

  /** Override. Create meshes with part(), anchor() and mat(). */
  build() {}

  /** Override for parameters marked `live`. Return true if the change was handled. */
  onParam() { return false; }

  /** Change a parameter after construction. Rebuilds only when it has to. */
  set(key, value) {
    const spec = this.constructor.params[key];
    if (!spec) return this;
    this.params[key] = coerce(key, spec, value);
    if (spec.live && this.onParam(key, this.params[key]) !== false) return this;
    this.rebuild();
    return this;
  }

  rebuild() {
    const open = this._open;
    this._disposeContents();
    this.clear();
    this._reset();
    this.build(this.params);
    this._open = -1;
    this.open = open;
  }

  // ---- building blocks for subclasses ------------------------------------

  /** Material by name, bound to this component's effect uniforms. */
  mat(name, overrides) {
    const key = name + (overrides ? JSON.stringify(overrides, function (k, v) { return this[k]?.isTexture ? this[k].uuid : v; }) : '');
    let m = this._materials.get(key);
    if (!m) this._materials.set(key, (m = createMaterial(name, overrides, this.fx)));
    return m;
  }

  /** Mesh with this library's shadow defaults. */
  mesh(geometry, material, position) {
    const m = new THREE.Mesh(geometry, typeof material === 'string' ? this.mat(material) : material);
    if (position) m.position.set(...position);
    const see = !m.material.transparent;
    m.castShadow = see;
    m.receiveShadow = see;
    return m;
  }

  /** One draw call for many copies. transforms: [x,y,z, rx,ry,rz, sx,sy,sz][] */
  instances(geometry, material, transforms) {
    const m = new THREE.InstancedMesh(
      geometry, typeof material === 'string' ? this.mat(material) : material, transforms.length);
    const o = new THREE.Object3D();
    transforms.forEach((t, i) => {
      o.position.set(t[0], t[1], t[2]);
      o.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0);
      o.scale.set(t[6] ?? 1, t[7] ?? 1, t[8] ?? 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = m.receiveShadow = true;
    m.computeBoundingSphere();
    return m;
  }

  /**
   * Register a separable piece.
   * open: { offset:[x,y,z], rotate:[x,y,z], from, to } — the pose at open = 1 and
   * the share of the movement during which this piece travels.
   */
  part(name, objects, open = {}) {
    const g = new THREE.Group();
    g.name = name;
    g.add(...[].concat(objects));
    g.userData.open = {
      offset: open.offset || [0, 0, 0], rotate: open.rotate || [0, 0, 0],
      from: open.from ?? 0, to: open.to ?? 1,
    };
    this.parts.set(name, g);
    this.add(g);
    return g;
  }

  /**
   * Register a named point. Its local +Z is the direction things leave from and
   * its local +X (`right`) is the direction lanes and pins spread along.
   */
  anchor(name, position, direction = [0, 0, 1], { right = null, parent = this } = {}) {
    const a = new THREE.Object3D();
    a.name = name;
    a.position.set(...position);
    const z = new THREE.Vector3(...direction).normalize();
    const x = new THREE.Vector3(...(right || (Math.abs(z.x) > 0.9 ? [0, 1, 0] : [1, 0, 0])));
    x.addScaledVector(z, -x.dot(z)).normalize();
    a.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
    parent.add(a);
    this.anchors.set(name, a);
    return a;
  }

  /** Register geometry from geometry/routes.js that a circuit can light up. */
  signal(name, geometry, options, parent = this) {
    const m = new THREE.Mesh(geometry, traceMaterial(options, this.fx));
    m.name = `signal:${name}`;
    m.renderOrder = 2;
    m.visible = false;
    parent.add(m);
    this.signals.set(name, m);
    return m;
  }

  getAnchor(name) {
    const a = this.anchors.get(name);
    if (!a) throw new Error(`${this.constructor.id} has no anchor "${name}". It has: ${[...this.anchors.keys()].join(', ')}`);
    return a;
  }

  /**
   * Use another component as a building block. It shares this one's effect
   * uniforms, so the pair fades, dims and highlights as one object.
   */
  child(component) {
    Object.assign(component.fx, this.fx); // same uniform objects from here on
    for (const m of component.signals.values()) { m.material.uniforms.uReveal = this.fx.uReveal; m.material.uniforms.uDim = this.fx.uDim; }
    this.tick((dt, t) => component.update(dt, t));
    this.children_.push(component);
    return component;
  }

  /** Every material in use, including those of child components. */
  *materials() {
    yield* this._materials.values();
    for (const c of this.children_) yield* c.materials();
  }

  /** Run every frame as fn(dt, time). */
  tick(fn) { this._ticks.push(fn); }

  // ---- state every component supports --------------------------------------

  /** 0 = assembled, 1 = taken apart into its own parts. */
  get open() { return this._open; }
  set open(v) {
    v = clamp(v);
    if (v === this._open) return;
    this._open = v;
    for (const g of this.parts.values()) {
      const o = g.userData.open;
      const k = ease.inOut(remap(v, o.from, o.to));
      g.position.set(o.offset[0] * k, o.offset[1] * k, o.offset[2] * k);
      g.rotation.set(o.rotate[0] * k, o.rotate[1] * k, o.rotate[2] * k);
    }
  }

  /** 0..1 dithered fade. The object stops drawing at 0. */
  get reveal() { return this.fx.uReveal.value; }
  set reveal(v) { this.fx.uReveal.value = clamp(v); this.visible = v > 0.003; }

  /** 0..1: push back into the dark, for directing attention elsewhere. */
  set dim(v) { this.fx.uDim.value = clamp(v); }
  get dim() { return this.fx.uDim.value; }

  /** 0..1: rim highlight, for hover and selection. */
  set highlight(v) { this.fx.uRim.value = v; }
  get highlight() { return this.fx.uRim.value; }

  update(dt, time) { for (const fn of this._ticks) fn(dt, time); }

  /** World-space bounding sphere of the visible geometry. */
  sphere(target = new THREE.Sphere()) {
    this.updateWorldMatrix(true, true);
    return new THREE.Box3().setFromObject(this).getBoundingSphere(target);
  }

  _disposeContents() {
    this.traverse((o) => {
      if (o === this) return;
      o.geometry?.dispose?.();
      if (o.material?.isShaderMaterial) o.material.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    for (const m of this.materials()) {
      for (const v of Object.values(m)) if (v?.isTexture && !v.userData.shared) v.dispose();
      m.dispose();
    }
  }

  dispose() { this._disposeContents(); this.removeFromParent(); }
}
