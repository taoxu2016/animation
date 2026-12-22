import * as THREE from 'three';
import { rng } from '../core/math.js';

/** Procedural textures. Everything is drawn at load, so the library ships no image files. */

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) {
    const v = make();
    for (const t of v.isTexture ? [v] : Object.values(v)) if (t?.isTexture) t.userData.shared = true; // outlives any one component
    cache.set(key, v);
  }
  return cache.get(key);
};

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
}

export function toTexture(c, { srgb = false, repeat = false, anisotropy = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = anisotropy;
  return t;
}

function noise(size, fn) {
  const c = canvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = fn(x, y);
    img.data.set([v, v, v, 255], (y * size + x) * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Fine directional scratches along U. */
export const brushed = () => once('brushed', () => {
  const r = rng(7), size = 256, rows = [];
  for (let y = 0; y < size; y++) {
    const row = new Float32Array(size);
    let v = r();
    for (let x = 0; x < size; x++) { if (r() < 0.035) v = r(); row[x] = v; }
    rows.push(row);
  }
  const t = toTexture(noise(size, (x, y) => 90 + rows[y][x] * 120), { repeat: true });
  t.repeat.set(0.35, 0.8);
  return t;
});

/** Powder-coat and moulded-plastic grain. */
export const grain = () => once('grain', () => {
  const r = rng(11);
  const t = toTexture(noise(256, () => 110 + r() * 60), { repeat: true });
  t.repeat.set(1.2, 1.2);
  return t;
});

/** Braided cable sleeve. */
export const woven = () => once('woven', () => {
  const t = toTexture(noise(64, (x, y) => {
    const a = ((x + y) % 16) / 16, b = ((x - y + 64) % 16) / 16;
    return 70 + 90 * Math.max(Math.sin(a * Math.PI), Math.sin(b * Math.PI));
  }), { repeat: true });
  return t;
});

/**
 * Text or artwork printed on a surface.
 * draw(g, w, h) paints with the 2D API; w and h are in drawing units (e.g. mm).
 */
export function printed(w, h, pxPerUnit, draw, { background = null, srgb = true } = {}) {
  const c = canvas(w * pxPerUnit, h * pxPerUnit);
  const g = c.getContext('2d');
  g.scale(pxPerUnit, pxPerUnit);
  if (background) { g.fillStyle = background; g.fillRect(0, 0, w, h); }
  draw(g, w, h);
  return toTexture(c, { srgb });
}

export const FONT = '"IBM Plex Sans Condensed","IBM Plex Sans","Arial Narrow",Arial,sans-serif';
export function text(g, str, x, y, size, { weight = 500, align = 'left', color = '#fff', rotate = 0, spacing = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(rotate);
  g.font = `${weight} ${size}px ${FONT}`;
  if ('letterSpacing' in g) g.letterSpacing = `${spacing}px`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(str, 0, 0);
  g.restore();
}
