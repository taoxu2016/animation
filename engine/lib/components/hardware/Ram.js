import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, chamferBox, planarUv } from '../../geometry/solids.js';
import { BoardPainter } from '../../materials/board.js';
import { printed, text } from '../../materials/textures.js';

/** DDR5 memory module. Length runs along Y, height along Z, contacts at the origin. */
export class Ram extends Component {
  static id = 'ram';
  static category = 'hardware';
  static params = {
    chips: { type: 'integer', default: 8, min: 4, max: 10, label: 'Memory chips per side' },
    spreader: { type: 'boolean', default: true, label: 'Heat spreader' },
    finish: { type: 'choice', default: 'satin', options: ['satin', 'anodised', 'aluminiumDark'], label: 'Spreader finish' },
    label: { type: 'data', default: 'DDR5' },
  };
  static info = {
    title: 'Memory', short: 'Working memory', accuracy: 'documented',
    summary: 'Holds the programs and data in use right now. Every bit is a tiny electric charge that leaks away, so the module refreshes itself many times a second and forgets everything when the power goes.',
    facts: [['Module', '133.35 × 31.25 mm, 288 contacts'], ['Runs at', '1.1 V'], ['Organised as', 'two independent 32-bit channels']],
    note: 'Outline and contact count follow the DDR5 desktop module standard. Chip placement is representative.',
  };

  build(p) {
    const L = 133.35, H = 31.25, T = 1.27;
    // outline in (length, height), with the contact edge at height 0
    const s = new THREE.Shape();
    const x = mm(L / 2), h = mm(H), key = mm(-2.6);
    s.moveTo(-x, mm(4.5)); s.lineTo(-x + mm(3), mm(4.5)); s.lineTo(-x + mm(3), 0);
    s.lineTo(key - mm(0.75), 0); s.lineTo(key - mm(0.75), mm(3.5)); s.lineTo(key + mm(0.75), mm(3.5)); s.lineTo(key + mm(0.75), 0);
    s.lineTo(x - mm(3), 0); s.lineTo(x - mm(3), mm(4.5)); s.lineTo(x, mm(4.5));
    s.lineTo(x, h); s.lineTo(-x, h); s.closePath();

    const paint = new BoardPainter(L, H, { ppmm: 10, mask: '#0e1215', copper: '#1a2228' });
    paint.decorate({ seed: 31, bundles: 90, vias: 380, margin: 1, avoid: [[0, H - 6, L, 8]] });
    const n = 144, pitch = (L - 10) / n;
    for (let i = 0; i < n; i++) { const fx = 5.4 + i * pitch; if (Math.abs(fx - L / 2 + 2.6) > 1.4) paint.pad(fx - 0.3, H - 3.1, 0.58, 2.7); }
    const maps = paint.finish(0.4);
    const g = extrude(s, mm(T)).translate(0, 0, -mm(T) / 2);
    planarUv(g, mm(L), h, 0, h / 2);
    const pcb = this.mesh(g, [this.mat('pcb', maps), this.mat('pcbEdge')]);
    const chipW = 11, gap = (L - 16) / p.chips, place = [], small = [];
    for (let i = 0; i < p.chips; i++) {
      let cx = -L / 2 + 8 + gap * (i + 0.5);
      cx += cx < 0 ? -2.5 : 2.5; // room for the power chip in the middle
      place.push([mm(cx), mm(17), mm(T / 2 + 0.5)]);
      for (const k of [-3, -1, 1, 3]) small.push([mm(cx + k), mm(8.2), mm(T / 2 + 0.2)]);
    }
    const chips = this.instances(chamferBox(mm(chipW * Math.min(1, gap / 12.6)), mm(13), mm(1), mm(0.12)), 'epoxy', place);
    const smd = this.instances(chamferBox(mm(1), mm(0.55), mm(0.5), mm(0.06)), 'ceramic', small);
    const pmic = this.mesh(chamferBox(mm(5), mm(5), mm(0.8), mm(0.1)), 'epoxy', [0, mm(18), mm(T / 2 + 0.4)]);
    const board = this.part('module', [pcb, chips, smd, pmic]);
    this._stand(board);

    if (p.spreader) for (const side of [1, -1]) {
      const sh = new THREE.Shape(), top = mm(H + 3.2), low = mm(5.6), e = x - mm(0.2);
      sh.moveTo(-e, low); sh.lineTo(e, low); sh.lineTo(e, top - mm(5)); sh.lineTo(e - mm(5), top); sh.lineTo(mm(22), top);
      sh.lineTo(mm(18), top - mm(2.2)); sh.lineTo(-mm(18), top - mm(2.2)); sh.lineTo(-mm(22), top); sh.lineTo(-e + mm(5), top); sh.lineTo(-e, top - mm(5)); sh.closePath();
      const shell = this.mesh(extrude(sh, mm(1.6), mm(0.35)), p.finish, [0, 0, mm(T / 2 + 1.25)]);
      const grooves = this.instances(chamferBox(mm(26), mm(0.7), mm(0.5), mm(0.15)), 'aluminiumDark',
        [0, 1, 2, 3].flatMap((i) => [[mm(-44), mm(11 + i * 4.2), mm(T / 2 + 2.85)], [mm(44), mm(11 + i * 4.2), mm(T / 2 + 2.85)]]));
      const art = printed(44, 14, 16, (c, w, hh) => {
        text(c, p.label, w / 2, hh * 0.42, 7.5, { weight: 300, align: 'center', color: p.finish === 'satin' ? '#2f353b' : '#c9d2d8', spacing: 0.6 });
        text(c, 'Origins in Context', w / 2, hh * 0.84, 2.6, { align: 'center', color: p.finish === 'satin' ? '#575f66' : '#7d8a92' });
      });
      const face = this.mesh(new THREE.PlaneGeometry(mm(44), mm(14)), this.mat('printed', { map: art, transparent: true, depthWrite: false }), [0, mm(18.5), mm(T / 2 + 2.88)]);
      const half = new THREE.Group();
      half.add(shell, grooves, face);
      if (side < 0) half.rotation.y = Math.PI;
      const part = this.part(side > 0 ? 'spreader front' : 'spreader back', half, { offset: [side * mm(24), 0, 0] });
      this._stand(part);
    }
    this.anchor('contacts', [0, 0, 0], [0, 0, -1], { right: [0, 1, 0] });
    this.anchor('label', [0, mm(50), mm(H)]);
    this.anchor('top', [0, 0, mm(H + 3)]);
  }

  /** Drawn flat in XY (length, height), then stood up: length to Y, height to Z, face to +X. */
  _stand(part) {
    const g = new THREE.Group();
    g.add(...part.children.slice());
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
    part.add(g);
  }
}
