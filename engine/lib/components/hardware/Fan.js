import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, roundedRect, circlePath, merge, at, chamferBox } from '../../geometry/solids.js';
import { rotor } from '../../geometry/fan.js';

/** Axial cooling fan. Origin at its centre, axis along Z, air leaves towards -Z. */
export class Fan extends Component {
  static id = 'fan';
  static category = 'hardware';
  static params = {
    size: { type: 'choice', default: 120, options: [80, 92, 120, 140], label: 'Size (mm)' },
    thickness: { type: 'number', default: 25, min: 12, max: 38, step: 1, label: 'Thickness (mm)' },
    blades: { type: 'integer', default: 9, min: 5, max: 13, label: 'Blades' },
    speed: { type: 'number', default: 0.55, min: 0, max: 3, step: 0.05, label: 'Turns per second (slowed)', live: true },
  };
  static info = {
    title: 'Fan', short: 'Moves the air', accuracy: 'documented',
    summary: 'Pulls room air through the case and across the metal fins, carrying heat away.',
    facts: [['Frame', '120 × 120 × 25 mm'], ['Real speed', 'roughly 800 to 2,000 turns a minute'], ['Shown', 'far slower, so the blades stay visible']],
    note: 'Frame size follows the common 120 mm format. Blade shape is representative.',
  };

  build(p) {
    const S = mm(p.size), T = mm(p.thickness), R = S * 0.482, hole = S * 0.4375;
    const shape = roundedRect(S, S, mm(6));
    shape.holes.push(circlePath(R));
    const lug = extrude(shape, mm(3.2), mm(0.4), 64);
    const ringShape = new THREE.Shape().absarc(0, 0, R + mm(1.6), 0, Math.PI * 2, false);
    ringShape.holes.push(circlePath(R));
    const frame = merge([at(lug.clone(), 0, 0, T / 2 - mm(3.2)), at(lug, 0, 0, -T / 2), at(extrude(ringShape, T - mm(1), 0, 72), 0, 0, -T / 2 + mm(0.5))]);
    const pads = [], struts = [];
    for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const z of [1, -1]) pads.push([x * hole, y * hole, z * (T / 2 - mm(1.4))]);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2 + 0.2;
      struts.push([Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7, -T / 2 + mm(1.4), 0, 0, a]);
    }
    const hub = R * 0.36;
    const motor = this.mesh(new THREE.CylinderGeometry(hub * 0.94, hub * 0.94, mm(3), 48).rotateX(Math.PI / 2), 'plastic', [0, 0, -T / 2 + mm(1.6)]);
    this.part('frame', [
      this.mesh(frame, 'plastic'),
      this.instances(chamferBox(mm(7), mm(7), mm(3), mm(0.8)), 'rubber', pads),
      this.instances(chamferBox(R * 0.72, mm(3), mm(2.4), mm(0.4)), 'plastic', struts), motor,
    ]);
    const spin = this.mesh(rotor({ hub, tip: R - mm(1.2), blades: p.blades, depth: T * 0.72, chord: (Math.PI * 2 / p.blades) * 0.92 }), 'fanBlade');
    const cap = this.mesh(new THREE.CircleGeometry(hub * 0.66, 40), this.mat('aluminiumDark'), [0, 0, T * 0.361]);
    const turning = new THREE.Group();
    turning.add(spin, cap);
    this.part('rotor', turning, { offset: [0, 0, T * 2] });
    this.tick((dt) => { turning.rotation.z += dt * this.params.speed * Math.PI * 2; });
    this.anchor('label', [S * 0.42, S * 0.42, T / 2]);
    this.anchor('mount', [0, 0, -T / 2], [0, 0, -1]);
  }

  onParam(key) { return key === 'speed'; }
}
