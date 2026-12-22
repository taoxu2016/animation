import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm } from '../../core/math.js';
import { extrude, roundedRect, circlePath, planarUv, chamferBox, plate, merge, at, tube } from '../../geometry/solids.js';
import { rotor } from '../../geometry/fan.js';
import { BoardPainter } from '../../materials/board.js';
import { dieMaps, floorplans } from '../../materials/die.js';
import { printed, text } from '../../materials/textures.js';
import { powerHeader } from './connectors.js';

/**
 * Graphics card. The slot contacts are at the origin, the card's length runs along
 * X, its height along +Z and the fans face -Y, as when plugged into a board.
 */
export class Gpu extends Component {
  static id = 'gpu';
  static category = 'hardware';
  static params = {
    length: { type: 'number', default: 268, min: 170, max: 330, step: 2, label: 'Length (mm)' },
    fans: { type: 'integer', default: 3, min: 1, max: 3, label: 'Fans' },
    memory: { type: 'integer', default: 8, min: 4, max: 12, label: 'Memory chips' },
    finish: { type: 'choice', default: 'satin', options: ['satin', 'anodised', 'aluminiumDark'], label: 'Shroud finish' },
    speed: { type: 'number', default: 0.5, min: 0, max: 3, step: 0.05, label: 'Fan speed (slowed)', live: true },
    marking: { type: 'data', default: 'REFERENCE GPU' },
  };
  static info = {
    title: 'Graphics card', short: 'Draws the picture', accuracy: 'simplified',
    summary: 'A second computer with its own processor and its own fast memory. It runs thousands of simple calculations side by side, which is what drawing millions of pixels needs.',
    facts: [['Connected by', 'sixteen PCI Express lanes'], ['PCIe 5.0 ×16 carries', '63 GB/s in each direction'], ['Slot contacts', '164']],
    note: 'Slot connector follows the standard. The cooler and board layout are typical, not a specific product.',
  };

  build(p) {
    const start = -92, L = p.length, H = 118, end = start + L; // card runs from the bracket to `end`
    const X = (v) => mm(v), cx = (start + end) / 2;
    this._board(p, start, end, X);
    this._sink(p, start, end, cx, H);
    this._shroud(p, start, end, cx, H, L);
    this._back(p, start, end, cx, H, L);
    this.anchor('contacts', [0, 0, 0], [0, 0, -1]);
    this.anchor('label', [mm(cx + L * 0.2), mm(-20), mm(H)]);
    this.anchor('power', [mm(end - 78), mm(-6), mm(H - 7)], [0, 0, 1]);
  }

  _board(p, start, end, X) {
    const W = end - start - 34, H = 100;
    const paint = new BoardPainter(W, H + 9, { ppmm: 7, mask: '#0f1316', copper: '#1d262c' });
    paint.decorate({ seed: 77, bundles: 110, vias: 520, margin: 3, avoid: [[0, H, W, 12]] });
    const x0 = -start - 2; // slot centre measured from the board's left edge
    for (let i = 0; i < 82; i++) { const fx = x0 - 41.5 + i * 1.02; if (i !== 11 && i !== 12) paint.pad(fx, H + 3, 0.7, 5.6); }
    const s = new THREE.Shape(), a = X(start + 2), b = X(start + 2 + W), l = -mm(42.2), r = mm(42.2), d = -mm(6);
    s.moveTo(a, mm(3)); s.lineTo(l, mm(3)); s.lineTo(l, d); s.lineTo(-mm(30.6), d); s.lineTo(-mm(30.6), mm(1)); s.lineTo(-mm(28.8), mm(1)); s.lineTo(-mm(28.8), d);
    s.lineTo(r, d); s.lineTo(r, mm(3)); s.lineTo(b, mm(3)); s.lineTo(b, mm(H + 3)); s.lineTo(a, mm(H + 3)); s.closePath();
    const g = extrude(s, mm(1.6)).translate(0, 0, -mm(0.8));
    planarUv(g, mm(W), mm(H + 9), (a + b) / 2, mm((H + 3 - 6) / 2));
    const pcb = this.mesh(g, [this.mat('pcb', paint.finish(0.5)), this.mat('pcbEdge')]);
    const face = mm(0.8), gx = mm(14), gz = mm(54);
    const pack = this.mesh(chamferBox(mm(45), mm(45), mm(1.6), mm(0.3)), this.mat('pcbEdge', { color: '#1c3327' }), [gx, gz, face + mm(0.8)]);
    const die = this.mesh(plate(mm(26), mm(24), mm(0.8), mm(0.3)), 'siliconRaw', [gx, gz, face + mm(1.6)]);
    const top = this.mesh(new THREE.PlaneGeometry(mm(26), mm(24)), this.mat('silicon', dieMaps(floorplans.gpu, { size: 768, aspect: 26 / 24, seed: 9 })), [gx, gz, face + mm(2.42)]);
    const ring = [], n = p.memory;
    const spots = [[-36, -16], [-36, 0], [-36, 16], [36, -16], [36, 0], [36, 16], [-15, 33], [0, 33], [15, 33], [-15, -33], [0, -33], [15, -33]];
    const order = [0, 1, 2, 3, 4, 5, 6, 8, 7, 9, 11, 10];
    for (let i = 0; i < n; i++) { const [x, y] = spots[order[i]]; ring.push([gx + mm(x), gz + mm(y), face + mm(0.6), 0, 0, Math.abs(x) > 30 ? 0 : Math.PI / 2]); }
    const chokes = [], caps = [];
    for (let i = 0; i < 9; i++) { chokes.push([mm(74), mm(14 + i * 9.6), face + mm(2.4)]); caps.push([mm(84), mm(12 + i * 9.6), face + mm(0.5)]); if (i < 6) chokes.push([mm(-46), mm(20 + i * 11), face + mm(2.4)]); }
    const board = this.part('circuit board', [
      this._up([pcb, pack, die, top, this.instances(chamferBox(mm(12), mm(14), mm(1.2), mm(0.15)), 'epoxy', ring),
        this.instances(chamferBox(mm(8.6), mm(8.6), mm(5), mm(0.8)), 'ferrite', chokes), this.instances(chamferBox(mm(5), mm(5), mm(1), mm(0.1)), 'epoxy', caps)])]);
    const socket = this.mesh(powerHeader(6, 2, { pitch: 3 }), 'plastic', [mm(end - 78), mm(-6), mm(H + 2)]);
    board.add(socket);
    this.anchor('die', [gx, -mm(3), gz], [0, -1, 0], { parent: board });
  }

  _sink(p, start, end, cx, H) {
    const x0 = start + 12, x1 = end - 8, n = Math.floor((x1 - x0) / 2.6), depth = 32;
    const fins = this.instances(chamferBox(mm(0.45), mm(depth), mm(H - 14), mm(0.08)), 'fin',
      Array.from({ length: n }, (_, i) => [mm(x0 + (i + 0.5) * ((x1 - x0) / n)), mm(-7 - depth / 2), mm(9 + (H - 14) / 2)]));
    const pipes = [];
    for (let i = 0; i < 5; i++) {
      const z = 54 + (i - 2) * 8, out = 54 + (i - 2) * 18;
      pipes.push(tube([[mm(x0 + 4), mm(-18), mm(out)], [mm(-34), mm(-18), mm(out)], [mm(-14), mm(-7.4), mm(z)], [mm(42), mm(-7.4), mm(z)], [mm(64), mm(-18), mm(out)], [mm(x1 - 4), mm(-18), mm(out)]], mm(3), { corner: mm(12), segments: 80, sides: 10 }));
    }
    const cold = this.mesh(chamferBox(mm(52), mm(3), mm(52), mm(0.5)), 'copper', [mm(14), mm(-5), mm(54)]);
    this.part('heat sink', [fins, this.mesh(merge(pipes), 'copper'), cold], { offset: [0, mm(-62), 0], from: 0, to: 0.95 });
  }

  _shroud(p, start, end, cx, H, L) {
    const w = L - 4, h = H + 4, pitch = (L - 10) / p.fans, r = Math.min(46.5, pitch / 2 - 1.8, h / 2 - 5);
    const centres = Array.from({ length: p.fans }, (_, i) => (i - (p.fans - 1) / 2) * pitch);
    const s = roundedRect(mm(w), mm(h), mm(7));
    for (const c of centres) s.holes.push(circlePath(mm(r), mm(c), 0));
    const face = extrude(s, mm(9), mm(1.4), 72);
    // thin skirt along the top and bottom edges
    const skirt = merge([at(chamferBox(mm(w - 8), mm(3), mm(28), mm(0.8)), 0, mm(h / 2 - 1.5), -mm(13)), at(chamferBox(mm(w - 40), mm(3), mm(20), mm(0.8)), mm(14), -mm(h / 2 - 1.5), -mm(9)),
      at(chamferBox(mm(3), mm(h - 12), mm(24), mm(0.8)), mm(w / 2 - 1.5), 0, -mm(11))]);
    const rings = [], frames = [];
    for (const c of centres) {
      rings.push(at(new THREE.TorusGeometry(mm(r + 0.6), mm(0.9), 10, 96), mm(c), 0, mm(8.8)));
      const st = [0, 1, 2].map((i) => at(chamferBox(mm(r * 1.9), mm(2.4), mm(2), mm(0.3)), mm(c), 0, -mm(6), 0, 0, 0.4 + (i * Math.PI) / 3));
      frames.push(...st);
    }
    const spins = [];
    for (const c of centres) {
      const g = new THREE.Group();
      g.position.set(mm(c), 0, mm(2));
      g.add(this.mesh(rotor({ hub: mm(r * 0.36), tip: mm(r - 1.4), blades: 11, depth: mm(13), chord: 0.54, sweep: 0.5, ring: true }), 'fanBlade'),
        this.mesh(new THREE.CircleGeometry(mm(r * 0.24), 40), 'aluminiumDark', [0, 0, mm(6.6)]));
      spins.push(g);
    }
    this.tick((dt) => spins.forEach((g, i) => { g.rotation.z += dt * this.params.speed * Math.PI * 2 * (i % 2 ? -1 : 1); }));
    // drawn facing +Z, then turned so the fans face -Y
    const g = new THREE.Group();
    g.add(this.mesh(face, p.finish), this.mesh(skirt, p.finish), this.mesh(merge(rings), 'plasticGloss'), this.mesh(merge(frames), 'plastic'), ...spins);
    g.rotation.x = Math.PI / 2;
    g.position.set(mm(cx + 1), mm(-39), mm(4 + h / 2 - 3));
    const side = printed(120, 16, 12, (c, W, hh) => { text(c, p.marking, 0, hh / 2, 8, { weight: 400, color: p.finish === 'satin' ? '#3b4147' : '#cbd5db', spacing: 0.7 }); });
    const name = this.mesh(new THREE.PlaneGeometry(mm(120), mm(16)), this.mat('printed', { map: side, transparent: true, depthWrite: false }), [mm(cx - 30), mm(-27), mm(4 + h - 2.9)]);
    this.part('shroud and fans', [g, name], { offset: [0, mm(-150), 0] });
  }

  _back(p, start, end, cx, H, L) {
    const w = L - 6, h = 104, s = roundedRect(mm(w), mm(h), mm(4));
    for (let i = 0; i < 9; i++) s.holes.push(roundedRect(mm(3), mm(56), mm(1.5), true, mm(w / 2 - 14 - i * 6), 0));
    const plate_ = this.mesh(extrude(s, mm(1.6), mm(0.4)), 'anodised');
    const art = printed(150, 60, 9, (c) => {
      text(c, p.marking, 0, 20, 11, { weight: 300, color: '#c3ced5', spacing: 0.9 });
      text(c, 'Origins in Context', 0, 34, 6, { weight: 400, color: '#7e8c95' });
    });
    const label = this.mesh(new THREE.PlaneGeometry(mm(150), mm(60)), this.mat('printed', { map: art, transparent: true, depthWrite: false }), [mm(-w / 2 + 88), mm(8), mm(1.63)]);
    const g = new THREE.Group();
    g.add(plate_, label);
    g.rotation.x = -Math.PI / 2; // face +Y
    g.position.set(mm(cx + 1), mm(3.4), mm(10 + h / 2 - 4));
    this.part('back plate', g, { offset: [0, mm(52), 0], from: 0.1, to: 1 });
    // bracket with display outputs
    const br = this.mesh(chamferBox(mm(1), mm(40), mm(120), mm(0.2)), 'steel', [mm(start - 0.6), mm(-17), mm(55)]);
    const jacks = this.instances(chamferBox(mm(12), mm(6), mm(17), mm(0.4)), 'plastic', [0, 1, 2, 3].map((i) => [mm(start + 3), mm(-9), mm(22 + i * 23)]));
    this.part('bracket', [br, jacks]);
  }

  /** Board drawn in XY (x, height); stand it up so its component side faces -Y. */
  _up(objects) {
    const g = new THREE.Group();
    g.add(...objects);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)));
    return g;
  }

  onParam(key) { return key === 'speed'; }
}
