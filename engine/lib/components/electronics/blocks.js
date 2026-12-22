import * as THREE from 'three';
import { LogicComponent, bitsOf } from './Logic.js';
import { bundle, ribbons, route45 } from '../../geometry/routes.js';
import { extrude, roundedRect } from '../../geometry/solids.js';
import { BoardPainter } from '../../materials/board.js';
import { rng } from '../../core/math.js';

/** A row of one-bit memories that all change on the same clock edge. */
export class Register extends LogicComponent {
  static id = 'register';
  static category = 'electronics';
  static params = {
    bits: { type: 'integer', default: 8, min: 1, max: 16, label: 'Bits' },
    value: { type: 'integer', default: 5, min: 0, max: 65535, label: 'Value', live: true },
    name: { type: 'data', default: 'R1' },
  };
  static info = {
    title: 'Register', short: 'Holds one number', accuracy: 'simplified',
    summary: 'The smallest and fastest memory in a computer. It holds one number right beside the circuits that use it, and it changes only when the clock ticks.',
    facts: [['Each bit is kept by', 'a small loop of gates'], ['In a 64-bit processor', 'one register holds 64 bits']], note: 'Drawn with fewer bits than a real register.',
  };
  build(p) {
    const n = p.bits, w = n * 0.95 + 1.9;
    const g = this.plate([w, 1.9], { depth: 0.4 });
    g.add(this.label(p.name, { w: 1.4, h: 0.9, x: -w / 2 + 0.75, y: 0.1, z: 0.415, size: 0.6 }));
    for (let i = 0; i < n; i++) this.lamp(`b${i}`, w / 2 - 0.75 - i * 0.95, 0.12, { z: 0.4, parent: g });
    this.part('register', g);
    this.net('clock', [[[-w / 2 - 1.4, -0.72], [w / 2 - 0.4, -0.72]]], { kind: 'control', z: 0.42, width: 0.07, spacing: 2.4 });
    this.net('in', Array.from({ length: n }, (_, i) => [[w / 2 - 0.75 - i * 0.95, 2.3], [w / 2 - 0.75 - i * 0.95, 0.95]]), { z: 0.2, width: 0.08 });
    this.anchor('in', [0.4, 2.3, 0.2], [0, 1, 0]); this.anchor('out', [0.4, -0.95, 0.2], [0, -1, 0]); this.anchor('label', [w / 2, 0.5, 0.4]);
    this.pending = p.value;
    this._show();
  }
  /** Put a value at the inputs. It is stored on the next latch(). */
  load(v) { this.pending = v; this.setNet('in', 0.8); }
  latch() { if (this.pending !== this.params.value) { this.params.value = this.pending; this._show(); } this.setNet('in', 0); this._tick = 1; }
  /** Follow a DigitalClock. Returns a function that disconnects it. */
  follow(clock) { return clock.onRise(() => this.latch()); }
  _show() { bitsOf(this.params.value, this.params.bits).forEach((v, i) => this.setLamp(`b${i}`, v)); }
  update(dt, t) { super.update(dt, t); this._tick = Math.max(0, (this._tick || 0) - dt * 2.5); this.setNet('clock', this._tick); }
  onParam(k, v) { if (k === 'value') { this.pending = v; this._show(); } }
}

const OPS = { ADD: (a, b) => a + b, SUB: (a, b) => a - b, AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b };

/** Arithmetic and logic unit in its classic outline. Operands enter at the top. */
export class Alu extends LogicComponent {
  static id = 'alu';
  static category = 'electronics';
  static params = {
    op: { type: 'choice', default: 'ADD', options: Object.keys(OPS), label: 'Operation', live: true },
    a: { type: 'integer', default: 2, min: 0, max: 255, label: 'A', live: true },
    b: { type: 'integer', default: 3, min: 0, max: 255, label: 'B', live: true },
  };
  static info = {
    title: 'Arithmetic and logic unit', short: 'Does the sums', accuracy: 'illustrative',
    summary: 'Takes two numbers and an instruction that says what to do with them. Addition, subtraction and comparison all happen here.',
    facts: [['Two numbers in', 'one result out'], ['Told what to do by', 'the control unit']], note: 'Drawn as its standard symbol, eight bits wide. The output wires carry the real result.',
  };
  build(p) {
    const s = new THREE.Shape();
    s.moveTo(-5, 2.2); s.lineTo(-0.9, 2.2); s.lineTo(0, 1.2); s.lineTo(0.9, 2.2); s.lineTo(5, 2.2); s.lineTo(3, -2.2); s.lineTo(-3, -2.2); s.closePath();
    const g = this.plate(s, { depth: 0.6 });
    g.add(this.label('ALU', { w: 4, h: 1.2, y: 0.55, z: 0.615, size: 0.9 }));
    Object.keys(OPS).forEach((o, i) => { const x = (i - 2) * 1.14; this.lamp(`op${o}`, x, -0.55, { w: 0.8, h: 0.2, z: 0.6, parent: g, color: '#3d7bff' }); g.add(this.label(o, { w: 1.1, h: 0.5, x, y: -1.05, z: 0.615, size: 0.36, color: '#a9b8c1' })); });
    this.part('unit', g);
    const lanes = (x, y0, y1) => bundle([[x, y0], [x, y1]], 8, 0.3);
    const word = (name, x, y0, y1) => lanes(x, y0, y1).sort((p, q) => q[0][0] - p[0][0]).forEach((l, i) => this.net(`${name}${i}`, [l], { z: 0.3, width: 0.09 }));
    word('a', -3, 4.8, 2.2); word('b', 3, 4.8, 2.2); word('out', 0, -2.2, -4.8);
    this.net('op', bundle([[-6.8, 0], [-4, 0]], 3, 0.3), { z: 0.3, kind: 'control', width: 0.08 });
    this.anchor('a', [-3, 4.8, 0.3], [0, 1, 0]); this.anchor('b', [3, 4.8, 0.3], [0, 1, 0]); this.anchor('out', [0, -4.8, 0.3], [0, -1, 0]);
    this.anchor('control', [-6.8, 0, 0.3], [-1, 0, 0]); this.anchor('label', [4, 0.6, 0.6]);
    this.onParam();
  }
  onParam() {
    for (const o of Object.keys(OPS)) this.setLamp(`op${o}`, o === this.params.op);
    this.result = OPS[this.params.op](this.params.a, this.params.b);
    for (const [n, v] of [['a', this.params.a], ['b', this.params.b], ['out', this.result]]) bitsOf(v, 8).forEach((bit, i) => this.setNet(`${n}${i}`, bit));
    this.setNet('op', 0.8);
  }
}

/** Reads an instruction and raises the right control wires, one step per clock. */
export class ControlUnit extends LogicComponent {
  static id = 'control-unit';
  static category = 'electronics';
  static params = { wires: { type: 'integer', default: 10, min: 4, max: 16, label: 'Control wires' }, step: { type: 'integer', default: 0, min: 0, max: 31, label: 'Step', live: true } };
  static info = {
    title: 'Control unit', short: 'Turns instructions into signals', accuracy: 'illustrative',
    summary: 'Looks at each instruction and switches the right parts of the processor on at the right moment. It moves no data itself.',
    facts: [['Reads', 'one instruction'], ['Sends out', 'on and off signals to every other block']], note: 'The pattern of signals is illustrative.',
  };
  build(p) {
    const w = p.wires * 0.72 + 1.2, g = this.plate([w, 4.4], { depth: 0.5 });
    g.add(this.label('Control unit', { w, h: 1.2, y: 1.45, z: 0.515, size: 0.62 }));
    this.rows = 3;
    for (let i = 0; i < p.wires; i++) for (let j = 0; j < 3; j++) this.lamp(`m${i}_${j}`, (i - (p.wires - 1) / 2) * 0.72, 0.4 - j * 0.72, { w: 0.42, h: 0.42, z: 0.5, parent: g, color: '#3d7bff' });
    this.part('unit', g);
    for (let i = 0; i < p.wires; i++) { const x = (i - (p.wires - 1) / 2) * 0.72; this.net(`w${i}`, [[[x, -2.2], [x, -4.4]]], { kind: 'control', z: 0.25, width: 0.08 }); }
    this.anchor('instruction', [0, 2.2, 0.25], [0, 1, 0]); this.anchor('out', [0, -4.4, 0.25], [0, -1, 0]); this.anchor('label', [w / 2, 1.4, 0.5]);
    this.onParam();
  }
  follow(clock) { return clock.onRise(() => this.set('step', (this.params.step + 1) % 32)); }
  onParam() {
    const r = rng(this.params.step * 97 + 5);
    for (let i = 0; i < this.params.wires; i++) { let on = 0; for (let j = 0; j < 3; j++) { const v = r() < 0.4 ? 1 : 0; this.setLamp(`m${i}_${j}`, v); on |= v; } this.setNet(`w${i}`, on ? 0.9 : 0); }
  }
}

/** Copper lanes on a piece of board. */
export class Trace extends LogicComponent {
  static id = 'trace';
  static category = 'electronics';
  static params = {
    lanes: { type: 'integer', default: 8, min: 1, max: 24, label: 'Lanes' },
    length: { type: 'number', default: 16, min: 6, max: 40, step: 0.5, label: 'Length' },
    bend: { type: 'number', default: 4, min: -8, max: 8, step: 0.5, label: 'Sideways step' },
    kind: { type: 'choice', default: 'data', options: ['data', 'control', 'power'], label: 'Carries' },
    level: { type: 'number', default: 1, min: 0, max: 1, step: 0.05, label: 'Signal', live: true },
  };
  static info = {
    title: 'Circuit traces', short: 'Flat copper wires', accuracy: 'simplified',
    summary: 'Thin copper paths printed on the board. What travels along them is a change in voltage, at about half the speed of light. The electrons themselves barely move.',
    facts: [['Speed on a board', 'about 15 cm per nanosecond'], ['Shown', 'about a billion times slower']], note: 'Lane count and spacing are chosen for legibility.',
  };
  build(p) {
    const w = p.length + 2, h = Math.abs(p.bend) + p.lanes * 0.42 + 2.4, y = p.bend / 2;
    const center = route45([-p.length / 2, -y], [p.length / 2, y], { axis: 'x', lead: 0.5 }), lines = bundle(center, p.lanes, 0.42);
    const paint = new BoardPainter(w * 2, h * 2, { ppmm: Math.min(24, 1600 / (w * 2)), mask: '#13181d', copper: '#2b363e' });
    paint.decorate({ seed: 3, bundles: 30, vias: 60, margin: 1 });
    const q = ([a, b]) => [(a + w / 2) * 2, (h / 2 - b) * 2];
    for (const l of lines) { paint.trace(l.map(q), 0.4, '#3a4851'); paint.via(...q(l[0]), 0.36); paint.via(...q(l[l.length - 1]), 0.36); }
    const face = new THREE.PlaneGeometry(w, h);
    this.part('board', [this.mesh(extrude(roundedRect(w, h, 0.3), 0.4), 'pcbEdge', [0, 0, -0.42]), this.mesh(face, this.mat('pcb', paint.finish(0.5)), [0, 0, 0])]);
    this.nets.set('lanes', this.signal('lanes', ribbons(lines, 0.2, 0.012), { kind: p.kind, spacing: p.kind === 'power' ? 5 : 2.4, idle: 0.14, gain: 3 }));
    this.anchor('from', [-p.length / 2, -y, 0], [0, 0, 1], { right: [0, 1, 0] }); this.anchor('to', [p.length / 2, y, 0], [0, 0, 1], { right: [0, 1, 0] }); this.anchor('label', [0, h / 2 - 0.4, 0]);
    this.onParam();
  }
  update(dt, t) { super.update(dt, t); this.nets.get('lanes').material.uniforms.uTime.value = t; }
  onParam() { this.setNet('lanes', this.params.level); }
}

/** Quartz crystal and the square wave it sets. */
export class ClockGenerator extends LogicComponent {
  static id = 'clock-generator';
  static category = 'electronics';
  static params = { cycles: { type: 'integer', default: 5, min: 2, max: 10, label: 'Cycles shown' }, hz: { type: 'number', default: 0.8, min: 0.1, max: 4, step: 0.1, label: 'Ticks per second (slowed)', live: true } };
  static info = {
    title: 'Clock generator', short: 'Sets the beat', accuracy: 'simplified',
    summary: 'A sliver of quartz vibrates at a steady rate when a voltage is applied. Circuits multiply that rate to billions of ticks a second, and every other part waits for the tick.',
    facts: [['At 5 GHz', 'one tick lasts 0.2 nanoseconds'], ['In that time', 'light travels about 6 cm']], note: 'The crystal can follows a common package. The wave is drawn as an ideal square.',
  };
  build(p) {
    const can = extrude(roundedRect(4.2, 1.7, 0.84), 1.5, 0.22), flange = extrude(roundedRect(4.7, 2.2, 1.08), 0.2, 0.05);
    this.part('crystal', [this.mesh(can, 'nickel', [0, 0, 0.15]), this.mesh(flange, 'nickel'), this.label('25.000', { w: 3.4, h: 1, z: 1.665, size: 0.56, color: '#4b5257' })]);
    const pts = [[2.6, -0.6]], W = 2.2;
    for (let i = 0; i < p.cycles; i++) { const x = 3.4 + i * W; pts.push([x, -0.6], [x + 0.01, 0.9], [x + W / 2, 0.9], [x + W / 2 + 0.01, -0.6]); }
    pts.push([3.4 + p.cycles * W + 0.6, -0.6]);
    this.net('wave', [pts], { kind: 'control', z: 0.3, width: 0.1, spacing: 4 });
    this.setNet('wave', 1);
    this.nets.get('wave').material.uniforms.uSpeed.value = p.hz * 4;
    this.anchor('out', [3.4 + p.cycles * W + 0.6, -0.6, 0.3], [1, 0, 0]); this.anchor('label', [0, 0.8, 1.6]);
  }
  onParam(k, v) { this.nets.get('wave').material.uniforms.uSpeed.value = v * 4; }
}
