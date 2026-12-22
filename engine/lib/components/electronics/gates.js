import * as THREE from 'three';
import { LogicComponent, bitsOf } from './Logic.js';
import { route45 } from '../../geometry/routes.js';
import { extrude } from '../../geometry/solids.js';
import { clamp } from '../../core/math.js';

/** What each gate computes. Shared by the drawing, the adder and the ALU. */
export const LOGIC = {
  AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b,
  NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XNOR: (a, b) => 1 - (a ^ b), NOT: (a) => 1 - a,
};

function gateShape(type) {
  const s = new THREE.Shape(), base = type.replace(/^N(?=AND|OR)/, '').replace('XNOR', 'XOR');
  if (type === 'NOT') { s.moveTo(-1.3, -1.15); s.lineTo(1.05, 0); s.lineTo(-1.3, 1.15); s.closePath(); return s; }
  if (base === 'AND') { s.moveTo(-1.5, -1.2); s.lineTo(0.2, -1.2); s.absarc(0.2, 0, 1.2, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-1.5, 1.2); s.closePath(); return s; }
  s.moveTo(-1.6, -1.2); s.quadraticCurveTo(0.5, -1.25, 1.45, 0); s.quadraticCurveTo(0.5, 1.25, -1.6, 1.2); s.quadraticCurveTo(-0.95, 0, -1.6, -1.2);
  return s;
}

/** One logic gate in its standard outline. Inputs on the left, output on the right. */
export class LogicGate extends LogicComponent {
  static id = 'logic-gate';
  static category = 'electronics';
  static params = {
    type: { type: 'choice', default: 'AND', options: Object.keys(LOGIC), label: 'Gate' },
    a: { type: 'boolean', default: true, label: 'Input A', live: true },
    b: { type: 'boolean', default: true, label: 'Input B', live: true },
    leads: { type: 'boolean', default: true, label: 'Leads' },
  };
  static info = {
    title: 'Logic gate', short: 'A rule made of switches', accuracy: 'illustrative',
    summary: 'A few transistors wired so that the output follows one fixed rule. AND gives a 1 only when both inputs are 1. Every calculation in a computer is built from rules this small.',
    facts: [['A NAND gate needs', '4 transistors in CMOS'], ['From NAND alone', 'every other gate can be built']],
    note: 'Drawn as its circuit symbol. The gate computes its real truth table.',
  };

  build(p) {
    const s = gateShape(p.type), inverted = /^N|XN/.test(p.type), single = p.type === 'NOT';
    const body = this.mesh(extrude(s, 0.62, 0.09, 28), 'ceramicDark');
    const rim = this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s.getPoints(28).map((q) => new THREE.Vector3(q.x, q.y, 0.6)), true, 'catmullrom', 0), 200, 0.035, 6, true),
      this.mat('light', { emissive: '#58d4ff', emissiveIntensity: 0, color: '#6f7d86', metalness: 1, roughness: 0.3, name: 'rim' }));
    rim.castShadow = false;
    this.rim = rim.material;
    this.caption = this.label(p.type, { w: 2.4, h: 1, z: 0.635, x: single ? -0.45 : -0.15, size: single ? 0.5 : 0.62 });
    const parts = [body, rim, this.caption];
    const out = single ? 1.05 : p.type.includes('AND') ? 1.4 : 1.45;
    if (inverted) parts.push(this.mesh(new THREE.TorusGeometry(0.2, 0.07, 12, 28), 'aluminium', [out + 0.24, 0, 0.3]));
    if (/X/.test(p.type)) {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.95, -1.2, 0.3), new THREE.Vector3(-1.3, 0, 0.3), new THREE.Vector3(-1.95, 1.2, 0.3));
      parts.push(this.mesh(new THREE.TubeGeometry(c, 24, 0.075, 8), 'aluminium'));
    }
    this.part('gate', parts);
    const x0 = p.leads ? -3.1 : -1.7, x1 = p.leads ? 3.1 : 1.8, y = single ? 0 : 0.6, inX = single ? -1.3 : p.type.includes('AND') ? -1.5 : -1.3, o = inverted ? out + 0.48 : out;
    this.net('a', [[[x0, y], [inX, y]]], { z: 0.3 });
    if (!single) this.net('b', [[[x0, -y], [inX, -y]]], { z: 0.3 });
    this.net('out', [[[o, 0], [x1, 0]]], { z: 0.3 });
    if (p.leads) this.pins([[x0, y, 0.3], [x1, 0, 0.3], ...(single ? [] : [[x0, -y, 0.3]])]);
    this.anchor('a', [x0, y, 0.3], [-1, 0, 0]);
    this.anchor('b', [x0, -y, 0.3], [-1, 0, 0]);
    this.anchor('out', [x1, 0, 0.3], [1, 0, 0]);
    this.anchor('label', [0, 1.2, 0.6]);
    this.evaluate();
  }

  /** Recompute the output from the inputs and light the wires to match. */
  evaluate(a = this.params.a, b = this.params.b) {
    this.params.a = !!a; this.params.b = !!b;
    const v = LOGIC[this.params.type](+!!a, +!!b);
    this.setNet('a', !!a); this.setNet('b', !!b); this.setNet('out', !!v);
    this.rim.emissiveIntensity = v ? 1.9 : 0;
    return v;
  }
  onParam() { this.evaluate(); }
}

/** Ripple-carry adder made of real gates. Least significant bit on the right, data flowing down. */
export class Adder extends LogicComponent {
  static id = 'adder';
  static category = 'electronics';
  static params = {
    bits: { type: 'integer', default: 3, min: 1, max: 4, label: 'Bits' },
    a: { type: 'integer', default: 2, min: 0, max: 15, label: 'A', live: true },
    b: { type: 'integer', default: 3, min: 0, max: 15, label: 'B', live: true },
    settle: { type: 'number', default: 1, min: 0, max: 1, step: 0.01, label: 'How far the signal has travelled', live: true },
  };
  static info = {
    title: 'Adder', short: 'Adds two numbers with gates', accuracy: 'simplified',
    summary: 'Each column adds two bits and the carry from its right-hand neighbour, exactly as in adding by hand. Five gates per column are enough.',
    facts: [['One column', '2 XOR, 2 AND and 1 OR gate'], ['The carry', 'ripples from right to left'], ['Fast processors', 'work out many carries at once']],
    note: 'The gates compute the real sum. A processor adds 64 bits at a time and uses faster carry circuits.',
  };

  build(p) {
    const cw = 8.4, n = p.bits;
    this.cells = [];
    for (let i = 0; i < n; i++) this._cell(i, ((n - 1) / 2 - i) * cw);
    this.lamp('carry', (-(n - 1) / 2) * cw - 5.6, -1.2, { z: 0.2 });
    this.net(`c${n}`, [[[(-(n - 1) / 2) * cw - 4.2, -1.2], [(-(n - 1) / 2) * cw - 5.2, -1.2]]]);
    this.anchor('sum', [0, -6.4, 0.3], [0, -1, 0]);
    this.anchor('a', [0, 6, 0.3], [0, 1, 0]);
    this.anchor('label', [((n - 1) / 2) * cw + 3.6, 3, 0.6]);
    this.evaluate();
  }

  _cell(i, x) {
    const g = new THREE.Group();
    g.position.x = x;
    const down = (type, gx, gy) => {
      const gate = this.child(new LogicGate({ type, leads: false, a: false, b: false }));
      gate.scale.setScalar(0.72); gate.rotation.z = -Math.PI / 2; gate.position.set(gx, gy, 0.12);
      gate.caption.rotation.z = Math.PI / 2; // the gate is turned, its name stays upright
      g.add(gate);
      return gate;
    };
    g.add(this.plate([7.9, 10.4], { depth: 0.12, z: -0.1, material: 'steelPainted' }));
    const cell = { x1: down('XOR', 1.2, 2.5), x2: down('XOR', 1.6, -2.2), a1: down('AND', -1.6, 1.4), a2: down('AND', -0.9, -1.0), or: down('OR', -2.4, -3.4) };
    const r = (a, b, o) => route45(a, b, o), w = { z: 0.06, parent: g, width: 0.1 };
    // gate inputs sit 0.43 either side of the centre line, above it
    this.net(`a${i}`, [r([1.63, 5.1], [1.63, 3.6]), r([1.63, 4.5], [-1.17, 2.45], { lead: 0.1 })], w);
    this.net(`b${i}`, [r([0.77, 5.1], [0.77, 3.6]), r([0.77, 4.9], [-2.03, 2.45], { lead: 0.1 })], w);
    this.net(`p${i}`, [r([1.2, 1.2], [1.17, -1.1]), r([1.2, 0.9], [-1.33, 0.05], { lead: 0 })], w);
    this.net(`c${i}`, [[[4.2, -1.2 + 1.2], [2.9, 0], [2.03, -0.87], [2.03, -1.1]], [[2.9, 0], [0.4, 0], [-0.1, 0.35], [-0.47, 0.35], [-0.47, 0.05]]], w);
    this.net(`s${i}`, [[[1.6, -3.5], [1.6, -4.9]]], w);
    this.net(`g${i}`, [r([-1.6, 0.3], [-2.83, -2.3], { lead: 0.3 })], w);
    this.net(`t${i}`, [r([-0.9, -2.0], [-1.97, -2.4], { lead: 0 })], w);
    this.net(`o${i}`, [[[-2.4, -4.6], [-2.4, -4.8], [-3.4, -4.8], [-3.75, -4.45], [-3.75, -0.35], [-4.1, 0], [-4.2, 0]]], w);
    for (const [k, lx, ly] of [['A', 1.63, 5.55], ['B', 0.77, 5.55]]) this.lamp(`${k}${i}`, lx, ly, { w: 0.56, h: 0.56, parent: g });
    this.lamp(`S${i}`, 1.6, -5.45, { w: 0.9, h: 0.7, parent: g });
    g.add(this.label(String(2 ** i), { w: 2, h: 1, x: 3, y: 4.4, z: 0.05, size: 0.6, color: '#7e8d96' }));
    this.part(`column ${i}`, g, { offset: [0, 0, 0] });
    this.cells.push(cell);
  }

  evaluate() {
    const n = this.params.bits, A = bitsOf(this.params.a, n), B = bitsOf(this.params.b, n);
    let c = 0, sum = 0, dc = 0; // dc: how many gates the carry has already passed through
    const reach = this.params.settle * (2 * n + 2), seen = (depth) => clamp(reach - depth);
    this.setNet('c0', 0);
    this.cells.forEach((q, i) => {
      const pr = q.x1.evaluate(A[i], B[i]), s = q.x2.evaluate(pr, c), g = q.a1.evaluate(A[i], B[i]), t = q.a2.evaluate(pr, c), o = q.or.evaluate(g, t);
      const late = Math.max(1, dc) + 1, out = late + 1; // gate delays before each output is final
      for (const [k, v, d] of [[`a${i}`, A[i], 0], [`b${i}`, B[i], 0], [`p${i}`, pr, 1], [`s${i}`, s, late], [`g${i}`, g, 1], [`t${i}`, t, late], [`o${i}`, o, out], [`c${i + 1}`, o, out]]) this.setNet(k, v * seen(d));
      for (const [gate, d] of [[q.x1, 1], [q.a1, 1], [q.x2, late], [q.a2, late], [q.or, out]]) gate.rim.emissiveIntensity *= seen(d);
      this.setLamp(`A${i}`, A[i]); this.setLamp(`B${i}`, B[i]); this.setLamp(`S${i}`, s * seen(late));
      sum |= s << i; c = o; dc = out;
    });
    this.setLamp('carry', c * seen(dc));
    this.sum = sum | (c << n);
    return this.sum;
  }
  onParam() { this.evaluate(); }
}

/** Selects one of several inputs. */
export class Multiplexer extends LogicComponent {
  static id = 'multiplexer';
  static category = 'electronics';
  static params = {
    inputs: { type: 'choice', default: 4, options: [2, 4, 8], label: 'Inputs' },
    select: { type: 'integer', default: 1, min: 0, max: 7, label: 'Selected input', live: true },
  };
  static info = {
    title: 'Multiplexer', short: 'Picks one input', accuracy: 'illustrative',
    summary: 'A railway junction for bits. A small number on the control wires decides which input is connected to the output.',
    facts: [['To choose from 4', '2 control wires'], ['To choose from 8', '3 control wires']], note: 'Drawn as its circuit symbol.',
  };
  build(p) {
    const n = +p.inputs, H = n * 1.1 + 1.4, s = new THREE.Shape();
    s.moveTo(-1.5, -H / 2); s.lineTo(1.5, -H / 2 + 1.1); s.lineTo(1.5, H / 2 - 1.1); s.lineTo(-1.5, H / 2); s.closePath();
    this.part('body', this.plate(s, { depth: 0.5 }));
    const y = (i) => ((n - 1) / 2 - i) * 1.1;
    for (let i = 0; i < n; i++) {
      this.net(`in${i}`, [[[-3.6, y(i)], [-1.5, y(i)]]], { z: 0.25 });
      this.net(`path${i}`, [[[-1.45, y(i)], [-0.9, y(i)], [0.7, 0], [1.45, 0]]], { z: 0.53 });
      this.add(this.label(String(i), { w: 0.8, h: 0.8, x: -4.1, y: y(i), z: 0.25, size: 0.5, color: '#93a5af' }));
    }
    this.net('out', [[[1.5, 0], [3.8, 0]]], { z: 0.25 });
    const k = Math.log2(n);
    for (let i = 0; i < k; i++) this.net(`sel${i}`, [[[(i - (k - 1) / 2) * 0.7, -H / 2 - 1.6], [(i - (k - 1) / 2) * 0.7, -H / 2 + 0.5]]], { kind: 'control', z: 0.25 });
    this.anchor('out', [3.8, 0, 0.25], [1, 0, 0]);
    this.anchor('label', [0, H / 2 - 0.5, 0.5]);
    this.onParam();
  }
  onParam() {
    const n = +this.params.inputs, sel = this.params.select % n;
    for (let i = 0; i < n; i++) { this.setNet(`in${i}`, i === sel ? 1 : 0.22); this.setNet(`path${i}`, i === sel); }
    this.setNet('out', 1);
    bitsOf(sel, Math.log2(n)).forEach((v, i) => this.setNet(`sel${i}`, v));
  }
}
