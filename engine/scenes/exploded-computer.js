/**
 * The first film scene: a complete desktop computer comes apart and goes back
 * together. It contains no geometry and no shaders, only a description built from
 * library components.
 *
 * Units: 1 = 1 cm. Origin: the centre of the motherboard's front face, which looks
 * towards +Z with the rear ports on the left.
 */
export default {
  id: 'exploded-computer',
  title: 'Anatomy of a modern computer',
  radius: 42,
  metresPerUnit: 0.01,
  studio: { floor: -27.3 },

  items: {
    chassis: { type: 'chassis', title: 'Case and airflow', group: 'case', pickable: false, params: { glass: false }, explode: { offset: [7, 0, -30], from: 0.02, to: 0.6 } },
    board: { type: 'motherboard', mount: 'chassis:board' },
    psu: { type: 'psu', mount: 'chassis:psu', explode: { path: [[0, 0, 16], [15, 0, 23]], from: 0.28, to: 0.9, rotate: [0, -0.25, 0] } },
    cpu: { type: 'cpu', mount: 'board:cpu', explode: { offset: [0, 0, 9], from: 0.42, to: 0.85 } },
    cooler: { type: 'cooler', title: 'Processor cooler', mount: 'board:cooler', explode: { path: [[0, 0, 18], [-4, 5, 31]], from: 0.24, to: 0.86 } },
    ram1: { type: 'ram', group: 'ram', mount: 'board:dimm2', explode: { offset: [2, 0, 11], from: 0.4, to: 0.9 } },
    ram2: { type: 'ram', group: 'ram', mount: 'board:dimm4', explode: { offset: [5, 0, 16], from: 0.36, to: 0.88 } },
    ssd: { type: 'ssd', mount: 'board:m2_1', explode: { offset: [-3, 0, 10], from: 0.45, to: 0.95 } },
    gpu: { type: 'gpu', mount: 'board:pcie1', explode: { path: [[0, 0, 14], [-9, -7, 29]], from: 0.12, to: 0.78, rotate: [-1.25, 0, 0], turnFrom: 0.42 } },

    cableBoard: { type: 'cable', group: 'cables', pickable: false, title: 'Power cables', from: 'psu:atx24', to: 'board:atx24', params: { cols: 12, rows: 2, gauge: 2.4, lead: 24 }, via: [
      { rest: [13, -17, 9], apart: [23, -17, 27] }, { rest: [18, -9, 6], apart: [21, -7, 14] }, { rest: [17.8, 1, 5.4], apart: [17.5, 2.5, 7.5] }] },
    cableCpu: { type: 'cable', group: 'cables', pickable: false, from: 'psu:eps', to: 'board:eps', params: { cols: 4, rows: 2, gauge: 2.6, lead: 8 }, via: [
      { rest: [9, -20, -1.6], apart: [20, -21, 17] }, { rest: [14.5, -8, -1.6], apart: [15, -10, -2] }, { rest: [8, 11, -1.6], apart: [8, 11, -3] }, { rest: [-5.6, 16, -0.9] }] },
    cableGpu: { type: 'cable', group: 'cables', pickable: false, from: 'psu:gpu', to: 'gpu:power', params: { cols: 6, rows: 2, gauge: 2.2, lead: 12 }, via: [
      { rest: [10.5, -17.5, 13], apart: [21, -20, 26] }, { rest: [9.8, -14, 14], apart: [9, -11, 21] }, { rest: [9.2, -8, 15], apart: [0, 2, 25.5] }] },
    glass: { type: 'glass-panel', title: 'Glass side', group: 'glass', pickable: false, mount: 'chassis:glass', params: { width: 372, height: 436 }, explode: { path: [[0, 0, 14], [-26, 0, 34]], from: 0, to: 0.55, fade: true } },
  },

  circuits: {
    power: {
      title: 'Power', kind: 'power', note: '12 V, 5 V and 3.3 V direct current',
      traces: ['board:power', 'cableBoard:flow', 'cableCpu:flow', 'cableGpu:flow'],
      links: [{ from: 'board:cpu.power', to: 'cpu:power', lanes: 6, spreadFrom: 3.6, spreadTo: 3.6, width: 0.05 }],
    },
    memory: {
      title: 'Memory bus', kind: 'data', note: 'Processor to memory modules',
      traces: ['board:memory'],
      links: [
        { from: 'board:cpu.memory', to: 'cpu:memory', lanes: 14, spreadFrom: 3.8, spreadTo: 3.8 },
        { from: 'board:dimm2.contacts', to: 'ram1:contacts', lanes: 22, spreadFrom: 12, spreadTo: 12 },
        { from: 'board:dimm4.contacts', to: 'ram2:contacts', lanes: 22, spreadFrom: 12, spreadTo: 12 }],
    },
    graphics: {
      title: 'Graphics link', kind: 'data', note: 'PCI Express, sixteen lanes',
      traces: ['board:graphics'],
      links: [
        { from: 'board:cpu.graphics', to: 'cpu:graphics', lanes: 12, spreadFrom: 2.4, spreadTo: 2.4 },
        { from: 'board:pcie1', to: 'gpu:contacts', lanes: 16, spreadFrom: 8, spreadTo: 8 }],
    },
    storage: {
      title: 'Storage link', kind: 'data', note: 'PCI Express, four lanes',
      traces: ['board:storage'],
      links: [
        { from: 'board:cpu.storage', to: 'cpu:storage', lanes: 4, spreadFrom: 0.6, spreadTo: 0.6 },
        { from: 'board:m2_1.contacts', to: 'ssd:contacts', lanes: 4, spreadFrom: 1.2, spreadTo: 1.2 }],
    },
    io: { title: 'Input and output', kind: 'data', note: 'Processor, chipset and ports', traces: ['board:chipset', 'board:io'] },
  },

  labels: {
    cpu: 'cpu:label', cooler: 'cooler:label', ram: 'ram2:label', gpu: 'gpu:label', ssd: 'ssd:label', board: 'board:label', psu: 'psu:label', case: 'chassis:label', cables: 'cableBoard:label',
  },

  dives: { cpu: { to: 'switch', label: 'Down to one transistor' } },

  opening: 'front',
  explodeShots: ['apart', 'home'],
  still: 18,
  shots: {
    front: { position: [66, 13, 96], target: [5, -5.2, 7], fov: 27, aperture: 0.9, drift: [-0.012, 0.002, -0.008] },
    apart: { position: [66, 22, 118], target: [1, -4, 9], fov: 30, aperture: 0.7, focusOn: [0, 0, 14], drift: [-0.012, 0, -0.002] },
    power: { position: [74, 8, 70], target: [6, -9, 14], fov: 30, aperture: 1.0, focusOn: [12, -8, 14], drift: [-0.014, 0.002, 0] },
    memory: { position: [38, 20, 44], target: [4, 7, 9], fov: 27, aperture: 1.5, drift: [-0.02, 0, -0.004] },
    graphics: { position: [64, 24, 40], target: [-5, -4, 16], fov: 28, aperture: 1.1, drift: [-0.016, 0, 0] },
    storage: { position: [-28, 14, 42], target: [-2, 0, 7], fov: 24, aperture: 1.6, drift: [0.016, 0, 0] },
    silicon: { position: [-22, 15, 23], target: [-1.6, 7.3, 11.1], fov: 20, aperture: 1.6, drift: [0.022, 0, -0.012] },
    home: { position: [58, 11, 100], target: [5, -5.2, 7], fov: 27, aperture: 0.9, drift: [-0.012, 0, -0.004] },
  },

  film(tl) {
    const on = (id, at, dur) => { tl.move(`circuit:${id}`, { at, dur: 1.2, to: 1 }); tl.move(`circuit:${id}`, { at: at + dur, dur: 1.2, to: 0 }); };
    tl.chapter(0, 'Assembled');
    tl.caption(1, 5, 'A desktop computer. Behind the glass, a handful of parts share one board.');

    tl.chapter(7, 'Taken apart');
    tl.labels(12.5, ['cooler', 'gpu', 'cpu', 'ram', 'ssd', 'board', 'psu', 'case']);
    tl.shot(6.5, 8, 'apart').move('explode', { at: 7, dur: 9.5, to: 1, ease: 'smooth' });
    tl.caption(7.5, 5, 'Each part has one job, and each can be lifted out.');
    tl.caption(13, 5, 'Processor, memory, graphics, storage, power and cooling, around a single circuit board.');

    tl.chapter(19, 'Power');
    tl.labels(18.5, []).move('labels', { at: 21, dur: 0.01, to: ['psu', 'cables', 'gpu'] });
    tl.shot(18.5, 4, 'power'); on('power', 20, 8);
    tl.caption(20.5, 7, 'The power supply turns current from the wall into a steady 12, 5 and 3.3 volts.');

    tl.chapter(30, 'Memory');
    tl.labels(29, []).move('labels', { at: 32, dur: 0.01, to: ['cpu', 'ram'] });
    tl.shot(29, 4, 'memory'); on('memory', 31, 8.5);
    tl.caption(31.5, 7.5, 'The processor works on data held in memory. Traffic between them hardly ever stops.');

    tl.chapter(42, 'Graphics');
    tl.labels(41, []).move('labels', { at: 44, dur: 0.01, to: ['gpu', 'board'] });
    tl.shot(41, 4.5, 'graphics'); on('graphics', 43, 8);
    tl.caption(43.5, 7, 'Sixteen lanes lead to the graphics card, a second computer built for pictures.');

    tl.chapter(54, 'Storage');
    tl.labels(53, []).move('labels', { at: 56, dur: 0.01, to: ['ssd', 'cpu'] });
    tl.shot(53, 4.5, 'storage'); on('storage', 55, 7);
    tl.caption(55.5, 6, 'Four lanes reach the drive, which keeps its contents when the power is off.');

    tl.chapter(65, 'Under the lid', { accuracy: 'illustrative' });
    tl.labels(64, []);
    tl.shot(64, 5, 'silicon').move('dim:cooler', { at: 64, dur: 2, to: 0.7 }).move('open:cpu', { at: 66, dur: 5, to: 1 });
    tl.caption(67, 7, 'Lift the metal lid and the part that computes is smaller than a postage stamp.');

    tl.chapter(77, 'Back together');
    tl.move('open:cpu', { at: 76, dur: 3, to: 0 }).move('dim:cooler', { at: 76, dur: 2, to: 0 });
    tl.shot(77, 8, 'home').move('explode', { at: 78, dur: 8.5, to: 0, ease: 'smooth' });
    for (const id of ['power', 'memory', 'graphics', 'storage', 'io']) tl.move(`circuit:${id}`, { at: 80, dur: 4, to: 0.8 });
    tl.caption(85, 5, 'Assembled again, and every link is busy.');
    tl.duration = 91;
  },
};
