import * as THREE from 'three';
import { LogicComponent, bitsOf } from '../electronics/Logic.js';
import { bundle, route45 } from '../../geometry/routes.js';
import { chamferBox, extrude, roundedRect } from '../../geometry/solids.js';
import { SIGNAL, TRACKED } from '../../materials/palette.js';
import { ease, clamp, rng } from '../../core/math.js';

/**
 * A path for information. `parallel` is a set of wires that move together, as
 * inside a chip or to memory. `packet` is a serial link such as PCI Express: a few
 * lanes in each direction carrying addressed packets, with no address wires.
 */
export class Bus extends LogicComponent {
  static id = 'bus';
  static category = 'architecture';
  static params = {
    kind: { type: 'choice', default: 'data', options: ['data', 'address', 'control'], label: 'Carries' },
    form: { type: 'choice', default: 'parallel', options: ['parallel', 'packet'], label: 'Form' },
    lanes: { type: 'integer', default: 8, min: 1, max: 32, label: 'Lanes' },
    length: { type: 'number', default: 18, min: 6, max: 60, step: 1, label: 'Length' },
    value: { type: 'integer', default: 181, min: 0, max: 65535, label: 'Value on the wires', live: true },
    speed: { type: 'number', default: 6, min: 1, max: 30, step: 0.5, label: 'Speed', live: true },
  };
  static info = {
    title: 'Bus', short: 'Carries values between parts', accuracy: 'simplified',
    summary: 'A shared path between parts. A data bus carries the values and an address bus says where they belong. Newer links send both together in small packets.',
    facts: [['Memory uses', 'many wires side by side'], ['Graphics cards and drives use', 'a few very fast lanes'], ['One PCI Express lane is', 'two pairs of wires, one each way']], note: 'Lane counts are reduced for legibility.',
  };
  build(p) {
    const kind = p.kind === 'data' ? 'data' : 'control'; // an address says where, so it has the colour of control
    const L = p.length, n = p.lanes, packet = p.form === 'packet', pitch = packet ? 0.9 : 0.5, w = n * pitch + (packet ? 1.4 : 0.6);
    const base = this.mesh(chamferBox(L, w + 0.4, 0.22, 0.06), 'steelPainted', [0, 0, -0.12]);
    const y = (i) => (i - (n - 1) / 2) * pitch + (packet ? (i < n / 2 ? -0.35 : 0.35) : 0);
    this.part('rails', packet ? [base, this.instances(chamferBox(L, 0.5, 0.14, 0.05), this.mat('copper', { color: '#7a5a45', roughness: 0.55 }), Array.from({ length: n }, (_, i) => [0, y(i), 0.06]))] : base);
    for (let i = 0; i < n; i++) {
      const back = packet && i >= n / 2, line = [[-L / 2, y(i)], [L / 2, y(i)]];
      this.net(`l${i}`, [back ? line.slice().reverse() : line], { kind, z: packet ? 0.14 : 0.03, width: 0.2, spacing: packet ? 3 : 2.2 });
    }
    if (packet) {
      const r = rng(6);
      this.packets = Array.from({ length: Math.max(2, Math.round(n * L / 14)) }, (_, k) => ({ lane: k % n, u: r() }));
      const cap = chamferBox(1.7, 0.42, 0.34, 0.12);
      this.capsules = this.instances(cap, this.mat('light', { emissive: SIGNAL[kind], emissiveIntensity: 1.1, color: '#123' }), this.packets.map(() => [0, 0, 0]));
      this.capsules.castShadow = false; this.capsules.frustumCulled = false;
      const head = this.instances(chamferBox(0.4, 0.46, 0.38, 0.1), this.mat('light', { emissive: SIGNAL.control, emissiveIntensity: 1.6, name: 'head' }), this.packets.map(() => [0, 0, 0]));
      head.castShadow = false; head.frustumCulled = false;
      this.add(this.capsules, head);
      const o = new THREE.Object3D();
      this.tick((dt) => {
        this.packets.forEach((q, i) => {
          q.u = (q.u + (dt * this.params.speed) / L) % 1;
          const dir = q.lane >= n / 2 ? -1 : 1, x = dir * (q.u - 0.5) * (L - 1.8), fade = clamp(Math.min(q.u, 1 - q.u) * 12);
          o.position.set(x, y(q.lane), 0.38); o.scale.setScalar(fade + 1e-3); o.updateMatrix(); this.capsules.setMatrixAt(i, o.matrix);
          o.position.x += dir * 0.86; o.updateMatrix(); head.setMatrixAt(i, o.matrix);
        });
        this.capsules.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
      });
    }
    this.anchor('from', [-L / 2, 0, 0.14], [-1, 0, 0], { right: [0, 1, 0] }); this.anchor('to', [L / 2, 0, 0.14], [1, 0, 0], { right: [0, 1, 0] });
    this.anchor('label', [0, w / 2, 0.1]);
    this.onParam();
  }
  onParam() {
    const { lanes: n, value, form, speed } = this.params;
    for (let i = 0; i < n; i++) {
      this.setNet(`l${i}`, form === 'packet' ? 0.25 : bitsOf(value, n)[i] ? 1 : 0);
      this.nets.get(`l${i}`).material.uniforms.uSpeed.value = speed;
    }
  }
}

/** The levels of memory as steps: small and near at the top, large and far at the bottom. */
export class MemoryHierarchy extends LogicComponent {
  static id = 'memory-hierarchy';
  static category = 'architecture';
  static params = { found: { type: 'choice', default: 'RAM', options: ['Registers', 'L1 cache', 'L2 cache', 'L3 cache', 'RAM', 'SSD'], label: 'Data is found in', live: true } };
  static TIERS = [['Registers', 'one tick'], ['L1 cache', 'about 1 ns'], ['L2 cache', 'about 4 ns'], ['L3 cache', 'about 11 ns'], ['RAM', 'about 130 ns'], ['SSD', 'tens of microseconds']];
  static info = {
    title: 'Memory hierarchy', short: 'Near and small, far and large', accuracy: 'simplified',
    summary: 'Fast memory is small and expensive, so a computer keeps a few copies close and the rest farther away. The processor asks the nearest level first and moves down until it finds what it needs.',
    facts: [['L1, L2 and L3 answer in', '4, 17 and 51 clock ticks'], ['RAM answers in', 'about 130 ns, or 600 ticks'], ['Measured on', 'one recent laptop processor']], note: 'Delays are rounded from published measurements of one processor. Widths are not to scale.',
  };
  build() {
    const T = MemoryHierarchy.TIERS;
    this.y = (i) => 6.4 - i * 2.5;
    T.forEach(([name, time], i) => {
      const w = 5.4 + i * 2.7, g = this.plate([w, 1.75], { y: this.y(i), depth: 0.7 + i * 0.1 });
      g.add(this.label(name, { w: Math.min(w, 8), h: 1.7, z: 0.715 + i * 0.1, sub: time, size: 0.66 }));
      const edge = this.mesh(chamferBox(w - 0.5, 0.07, 0.07, 0.02), this.mat('light', { emissive: SIGNAL.data, emissiveIntensity: 0, name: `edge${i}` }), [0, -0.72, 0.72 + i * 0.1]);
      edge.castShadow = false; g.add(edge); this.lamps.set(`t${i}`, edge.material);
      this.part(name, g, { offset: [0, 0, (T.length - i) * 0.8] });
      this.anchor(name, [w / 2, this.y(i), 0.8], [1, 0, 0]);
    });
    this.token = this.mesh(new THREE.SphereGeometry(0.3, 24, 16), this.mat('light', { emissive: TRACKED, emissiveIntensity: 2 }));
    this.token.castShadow = false;
    this.add(this.token);
    this.phase = 0;
    this.tick((dt) => this._run(dt));
    this.anchor('label', [2.4, 7, 0.8]);
  }
  _run(dt) {
    const hit = MemoryHierarchy.TIERS.findIndex(([n]) => n === this.params.found);
    this.phase = (this.phase + dt / (2.2 + hit * 0.9)) % 1;
    const down = clamp(this.phase / 0.5), up = clamp((this.phase - 0.58) / 0.3), pos = ease.linear(down) * hit * (1 - ease.inOut(up));
    this.token.position.set(-2.15, this.y(pos), 1.75);
    this.token.scale.setScalar(up > 0 ? 1.25 : 0.8);
    MemoryHierarchy.TIERS.forEach((_, i) => this.setLamp(`t${i}`, clamp(1 - Math.abs(pos - i) * 1.6) * (i === hit && up > 0 ? 1.4 : 0.8)));
  }
  onParam() { this.phase = 0; }
}

/** A set-associative cache. lookup() lights the set, then the matching line. */
export class Cache extends LogicComponent {
  static id = 'cache';
  static category = 'architecture';
  static params = {
    sets: { type: 'integer', default: 8, min: 2, max: 16, label: 'Sets' }, ways: { type: 'integer', default: 4, min: 1, max: 8, label: 'Ways' },
    address: { type: 'integer', default: 29, min: 0, max: 255, label: 'Address looked up', live: true },
    name: { type: 'data', default: 'L1 cache' },
  };
  static info = {
    title: 'Cache', short: 'Copies kept close', accuracy: 'simplified',
    summary: 'Keeps copies of recently used memory. Part of the address picks one row, and the rest is compared with every tag in that row at once. A match is a hit.',
    facts: [['Data moves in lines of', '64 bytes'], ['A miss means', 'asking the next, slower level']], note: 'Real caches have many more rows. The lookup rule shown is the real one.',
  };
  build(p) {
    const cw = 2.3, rh = 0.62, W = p.ways * cw + 1.4, H = p.sets * rh + 1.8, g = this.plate([W, H], { depth: 0.4 });
    g.add(this.label(p.name, { w: W, h: 0.9, y: H / 2 - 0.62, z: 0.415, size: 0.55 }));
    const r = rng(8);
    this.tags = [];
    for (let s = 0; s < p.sets; s++) {
      const y = H / 2 - 1.5 - s * rh;
      this.lamp(`set${s}`, -W / 2 + 0.5, y, { w: 0.22, h: 0.36, z: 0.4, parent: g, color: SIGNAL.control });
      this.tags.push(Array.from({ length: p.ways }, (_, w) => { this.lamp(`l${s}_${w}`, -W / 2 + 1.05 + (w + 0.5) * cw, y, { w: cw - 0.36, h: 0.36, z: 0.4, parent: g }); return r.int(0, Math.floor(255 / p.sets)); }));
    }
    this.part('array', g);
    this.net('address', [[[-W / 2 - 2.4, 0], [-W / 2, 0]]], { kind: 'control', z: 0.2 }); this.net('data', bundle([[W / 2, 0], [W / 2 + 2.4, 0]], 4, 0.3), { z: 0.2 });
    this.anchor('address', [-W / 2 - 2.4, 0, 0.2], [-1, 0, 0]); this.anchor('data', [W / 2 + 2.4, 0, 0.2], [1, 0, 0]); this.anchor('label', [W / 2 - 0.4, H / 2 - 0.5, 0.4]);
    // the default address is present, so the first lookup is a hit
    this.tags[p.address % p.sets][p.ways > 2 ? 2 : 0] = Math.floor(p.address / p.sets);
    this.lookup(p.address);
  }
  lookup(address) {
    const { sets, ways } = this.params, set = address % sets, tag = Math.floor(address / sets), way = this.tags[set].indexOf(tag);
    for (let s = 0; s < sets; s++) { this.setLamp(`set${s}`, s === set); for (let w = 0; w < ways; w++) this.setLamp(`l${s}_${w}`, s === set ? (w === way ? 1.2 : 0.16) : 0.015); }
    this.setNet('address', 1); this.setNet('data', way >= 0 ? 1 : 0);
    return { set, way, hit: way >= 0 };
  }
  /** Bring a line in after a miss, replacing one way. */
  fill(address, way = 0) { const { sets } = this.params; this.tags[address % sets][way] = Math.floor(address / sets); return this.lookup(address); }
  onParam(k, v) { this.lookup(v); }
}

/** Instructions move one stage per clock, so several are in progress at once. */
export class Pipeline extends LogicComponent {
  static id = 'pipeline';
  static category = 'architecture';
  static params = {
    stages: { type: 'data', default: ['Fetch', 'Decode', 'Execute', 'Memory', 'Write back'] },
    program: { type: 'data', default: ['LOAD', 'LOAD', 'ADD', 'STORE', 'JUMP'] },
    hz: { type: 'number', default: 0.7, min: 0.1, max: 3, step: 0.1, label: 'Steps per second (slowed)', live: true },
  };
  static info = {
    title: 'Instruction pipeline', short: 'Several instructions at once', accuracy: 'simplified',
    summary: 'Each instruction passes through the same steps, like cars on an assembly line. A new one starts before the last has finished, so one is completed at almost every tick.',
    facts: [['Classic teaching design', 'five stages'], ['Current desktop processors', 'many more, and several lines side by side']], note: 'The classic five-stage design, simpler than any current desktop processor.',
  };
  build(p) {
    const n = p.stages.length, w = 4.6;
    this.x = (i) => (i - (n - 1) / 2) * w;
    p.stages.forEach((s, i) => {
      const g = this.plate([w - 0.7, 4.4], { x: this.x(i), depth: 0.35 });
      g.add(this.label(s, { w: w - 0.7, h: 1, y: -1.55, z: 0.365, size: 0.56 }));
      this.lamp(`s${i}`, 0, -0.85, { w: w - 1.6, h: 0.08, z: 0.33, parent: g, color: SIGNAL.control });
      this.part(s, g);
      if (i < n - 1) this.net(`n${i}`, bundle([[this.x(i) + w / 2 - 0.35, 0.6], [this.x(i + 1) - w / 2 + 0.35, 0.6]], 4, 0.3), { z: 0.2, width: 0.09 });
    });
    this.tokens = Array.from({ length: n + 1 }, (_, k) => {
      const g = new THREE.Group(), name = p.program[k % p.program.length];
      g.add(this.mesh(extrude(roundedRect(2.9, 1.2, 0.3), 0.5, 0.1), 'glassTinted'), this.label(name, { w: 2.9, h: 1.2, z: 0.515, size: 0.58, weight: 500 }));
      const glow = this.mesh(chamferBox(2.5, 0.8, 0.1, 0.04), this.mat('light', { emissive: SIGNAL.data, emissiveIntensity: 0.22, name: 'token' }), [0, 0, 0.12]);
      glow.castShadow = false; g.add(glow);
      this.add(g);
      return g;
    });
    this.phase = 0; this.count = 0;
    this.tick((dt) => (this.clock ? this.step(this.clock.cycle + this.clock.phase - this.count - this.phase) : this.step(dt * this.params.hz)));
    this.anchor('in', [this.x(0) - w / 2, 0.6, 0.3], [-1, 0, 0]); this.anchor('out', [this.x(n - 1) + w / 2, 0.6, 0.3], [1, 0, 0]); this.anchor('label', [this.x(n - 1), 2, 0.5]);
    this.step(0);
  }
  /** Keep in step with a DigitalClock instead of running at `hz`. */
  follow(clock) { this.clock = clock; this.count = clock.cycle; this.phase = clock.phase; }
  step(d) {
    this.phase += d;
    while (this.phase >= 1) { this.phase -= 1; this.count++; }
    const n = this.params.stages.length, move = ease.inOut(clamp((this.phase - 0.55) / 0.45));
    this.tokens.forEach((g, k) => {
      const slot = (((this.count - k) % (n + 1)) + n + 1) % (n + 1), at = slot - 1 + move, edge = clamp(Math.min(at + 1, n - at));
      g.position.set(this.x(at), 0.6, 0.62 + Math.sin(move * Math.PI) * 0.4); g.scale.setScalar(edge < 1 ? Math.max(0.001, ease.out(edge)) : 1);
    });
    for (let i = 0; i < n; i++) { this.setLamp(`s${i}`, 1 - move); this.setNet(`n${i}`, Math.sin(move * Math.PI)); }
  }
  onParam() {}
}

/** One processor core as a floorplan of cooperating blocks. */
export class CpuCore extends LogicComponent {
  static id = 'cpu-core';
  static category = 'architecture';
  static params = { active: { type: 'choice', default: 'Everything', options: ['Everything', 'Fetch', 'Decode', 'Execute', 'Load', 'Store'], label: 'Show the path of', live: true } };
  static BLOCKS = [
    ['L1 instructions', -6.4, 4.6, 6, 2.4], ['Fetch', -6.4, 1.4, 6, 2], ['Decode', -6.4, -1.6, 6, 2], ['Control', -6.4, -4.6, 6, 2],
    ['Registers', 0.6, 4.6, 5.6, 2.4], ['ALU', 0.6, 0.9, 5.6, 3], ['Load and store', 0.6, -2.9, 5.6, 2.2], ['L1 data', 7.1, -2.9, 5, 2.2], ['L2 cache', 7.1, 2.3, 5, 7],
  ];
  static WIRES = {
    code: [[-6.4, 3.4], [-6.4, 2.4]], ops: [[-6.4, 0.4], [-6.4, -0.6]], ctl: [[-6.4, -2.6], [-6.4, -3.6]],
    steer: [[-3.4, -4.6], [-2.7, -4.6], [-2.7, 0.9], [-2.2, 0.9]], read: [[0.6, 3.4], [0.6, 2.4]], wb: [[3.4, 0.9], [4, 1.5], [4, 4], [3.4, 4.6]],
    addr: [[0.6, -0.6], [0.6, -1.8]], load: [[4.6, -2.9], [3.4, -2.9]], fill: [[7.1, -1.2], [7.1, -1.8]], big: [[4.6, 5.2], [4.1, 5.7], [4.1, 6.3], [-3, 6.3], [-3.4, 5.9], [-3.4, 5]],
  };
  static PATHS = { Fetch: ['big', 'code'], Decode: ['ops', 'ctl'], Execute: ['steer', 'read', 'wb'], Load: ['steer', 'addr', 'fill', 'load', 'wb'], Store: ['steer', 'read', 'addr', 'load'] };
  static info = {
    title: 'Processor core', short: 'Follows the instructions', accuracy: 'illustrative',
    summary: 'A complete processor in miniature. It fetches an instruction, works out what it means, carries it out and stores the result. A desktop chip holds several such cores.',
    facts: [['Works on', 'numbers held in its registers'], ['Keeps nearby', 'two small caches: code and data']], note: 'Block sizes and positions are arranged for explanation, not taken from a real chip.',
  };
  build() {
    this.part('tile', this.plate([21, 14.4], { depth: 0.3, z: -0.32, material: 'steelPainted' }));
    CpuCore.BLOCKS.forEach(([name, x, y, w, h], i) => this.part(name, this.plate([w, h], { x, y, depth: 0.5, label: name, size: 0.66 }), { offset: [0, 0, 1.2 + (i % 3) * 1.1] }));
    for (const [k, pts] of Object.entries(CpuCore.WIRES)) this.net(k, bundle(pts, k === 'steer' ? 2 : 4, 0.26), { z: 0.04, width: 0.1, kind: k === 'steer' || k === 'ctl' ? 'control' : 'data' });
    this.anchor('memory', [9.6, 2.3, 0.3], [1, 0, 0]); this.anchor('label', [8, 5, 0.5]);
    this.onParam();
  }
  onParam() { const on = CpuCore.PATHS[this.params.active]; for (const k of Object.keys(CpuCore.WIRES)) this.setNet(k, !on || on.includes(k) ? 1 : 0); }
}

/** Hub between the processor and everything plugged in. */
export class IoController extends LogicComponent {
  static id = 'io-controller';
  static category = 'architecture';
  static params = { devices: { type: 'data', default: ['Drive', 'Network', 'USB', 'Sound'] }, active: { type: 'integer', default: 0, min: 0, max: 7, label: 'Active device', live: true } };
  static info = {
    title: 'Input and output controller', short: 'Directs traffic to devices', accuracy: 'illustrative',
    summary: 'Speaks each device’s own language and passes the results to the processor and memory, so the processor does not have to wait beside every key press and disk read.',
    facts: [['Sits in', 'the chipset, the processor or the device'], ['Can write to memory', 'without the processor copying each byte']], note: 'A diagram of the job, not of one chip.',
  };
  build(p) {
    const n = p.devices.length, H = Math.max(4, n * 1.7);
    this.part('hub', this.plate([4.6, H], { depth: 0.6, label: 'I/O', sub: 'controller', size: 0.9 }));
    p.devices.forEach((d, i) => {
      const y = ((n - 1) / 2 - i) * 1.9;
      this.part(d, this.plate([3.4, 1.4], { x: 8, y, depth: 0.45, label: d, size: 0.55 }), { offset: [2, 0, 0] });
      this.net(`d${i}`, bundle(route45([2.3, y * 0.55], [6.3, y], { axis: 'x' }), 3, 0.2), { z: 0.15, width: 0.08 });
    });
    this.net('host', bundle([[-6, 0], [-2.3, 0]], 6, 0.3), { z: 0.15, width: 0.1 });
    this.anchor('host', [-6, 0, 0.15], [-1, 0, 0]); this.anchor('label', [1.8, H / 2 - 0.4, 0.6]);
    this.onParam();
  }
  onParam() { const n = this.params.devices.length; for (let i = 0; i < n; i++) this.setNet(`d${i}`, i === this.params.active % n ? 1 : 0); this.setNet('host', 1); }
}

/**
 * The value a film follows. It has the same colour and proportions in every form,
 * so a viewer recognises the 5 as bits, as a voltage, as charge and as pixels.
 */
export class TrackedValue extends LogicComponent {
  static id = 'tracked-value';
  static category = 'architecture';
  static params = {
    value: { type: 'integer', default: 5, min: 0, max: 9, label: 'Value' }, form: { type: 'choice', default: 'bits', options: ['bits', 'voltage', 'charge', 'pixels'], label: 'Form' },
    bits: { type: 'integer', default: 3, min: 3, max: 8, label: 'Bits' },
  };
  static info = {
    title: 'Tracked value', short: 'The number we follow', accuracy: 'illustrative',
    summary: 'The number the film follows, in whatever form it takes at that moment. It keeps one colour, used for nothing else.',
    facts: [['2, 3 and 5 in binary', '010, 011 and 101']], note: 'A glowing number is a picture. In the machine it is only voltage or charge.',
  };
  build(p) {
    const lit = this.mat('light', { emissive: TRACKED, emissiveIntensity: 1.2, color: '#2a2514' }), off = this.mat('light', { emissive: TRACKED, emissiveIntensity: 0.02, color: '#1b1a16', name: 'off' });
    const bits = bitsOf(p.value, p.form === 'pixels' ? 4 : Math.max(p.bits, p.value > 7 ? 4 : 3)).reverse(), n = bits.length, add = (g, m, pos) => { const q = this.mesh(g, m, pos); q.castShadow = false; return q; }, objs = [];
    const x = (i) => (i - (n - 1) / 2) * 1.5;
    if (p.form === 'bits') bits.forEach((b, i) => objs.push(add(chamferBox(1.1, 1.6, 0.42, 0.07), b ? lit : off, [x(i), 0, 0.3])));
    if (p.form === 'charge') {
      const r = rng(p.value + 1), dots = [];
      bits.forEach((b, i) => { objs.push(add(new THREE.CylinderGeometry(0.62, 0.62, 1.8, 32, 1, true), this.mat('glassTinted', { side: THREE.DoubleSide }), [x(i), 0, 0.3])); for (let k = 0; k < (b ? 26 : 2); k++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.46; dots.push([x(i) + Math.cos(a) * q, r.range(-0.78, b ? 0.6 : -0.4), 0.3 + Math.sin(a) * q]); } });
      const m = this.instances(new THREE.SphereGeometry(0.085, 12, 8), lit, dots); m.castShadow = false; objs.push(m);
    }
    if (p.form === 'voltage') {
      const pts = [[x(0) - 1.2, -0.7, 0.3]];
      bits.forEach((b, i) => { const v = b ? 0.75 : -0.7; pts.push([x(i) - 0.74, v, 0.3], [x(i) + 0.74, v, 0.3]); });
      pts.push([x(n - 1) + 1.2, -0.7, 0.3]);
      const line = pts.slice(1).map((q, i) => { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...q); return a.distanceTo(b) > 1e-3 ? new THREE.LineCurve3(a, b) : null; }).filter(Boolean);
      for (const c of line) objs.push(add(new THREE.TubeGeometry(c, 1, 0.075, 10), lit));
      const joints = this.instances(new THREE.SphereGeometry(0.075, 12, 8), lit, pts); joints.castShadow = false; objs.push(joints);
    }
    if (p.form === 'pixels') {
      const F = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'][p.value];
      const on = [], no = [];
      for (let r = -1; r < 6; r++) for (let c = -1; c < 4; c++) (r >= 0 && r < 5 && c >= 0 && c < 3 && F[r * 3 + c] === '1' ? on : no).push([(c - 1) * 0.62, (2 - r) * 0.62, 0.2]);
      const A = this.instances(chamferBox(0.52, 0.52, 0.18, 0.05), lit, on), B = this.instances(chamferBox(0.52, 0.52, 0.18, 0.05), off, no); A.castShadow = B.castShadow = false; objs.push(A, B);
    }
    this.part('value', objs);
    this.anchor('label', [n * 0.7, 0.9, 0.4]);
  }
}
