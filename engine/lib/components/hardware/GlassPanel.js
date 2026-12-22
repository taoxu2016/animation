import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, roundedRect } from '../../geometry/solids.js';

/** Tempered glass side. Origin at the centre of its inner face. */
export class GlassPanel extends Component {
  static id = 'glass-panel';
  static category = 'hardware';
  static params = {
    width: { type: 'number', default: 372, min: 60, max: 520, step: 2, label: 'Width (mm)' },
    height: { type: 'number', default: 436, min: 60, max: 560, step: 2, label: 'Height (mm)' },
    corner: { type: 'number', default: 25, min: 0, max: 60, step: 1, label: 'Corner radius (mm)' },
  };
  static workshop = false; // clear glass on its own is a picture of nothing
  static info = { title: 'Glass side', short: 'Closes the case', accuracy: 'illustrative', summary: 'A tempered glass panel that closes the case and lets the parts be seen.', facts: [['Thickness', '4 mm']], note: '' };
  build(p) {
    const W = mm(p.width), H = mm(p.height);
    const pane = this.mesh(extrude(roundedRect(W - mm(3), H - mm(3), mm(p.corner) + 1e-3), mm(4), mm(0.6), 10), 'glass');
    const pegs = this.instances(new THREE.CylinderGeometry(mm(5), mm(5), mm(3), 24).rotateX(Math.PI / 2), 'aluminium',
      [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * (W / 2 - mm(24)), b * (H / 2 - mm(24)), mm(5)])));
    this.part('pane', [pane, pegs]);
    this.anchor('label', [-W * 0.35, H * 0.35, mm(4)]);
  }
}
