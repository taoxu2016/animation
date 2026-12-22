import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { chamferBox, merge, at } from '../../geometry/solids.js';
import { rng, clamp } from '../../core/math.js';
import { SIGNAL } from '../../materials/palette.js';

/**
 * Field-effect transistor. One unit is 10 nm. Current runs along Y from source (-Y)
 * to drain (+Y); the gate crosses it. Raise `gate` from 0 to 1 to open the channel.
 */
export class Transistor extends Component {
  static id = 'transistor';
  static category = 'electronics';
  static params = {
    shape: { type: 'choice', default: 'fin', options: ['flat', 'fin', 'sheets'], label: 'Shape' },
    fins: { type: 'integer', default: 2, min: 1, max: 4, label: 'Fins or stacks' },
    gate: { type: 'number', default: 1, min: 0, max: 1, step: 0.01, label: 'Gate voltage', live: true },
    glass: { type: 'boolean', default: true, label: 'See-through gate' },
  };
  static info = {
    title: 'Transistor', short: 'A switch with no moving parts', accuracy: 'simplified',
    summary: 'A voltage on the gate pulls electrons into the silicon beneath it. They form a path from source to drain, and current flows. Take the voltage away and the path is gone.',
    facts: [['Source and drain', 'where electrons enter and leave'], ['Gate', 'controls the path without touching it'], ['Spacing between gates', 'about 51 nm in a 5 nm-class process']],
    note: 'Shapes follow published device structures. Proportions are changed so the channel can be seen, and electrons are drawn far larger than life.',
  };

  build(p) {
    const n = p.fins, pitch = 3.2, W = n * pitch + 2.4, L = 13, r = rng(4);
    const base = this.mesh(chamferBox(W, L, 1.6, 0.12), 'siliconRaw', [0, 0, -0.8]);
    const oxide = this.mesh(chamferBox(W, L, 0.7, 0.08), this.mat('glassTinted', { color: '#22333d', opacity: 0.55, emissive: '#0a1a22' }), [0, 0, 0.36]);
    this.part('silicon', [base, oxide]);

    const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch), body = [], ends = [], H = p.shape === 'flat' ? 0.9 : 4.4;
    const lanes = []; // boxes electrons may occupy: [x, z, width, height]
    for (const x of xs) {
      if (p.shape === 'flat') { body.push(at(chamferBox(2.3, L - 0.4, 0.5, 0.06), x, 0, 0.55)); lanes.push([x, 0.86, 1.9, 0.1]); }
      if (p.shape === 'fin') { body.push(at(chamferBox(0.72, L - 0.4, H, 0.14), x, 0, H / 2 + 0.1)); lanes.push([x - 0.4, 2.8, 0.04, 2.6], [x + 0.4, 2.8, 0.04, 2.6]); }
      if (p.shape === 'sheets') for (const z of [1.5, 2.75, 4]) { body.push(at(chamferBox(2.2, L - 5.2, 0.42, 0.1), x, 0, z)); lanes.push([x, z + 0.28, 1.8, 0.05]); }
      for (const s of [-1, 1]) ends.push([x, s * 4.6, p.shape === 'flat' ? 0.95 : 2.7]);
    }
    const eh = p.shape === 'flat' ? 0.8 : 4.4;
    this.part('channel', this.mesh(merge(body), this.mat('siliconRaw', { color: '#7f8b9a', roughness: 0.24 })), { offset: [0, 0, 0] });
    this.part('source and drain', this.instances(chamferBox(2.3, 3.2, eh, p.shape === 'flat' ? 0.2 : 0.5), this.mat('siliconRaw', { color: '#7f93b4', roughness: 0.42 }), ends), { offset: [0, 0, 3.4], from: 0.1, to: 0.9 });

    // gate stack: thin insulator, then metal that wraps the channel
    const gz = p.shape === 'flat' ? 0.95 : 0.72, gh = p.shape === 'flat' ? 2.4 : 5, ins = [];
    for (const x of xs) {
      if (p.shape === 'flat') ins.push(at(chamferBox(2.5, 3.1, 0.16, 0.03), x, 0, 0.9));
      if (p.shape === 'fin') ins.push(at(chamferBox(1.06, 3.1, H + 0.2, 0.16), x, 0, H / 2 + 0.16));
      if (p.shape === 'sheets') for (const z of [1.5, 2.75, 4]) ins.push(at(chamferBox(2.5, 3.1, 0.72, 0.14), x, 0, z));
    }
    const insulator = this.mesh(merge(ins), this.mat('glassTinted', { color: '#2a6a86', opacity: 0.25, emissive: '#1a6c8c', emissiveIntensity: 0.5 }));
    const gateMat = p.glass ? this.mat('glassTinted', { color: '#26323a', opacity: 0.32, emissive: '#12242e', emissiveIntensity: 0.5 }) : 'aluminiumDark';
    const metal = this.mesh(chamferBox(W - 0.8, 3, gh, 0.12), gateMat, [0, 0, gz + gh / 2]);
    const cap = this.mesh(chamferBox(W - 0.8, 3, 0.34, 0.08), this.mat('aluminiumDark', { color: '#4a5964', roughness: 0.62 }), [0, 0, gz + gh + 0.18]);
    const spacers = this.instances(chamferBox(W - 0.8, 0.34, gh + 0.3, 0.08), this.mat('ceramicWhite', { color: '#8e9aa2' }), [[0, 1.7, gz + gh / 2], [0, -1.7, gz + gh / 2]]);
    if (p.glass) spacers.visible = false;
    this.part('gate', [insulator, metal, cap, spacers], { offset: [0, 0, 7.4] });

    // contacts rise to the first wires
    const top = gz + gh + 0.35, posts = [], wireMat = this.mat('copper', { color: '#a8623c', roughness: 0.6 });
    for (const x of xs) for (const s of [-1, 1]) posts.push([x, s * 4.6, (p.shape === 'flat' ? 1.35 : 4.9) + 1.1]);
    const wire = this.mesh(merge([-1, 1].map((s) => at(chamferBox(W + 1.6, 1.5, 0.7, 0.12), 0, s * 4.6, (p.shape === 'flat' ? 1.35 : 4.9) + 2.4))), wireMat);
    const post = this.instances(chamferBox(0.95, 1.3, 2.3, 0.1), wireMat, posts);
    const gatePost = this.mesh(chamferBox(1, 1.2, 1.5, 0.1), wireMat, [-W / 2 + 1.2, 0, top + 0.75]);
    const contacts = this.part('contacts', [wire, post, gatePost], { offset: [0, 0, 11] });

    // electrons
    const N = 84 * n;
    this.electrons = Array.from({ length: N }, () => ({ lane: r.pick(lanes), y: r.range(-6, 6), jx: r() - 0.5, jz: r() - 0.5, v: r.range(0.75, 1.25), s: r() }));
    this.cloud = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 10, 8), this.mat('light', { emissive: SIGNAL.data, emissiveIntensity: 2.2 }), N);
    this.cloud.frustumCulled = false;
    this.add(this.cloud);
    this._shown = p.gate;
    this.tick((dt, t) => this._drift(dt, t));
    this._drift(0, 0);

    const zEnd = p.shape === 'flat' ? 1.4 : 4.9;
    this.anchor('source', [W / 2, -4.6, zEnd + 2.4], [0, -1, 0], { parent: contacts });
    this.anchor('drain', [W / 2, 4.6, zEnd + 2.4], [0, 1, 0], { parent: contacts });
    this.anchor('gate', [-W / 2 + 1.2, 0, top + 1.5], [0, 0, 1], { parent: contacts });
    this.anchor('channel', [xs[xs.length - 1], 0, H * 0.6]);
    this.anchor('label', [W / 2, 0, top]);
  }

  /**
   * Below threshold nothing crosses. Above it the channel fills from the source, and
   * more gate voltage means more electrons on the move. The number shown depends only
   * on `gate`, so a film can be scrubbed to any point and look right.
   */
  _drift(dt, t) {
    this._shown += (this.params.gate - this._shown) * (dt > 0 ? Math.min(1, dt * 7) : 1);
    const on = clamp((this._shown - 0.3) / 0.7), front = -2.4 + clamp(on * 2.2) * 5, o = new THREE.Object3D();
    this.electrons.forEach((e, i) => {
      const moving = e.s < on;
      if (moving) { e.y += dt * 3.4 * e.v * (0.4 + on * 0.6); if (e.y > 6) e.y -= 12; }
      const [x, z, w, h] = e.lane, inGate = Math.abs(e.y) < 2.3, spread = inGate ? 1 : 1.5;
      const seen = inGate ? moving && e.y < front : e.y < 0 || moving || e.s < 0.3; // a few stay at the drain, most wait at the source
      e.size = (e.size ?? 0) + ((seen ? 1 : 0) - (e.size ?? 0)) * (dt > 0 ? Math.min(1, dt * 9) : 1);
      o.position.set(x + e.jx * w * spread + Math.sin(t * 2.1 + i) * 0.05, e.y, z + e.jz * h * spread + Math.cos(t * 1.7 + i * 2) * 0.05);
      o.scale.setScalar(Math.max(0.001, e.size));
      o.updateMatrix();
      this.cloud.setMatrixAt(i, o.matrix);
    });
    this.cloud.instanceMatrix.needsUpdate = true;
  }

  onParam(key) { return key === 'gate'; }
}
