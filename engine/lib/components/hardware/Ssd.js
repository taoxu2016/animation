import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, chamferBox, planarUv, plate } from '../../geometry/solids.js';
import { BoardPainter } from '../../materials/board.js';
import { printed, text } from '../../materials/textures.js';

/** M.2 solid-state drive. Contacts at the origin, board running along +X, face up in +Z. */
export class Ssd extends Component {
  static id = 'ssd';
  static category = 'hardware';
  static params = {
    length: { type: 'choice', default: 80, options: [42, 60, 80, 110], label: 'Length (mm)' },
    flash: { type: 'integer', default: 2, min: 1, max: 4, label: 'Flash packages' },
    label: { type: 'boolean', default: true, label: 'Label' },
    heatsink: { type: 'boolean', default: false, label: 'Heatsink' },
  };
  static info = {
    title: 'Solid-state drive', short: 'Keeps data without power', accuracy: 'documented',
    summary: 'Keeps everything when the power is off. Flash chips trap electrons in billions of microscopic cells, and a controller decides where each piece of data lives.',
    facts: [['Format', 'M.2 2280: 22 × 80 mm'], ['Connected by', 'four PCI Express lanes'], ['Reads at up to', 'about 7 GB/s on PCIe 4.0']],
    note: 'Board outline follows the M.2 2280 format. Chip placement is representative.',
  };

  build(p) {
    const L = +p.length, W = 22, T = 0.8;
    const s = new THREE.Shape(), y = mm(W / 2), l = mm(L);
    s.moveTo(0, -y + mm(1)); s.lineTo(0, mm(5.2)); s.lineTo(mm(3.5), mm(5.2)); s.lineTo(mm(3.5), mm(6.4)); s.lineTo(0, mm(6.4));
    s.lineTo(0, y - mm(1)); s.lineTo(mm(4), y - mm(1)); s.lineTo(mm(4), y); s.lineTo(l, y);
    s.lineTo(l, mm(1.75)); s.absarc(l, 0, mm(1.75), Math.PI / 2, Math.PI * 1.5, false); s.lineTo(l, -y);
    s.lineTo(mm(4), -y); s.lineTo(mm(4), -y + mm(1)); s.closePath();
    const paint = new BoardPainter(L, W, { ppmm: 16, mask: '#0f1317', copper: '#1c252b' });
    paint.decorate({ seed: 41, bundles: 60, vias: 200, margin: 1, avoid: [[0, 0, 5, W]] });
    for (let i = 0; i < 38; i++) { const fy = 1.7 + i * 0.5; if (Math.abs(fy - 5.2) > 0.9) paint.pad(0.3, fy, 2.6, 0.32, 'gold', 0.05); }
    const g = extrude(s, mm(T));
    planarUv(g, l, mm(W), l / 2, 0);
    const pcb = this.mesh(g, [this.mat('pcb', paint.finish(0.35)), this.mat('pcbEdge')]);
    this.part('board', pcb);

    const z = mm(T), chip = (w, h, t, x, yy = 0) => this.mesh(chamferBox(mm(w), mm(h), mm(t), mm(0.15)), 'epoxy', [mm(x), mm(yy), z + mm(t / 2)]);
    const ctl = chip(12, 12, 1.1, 17);
    const lid = this.mesh(chamferBox(mm(8), mm(8), mm(0.35), mm(0.1)), 'nickel', [mm(17), 0, z + mm(1.2)]);
    const cache = chip(7.5, 11, 0.9, 29);
    const smd = [];
    for (let i = 0; i < 14; i++) smd.push([mm(7.5 + (i % 7) * 0.0 + (i % 2) * 1.6), mm(-8 + Math.floor(i / 2) * 2.4), z + mm(0.25)]);
    const parts = this.instances(chamferBox(mm(1), mm(0.55), mm(0.5), mm(0.06)), 'ceramic', smd);
    this.part('controller', [ctl, lid, cache, parts], { offset: [0, 0, mm(8)] });

    const room = L - 36, each = Math.min(15, room / p.flash - 1), chips = [];
    for (let i = 0; i < p.flash; i++) chips.push(chip(each, 18, 1.2, 35 + (room / p.flash) * (i + 0.5)));
    this.part('flash', chips, { offset: [0, 0, mm(12)], from: 0.1, to: 1 });

    if (p.label && !p.heatsink) {
      const lw = L - 24, art = printed(lw, 18, 18, (c, w, h) => {
        c.fillStyle = '#14191d'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#58d4ff'; c.globalAlpha = 0.75; c.fillRect(0, h - 0.7, w, 0.7); c.globalAlpha = 1;
        text(c, 'NVMe SSD', 3, 5.4, 4.6, { weight: 400, color: '#e4eaee' });
        text(c, 'M.2 2280 · PCIe 4.0 ×4', 3, 10.2, 2.4, { color: '#93a2ab' });
        text(c, 'Origins in Context', 3, 14.2, 2.1, { color: '#6d7c85' });
        c.fillStyle = '#cfd6da';
        for (let i = 0; i < 26; i++) c.fillRect(w - 16 + i * 0.5, 4, 0.12 + ((i * 37) % 5) * 0.06, 6);
      });
      const sticker = this.mesh(new THREE.PlaneGeometry(mm(lw), mm(18)), this.mat('printed', { map: art }), [mm(22 + lw / 2), 0, z + mm(1.32)]);
      this.part('label', sticker, { offset: [0, 0, mm(22)] });
    }
    if (p.heatsink) {
      const fins = [];
      for (let i = 0; i < 9; i++) fins.push([mm(L / 2 + 2), mm(-9 + i * 2.25), z + mm(4.6)]);
      const base = this.mesh(plate(mm(L - 8), mm(W - 1), mm(2.4), mm(1), mm(0.2)), 'anodised', [mm(L / 2 + 2), 0, z + mm(1.3)]);
      this.part('heatsink', [base, this.instances(chamferBox(mm(L - 8), mm(0.9), mm(3), mm(0.12)), 'anodised', fins)], { offset: [0, 0, mm(26)] });
    }
    this.anchor('contacts', [mm(1.5), 0, 0], [0, 0, -1], { right: [0, 1, 0] });
    this.anchor('label', [mm(L * 0.62), mm(4), z + mm(1.3)]);
  }
}
