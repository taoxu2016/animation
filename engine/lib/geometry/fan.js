import * as THREE from 'three';
import { merge } from './solids.js';

/**
 * Axial fan blade: a thin cambered surface swept from hub to tip.
 * The rotor axis is Z; air moves towards -Z when spinning counter-clockwise seen from +Z.
 */
export function blade({ hub, tip, chord = 0.62, sweep = 0.35, pitch = 1.5, camber = 0.18, thickness = 0.14, nr = 10, nc = 12 }) {
  const pos = [], idx = [];
  for (const side of [1, -1]) for (let i = 0; i <= nr; i++) for (let j = 0; j <= nc; j++) {
    const u = i / nr, v = j / nc - 0.5;
    const r = hub + (tip - hub) * u;
    const a = v * chord * (1 - 0.12 * u) + sweep * Math.pow(u, 1.4);
    const lift = pitch * (1 - 0.35 * u);
    const z = -v * lift + camber * (1 - 4 * v * v) + side * thickness * 0.5 * Math.sqrt(Math.max(0, 1 - 4 * v * v));
    pos.push(r * Math.cos(a), r * Math.sin(a), z);
  }
  const row = nc + 1, half = (nr + 1) * row;
  for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
    idx.push(half + a, half + a + 1, half + b, half + b, half + a + 1, half + b + 1);
  }
  for (let j = 0; j < nc; j++) { // close the tip
    const a = nr * row + j;
    idx.push(a, half + a, a + 1, half + a, half + a + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function rotor({ hub, tip, blades = 9, depth, ring = false, ...rest }) {
  const parts = [];
  for (let i = 0; i < blades; i++) {
    parts.push(blade({ hub: hub * 0.96, tip, pitch: depth * 0.72, thickness: depth * 0.06, camber: depth * 0.09, ...rest })
      .rotateZ((i / blades) * Math.PI * 2));
  }
  // hub: a lathe with a softly domed cap
  const h = depth / 2;
  const profile = [[0, h], [hub * 0.72, h], [hub * 0.93, h * 0.9], [hub, h * 0.68], [hub, -h * 0.8], [0, -h * 0.8]]
    .map(([r, z]) => new THREE.Vector2(r, z));
  parts.push(new THREE.LatheGeometry(profile, 40).rotateX(Math.PI / 2));
  if (ring) parts.push(new THREE.CylinderGeometry(tip, tip, depth * 0.35, 72, 1, true).rotateX(Math.PI / 2));
  return merge(parts);
}
