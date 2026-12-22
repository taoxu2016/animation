import * as THREE from 'three';
import { mm } from '../../core/math.js';
import { Component } from '../../core/Component.js';
import { chamferBox, merge, at, extrude, roundedRect } from '../../geometry/solids.js';

/**
 * Connector geometry shared by boards, cards and cables, and the cable itself.
 * Each builder returns geometry with its mating face at z = 0, opening towards +Z.
 */

/** Rows of square sockets, as on ATX power plugs. Columns run along X. */
export function powerHeader(cols, rows, { pitch = 4.2, height = 10 } = {}) {
  const w = cols * pitch + 1.6, h = rows * pitch + 1.6;
  const s = roundedRect(mm(w), mm(h), mm(0.6));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    s.holes.push(roundedRect(mm(3.3), mm(3.3), mm((i + j) % 2 ? 1.2 : 0.3), true, mm((i - (cols - 1) / 2) * pitch), mm((j - (rows - 1) / 2) * pitch)));
  }
  const body = extrude(s, mm(height), 0, 4);
  const floor = at(chamferBox(mm(w), mm(h), mm(1.6), mm(0.2)), 0, 0, mm(0.8));
  const latch = at(chamferBox(mm(6), mm(1.6), mm(height * 0.7), mm(0.3)), 0, mm(h / 2 + 0.8), mm(height * 0.5));
  return merge([body, floor, latch]);
}

export const powerPins = (cols, rows, pitch = 4.2, z = 4) => {
  const out = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.push([mm((i - (cols - 1) / 2) * pitch), mm((j - (rows - 1) / 2) * pitch), mm(z)]);
  return out;
};

/** The solid plug on the end of a cable. */
export function powerPlug(cols, rows, pitch = 4.2) {
  const w = cols * pitch + 0.6, h = rows * pitch + 0.6;
  return merge([at(chamferBox(mm(w), mm(h), mm(13), mm(0.6)), 0, 0, mm(8.5)), at(chamferBox(mm(6), mm(1.4), mm(11), mm(0.3)), 0, mm(h / 2 + 0.8), mm(8))]);
}

/**
 * Sleeved cable between two anchors. The shape is recomputed whenever an end
 * moves, so a cable stays attached while a computer comes apart.
 */
export class Cable extends Component {
  static id = 'cable';
  static category = 'hardware';
  static params = {
    cols: { type: 'integer', default: 4, min: 1, max: 12, label: 'Wires across' },
    rows: { type: 'integer', default: 2, min: 1, max: 2, label: 'Rows' },
    gauge: { type: 'number', default: 3.1, min: 1, max: 6, step: 0.1, label: 'Wire diameter (mm)' },
    lead: { type: 'number', default: 40, min: 5, max: 120, step: 1, label: 'Straight run at each end (mm)' },
    plugs: { type: 'boolean', default: true, label: 'Plugs' },
    material: { type: 'choice', default: 'sleeve', options: ['sleeve', 'plastic', 'copper'], label: 'Jacket' },
  };
  static info = {
    title: 'Power cables', short: '12 V, 5 V and 3.3 V', accuracy: 'simplified',
    summary: 'Carry direct current from the power supply. The processor and the graphics card get their own cables because they draw far more than the board could pass on.',
    facts: [['Voltages', '12 V, 5 V and 3.3 V'], ['Main board plug', '24 contacts'], ['Processor plug', '8 contacts']], note: 'Cable paths are arranged for clarity.',
  };

  build(p) {
    const SEG = 56, SIDES = 7, n = p.cols * p.rows;
    Object.assign(this, { SEG, SIDES, n, _a: new THREE.Vector3(1e9, 0, 0), _b: new THREE.Vector3(1e9, 0, 0) });
    const count = n * (SEG + 1) * (SIDES + 1);
    const g = (this.geo = new THREE.BufferGeometry());
    for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['aU', 1], ['aV', 1], ['aLane', 1], ['aLen', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(count * size), size));
    const idx = [];
    for (let s = 0; s < n; s++) for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDES; j++) {
      const a = (s * (SEG + 1) + i) * (SIDES + 1) + j, b = a + SIDES + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    g.setIndex(idx);
    const wire = this.mesh(g, p.material);
    wire.frustumCulled = false;
    const flow = this.signal('flow', g, { kind: 'power', spacing: 7, idle: 0.015, gain: 0.42 });
    flow.frustumCulled = false;
    this.wire = wire;
    this.plugA = this.mesh(powerPlug(p.cols, p.rows), 'plastic');
    this.plugB = this.mesh(powerPlug(p.cols, p.rows), 'plastic');
    this.plugA.visible = this.plugB.visible = p.plugs;
    this.part('cable', [wire, flow, this.plugA, this.plugB]);
    this.anchor('label', [0, 0, 0]);
    // a pleasant default pose, so the cable can be shown on its own
    const A = new THREE.Object3D(), B = new THREE.Object3D();
    A.position.set(-6, 0, 0); B.position.set(6, 0, 0);
    this.route(A, B);
  }

  /** Reshape the cable between two anchors, passing through the world-space points in `via`. */
  route(from, to, via = []) {
    from.updateWorldMatrix(true, false); to.updateWorldMatrix(true, false);
    const a = new THREE.Vector3().setFromMatrixPosition(from.matrixWorld), b = new THREE.Vector3().setFromMatrixPosition(to.matrixWorld);
    if (a.distanceToSquared(this._a) + b.distanceToSquared(this._b) < 1e-6) return;
    this._a.copy(a); this._b.copy(b);
    const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(), bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
    from.matrixWorld.extractBasis(ax, ay, az); to.matrixWorld.extractBasis(bx, by, bz);
    const lead = Math.min(mm(this.params.lead), a.distanceTo(b) * 0.3), start = mm(this.params.plugs ? 14 : 0);
    const pts = [a.clone().addScaledVector(az, start), a.clone().addScaledVector(az, start + lead), ...via,
      b.clone().addScaledVector(bz, start + lead), b.clone().addScaledVector(bz, start)];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    this._sweep(curve, ax, bx);
    this.plugA.matrixAutoUpdate = this.plugB.matrixAutoUpdate = false;
    const inv = this.wire.matrixWorld.clone().invert();
    this.plugA.matrix.multiplyMatrices(inv, from.matrixWorld); this.plugB.matrix.multiplyMatrices(inv, to.matrixWorld);
    this.anchors.get('label').position.copy(curve.getPoint(0.45));
  }

  _sweep(curve, sideA, sideB) {
    const { SEG, SIDES, n, params: p } = this, P = this.geo.attributes, total = curve.getLength();
    if (sideA.dot(sideB) < -0.2) sideB = sideB.clone().negate();
    const pitch = mm(p.gauge * 1.22), r = mm(p.gauge) / 2, c = new THREE.Vector3(), t = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), last = sideA.clone();
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      curve.getPointAt(u, c); curve.getTangentAt(u, t);
      x.copy(sideA).lerp(sideB, u); x.addScaledVector(t, -x.dot(t));
      if (x.lengthSq() < 0.02) x.copy(last).addScaledVector(t, -last.dot(t));
      x.normalize(); last.copy(x); y.crossVectors(t, x);
      for (let s = 0; s < n; s++) {
        const col = s % p.cols, row = Math.floor(s / p.cols), loose = 1 + 0.22 * Math.sin(u * Math.PI);
        const ox = (col - (p.cols - 1) / 2) * pitch * loose, oy = (row - (p.rows - 1) / 2) * pitch * loose + mm(0.5) * Math.sin(u * 9 + col * 1.7) * Math.sin(u * Math.PI);
        for (let j = 0; j <= SIDES; j++) {
          const a = (j / SIDES) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = (s * (SEG + 1) + i) * (SIDES + 1) + j;
          const nx = x.x * ca + y.x * sa, ny = x.y * ca + y.y * sa, nz = x.z * ca + y.z * sa;
          P.normal.setXYZ(k, nx, ny, nz);
          P.position.setXYZ(k, c.x + x.x * ox + y.x * oy + nx * r, c.y + x.y * ox + y.y * oy + ny * r, c.z + x.z * ox + y.z * oy + nz * r);
          P.uv.setXY(k, (j / SIDES) * 2, u * total * 3); P.aU.setX(k, u * total); P.aV.setX(k, 0); P.aLane.setX(k, s / Math.max(1, n - 1)); P.aLen.setX(k, total);
        }
      }
    }
    for (const a of Object.values(P)) a.needsUpdate = true;
    this.geo.boundingSphere = null; this.geo.boundingBox = null;
  }
}
