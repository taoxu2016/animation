import * as THREE from 'three';
import { clamp, damp } from '../core/math.js';

/**
 * Labels with leader lines. Labels sit in two margins beside the subject and are
 * spread vertically so they never overlap, the way a printed plate is annotated.
 * They are real text in the page, so they stay sharp and can be read aloud.
 */
export class Callouts {
  constructor(engine, layer) {
    this.engine = engine;
    this.layer = layer;
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('aria-hidden', 'true');
    layer.append(this.svg);
    this.items = new Map();
    this.level = 1;
    this.top = 10; // extra room at the top, for whatever the page keeps there
    this.v = new THREE.Vector3();
    this.off = engine.on('update', (dt) => this.update(dt));
  }

  /** anchor may be an Object3D or a function that writes a world position into a vector. */
  add(id, { title, sub = '', anchor, onClick }) {
    const el = document.createElement(onClick ? 'button' : 'div');
    el.className = 'callout';
    const b = document.createElement('b'), s = document.createElement('span');
    b.textContent = title; s.textContent = sub;
    el.append(b); if (sub) el.append(s);
    if (onClick) { el.type = 'button'; el.addEventListener('click', onClick); }
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', 2.6);
    this.svg.append(line, dot);
    this.layer.append(el);
    this.items.set(id, { id, el, line, dot, anchor, on: 0, want: 0, y: null, side: 0, w: 0, h: 0 });
  }

  clear() { for (const it of this.items.values()) { it.el.remove(); it.line.remove(); it.dot.remove(); } this.items.clear(); }

  /** Show exactly these ids. */
  show(ids) { const s = new Set(ids); for (const it of this.items.values()) it.want = s.has(it.id) ? 1 : 0; }

  update(dt) {
    const { width: W, height: H, camera, rig } = this.engine, { left, right, top, bottom } = rig.inset;
    const L = left + 18, R = W - right - 18, mid = (L + R) / 2;
    const sides = [[], []];
    for (const it of this.items.values()) {
      it.on = damp(it.on, it.want * this.level, 7, dt);
      const vis = it.on > 0.01;
      it.el.style.visibility = vis ? 'visible' : 'hidden';
      it.line.style.display = it.dot.style.display = vis ? '' : 'none';
      if (!vis) { it.y = null; it.side = 0; continue; }
      if (typeof it.anchor === 'function') it.anchor(this.v); else it.anchor.getWorldPosition(this.v);
      this.v.project(camera);
      it.px = (this.v.x * 0.5 + 0.5) * W; it.py = (-this.v.y * 0.5 + 0.5) * H;
      if (!it.w) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; }
      const side = it.px < mid ? -1 : 1;
      if (!it.side || Math.abs(it.px - mid) > 26) it.side = side;
      sides[it.side < 0 ? 0 : 1].push(it);
    }
    for (const list of sides) {
      list.sort((a, b) => a.py - b.py);
      const lo = top + this.top, hi = H - bottom - 10;
      let y = lo;
      for (const it of list) { it.ty = Math.max(y, it.py - it.h / 2); y = it.ty + it.h + 10; }
      let max = hi;
      for (let i = list.length - 1; i >= 0; i--) { const it = list[i]; it.ty = Math.max(lo, Math.min(it.ty, max - it.h)); max = it.ty - 10; }
      for (const it of list) {
        it.y = it.y === null ? it.ty : damp(it.y, it.ty, 9, dt);
        const x = it.side < 0 ? L : R - it.w, edge = it.side < 0 ? x + it.w + 8 : x - 8;
        it.el.style.transform = `translate(${x.toFixed(1)}px,${it.y.toFixed(1)}px)`;
        it.el.style.opacity = it.on.toFixed(3);
        it.el.style.textAlign = it.side < 0 ? 'left' : 'right';
        const cy = it.y + Math.min(it.h / 2, 12), knee = clamp(edge + (it.px - edge) * 0.35, Math.min(edge, it.px), Math.max(edge, it.px));
        it.line.setAttribute('points', `${edge},${cy} ${knee},${cy} ${it.px},${it.py}`);
        it.dot.setAttribute('cx', it.px); it.dot.setAttribute('cy', it.py);
        it.line.style.opacity = it.on * 0.55; it.dot.style.opacity = it.on;
      }
    }
  }

  dispose() { this.off(); this.clear(); this.svg.remove(); }
}
