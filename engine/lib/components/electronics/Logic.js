import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { extrude, roundedRect, chamferBox } from '../../geometry/solids.js';
import { ribbons } from '../../geometry/routes.js';
import { printed, text } from '../../materials/textures.js';
import { SIGNAL } from '../../materials/palette.js';

/**
 * Base for parts drawn as working diagrams: gates, registers, cores, caches.
 * They lie in the XY plane, face +Z and compute real results. What lights up is
 * what the logic says, so an animation cannot show a wrong answer.
 *
 *   plate()    dark ceramic tile with an etched name
 *   net()      a named wire; setNet() puts a 0 or a 1 on it
 *   lamp()     one bit, on or off
 */
export class LogicComponent extends Component {
  static view = { rotate: [0, 0, 0], direction: [0.28, 0.24, 1] };
  _reset() { super._reset(); this.nets = new Map(); this.lamps = new Map(); this._time = 0; }

  plate(shapeOrSize, { x = 0, y = 0, z = 0, depth = 0.5, material = 'ceramicDark', label, sub, size = 0.62, align = 'center', labelY = 0, w, h } = {}) {
    const box = Array.isArray(shapeOrSize), W = box ? shapeOrSize[0] : w, H = box ? shapeOrSize[1] : h;
    const shape = box ? roundedRect(W, H, Math.min(0.22, H * 0.2)) : shapeOrSize;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.add(this.mesh(extrude(shape, depth, Math.min(0.07, depth * 0.25)), material));
    if (label) g.add(this.label(label, { w: W, h: H, z: depth + 0.012, sub, size, align, y: labelY }));
    return g;
  }

  /** Text printed on a transparent plane. */
  label(str, { w = 4, h = 1, z = 0, x = 0, y = 0, sub, size = 0.62, align = 'center', color = '#dfe8ed', weight = 400 } = {}) {
    const px = Math.min(110, 1400 / Math.max(w, h)), k = align === 'left' ? 0.25 : align === 'right' ? w - 0.25 : w / 2;
    const map = printed(w, h, px, (g) => {
      text(g, str, k, h / 2 - (sub ? size * 0.42 : 0), size, { weight, align, color });
      if (sub) text(g, sub, k, h / 2 + size * 0.64, size * 0.7, { align, color: '#93a5af' });
    });
    const m = this.mesh(new THREE.PlaneGeometry(w, h), this.mat('printed', { map, transparent: true, depthWrite: false }), [x, y, z]);
    m.renderOrder = 1;
    return m;
  }

  /** A wire: copper that is always visible, and light on top of it when it carries a 1. */
  net(name, lines, { width = 0.11, z = 0.06, kind = 'data', parent = this, spacing = 1.6, color } = {}) {
    const g = ribbons(lines, width, z);
    g.computeVertexNormals();
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const wire = this.mesh(g, this.mat('copper', { side: THREE.DoubleSide, color: '#7a5a45' }));
    wire.castShadow = false;
    parent.add(wire);
    const s = this.signal(name, g.clone().translate(0, 0, 0.006), { kind, spacing, idle: 0.75, gain: 2.6, speed: 4, color }, parent);
    this.nets.set(name, s);
    return s;
  }

  setNet(name, v) {
    const s = this.nets.get(name);
    if (!s) return;
    const on = v === true ? 1 : v || 0;
    s.material.uniforms.uLevel.value = on;
    s.visible = on > 0.004;
  }

  lamp(name, x, y, { w = 0.62, h = 0.62, z = 0, parent = this, color = SIGNAL.data } = {}) {
    const g = new THREE.Group(), m = this.mat('light', { emissive: color, emissiveIntensity: 0, color: '#12181c', roughness: 0.3, metalness: 0.2, name });
    g.position.set(x, y, z);
    const cap = this.mesh(chamferBox(w, h, 0.16, 0.05), m, [0, 0, 0.08]);
    g.add(this.mesh(chamferBox(w + 0.14, h + 0.14, 0.1, 0.04), 'aluminiumDark', [0, 0, 0.03]), cap);
    parent.add(g);
    this.lamps.set(name, m);
    return g;
  }
  setLamp(name, v) { const m = this.lamps.get(name); if (m) m.emissiveIntensity = (v === true ? 1 : v || 0) * 1.7; }

  pins(points, parent = this, r = 0.13) {
    const m = this.instances(new THREE.SphereGeometry(r, 16, 12), 'gold', points);
    parent.add(m);
    return m;
  }

  update(dt, time) {
    super.update(dt, time);
    this._time += dt;
    for (const s of this.nets.values()) if (s.visible) s.material.uniforms.uTime.value = this._time;
  }
}

/** Little-endian bits of a number. */
export const bitsOf = (v, n) => Array.from({ length: n }, (_, i) => (v >> i) & 1);
