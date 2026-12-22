import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, chamferBox, tube, plate, merge, at } from '../../geometry/solids.js';
import { printed, text } from '../../materials/textures.js';
import { Fan } from './Fan.js';

/** Heat-pipe tower cooler. Cold plate at the origin, tower along +Z, air from +X to -X. */
export class TowerCooler extends Component {
  static id = 'cooler';
  static category = 'hardware';
  static params = {
    height: { type: 'number', default: 152, min: 90, max: 170, step: 1, label: 'Height (mm)' },
    fins: { type: 'integer', default: 48, min: 12, max: 70, label: 'Fins' },
    pipes: { type: 'integer', default: 5, min: 2, max: 7, label: 'Heat pipes' },
    pipeMetal: { type: 'choice', default: 'copper', options: ['copper', 'nickel'], label: 'Pipe finish' },
    fan: { type: 'boolean', default: true, label: 'Fan' },
    speed: { type: 'number', default: 0.55, min: 0, max: 3, step: 0.05, label: 'Fan speed (slowed)', live: true },
  };
  static info = {
    title: 'Processor cooler', short: 'Carries heat to the fins', accuracy: 'simplified',
    summary: 'A metal plate takes heat from the processor. Liquid sealed inside the copper pipes boils at the bottom, condenses among the fins and flows back, again and again.',
    facts: [['Heat travels in', 'evaporating liquid inside the pipes'], ['Shown', 'tower type with one 120 mm fan'], ['Total height', 'about 150 mm']],
    note: 'Proportions are typical of a single-tower cooler.',
  };

  build(p) {
    const H = mm(p.height), D = mm(52), W = mm(122), z0 = mm(38), top = H - mm(3);
    // fins: one plate with bent corners, repeated
    const s = new THREE.Shape(), x = D / 2, y = W / 2, n = mm(5);
    s.moveTo(-x + n, -y); s.lineTo(x - n, -y); s.lineTo(x, -y + n); s.lineTo(x, -y + n * 3.4); s.lineTo(x - mm(3), -y + n * 4);
    s.lineTo(x - mm(3), y - n * 4); s.lineTo(x, y - n * 3.4); s.lineTo(x, y - n); s.lineTo(x - n, y);
    s.lineTo(-x + n, y); s.lineTo(-x, y - n); s.lineTo(-x, y - n * 3.4); s.lineTo(-x + mm(3), y - n * 4);
    s.lineTo(-x + mm(3), -y + n * 4); s.lineTo(-x, -y + n * 3.4); s.lineTo(-x, -y + n); s.closePath();
    const pitch = (top - z0) / p.fins;
    const fins = this.instances(extrude(s, mm(0.45)), 'fin', Array.from({ length: p.fins }, (_, i) => [0, 0, z0 + pitch * i]));
    const cap = this.mesh(extrude(s, mm(2), mm(0.4)), 'anodised', [0, 0, top]);
    const art = printed(100, 40, 10, (c, w, h) => {
      text(c, 'Origins in Context', w / 2, h / 2, 6.4, { weight: 400, align: 'center', color: '#c2ccd3', spacing: 0.25 });
    });
    const logo = this.mesh(new THREE.PlaneGeometry(mm(100), mm(40)), this.mat('printed', { map: art, transparent: true, depthWrite: false }), [0, 0, top + mm(2.05)]);
    logo.rotation.z = Math.PI / 2;
    const tower = this.part('fin stack', [fins, cap, logo], { offset: [0, 0, mm(95)], from: 0.1, to: 1 });

    // pipes: down one side, under the cold plate, up the other
    const pipes = [], ends = [];
    for (let i = 0; i < p.pipes; i++) {
      const k = p.pipes > 1 ? i / (p.pipes - 1) - 0.5 : 0, px = k * mm(34), bx = k * mm(27), reach = mm(i % 2 ? 26 : 41);
      pipes.push(tube([[px, -reach, top - mm(1)], [px, -reach, mm(26)], [bx, -mm(17), mm(7)], [bx, mm(17), mm(7)], [px, reach, mm(26)], [px, reach, top - mm(1)]],
        mm(3), { corner: mm(16), segments: 90, sides: 14 }));
      for (const e of [-1, 1]) ends.push([px, e * reach, top + mm(2.2)]);
    }
    const dome = at(new THREE.SphereGeometry(mm(3), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0, Math.PI / 2);
    this.part('heat pipes', [this.mesh(merge(pipes), p.pipeMetal), this.instances(dome, p.pipeMetal, ends)], { offset: [0, 0, mm(22)] });

    // cold plate, clamp and mounting bar
    const plateGeo = plate(mm(40), mm(42), mm(5), mm(2), mm(0.4));
    const block = this.mesh(chamferBox(mm(38), mm(40), mm(9), mm(1)), 'aluminium', [0, 0, mm(9)]);
    const bar = this.mesh(chamferBox(mm(12), mm(92), mm(2.4), mm(0.6)), 'steel', [0, 0, mm(14.6)]);
    const screws = this.instances(new THREE.CylinderGeometry(mm(3.4), mm(3.4), mm(9), 20).rotateX(Math.PI / 2), 'steel', [[0, mm(40), mm(15)], [0, -mm(40), mm(15)]]);
    this.part('cold plate', [this.mesh(plateGeo, p.pipeMetal), block, bar, screws]);

    if (p.fan) {
      this.fan = this.child(new Fan({ speed: p.speed }));
      const g = new THREE.Group();
      g.add(this.fan);
      this.fan.rotation.y = Math.PI / 2;
      g.position.set(D / 2 + mm(13.5), 0, z0 + (top - z0) / 2 - mm(1));
      this.part('fan', g, { offset: [mm(70), 0, mm(95)], from: 0.05, to: 1 });
    } else this.fan = null;
    this.anchor('base', [0, 0, 0], [0, 0, -1]);
    this.anchor('label', [0, W * 0.4, top], [0, 0, 1], { parent: tower });
  }

  onParam(key, v) { if (key === 'speed') { this.fan?.set('speed', v); return true; } return false; }
}
