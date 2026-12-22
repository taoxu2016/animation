import { canvas, toTexture } from './textures.js';
import { rng } from '../core/math.js';

/**
 * Paints a silicon die from a floorplan: [{ kind, x, y, w, h }] in 0..1 units.
 *   sram    regular arrays, the most recognisable texture on a real die
 *   logic   irregular rows of standard cells
 *   analog  coarse blocks and pads: memory and link interfaces
 * Floorplans in this library are illustrative; see floorplans below.
 */
export function dieMaps(floorplan, { size = 1024, aspect = 1, seed = 5 } = {}) {
  const W = size, H = Math.round(size / aspect), r = rng(seed);
  const c = canvas(W, H).getContext('2d'), o = canvas(W, H).getContext('2d');
  c.fillStyle = '#4a4652'; c.fillRect(0, 0, W, H);
  o.fillStyle = 'rgb(255,70,255)'; o.fillRect(0, 0, W, H);
  const tone = { sram: ['#b3a9d6', '#6d6796'], logic: ['#c4b48c', '#7b7a74'], analog: ['#d9b978', '#6b7f93'] };
  for (const b of floorplan) {
    const x = b.x * W, y = b.y * H, w = b.w * W, h = b.h * H, g = Math.max(1.5, W / 500);
    c.save(); c.beginPath(); c.rect(x + g, y + g, w - 2 * g, h - 2 * g); c.clip();
    c.fillStyle = tone[b.kind][1]; c.fillRect(x, y, w, h);
    if (b.kind === 'sram') {
      const cw = Math.max(9, W / 70), ch = Math.max(16, W / 44);
      for (let yy = y; yy < y + h; yy += ch) for (let xx = x; xx < x + w; xx += cw) {
        c.fillStyle = tone.sram[0]; c.globalAlpha = 0.75 + r() * 0.25;
        c.fillRect(xx + 1, yy + 1, cw - 2.4, ch * 0.42); c.fillRect(xx + 1, yy + ch * 0.52, cw - 2.4, ch * 0.42);
      }
    } else if (b.kind === 'logic') {
      for (let yy = y; yy < y + h; yy += 3) for (let xx = x; xx < x + w;) {
        const l = 2 + r() * 9; c.globalAlpha = 0.25 + r() * 0.75; c.fillStyle = r() < 0.12 ? '#9a8f70' : tone.logic[0]; c.fillRect(xx, yy, l - 1, 2); xx += l;
      }
      for (let i = 0; i < (w * h) / 9000; i++) { c.globalAlpha = 0.5; c.fillStyle = tone.sram[0]; c.fillRect(x + r() * w, y + r() * h, 10 + r() * 26, 6 + r() * 18); }
    } else {
      const s = Math.max(10, W / 60);
      for (let yy = y; yy < y + h; yy += s) for (let xx = x; xx < x + w; xx += s) { c.globalAlpha = 0.45 + r() * 0.55; c.fillStyle = tone.analog[0]; c.fillRect(xx + 1.5, yy + 1.5, s - 3, s - 3); }
    }
    c.restore();
    o.fillStyle = b.kind === 'sram' ? 'rgb(255,78,255)' : 'rgb(255,112,255)'; o.fillRect(x + g, y + g, w - 2 * g, h - 2 * g);
  }
  c.globalAlpha = 1; c.strokeStyle = '#a89a78'; c.lineWidth = W / 220; c.strokeRect(0, 0, W, H);
  const rm = toTexture(o.canvas);
  return { map: toTexture(c.canvas, { srgb: true }), roughnessMap: rm, metalnessMap: rm };
}

/** Lay out n copies of a small plan in a grid inside a rectangle. */
export function tile(plan, cols, rows, x, y, w, h) {
  const out = [], cw = w / cols, ch = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (const b of plan) {
    out.push({ kind: b.kind, x: x + i * cw + b.x * cw, y: y + j * ch + b.y * ch, w: b.w * cw, h: b.h * ch });
  }
  return out;
}

const CORE = [
  { kind: 'logic', x: 0, y: 0, w: 0.62, h: 0.6 }, { kind: 'sram', x: 0.62, y: 0, w: 0.38, h: 0.6 },
  { kind: 'logic', x: 0, y: 0.6, w: 0.35, h: 0.4 }, { kind: 'sram', x: 0.35, y: 0.6, w: 0.65, h: 0.4 },
];
const SHADER = [{ kind: 'logic', x: 0, y: 0, w: 1, h: 0.66 }, { kind: 'sram', x: 0, y: 0.66, w: 1, h: 0.34 }];

export const floorplans = {
  /** Two columns of cores around a shared cache, interfaces along the edges. */
  cpu: [
    ...tile(CORE, 4, 1, 0.08, 0.05, 0.84, 0.34), { kind: 'sram', x: 0.08, y: 0.39, w: 0.84, h: 0.22 }, ...tile(CORE, 4, 1, 0.08, 0.61, 0.84, 0.34),
    { kind: 'analog', x: 0, y: 0, w: 0.08, h: 1 }, { kind: 'analog', x: 0.92, y: 0, w: 0.08, h: 1 },
    { kind: 'analog', x: 0.08, y: 0, w: 0.84, h: 0.05 }, { kind: 'logic', x: 0.08, y: 0.95, w: 0.84, h: 0.05 },
  ],
  /** A large field of identical shader blocks with memory interfaces all round. */
  gpu: [
    ...tile(SHADER, 12, 4, 0.06, 0.06, 0.88, 0.37), { kind: 'sram', x: 0.06, y: 0.43, w: 0.88, h: 0.1 }, { kind: 'logic', x: 0.06, y: 0.53, w: 0.88, h: 0.04 },
    ...tile(SHADER, 12, 4, 0.06, 0.57, 0.88, 0.37),
    { kind: 'analog', x: 0, y: 0, w: 0.06, h: 1 }, { kind: 'analog', x: 0.94, y: 0, w: 0.06, h: 1 }, { kind: 'analog', x: 0.06, y: 0, w: 0.88, h: 0.06 }, { kind: 'analog', x: 0.06, y: 0.94, w: 0.88, h: 0.06 },
  ],
};
