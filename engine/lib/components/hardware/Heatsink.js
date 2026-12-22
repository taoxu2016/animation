import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { chamferBox, plate } from '../../geometry/solids.js';

/** Finned metal block for chips that need no fan of their own. Base at the origin. */
export class Heatsink extends Component {
  static id = 'heatsink';
  static category = 'hardware';
  static params = {
    width: { type: 'number', default: 40, min: 10, max: 160, step: 1, label: 'Width (mm)' },
    length: { type: 'number', default: 40, min: 10, max: 160, step: 1, label: 'Length (mm)' },
    height: { type: 'number', default: 18, min: 4, max: 60, step: 1, label: 'Height (mm)' },
    fins: { type: 'integer', default: 9, min: 0, max: 40, label: 'Fins' },
    finish: { type: 'choice', default: 'anodised', options: ['anodised', 'aluminium', 'aluminiumDark', 'copper'], label: 'Finish' },
  };
  static info = {
    title: 'Heat sink', short: 'Spreads the heat', accuracy: 'simplified',
    summary: 'Spreads heat over a large metal surface so that moving air can take it away.',
    facts: [['Works by', 'surface area: more fins, more contact with air'], ['Made of', 'aluminium or copper']], note: '',
  };
  build(p) {
    const W = mm(p.width), L = mm(p.length), H = mm(p.height), base = p.fins ? H * 0.32 : H;
    const objects = [this.mesh(plate(W, L, base, mm(1.5), mm(0.4)), p.finish)];
    if (p.fins) {
      const pitch = W / p.fins, t = Math.min(pitch * 0.42, mm(2.2));
      objects.push(this.instances(chamferBox(t, L * 0.985, H - base + mm(1), Math.min(t * 0.3, mm(0.4))), p.finish,
        Array.from({ length: p.fins }, (_, i) => [-W / 2 + pitch * (i + 0.5), 0, base + (H - base) / 2 - mm(0.5)])));
    }
    this.part('body', objects);
    this.anchor('label', [0, 0, H]);
    this.anchor('base', [0, 0, 0], [0, 0, -1]);
  }
}
