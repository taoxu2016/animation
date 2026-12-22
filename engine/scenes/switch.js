/**
 * One transistor. A second scene built from library parts, to show how little a
 * new episode has to say for itself. Units: 1 = 10 nm.
 */
const flat = [-Math.PI / 2, 0, 0]; // lay the wafer on the table

export default {
  id: 'switch',
  title: 'A switch with no moving parts',
  radius: 13,
  metresPerUnit: 1e-8,
  studio: { floor: -1.65 },
  slowMotion: 'Electrons slowed, enlarged',
  next: 'adder',

  items: {
    fin: { type: 'transistor', title: 'Fin transistor', rotate: flat, params: { shape: 'fin', gate: 0 } },
    planar: { type: 'transistor', title: 'Flat transistor', group: 'planar', at: [-13.5, 0, 0], rotate: flat, params: { shape: 'flat', gate: 1 } },
    sheets: { type: 'transistor', title: 'Stacked sheets', group: 'sheets', at: [13.5, 0, 0], rotate: flat, params: { shape: 'sheets', gate: 1 } },
  },

  labels: {
    gate: { at: 'fin:gate', title: 'Gate', sub: 'Opens and closes the path' },
    source: { at: 'fin:source', title: 'Source', sub: 'Electrons wait here' },
    drain: { at: 'fin:drain', title: 'Drain', sub: 'Electrons leave here' },
    channel: { at: 'fin:channel', title: 'Channel', sub: 'The path between them' },
    planar: { at: 'planar:label', sub: 'Gate on one side' },
    fin: { at: 'fin:label', sub: 'Gate on three sides' },
    sheets: { at: 'sheets:label', sub: 'Gate all the way round' },
  },

  opening: 'close',
  still: 17,
  shots: {
    close: { position: [25, 15, 21], target: [0, 3.2, 0], fov: 28, aperture: 1.1, drift: [-0.012, 0, -0.006] },
    channel: { position: [22, 9, 9], target: [0, 3, 0], fov: 25, aperture: 1.5, drift: [0.014, 0.003, 0] },
    row: { position: [15, 24, 46], target: [0, 2.6, 0], fov: 30, aperture: 0.7, drift: [-0.012, 0, 0] },
  },

  film(tl) {
    for (const g of ['planar', 'sheets']) tl.move(`reveal:${g}`, { at: 0, dur: 0.01, to: 0 }).move(`reveal:${g}`, { at: 34, dur: 2, to: 1 });

    tl.chapter(0, 'Off').labels(2, ['gate', 'source', 'drain']);
    tl.caption(1, 7, 'One transistor. Several billion of them would fit on a fingertip.');
    tl.caption(8.5, 5, 'With no voltage on the gate, the path is closed and the electrons wait.');

    tl.chapter(14, 'On').shot(13, 5, 'channel').labels(13.5, ['gate', 'channel']);
    tl.param(14.5, 2.5, 'fin.gate', 1);
    tl.caption(14.5, 7, 'A voltage on the gate draws electrons into the fin. A path forms and current flows.');

    tl.chapter(23, 'Switching').labels(23, []);
    [0, 1, 0, 1, 0, 1].forEach((v, i) => tl.param(24 + i * 1.3, 0.35, 'fin.gate', v));
    tl.caption(24, 7, 'On and off is all it ever does. Inside a processor it can happen billions of times a second.');

    tl.chapter(33, 'Three shapes').shot(32, 5, 'row').labels(37, ['planar', 'fin', 'sheets']);
    tl.caption(36, 8, 'Flat at first, then raised into a fin, then split into stacked sheets. Each shape gives the gate a better grip on the path.');
    tl.duration = 46;
  },
};
