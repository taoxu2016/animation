import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { plate, planarUv, chamferBox, merge, at } from '../../geometry/solids.js';
import { BoardPainter } from '../../materials/board.js';
import { dieMaps, floorplans } from '../../materials/die.js';
import { printed, text } from '../../materials/textures.js';

/** Processor package: carrier, silicon die, thermal interface and metal lid. */
export class Cpu extends Component {
  static id = 'cpu';
  static category = 'hardware';
  static params = {
    width: { type: 'number', default: 37.5, min: 25, max: 80, step: 0.5, label: 'Package width (mm)' },
    length: { type: 'number', default: 45, min: 25, max: 80, step: 0.5, label: 'Package length (mm)' },
    dieWidth: { type: 'number', default: 11, min: 5, max: 30, step: 0.5, label: 'Die width (mm)' },
    dieLength: { type: 'number', default: 22, min: 5, max: 34, step: 0.5, label: 'Die length (mm)' },
    lid: { type: 'boolean', default: true, label: 'Metal lid' },
    floorplan: { type: 'choice', default: 'cpu', options: ['cpu', 'gpu'], label: 'Die floorplan' },
    marking: { type: 'data', default: ['REFERENCE CPU', 'ORIGINS IN CONTEXT'] },
  };
  static info = {
    title: 'Processor', short: 'Carries out the instructions', accuracy: 'documented',
    summary: 'Fetches instructions one after another and carries them out. The part that does the work is the thin silicon die under the metal lid.',
    facts: [['Package', '37.5 × 45 mm, 1,851 contacts'], ['Fits', 'LGA 1851 desktop socket'], ['Under the lid', 'one silicon die, illustrative layout']],
    note: 'The package outline matches a current desktop socket. The pattern on the die is illustrative.',
  };

  build(p) {
    const W = mm(p.width), L = mm(p.length), t = mm(1.2), dw = mm(p.dieWidth), dl = mm(p.dieLength), dt = mm(0.8);

    // carrier with contacts underneath and small capacitors on top
    const paint = new BoardPainter(p.width, p.length, { ppmm: 16, mask: '#1f3b2c', copper: '#2a4a38' });
    paint.decorate({ seed: 21, bundles: 60, vias: 260, margin: 1, avoid: [] });
    for (const [x, y] of [[1.4, 1.4], [p.width - 1.4, 1.4], [1.4, p.length - 1.4]]) paint.dot(x, y, 0.45);
    const under = new BoardPainter(p.width, p.length, { ppmm: 16, mask: '#1f3b2c', copper: '#2a4a38' });
    const pitch = 0.8, clear = [p.width / 2 - 6, p.length / 2 - 8, 12, 16];
    for (let y = 1.4; y < p.length - 1; y += pitch) for (let x = 1.4; x < p.width - 1; x += pitch) {
      if (x > clear[0] && x < clear[0] + clear[2] && y > clear[1] && y < clear[1] + clear[3]) continue;
      under.dot(x, y, 0.27);
    }
    const slab = this.mesh(plate(W, L, t, mm(0.8)), 'pcbEdge');
    const top = this.mesh(planarUv(new THREE.PlaneGeometry(W * 0.995, L * 0.995), W, L), this.mat('pcb', paint.finish(0.3)), [0, 0, t + 0.001]);
    const bottom = this.mesh(new THREE.PlaneGeometry(W * 0.995, L * 0.995), this.mat('pcb', under.finish(0.3)), [0, 0, -0.001]);
    bottom.rotation.y = Math.PI;
    const caps = [];
    for (let i = 0; i < 10; i++) { caps.push([mm(-4.5 + (i % 5) * 2.2), mm(i < 5 ? -3 : 3), -mm(0.25)]); }
    const smd = this.instances(chamferBox(mm(1), mm(0.6), mm(0.5), mm(0.08)), 'ceramic', caps);
    this.part('carrier', [slab, top, bottom, smd]);

    // die, slightly proud of the carrier so it is visible from the side
    const face = this.mesh(new THREE.PlaneGeometry(dw, dl), this.mat('silicon', dieMaps(floorplans[p.floorplan], { size: 768, aspect: dw / dl })), [0, 0, dt + 0.0012]);
    const body = this.mesh(plate(dw, dl, dt, mm(0.15)), 'siliconRaw');
    const die = this.part('die', [body, face], { offset: [0, 0, mm(p.lid ? 9 : 4)], from: 0.15, to: 0.9 });
    die.children.forEach((c) => (c.position.z += t));

    if (p.lid) {
      const paste = this.mesh(plate(dw * 0.96, dl * 0.96, mm(0.25), mm(1.5)), 'paste', [0, 0, t + dt]);
      this.part('thermal interface', paste, { offset: [0, 0, mm(17)], from: 0.1, to: 0.95 });
      // lid: a wide flange with a raised, slightly smaller plateau
      const z0 = t + mm(0.15), lw = W - mm(4), ll = L - mm(5);
      const flange = plate(lw, ll, mm(1.6), mm(2), mm(0.25));
      const rise = at(plate(lw - mm(4.4), ll - mm(6), mm(2.4), mm(2.4), mm(0.4)), 0, 0, mm(1.1));
      const lid = this.mesh(merge([flange, rise]), this.mat('nickel', { color: '#aeaca8', roughness: 0.3 }), [0, 0, z0]);
      const mw = lw - mm(6), ml = ll - mm(8);
      const mark = printed(ml * 10, mw * 10, 24, (g, w, h) => {
        g.fillStyle = '#d2d0cb'; g.fillRect(0, 0, w, h);
        text(g, p.marking[0], 3, h * 0.36, 3.6, { weight: 500, color: '#77756f', spacing: 0.2 });
        text(g, p.marking[1], 3, h * 0.53, 2.1, { color: '#8a8881', spacing: 0.15 });
        text(g, 'LGA 1851 · 37.5 × 45 mm', 3, h * 0.65, 1.8, { color: '#94928b' });
        g.fillStyle = '#8a8881';
        for (let i = 0; i < 64; i++) if ((i * 7919) % 5 < 2 || i % 8 === 0 || i > 55) g.fillRect(w - 8 + (i % 8) * 0.55, h * 0.62 + Math.floor(i / 8) * 0.55, 0.5, 0.5);
      });
      const face2 = this.mesh(new THREE.PlaneGeometry(ml, mw), this.mat('engraved', { map: mark, roughness: 0.27 }), [0, 0, z0 + mm(3.5) + 0.002]);
      face2.rotation.z = Math.PI / 2;
      this.part('lid', [lid, face2], { offset: [0, 0, mm(32)] });
    }

    const h = this.params.lid ? t + mm(3.7) : t + dt;
    this.anchor('top', [0, 0, h]);
    this.anchor('label', [W * 0.3, L * 0.3, h]);
    this.anchor('die', [0, 0, t + dt], [0, 0, 1], { parent: die });
    this.anchor('memory', [W * 0.42, 0, 0], [0, 0, -1], { right: [0, 1, 0] });
    this.anchor('graphics', [0, -L * 0.42, 0], [0, 0, -1]);
    this.anchor('storage', [-W * 0.34, -L * 0.42, 0], [0, 0, -1]);
    this.anchor('chipset', [W * 0.34, -L * 0.42, 0], [0, 0, -1]);
    this.anchor('power', [-W * 0.42, 0, 0], [0, 0, -1], { right: [0, 1, 0] });
  }
}
