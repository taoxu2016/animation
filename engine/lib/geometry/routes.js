import * as THREE from 'three';

/**
 * Circuit routing in 2D, in millimetres or any flat unit. The same polylines are
 * drawn into a board's texture as copper and built into ribbons that carry light,
 * so what glows is always what is drawn.
 */

/** From a to b with one 45-degree diagonal. `lead` is the straight run before it. */
export function route45([ax, ay], [bx, by], { axis = 'y', lead = 0.35 } = {}) {
  const dx = bx - ax, dy = by - ay, sx = Math.sign(dx), sy = Math.sign(dy);
  const d = Math.min(Math.abs(dx), Math.abs(dy));
  if (d < 1e-6) return [[ax, ay], [bx, by]];
  if (axis === 'y') {
    const run = (Math.abs(dy) - d) * lead;
    const rest = Math.abs(dx) - d;
    const p = [[ax, ay], [ax, ay + sy * run], [ax + sx * d, ay + sy * (run + d)]];
    if (rest > 1e-6) p.push([bx, ay + sy * (run + d)]);
    p.push([bx, by]);
    return p;
  }
  return route45([ay, ax], [by, bx], { axis: 'y', lead }).map(([y, x]) => [x, y]);
}

/** Parallel lanes along one centre line, mitred at the corners. */
export function bundle(center, lanes, pitch) {
  const out = [];
  for (let i = 0; i < lanes; i++) out.push(offsetLine(center, (i - (lanes - 1) / 2) * pitch));
  return out;
}

function offsetLine(pts, off) {
  const n = pts.length, dirs = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1;
    dirs.push([dx / l, dy / l]);
  }
  return pts.map(([x, y], i) => {
    const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(n - 2, i)];
    let nx = -(a[1] + b[1]), ny = a[0] + b[0];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
    const cos = Math.max(0.35, nx * -b[1] + ny * b[0]);
    return [x + (nx * off) / cos, y + (ny * off) / cos];
  });
}

export const length2d = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

/**
 * Flat ribbons for a set of polylines, lying in XY.
 * Attributes: aU distance along the lane, aV -1..1 across it, aLane 0..1, aLen lane length.
 */
export function ribbons(lines, width, z = 0) {
  const pos = [], aU = [], aV = [], aLane = [], aLen = [], idx = [];
  lines.forEach((pts, lane) => {
    const w = Array.isArray(width) ? width[lane] : width;
    const L = offsetLine(pts, w / 2), R = offsetLine(pts, -w / 2);
    const total = length2d(pts), id = lines.length > 1 ? lane / (lines.length - 1) : 0;
    let u = 0;
    pts.forEach((p, i) => {
      if (i) u += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const k = pos.length / 3;
      pos.push(L[i][0], L[i][1], z, R[i][0], R[i][1], z);
      aU.push(u, u); aV.push(1, -1); aLane.push(id, id); aLen.push(total, total);
      if (i) idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1));
  g.setAttribute('aV', new THREE.Float32BufferAttribute(aV, 1));
  g.setAttribute('aLane', new THREE.Float32BufferAttribute(aLane, 1));
  g.setAttribute('aLen', new THREE.Float32BufferAttribute(aLen, 1));
  g.setIndex(idx);
  return g;
}
