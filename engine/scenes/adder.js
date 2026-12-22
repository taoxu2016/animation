/**
 * Two plus three, worked out by fifteen gates. A diagram, so it has no scale.
 * The film never states the answer: the gates compute it and the wires show it.
 */
export default {
  id: 'adder',
  title: 'Sums made of switches',
  radius: 15,
  metresPerUnit: null,
  slowMotion: 'Signals slowed',

  items: {
    two: { type: 'tracked-value', title: 'The number 2', at: [-6, 9.4, 0.6], params: { value: 2 } },
    three: { type: 'tracked-value', title: 'The number 3', at: [6, 9.4, 0.6], params: { value: 3 } },
    adder: { type: 'adder', params: { bits: 3, a: 0, b: 0 } },
    five: { type: 'tracked-value', title: 'The answer', at: [0, -9.4, 0.6], params: { value: 5 } },
  },

  labels: {
    two: { at: 'two:label', title: '2', sub: '010 in binary' },
    three: { at: 'three:label', title: '3', sub: '011 in binary' },
    five: { at: 'five:label', title: '5', sub: '101 in binary' },
    adder: 'adder:label',
  },

  opening: 'whole',
  still: 24,
  shots: {
    whole: { position: [8.5, 4.5, 45], target: [0, 0, 0], fov: 30, aperture: 0.7, drift: [-0.008, 0, -0.004] },
    first: { position: [14, 3, 24], target: [8.4, 0.2, 0], fov: 27, aperture: 1.2, drift: [-0.016, 0, 0] },
    across: { position: [-10, 3, 27], target: [-5.6, -0.4, 0], fov: 29, aperture: 1.2, drift: [0.012, 0, 0] },
    end: { position: [-6.6, 4, 44.5], target: [0, 0, 0], fov: 30, aperture: 0.7, drift: [0.008, 0, 0] },
  },

  film(tl) {
    tl.param(0, 0.01, 'adder.settle', 0).move('reveal:five', { at: 0, dur: 0.01, to: 0 });

    tl.chapter(0, 'Two numbers', { accuracy: 'illustrative' }).labels(1.5, ['two', 'three']);
    tl.param(2.5, 0.1, 'adder.a', 2).param(2.5, 0.1, 'adder.b', 3);
    tl.param(2.6, 1, 'adder.settle', 0.12);
    tl.caption(1, 6, 'Two numbers arrive, written as bits. A bit is one wire, either on or off.');

    // one clip, shown slowly while the camera follows it and replayed at the end
    const carry = (t) => t.param(0, 0.01, 'adder.settle', 0.12).param(0.1, 10, 'adder.settle', 1, 'linear');

    tl.chapter(8, 'Column by column').shot(7, 4, 'first').labels(7, []);
    tl.at(10, { speed: 1 }, carry);
    tl.shot(13.5, 4, 'across');
    tl.caption(8.5, 6, 'Each column adds its two bits with five gates, and each gate is a few transistors.');
    tl.caption(15, 6, 'One and one make two, so this column writes 0 and carries 1 to the next. It works like a sum on paper.');

    tl.chapter(22, 'Five').shot(21, 4.5, 'end').move('reveal:five', { at: 24, dur: 1.2, to: 1 }).labels(25, ['two', 'three', 'five']);
    tl.caption(24, 6, '101 is five. Nothing in here knows arithmetic. It is only switches.');

    tl.chapter(32, 'Again, faster').labels(32, []).move('reveal:five', { at: 32, dur: 0.5, to: 0 });
    const done = tl.at(tl.at(33, { speed: 4 }, carry) + 0.8, { speed: 8 }, carry);
    tl.move('reveal:five', { at: done, dur: 0.4, to: 1 }).labels(done, ['two', 'three', 'five']);
    tl.caption(33, 8, 'The same sum again, only faster. A processor running at 5 GHz does it in one tick, a fifth of a nanosecond.');
    tl.duration = 43;
  },
};
