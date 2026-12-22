import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, roundedRect, circlePath, chamferBox, plate, merge, at } from '../../geometry/solids.js';
import { printed, text } from '../../materials/textures.js';
import { powerHeader } from './connectors.js';
import { Fan } from './Fan.js';

/** ATX power supply. Origin at the centre; depth along X with the cable sockets at +X, fan facing +Y. */
export class Psu extends Component {
  static id = 'psu';
  static category = 'hardware';
  static params = {
    depth: { type: 'number', default: 140, min: 125, max: 230, step: 5, label: 'Depth (mm)' },
    watts: { type: 'integer', default: 850, min: 300, max: 1600, step: 50, label: 'Rated power (W)' },
    speed: { type: 'number', default: 0.35, min: 0, max: 3, step: 0.05, label: 'Fan speed (slowed)', live: true },
  };
  static view = { rotate: [0, 0, 0], direction: [0.75, 0.4, 1] };
  static info = {
    title: 'Power supply', short: 'Feeds every part', accuracy: 'documented',
    summary: 'Turns alternating current from the wall into the steady, low-voltage direct current that chips need.',
    facts: [['Size', '150 × 86 × 140 mm'], ['Takes in', '100 to 240 V alternating current'], ['Gives out', '12 V, 5 V and 3.3 V direct current']],
    note: 'The case follows the ATX size. The inside is simplified.',
  };

  build(p) {
    const D = mm(p.depth), H = mm(86), W = mm(150), t = mm(1.2);
    // lid with fan grille faces +Y, tray holds the electronics
    const s = roundedRect(D, W, mm(2)), ring = (r1, r0) => { const q = new THREE.Shape().absarc(0, 0, r1, 0, Math.PI * 2, false); q.holes.push(circlePath(r0)); return extrude(q, mm(1.4), mm(0.3), 72); };
    s.holes.push(circlePath(mm(61)));
    const grille = [];
    for (let i = 0; i < 9; i++) grille.push(ring(mm(61.5 - i * 6.6), mm(59.6 - i * 6.6)));
    for (let i = 0; i < 4; i++) grille.push(at(chamferBox(mm(122), mm(2.2), mm(1.4), mm(0.3)), 0, 0, mm(0.7), 0, 0, (i * Math.PI) / 4));
    const lidGeo = [extrude(s, t, mm(0.2), 72), ...grille, at(chamferBox(D, t, H - t, mm(0.2)), 0, W / 2 - t / 2, -(H - t) / 2 + t), at(chamferBox(D, t, H - t, mm(0.2)), 0, -W / 2 + t / 2, -(H - t) / 2 + t)];
    const lid = new THREE.Group();
    lid.add(this.mesh(merge(lidGeo), 'steelPainted'));
    const art = printed(100, 40, 9, (g, w, h) => {
      text(g, `${p.watts} W`, 0, 14, 17, { weight: 300, color: '#d5dde2' });
      text(g, 'Origins in Context', 0, 31, 6.4, { color: '#7f8d96' });
    });
    for (const q of [1, -1]) {
      const m = this.mesh(new THREE.PlaneGeometry(mm(100), mm(40)), this.mat('printed', { map: art, transparent: true, depthWrite: false }), [q > 0 ? mm(6) : -mm(6), -q * (W / 2 + 0.004), -H / 2]);
      m.rotation.set(Math.PI / 2, q > 0 ? 0 : Math.PI, 0);
      lid.add(m);
    }
    const fan = this.child(new Fan({ size: 120, thickness: 25, blades: 7, speed: p.speed }));
    this.fan = fan;
    fan.position.z = -mm(15);
    const group = new THREE.Group();
    group.add(lid, fan);
    group.rotation.x = -Math.PI / 2;
    group.position.y = H / 2 - t;
    this.part('lid and fan', group, { offset: [0, mm(110), 0] });

    // tray: floor, front and back walls
    const floor = this.mesh(chamferBox(D, t, W - t * 2, mm(0.2)), 'steelPainted', [0, -H / 2 + t / 2, 0]);
    const wall = (x) => this.mesh(chamferBox(t, H - t * 2, W - t * 2, mm(0.2)), 'steelPainted', [x, 0, 0]);
    const x1 = D / 2 - t / 2, sockets = [], place = (geo, y, z) => sockets.push(at(geo.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)), x1 + mm(0.4), mm(y), mm(z)));
    place(powerHeader(10, 2, { height: 7 }), 22, 38); place(powerHeader(8, 2, { height: 7 }), 22, -22);
    for (const [y, z] of [[-4, 50], [-4, 8], [-4, -34], [-26, 50], [-26, 8], [-26, -34]]) place(powerHeader(4, 2, { height: 7 }), y, z);
    const inlet = this.mesh(chamferBox(mm(4), mm(24), mm(30), mm(1)), 'plastic', [-D / 2 - mm(1), mm(8), mm(48)]);
    const sw = this.mesh(chamferBox(mm(4), mm(20), mm(13), mm(1)), 'plasticGloss', [-D / 2 - mm(1), mm(8), mm(22)]);
    this.part('tray', [floor, wall(x1), wall(-x1), this.mesh(merge(sockets), 'plastic'), inlet, sw]);

    // simplified insides
    const y0 = -H / 2 + mm(6), stand = (geo, mat, x, z, h) => this.mesh(geo, mat, [mm(x), y0 + mm(h / 2), mm(z)]);
    const fins = [];
    for (let i = 0; i < 8; i++) fins.push([mm(-30 + i * 8), y0 + mm(22), mm(16)], [mm(-30 + i * 8), y0 + mm(22), mm(-26)]);
    this.part('converter', [
      this.mesh(plate(D * 0.92, W * 0.92, mm(1.6), mm(2)).applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)), this.mat('pcbEdge', { color: '#2b2a18' }), [0, y0 - mm(1.6), 0]),
      stand(new THREE.CylinderGeometry(mm(15), mm(15), mm(40), 40), 'plastic', -44, 44, 40), stand(new THREE.CylinderGeometry(mm(15), mm(15), mm(40), 40), 'plastic', -44, 10, 40),
      stand(chamferBox(mm(34), mm(30), mm(30), mm(2)), 'ferrite', 10, -4, 30), stand(chamferBox(mm(20), mm(32), mm(31), mm(1)), this.mat('ceramic', { color: '#8c6a2a' }), 10, -4, 32),
      stand(new THREE.TorusGeometry(mm(12), mm(6), 14, 36), 'copper', -46, -44, 36), stand(new THREE.TorusGeometry(mm(9), mm(4.6), 14, 32), 'copper', 44, -46, 28),
      this.instances(chamferBox(mm(3), mm(34), mm(8), mm(0.4)), 'aluminium', fins),
      this.instances(new THREE.CylinderGeometry(mm(5), mm(5), mm(20), 20), 'plasticGrey', [[mm(44), y0 + mm(10), mm(10)], [mm(44), y0 + mm(10), mm(24)], [mm(44), y0 + mm(10), mm(38)], [mm(30), y0 + mm(10), mm(44)]]),
    ], { offset: [0, mm(24), 0] });

    this.anchor('atx24', [x1 + mm(2), mm(22), mm(38)], [1, 0, 0], { right: [0, 0, 1] });
    this.anchor('eps', [x1 + mm(2), mm(-4), mm(-34)], [1, 0, 0], { right: [0, 0, 1] });
    this.anchor('gpu', [x1 + mm(2), mm(-4), mm(50)], [1, 0, 0], { right: [0, 0, 1] });
    this.anchor('label', [0, H / 2, W * 0.3], [0, 1, 0]);
  }

  onParam(key, v) { if (key === 'speed') { this.fan.set('speed', v); return true; } return false; }
}
