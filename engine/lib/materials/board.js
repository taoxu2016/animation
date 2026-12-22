import { canvas, toTexture, text } from './textures.js';
import { rng } from '../core/math.js';

/**
 * Paints a circuit board into three aligned maps at once: colour, roughness and
 * metalness, and height. Coordinates are millimetres from the top-left corner of
 * the board's front face, y down.
 */
export class BoardPainter {
  constructor(w, h, { ppmm = 8, mask = '#101418', copper = '#1b2329' } = {}) {
    Object.assign(this, { w, h, copper, mask });
    this.c = canvas(w * ppmm, h * ppmm).getContext('2d');
    this.o = canvas((w * ppmm) / 2, (h * ppmm) / 2).getContext('2d');
    this.b = canvas((w * ppmm) / 2, (h * ppmm) / 2).getContext('2d');
    this.c.scale(ppmm, ppmm); this.o.scale(ppmm / 2, ppmm / 2); this.b.scale(ppmm / 2, ppmm / 2);
    this._rect(this.c, mask); this._rect(this.o, orm(0.56, 0)); this._rect(this.b, '#707070');
    for (const g of [this.c, this.o, this.b]) { g.lineJoin = 'round'; g.lineCap = 'round'; }
  }
  _rect(g, s) { g.fillStyle = s; g.fillRect(0, 0, this.w, this.h); }

  _stroke(g, pts, width, style) {
    g.strokeStyle = style; g.lineWidth = width; g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }

  /** Copper under the solder mask: a slight step in height and tone. */
  trace(pts, width = 0.25, color = this.copper) {
    this._stroke(this.c, pts, width, color);
    this._stroke(this.b, pts, width, '#a8a8a8');
    return this;
  }

  /** Copper poured over an area. */
  pour(x, y, w, h, r = 1) {
    this.c.fillStyle = this.copper; this.c.globalAlpha = 0.5;
    this.c.beginPath(); this.c.roundRect(x, y, w, h, r); this.c.fill(); this.c.globalAlpha = 1;
    return this;
  }

  via(x, y, r = 0.3) {
    for (const [g, ring, hole] of [[this.c, '#8c7440', '#07090a'], [this.o, orm(0.35, 0.9), orm(0.9, 0)], [this.b, '#c0c0c0', '#202020']]) {
      g.fillStyle = ring; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = hole; g.beginPath(); g.arc(x, y, r * 0.48, 0, 7); g.fill();
    }
    return this;
  }

  /** Bare metal: gold for contacts, tin for solder pads. */
  pad(x, y, w, h, metal = 'gold', r = 0.1) {
    for (const [g, s] of [[this.c, metal === 'gold' ? '#e2b760' : '#b4b8bc'], [this.o, orm(metal === 'gold' ? 0.26 : 0.38, 1)], [this.b, '#c8c8c8']]) {
      g.fillStyle = s; g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill();
    }
    return this;
  }

  dot(x, y, r, metal = 'gold') { return this.pad(x - r, y - r, r * 2, r * 2, metal, r); }

  fingers(x, y, count, pitch, w, h, metal = 'gold') {
    for (let i = 0; i < count; i++) this.pad(x + i * pitch - w / 2, y, w, h, metal, w * 0.25);
    return this;
  }

  silkRect(x, y, w, h, { width = 0.15, color = '#6f7a82' } = {}) {
    this.c.strokeStyle = color; this.c.lineWidth = width; this.c.strokeRect(x, y, w, h); return this;
  }
  silk(str, x, y, size, opts = {}) { text(this.c, str, x, y, size, { color: '#7f8b93', ...opts }); return this; }

  /** Believable but invented routing for areas a film does not explain. */
  decorate({ seed = 3, bundles = 60, vias = 300, avoid = [], margin = 4 } = {}) {
    const r = rng(seed);
    const free = (x, y) => x > margin && y > margin && x < this.w - margin && y < this.h - margin
      && !avoid.some(([ax, ay, aw, ah]) => x > ax && y > ay && x < ax + aw && y < ay + ah);
    for (let b = 0; b < bundles; b++) {
      let x = r.range(margin, this.w - margin), y = r.range(margin, this.h - margin);
      if (!free(x, y)) continue;
      const lanes = r.int(2, 9), pitch = r.pick([0.42, 0.5, 0.62]), pts = [[x, y]];
      let dir = r.int(0, 7);
      for (let s = 0; s < r.int(2, 5); s++) {
        const len = r.range(4, dir % 2 ? 12 : 34), nx = x + Math.cos((dir * Math.PI) / 4) * len, ny = y + Math.sin((dir * Math.PI) / 4) * len;
        if (!free(nx, ny)) break;
        pts.push([(x = nx), (y = ny)]);
        dir = (dir + r.pick([1, 7]) + 8) % 8;
      }
      if (pts.length < 2) continue;
      const a = pts[0], c = pts[1], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
      for (let i = 0; i < lanes; i++) {
        const o = (i - (lanes - 1) / 2) * pitch;
        const q = pts.map(([px, py]) => [px + n[0] * o, py + n[1] * o]);
        this.trace(q, 0.2);
        this.via(...q[0], 0.24); this.via(...q[q.length - 1], 0.24);
      }
    }
    for (let i = 0; i < vias; i++) { const x = r.range(margin, this.w - margin), y = r.range(margin, this.h - margin); if (free(x, y)) this.via(x, y, r.pick([0.2, 0.28])); }
    return this;
  }

  /** Maps ready to spread into this.mat('pcb', ...). */
  finish(bumpScale = 0.9) {
    const rm = toTexture(this.o.canvas);
    return { map: toTexture(this.c.canvas, { srgb: true }), roughnessMap: rm, metalnessMap: rm, bumpMap: toTexture(this.b.canvas), bumpScale };
  }
}

const orm = (rough, metal) => `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
