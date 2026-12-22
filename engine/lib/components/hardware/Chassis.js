import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, roundedRect, chamferBox, plate } from '../../geometry/solids.js';
import { Fan } from './Fan.js';
import { GlassPanel } from './GlassPanel.js';

/**
 * Computer case: one bent aluminium band, a tray for the board and a glass side.
 * Origin at the centre of the board tray's front face, so a board can mount at zero.
 */
export class Chassis extends Component {
  static id = 'chassis';
  static category = 'hardware';
  static params = {
    width: { type: 'number', default: 372, min: 300, max: 520, step: 2, label: 'Depth, back to front (mm)' },
    height: { type: 'number', default: 436, min: 340, max: 560, step: 2, label: 'Height (mm)' },
    depth: { type: 'number', default: 196, min: 150, max: 260, step: 2, label: 'Width across the board (mm)' },
    fans: { type: 'integer', default: 2, min: 0, max: 3, label: 'Front fans' },
    finish: { type: 'choice', default: 'satin', options: ['satin', 'anodised', 'steelPainted'], label: 'Finish' },
    glass: { type: 'boolean', default: true, label: 'Glass side' },
    speed: { type: 'number', default: 0.45, min: 0, max: 3, step: 0.05, label: 'Fan speed (slowed)', live: true },
  };
  static view = { rotate: [0, 0, 0], direction: [0.75, 0.4, 1] };
  static info = {
    title: 'Case and airflow', short: 'Holds the parts, guides the air', accuracy: 'illustrative',
    summary: 'Holds the parts in place and shapes the airflow: cool air enters at the front, passes the hot parts and leaves at the back.',
    facts: [['Air enters', 'at the front'], ['Air leaves', 'at the back, behind the processor']], note: 'A simplified case, designed for this series.',
  };

  build(p) {
    const W = mm(p.width), H = mm(p.height), D = mm(p.depth), wall = mm(5), back = -mm(24);
    const cx = W / 2 - mm(132), cy = -H / 2 + mm(172);
    Object.assign(this, { inner: { cx, cy, W, H, D, back } });
    const ring = roundedRect(W, H, mm(26));
    ring.holes.push(roundedRect(W - 2 * wall, H - 2 * wall, mm(21), true));
    const band = this.mesh(extrude(ring, D, mm(0.9), 10), p.finish, [cx, cy, back]);
    const lip = roundedRect(W - 2 * wall, H - 2 * wall, mm(21));
    lip.holes.push(roundedRect(W - 2 * wall - mm(9), H - 2 * wall - mm(9), mm(17), true));
    const rim = this.mesh(extrude(lip, mm(2)), 'steelPainted', [cx, cy, back + D - mm(6)]);

    // tray behind the board, open behind the processor and for cable routing
    const tray = roundedRect(W - 2 * wall, H - 2 * wall, mm(21));
    const hole = (w, h, x, y) => tray.holes.push(roundedRect(mm(w), mm(h), mm(5), true, mm(x) - cx, mm(y) - cy));
    hole(80, 90, -18, 75); hole(16, 90, 140, 70); hole(16, 70, 140, -90); hole(60, 9, -64, 158);
    const sheet = this.mesh(extrude(tray, mm(1.5)), 'steelPainted', [cx, cy, -mm(9.5)]);
    const rear = this.mesh(plate(W - 2 * wall, H - 2 * wall, mm(1.5), mm(21)), 'steelPainted', [cx, cy, back + mm(1)]);
    const stand = this.instances(new THREE.CylinderGeometry(mm(3), mm(3), mm(6.4), 6).rotateX(Math.PI / 2), 'gold',
      [[-115.6, 142.3], [-115.6, -12.5], [-115.6, -140.5], [41, 142.3], [41, -12.5], [41, -140.5], [116, 142.3], [116, -12.5], [116, -140.5]].map(([x, y]) => [mm(x), mm(y), -mm(4.8)]));
    const feet = this.instances(chamferBox(mm(26), mm(9), mm(26), mm(3)), 'rubber', [-1, 1].flatMap((a) => [-1, 1].map((b) => [cx + a * (W / 2 - mm(50)), cy - H / 2 - mm(4), back + D / 2 + b * (D / 2 - mm(28))])));

    // perforated vents: many small dark slots along the front and the top of the band
    const slots = [], sx = cx + W / 2 + mm(0.05), sy = cy + H / 2 + mm(0.05);
    for (let i = 0; i < 46; i++) for (let j = 0; j < 7; j++) slots.push([sx, cy + (i / 45 - 0.5) * (H - mm(76)), back + D / 2 + (j - 3) * mm(23), 0, 0, 0]);
    const tops = [];
    for (let i = 0; i < 34; i++) for (let j = 0; j < 5; j++) tops.push([cx + (i / 33 - 0.5) * (W - mm(110)), sy, back + D / 2 + (j - 2) * mm(27)]);
    const shell = [band, rim, sheet, rear, stand, feet,
      this.instances(chamferBox(mm(0.6), mm(3.6), mm(18), mm(0.2)), 'rubber', slots), this.instances(chamferBox(mm(3.6), mm(0.6), mm(21), mm(0.2)), 'rubber', tops)];

    this.fans = [];
    const zc = back + D / 2 + mm(8);
    for (let i = 0; i < p.fans; i++) {
      const f = this.child(new Fan({ speed: p.speed }));
      f.position.set(cx + W / 2 - wall - mm(14), cy + H / 2 - mm(30) - mm(62 + i * 126), zc);
      f.rotation.y = Math.PI / 2;
      this.fans.push(f); shell.push(f);
    }
    const out = this.child(new Fan({ speed: p.speed }));
    out.position.set(cx - W / 2 + wall + mm(14), mm(86), mm(108));
    out.rotation.y = Math.PI / 2;
    this.fans.push(out); shell.push(out);
    this.part('case', shell);
    // a thin line of light under the top edge, the only decoration
    const glow = this.mesh(chamferBox(W - mm(80), mm(1.2), mm(1.6), mm(0.3)), this.mat('light', { emissive: '#9fdcff', emissiveIntensity: 1.5 }), [cx, cy + H / 2 - wall - mm(1.5), back + D - mm(12)]);
    glow.castShadow = false;
    this.parts.get('case').add(glow);

    if (p.glass) {
      const pane = this.child(new GlassPanel({ width: p.width, height: p.height }));
      pane.position.set(cx, cy, back + D);
      this.part('glass side', pane, { offset: [0, 0, mm(160)] });
    }
    this.anchor('glass', [cx, cy, back + D]);
    this.anchor('board', [0, 0, 0]);
    this.anchor('psu', [cx - W / 2 + wall + mm(74), cy - H / 2 + wall + mm(45), back + D / 2 - mm(6)]);
    this.anchor('label', [cx + W * 0.42, cy + H * 0.4, back + D]);
  }

  onParam(key, v) { if (key === 'speed') { for (const f of this.fans) f.set('speed', v); return true; } return false; }
}
