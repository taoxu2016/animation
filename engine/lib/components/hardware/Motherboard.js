import * as THREE from 'three';
import { Component } from '../../core/Component.js';
import { mm, rng } from '../../core/math.js';
import { extrude, roundedRect, circlePath, planarUv, chamferBox, plate, merge, at } from '../../geometry/solids.js';
import { route45, bundle, ribbons } from '../../geometry/routes.js';
import { BoardPainter } from '../../materials/board.js';
import { printed, text } from '../../materials/textures.js';
import { powerHeader, powerPins } from './connectors.js';

/**
 * Layout of an ATX board in millimetres from the top-left corner, y down, as seen
 * with the rear ports on the left. Everything else reads from this one table: the
 * painted copper, the glowing signals, the sockets and the mounts.
 */
export function atxLayout() {
  const L = {
    w: 244, h: 305,
    cpu: [104, 78], dimm: [152, 161.5, 171, 180.5].map((x) => [x, 80]),
    x16: [[93, 172], [93, 233], [93, 273]], x1: [[70, 192.5]],
    m2: [[48, 143], [48, 253]], m2Length: 80,
    chipset: [190, 224], atx24: [237, 96], eps: [58, 9], battery: [214, 186],
    holes: [[6.4, 10.2], [6.4, 165], [6.4, 293], [163, 10.2], [163, 165], [163, 293], [238, 10.2], [238, 165], [238, 293]],
  };
  const lanes = (n, from, to, opts) => Array.from({ length: n }, (_, i) => {
    const k = n > 1 ? i / (n - 1) : 0.5;
    return route45([from[0] + (from[2] - from[0]) * k, from[1] + (from[3] - from[1]) * k], [to[0] + (to[2] - to[0]) * k, to[1] + (to[3] - to[1]) * k], opts);
  });
  const [cx, cy] = L.cpu;
  L.routes = {
    memory: lanes(30, [cx + 24, cy - 27, cx + 24, cy + 27], [182, 34, 182, 126], { axis: 'x', lead: 0.3 }),
    graphics: lanes(16, [cx - 9, cy + 30, cx + 16, cy + 30], [60, 168, 128, 168], { axis: 'y', lead: 0.55 }),
    storage: lanes(4, [cx - 19, cy + 30, cx - 15, cy + 30], [47, 140, 47, 146], { axis: 'y', lead: 0.8 }).map((p, i) => [[cx - 19 + i * 1.3, cy + 30], [cx - 19 + i * 1.3, 122 + i * 1.3], [62 + i * 0.5, 122 + i * 1.3 + (cx - 19 - 62 + i * 0.8)], [47, 122 + i * 1.3 + (cx - 19 - 62 + i * 0.8)]]),
    chipset: bundle([[cx + 20, cy + 30], [cx + 20, 124], [cx + 30, 134], [cx + 30, 176], [cx + 62, 208], [cx + 70, 208]], 8, 1.1),
    io: [...bundle([[172, 236], [150, 236], [134, 252], [134, 262], [128, 268], [40, 268], [30, 258], [30, 170]], 6, 1.1), ...bundle([[208, 236], [226, 236], [234, 236]], 5, 2.2)],
    power: [
      ...bundle([[58, 16], [58, 22], [54, 26], [54, 112]], 3, 3),
      ...Array.from({ length: 8 }, (_, i) => [[62, 32 + i * 10.6], [cx - 25, 32 + i * 10.6 + (cy - 72 + 2) * 0.1]]),
      ...Array.from({ length: 5 }, (_, i) => [[cx - 20 + i * 11, 34], [cx - 20 + i * 11, cy - 33]]),
      ...bundle([[233, 76], [214, 76], [204, 66], [204, 24], [196, 16], [150, 16]], 3, 3),
    ],
  };
  return L;
}

const LAYOUTS = { ATX: atxLayout };

/** Desktop main board. Front face at z = 0 and centred, parts standing towards +Z. */
export class Motherboard extends Component {
  static id = 'motherboard';
  static category = 'hardware';
  static params = {
    format: { type: 'choice', default: 'ATX', options: Object.keys(LAYOUTS), label: 'Format' },
    mask: { type: 'color', default: '#13181d', label: 'Board colour' },
    covers: { type: 'boolean', default: true, label: 'Heat sinks and covers' },
    seed: { type: 'integer', default: 12, min: 1, max: 99, label: 'Detail variation' },
  };
  static info = {
    title: 'Motherboard', short: 'Connects everything', accuracy: 'documented',
    summary: 'The circuit board everything plugs into. Its copper traces, stacked in several hidden layers, carry both power and data between the parts.',
    facts: [['Format', 'ATX, 305 × 244 mm'], ['Signals travel', 'about 15 cm each nanosecond'], ['Expansion slots', '20.3 mm apart']],
    note: 'Outline, slot spacing and connector sizes follow published formats. The drawn traces are simplified: real ones run in several layers.',
  };

  build(p) {
    const L = (this.layout = LAYOUTS[p.format]()), T = 1.6;
    /** board millimetres to component space */
    const P = (this.at_ = (x, y, z = 0) => [mm(x - L.w / 2), mm(L.h / 2 - y), mm(z)]);
    const r = rng(p.seed);
    this._pcb(p, L, T, P);
    this._socket(L, P);
    this._slots(L, P);
    this._ports(L, P);
    this._power(L, P, r);
    this._headers(L, P, r);
    if (p.covers) this._covers(L, P);
    this._signals(L, P);
  }

  _pcb(p, L, T, P) {
    const paint = new BoardPainter(L.w, L.h, { ppmm: 8, mask: p.mask, copper: '#222b32' });
    const [cx, cy] = L.cpu;
    paint.decorate({
      seed: p.seed, bundles: 210, vias: 900, margin: 5,
      avoid: [[cx - 34, cy - 44, 68, 90], [cx + 24, 20, 66, 116], [58, cy + 28, 76, 66], [148, 206, 84, 40], [0, 0, 36, 168]],
    });
    paint.pour(38, 14, 30, 100, 3).pour(206, 60, 30, 70, 3);
    for (const [k, w] of [['memory', 0.42], ['graphics', 0.42], ['storage', 0.42], ['chipset', 0.42], ['io', 0.4], ['power', 1.7]]) for (const line of L.routes[k]) {
      paint.trace(line, w, k === 'power' ? '#2b3238' : '#34414a');
      if (k !== 'power') { paint.via(...line[0], 0.42); paint.via(...line[line.length - 1], 0.42); }
    }
    for (const [x, y] of L.holes) { paint.dot(x, y, 4.2, 'tin'); }
    paint.silkRect(cx - 33, cy - 42, 66, 84);
    paint.silk('CPU', cx - 32, cy + 45, 2.6).silk('PCIEX16_1', 142, 172, 2.4).silk('PCIEX16_2', 142, 233, 2.4).silk('PCIEX4_3', 142, 273, 2.4);
    ['A1', 'A2', 'B1', 'B2'].forEach((s, i) => paint.silk(`DIMM_${s}`, L.dimm[i][0] - 2.8, 157, 1.9));
    paint.silk('M.2_1', 132, 143, 2.2).silk('M.2_2', 132, 253, 2.2).silk('ATX_PWR', 224, 127, 2.2).silk('CPU_PWR', 72, 6, 2.2);
    paint.silk('ORIGINS IN CONTEXT', 172, 278, 4, { weight: 400, color: '#8b98a1', spacing: 0.3 }).silk('Reference board, ATX', 172, 283.6, 2.6);
    const s = roundedRect(mm(L.w), mm(L.h), mm(2));
    for (const [x, y] of L.holes) s.holes.push(circlePath(mm(2), ...P(x, y)));
    const g = planarUv(extrude(s, mm(T)), mm(L.w), mm(L.h));
    const board = this.mesh(g, [this.mat('pcb', paint.finish(0.8)), this.mat('pcbEdge')], [0, 0, -mm(T)]);
    this.board = this.part('board', board);
  }

  _socket(L, P) {
    const [cx, cy] = L.cpu, c = P(cx, cy);
    const frame = roundedRect(mm(56), mm(72), mm(3));
    frame.holes.push(roundedRect(mm(39), mm(46.5), mm(1), true));
    const bed = extrude(roundedRect(mm(47), mm(56), mm(1.5)), mm(2.2), mm(0.2));
    const pins = printed(37.5, 45, 16, (g) => {
      g.fillStyle = '#0b0d0f'; g.fillRect(0, 0, 37.5, 45);
      for (let y = 1.2; y < 44; y += 0.8) for (let x = 1.2; x < 36.6; x += 0.8) {
        if (x > 13 && x < 24.5 && y > 15 && y < 30) continue;
        g.fillStyle = '#d8ad5a'; g.beginPath(); g.arc(x, y, 0.21, 0, 7); g.fill();
      }
    });
    const field = this.mesh(new THREE.PlaneGeometry(mm(37.5), mm(45)), this.mat('printed', { map: pins, metalness: 0.55, roughness: 0.36 }), [0, 0, mm(2.25)]);
    const lever = this.mesh(chamferBox(mm(2), mm(74), mm(2), mm(0.6)), 'steel', [mm(31), 0, mm(4)]);
    const g = new THREE.Group();
    g.position.set(...c);
    g.add(this.mesh(bed, 'plastic'), field, this.mesh(extrude(frame, mm(1.6), mm(0.3)), 'steel', [0, 0, mm(3)]), lever);
    this.part('processor socket', g);
    this.anchor('cpu', P(cx, cy, 2.3));
    this.anchor('cooler', P(cx, cy, 8.0));
    for (const [n, dx, dy, right] of [['memory', 20, 0, [0, 1, 0]], ['graphics', 0, 24, [1, 0, 0]], ['storage', -13, 24, [1, 0, 0]], ['chipset', 13, 24, [1, 0, 0]], ['power', -20, 0, [0, 1, 0]]]) {
      this.anchor(`cpu.${n}`, P(cx + dx, cy + dy, 2.4), [0, 0, 1], { right });
    }
  }

  _slots(L, P) {
    // memory: a channel with a latch at each end
    const len = 141, wall = chamferBox(mm(1.9), mm(len), mm(6.5), mm(0.3));
    const dimm = merge([at(wall.clone(), -mm(2.3), 0, mm(3.25)), at(wall, mm(2.3), 0, mm(3.25)), at(chamferBox(mm(6.4), mm(len), mm(2.4), mm(0.2)), 0, 0, mm(1.2)),
      at(chamferBox(mm(6.6), mm(7), mm(13), mm(0.8)), 0, mm(len / 2 - 1), mm(6.5)), at(chamferBox(mm(6.6), mm(7), mm(13), mm(0.8)), 0, -mm(len / 2 - 1), mm(6.5))]);
    this.part('memory slots', this.instances(dimm, 'plastic', L.dimm.map(([x, y]) => P(x, y))));
    L.dimm.forEach(([x, y], i) => {
      this.anchor(`dimm${i + 1}`, P(x, y, 2.6));
      this.anchor(`dimm${i + 1}.contacts`, P(x, y, 2.6), [0, 0, 1], { right: [0, 1, 0] });
    });

    // PCI Express: armoured x16 slots and one short x1
    const slot = (l) => {
      const s = roundedRect(mm(l), mm(7.6), mm(0.8));
      s.holes.push(roundedRect(mm(l - 3), mm(2), mm(0.3), true));
      return merge([extrude(s, mm(11), mm(0.2), 4), at(chamferBox(mm(l), mm(7.4), mm(2), mm(0.2)), 0, 0, mm(1))]);
    };
    const shell = (() => {
      const s = roundedRect(mm(90.4), mm(8.8), mm(1));
      s.holes.push(roundedRect(mm(89), mm(7.7), mm(0.8), true));
      return extrude(s, mm(9.4), 0, 6);
    })();
    const clip = L.x16.map(([x, y]) => { const q = P(x + 49, y, 7); return q; });
    this.part('expansion slots', [
      this.instances(slot(89), 'plastic', L.x16.map(([x, y]) => P(x, y))), this.instances(shell, 'steel', L.x16.slice(0, 2).map(([x, y]) => P(x, y))),
      this.instances(slot(25), 'plastic', L.x1.map(([x, y]) => P(x, y))), this.instances(chamferBox(mm(8), mm(6), mm(14), mm(1)), 'plastic', clip)]);
    L.x16.forEach(([x, y], i) => this.anchor(`pcie${i + 1}`, P(x, y, 2.6)));

    // M.2: edge connector, standoff
    this.part('storage slots', [
      this.instances(chamferBox(mm(8), mm(22), mm(4), mm(0.5)), 'plastic', L.m2.map(([x, y]) => P(x - 3, y, 2))),
      this.instances(new THREE.CylinderGeometry(mm(2.6), mm(2.6), mm(2.6), 20).rotateX(Math.PI / 2), 'gold', L.m2.map(([x, y]) => P(x + L.m2Length + 0.5, y, 1.3)))]);
    L.m2.forEach(([x, y], i) => this.anchor(`m2_${i + 1}`, P(x, y, 2.6), [0, 0, 1], { right: [1, 0, 0] }));
    L.m2.forEach(([x, y], i) => this.anchor(`m2_${i + 1}.contacts`, P(x + 1.5, y, 2.6), [0, 0, 1], { right: [0, 1, 0] }));
  }

  _ports(L, P) {
    const metal = [], dark = [], blue = [], gold = [];
    const jack = (y, h, d, face) => { metal.push(at(chamferBox(mm(d), mm(h), mm(14), mm(0.4)), ...P(d / 2 - 3, y + h / 2, 7))); face?.forEach(([fy, fh, fz, fw, list]) => (list || dark).push(at(chamferBox(mm(1), mm(fh), mm(fw), mm(0.1)), ...P(-2.9, y + fy + fh / 2, fz)))); };
    const usbA = (y) => jack(y, 16, 26, [[1.4, 13.2, 3.6, 5.2], [1.4, 13.2, 10.4, 5.2], [2.4, 11.2, 4.6, 1.6, blue], [2.4, 11.2, 11.4, 1.6, blue]]);
    jack(18, 16, 24, [[0.6, 14.8, 7, 5.4]]); // display output
    usbA(40); usbA(60); usbA(80);
    jack(101, 18, 26, [[2.6, 12.8, 7.6, 11]]); // network
    jack(123, 11, 20, [[1, 9, 7, 3.2]]); // USB-C
    for (let i = 0; i < 3; i++) dark.push(at(new THREE.CylinderGeometry(mm(4), mm(4), mm(14), 24).rotateZ(Math.PI / 2), ...P(4, 142 + i * 9, 6)));
    for (let i = 0; i < 2; i++) gold.push(at(new THREE.CylinderGeometry(mm(3), mm(3), mm(12), 24).rotateZ(Math.PI / 2), ...P(-2, 8 + i * 0.01 + i * 7, 8)));
    this.part('rear ports', [this.mesh(merge(metal), 'steel'), this.mesh(merge(dark), 'plastic'), this.mesh(merge(blue), this.mat('plasticGloss', { color: '#1d4f86' })), this.mesh(merge(gold), 'gold')]);
    this.anchor('ports', P(0, 90, 7), [-1, 0, 0]);
  }

  _power(L, P, r) {
    const [cx, cy] = L.cpu, chokes = [], stages = [], cans = [];
    for (let i = 0; i < 8; i++) { chokes.push(P(cx - 38, 33 + i * 10.6, 3)); stages.push(P(cx - 48, 33 + i * 10.6, 0.5)); }
    for (let i = 0; i < 6; i++) { chokes.push(P(cx - 24 + i * 10.6, 27.5, 3)); stages.push(P(cx - 24 + i * 10.6, 19, 0.5)); }
    for (let i = 0; i < 8; i++) cans.push(P(cx - 29.2, 34 + i * 9.6, 0));
    for (let i = 0; i < 4; i++) cans.push(P(196, 150 + i * 8, 0));
    for (let i = 0; i < 7; i++) cans.push(P(16 + (i % 2) * 8, 214 + i * 6.4, 0));
    const can = merge([at(new THREE.CylinderGeometry(mm(2.9), mm(2.9), mm(8), 24), 0, 0, mm(4.8), Math.PI / 2), at(chamferBox(mm(6.4), mm(6.4), mm(1), mm(0.6)), 0, 0, mm(0.5))]);
    const crown = printed(5.8, 5.8, 20, (g) => { g.fillStyle = '#c5cbd0'; g.fillRect(0, 0, 5.8, 5.8); g.fillStyle = '#23303a'; g.beginPath(); g.arc(2.9, 2.9, 2.9, -0.6, 0.9); g.fill(); });
    this.part('power delivery', [
      this.instances(chamferBox(mm(9.6), mm(9.4), mm(6), mm(0.9)), 'ferrite', chokes), this.instances(chamferBox(mm(6), mm(5), mm(1), mm(0.12)), 'epoxy', stages),
      this.instances(can, 'plasticGrey', cans),
      this.instances(at(new THREE.CircleGeometry(mm(2.75), 24), 0, 0, mm(8.85)), this.mat('printed', { map: crown, metalness: 0.7, roughness: 0.35 }), cans),
      this.mesh(powerHeader(4, 2), 'plastic', P(...L.eps)), this.instances(chamferBox(mm(0.9), mm(0.9), mm(7), mm(0.1)), 'gold', powerPins(4, 2).map(([x, y, z]) => { const q = P(...L.eps); return [q[0] + x, q[1] + y, z]; })),
      at90(this.mesh(powerHeader(12, 2), 'plastic', P(...L.atx24))),
    ]);
    this.anchor('eps', P(...L.eps, 3));
    this.anchor('atx24', P(...L.atx24, 3), [0, 0, 1], { right: [0, 1, 0] });
  }

  _headers(L, P, r) {
    const ics = [], sm = [], res = [], big = [];
    const keep = [[62, 14, 84, 108], [146, 6, 42, 148], [40, 128, 92, 34], [40, 164, 106, 16], [40, 184, 48, 16], [40, 224, 106, 18], [40, 264, 106, 18], [40, 240, 92, 26], [158, 194, 66, 62], [0, 0, 38, 172], [224, 62, 20, 66], [200, 174, 28, 26], [40, 4, 40, 112], [120, 292, 120, 10]];
    const free = (x, y) => !keep.some(([a, b, c, d]) => x > a && x < a + c && y > b && y < b + d);
    for (let tries = 0; sm.length < 420 && tries < 4000; tries++) {
      const x = r.range(8, L.w - 8), y = r.range(8, L.h - 12);
      if (!free(x, y)) continue;
      const n = r.int(2, 7), turn = r() < 0.5, list = r() < 0.6 ? sm : res;
      for (let i = 0; i < n; i++) list.push([...P(x + (turn ? i * 1.7 : 0), y + (turn ? 0 : i * 1.7), 0.28), 0, 0, turn ? Math.PI / 2 : 0]);
    }
    for (let i = 0; i < 26; i++) { const x = r.range(12, L.w - 12), y = r.range(130, L.h - 14); if (free(x, y)) (i % 3 ? ics : big).push([...P(x, y, 0.6), 0, 0, r() < 0.5 ? 0 : Math.PI / 2]); }
    big.push(P(30, 196, 0.6), P(24, 262, 0.6));
    const pins = [], hdr = [];
    const header = (x, y, c, n, turn) => { hdr.push([...P(x, y, 1.2), 0, 0, turn ? Math.PI / 2 : 0, c * 2.54 / 10, n * 2.54 / 10, 1]); for (let i = 0; i < c; i++) for (let j = 0; j < n; j++) { const a = (i - (c - 1) / 2) * 2.54, b = (j - (n - 1) / 2) * 2.54; pins.push(P(x + (turn ? b : a), y + (turn ? a : b), 4)); } };
    header(216, 300, 9, 2); header(26, 300, 5, 2); header(60, 300, 5, 2); header(82, 300, 5, 2); header(104, 300, 4, 1); header(200, 8, 4, 1); header(214, 8, 4, 1); header(132, 300, 4, 1); header(240, 262, 4, 1, true);
    const usb3 = this.mesh(chamferBox(mm(9), mm(26), mm(9), mm(0.8)), this.mat('plasticGloss', { color: '#16324f' }), P(236, 150, 4.5));
    const sata = this.instances(chamferBox(mm(14), mm(16), mm(9), mm(0.8)), 'plasticGrey', [P(238, 212, 4.5), P(238, 231, 4.5), P(238, 250, 4.5)]);
    const coin = this.mesh(new THREE.CylinderGeometry(mm(10), mm(10), mm(3.2), 48).rotateX(Math.PI / 2), 'nickel', P(...L.battery, 3.4));
    const coinRing = this.mesh(new THREE.CylinderGeometry(mm(12), mm(12), mm(3), 48).rotateX(Math.PI / 2), 'plastic', P(...L.battery, 1.5));
    this.part('small parts', [
      this.instances(chamferBox(mm(1), mm(0.6), mm(0.55), mm(0.07)), 'ceramic', sm), this.instances(chamferBox(mm(1), mm(0.55), mm(0.4), mm(0.05)), 'epoxy', res),
      this.instances(chamferBox(mm(5), mm(4), mm(1.2), mm(0.15)), 'epoxy', ics), this.instances(chamferBox(mm(9), mm(9), mm(1.2), mm(0.2)), 'epoxy', big),
      this.instances(chamferBox(1, 1, mm(2.4), 0.02), 'plastic', hdr), this.instances(chamferBox(mm(0.7), mm(0.7), mm(7), mm(0.1)), 'gold', pins), usb3, sata, coin, coinRing]);
  }

  _covers(L, P) {
    const fins = (w, h, x, y, n, along) => {
      const list = [];
      for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * (along ? h : w); list.push([...P(x + (along ? 0 : o), y + (along ? o : 0), 17), 0, 0, 0]); }
      return this.instances(along ? chamferBox(mm(w), mm((h / n) * 0.55), mm(12), mm(0.3)) : chamferBox(mm((w / n) * 0.55), mm(h), mm(12), mm(0.3)), 'anodised', list);
    };
    // left stack stays clear of the ports; the top stack sits above the socket
    this.part('regulator heat sinks', [
      this.mesh(plate(mm(17), mm(90), mm(10), mm(2), mm(0.5)), 'anodised', P(50, 72, 2)), fins(17, 90, 50, 72, 13, true),
      this.mesh(plate(mm(74), mm(14), mm(10), mm(2), mm(0.5)), 'anodised', P(110, 16, 2)), fins(74, 14, 110, 16, 11, false)], { offset: [0, 0, 6] });
    const shroud = this.mesh(plate(mm(32), mm(152), mm(7), mm(3), mm(0.8)), 'anodised', P(19, 86, 15));
    const art = printed(140, 24, 8, (g, w, h) => { text(g, 'Origins in Context', w / 2, h * 0.5, 7, { weight: 300, align: 'center', color: '#aeb9c0', spacing: 0.3 }); });
    const label = this.mesh(new THREE.PlaneGeometry(mm(140), mm(24)), this.mat('printed', { map: art, transparent: true, depthWrite: false }), P(20, 86, 22.1));
    label.rotation.z = Math.PI / 2;
    this.part('port cover', [shroud, label], { offset: [0, 0, 7] });
    const [x, y] = L.chipset, sink = [this.mesh(plate(mm(58), mm(52), mm(7), mm(3), mm(0.8)), 'anodised', P(x, y, 1.5))];
    for (let i = 0; i < 4; i++) sink.push(this.mesh(chamferBox(mm(34 - i * 6), mm(0.9), mm(0.6), mm(0.15)), 'aluminium', P(x - 7 + i * 3, y - 9 + i * 6, 8.6)));
    this.part('chipset cover', sink, { offset: [0, 0, 6] });
    this.part('chipset', this.mesh(chamferBox(mm(24), mm(24), mm(1.3), mm(0.2)), 'siliconRaw', P(x, y, 0.7)));
    this.anchor('chipset', P(x, y, 8));
    this.anchor('label', P(L.w - 16, 278, 0));
  }

  _signals(L, P) {
    const kinds = { memory: 'data', graphics: 'data', storage: 'data', chipset: 'data', io: 'data', power: 'power' };
    for (const [name, lines] of Object.entries(L.routes)) {
      const pts = lines.map((l) => l.map(([x, y]) => P(x, y).slice(0, 2)));
      const power = kinds[name] === 'power';
      this.signal(name, ribbons(pts, mm(power ? 1.5 : 0.55), 0.012), { kind: kinds[name], spacing: power ? 5 : 2.6, idle: power ? 0.1 : 0.16, gain: power ? 1.1 : 3.4 }, this.board);
    }
  }
}

const at90 = (m) => { m.rotation.z = Math.PI / 2; return m; };
