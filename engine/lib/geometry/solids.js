import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Pure geometry generators. No materials, no scene state. Units are the caller's. */

/**
 * Box with 45-degree chamfered edges. The chamfer catches a highlight, which is
 * what makes a small part read as a machined object instead of a cube.
 */
export function chamferBox(w, h, d, c = Math.min(w, h, d) * 0.12) {
  const x = w / 2, y = h / 2, z = d / 2;
  const pos = [], nor = [], uv = [];
  const tri = (a, b, e) => {
    const n = new THREE.Vector3().crossVectors(
      new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(e, a)).normalize();
    const mid = new THREE.Vector3().add(a).add(b).add(e);
    if (n.dot(mid) < 0) { [b, e] = [e, b]; n.negate(); }
    for (const p of [a, b, e]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...boxUv(p, n)); }
  };
  const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };
  // each corner owns three vertices, one on each adjacent face
  const V = (sx, sy, sz, axis) => new THREE.Vector3(
    sx * (axis === 0 ? x : x - c), sy * (axis === 1 ? y : y - c), sz * (axis === 2 ? z : z - c));
  const S = [-1, 1];
  for (const s of S) {
    quad(V(s, -1, -1, 0), V(s, 1, -1, 0), V(s, 1, 1, 0), V(s, -1, 1, 0));
    quad(V(-1, s, -1, 1), V(1, s, -1, 1), V(1, s, 1, 1), V(-1, s, 1, 1));
    quad(V(-1, -1, s, 2), V(1, -1, s, 2), V(1, 1, s, 2), V(-1, 1, s, 2));
  }
  for (const a of S) for (const b of S) {
    quad(V(-1, a, b, 1), V(1, a, b, 1), V(1, a, b, 2), V(-1, a, b, 2));
    quad(V(a, -1, b, 0), V(a, 1, b, 0), V(a, 1, b, 2), V(a, -1, b, 2));
    quad(V(a, b, -1, 0), V(a, b, 1, 0), V(a, b, 1, 1), V(a, b, -1, 1));
    for (const e of S) tri(V(a, b, e, 0), V(a, b, e, 1), V(a, b, e, 2));
  }
  return build(pos, nor, uv);
}

const boxUv = (p, n) => {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  if (az >= ax && az >= ay) return [p.x, p.y];
  return ax >= ay ? [p.y, p.z] : [p.x, p.z];
};

function build(pos, nor, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** 2D rounded rectangle, centred. Works as a Shape or, with asPath, as a hole. */
export function roundedRect(w, h, r, asPath = false, cx = 0, cy = 0) {
  const s = asPath ? new THREE.Path() : new THREE.Shape();
  const x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

export function circlePath(r, cx = 0, cy = 0) {
  return new THREE.Path().absarc(cx, cy, r, 0, Math.PI * 2, true);
}

/** Extrude along +Z from z = 0 to z = depth, bevel included in the depth. */
export function extrude(shape, depth, bevel = 0, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(1e-4, depth - 2 * bevel), curveSegments,
    bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: bevel > 0 ? 2 : 0,
  });
  if (bevel) g.translate(0, 0, bevel);
  return g;
}

/** Rounded plate, centred in X and Y, standing on z = 0. */
export const plate = (w, h, d, r = 0.1, bevel = 0) => extrude(roundedRect(w, h, r), d, bevel);

/** Overwrite UVs so a texture covers the given XY rectangle once. */
export function planarUv(g, w, h, cx = 0, cy = 0) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) - cx) / w + 0.5;
    uv[i * 2 + 1] = (p.getY(i) - cy) / h + 0.5;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Straight runs joined by rounded corners. */
export function roundedPath(points, radius) {
  const P = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)));
  const path = new THREE.CurvePath();
  let from = P[0];
  for (let i = 1; i < P.length - 1; i++) {
    const a = new THREE.Vector3().subVectors(P[i - 1], P[i]), b = new THREE.Vector3().subVectors(P[i + 1], P[i]);
    const r = Math.min(radius, a.length() * 0.499, b.length() * 0.499);
    const p1 = P[i].clone().addScaledVector(a.normalize(), r), p2 = P[i].clone().addScaledVector(b.normalize(), r);
    path.add(new THREE.LineCurve3(from, p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, P[i], p2));
    from = p2;
  }
  path.add(new THREE.LineCurve3(from, P[P.length - 1]));
  return path;
}

export const tube = (points, radius, { corner = radius * 3, segments = 64, sides = 12 } = {}) =>
  new THREE.TubeGeometry(roundedPath(points, corner), segments, radius, sides);

/** Merge, tolerating a mix of indexed and non-indexed inputs. */
export function merge(list) {
  const flat = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
    n.morphAttributes = {};
    return n;
  });
  return mergeGeometries(flat, false);
}

export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));

export { mergeVertices };
