import { clamp, remap, ease } from '../core/math.js';

/**
 * A film as a pure function of time.
 *
 * Each channel is a list of moves. evaluate(t) works out every channel's value at
 * t and applies it, so scrubbing, playing backwards and rendering frame 1,234 to a
 * file all give exactly the same picture. Nothing accumulates.
 *
 *   tl.channel('explode', 0, (v) => stage.explode = v)
 *   tl.move('explode', { at: 4, dur: 6, to: 1 })
 */
export class Timeline {
  constructor() {
    this.channels = new Map();
    this.captions = [];
    this.chapters = [];
    this.duration = 0;
    this.time = 0;
    this.playing = false;
    this.rate = 1;
    this.onEnd = null;
  }

  /** mix(a, b, k, aAge, bAge) blends two values; the default blends numbers. */
  channel(name, initial, apply, mix = (a, b, k) => a + (b - a) * k) {
    this.channels.set(name, { initial, apply, mix, moves: [] });
    return this;
  }

  move(name, { at, dur = 1, to, ease: e = 'inOut' }) {
    const ch = this.channels.get(name);
    if (!ch) throw new Error(`Timeline has no channel "${name}". It has: ${[...this.channels.keys()].join(', ')}`);
    ch.moves.push({ at, dur, to, ease: e });
    ch.moves.sort((a, b) => a.at - b.at);
    this.duration = Math.max(this.duration, at + dur);
    return this;
  }

  /** accuracy: 'documented' | 'simplified' | 'illustrative', shown while the chapter runs */
  chapter(at, title, { accuracy = 'simplified' } = {}) { this.chapters.push({ at, title, accuracy }); this.duration = Math.max(this.duration, at); return this; }
  caption(at, dur, text) { this.captions.push({ at, dur, text }); this.duration = Math.max(this.duration, at + dur); return this; }

  /**
   * Place a clip: a function that writes moves on its own clock, starting at 0. The same
   * clip can be placed again at another speed, to show something slowly and then replay it.
   *
   *   const carry = (t) => t.param(0, 0.01, 'adder.settle', 0).param(0.1, 10, 'adder.settle', 1);
   *   tl.at(12, { speed: 0.5 }, carry);
   *   tl.at(40, { speed: 4 }, carry);
   *
   * Signals and clocks run at the clip's speed too. A clip should set its own starting
   * state, or the replay begins where the last one ended. Returns the time it ends.
   */
  at(start, { speed = 1 } = {}, clip) {
    if (!(speed > 0)) throw new Error('A clip needs a speed above 0');
    let end = 0;
    const T = (t, dur = 0) => { end = Math.max(end, t + dur); return start + t / speed; }, view = {};
    view.move = (name, m) => { const dur = m.dur ?? 1; this.move(name, { ...m, at: T(m.at, dur), dur: dur / speed }); return view; };
    for (const k of ['shot', 'param', 'caption']) if (this[k]) view[k] = (t, dur, ...rest) => { this[k](T(t, dur), dur / speed, ...rest); return view; };
    for (const k of ['labels', 'chapter']) if (this[k]) view[k] = (t, ...rest) => { this[k](T(t), ...rest); return view; };
    clip(view);
    const stop = start + end / speed;
    if (this.channels.has('pace')) this.move('pace', { at: start, dur: 0.01, to: speed }).move('pace', { at: stop, dur: 0.01, to: 1 });
    return stop;
  }

  value(name, t = this.time) {
    const { initial, moves, mix } = this.channels.get(name);
    let i = -1;
    while (i + 1 < moves.length && moves[i + 1].at <= t) i++;
    if (i < 0) return mix(initial, initial, 0, t, t);
    const m = moves[i], prev = i ? moves[i - 1] : { to: initial, at: 0 };
    return mix(prev.to, m.to, (ease[m.ease] || ease.inOut)(remap(t, m.at, m.at + m.dur)), t - prev.at, t - m.at);
  }

  evaluate(t = this.time) {
    this.time = clamp(t, 0, this.duration);
    for (const [name, ch] of this.channels) ch.apply(this.value(name), this.time);
  }

  captionAt(t = this.time) { return this.captions.find((c) => t >= c.at && t < c.at + c.dur) || null; }
  chapterAt(t = this.time) { let c = null; for (const k of this.chapters) if (k.at <= t + 1e-6) c = k; return c; }

  play() { if (this.time >= this.duration - 0.01) this.time = 0; this.playing = true; }
  pause() { this.playing = false; }

  update(dt) {
    if (!this.playing) return;
    this.evaluate(this.time + dt * this.rate);
    if (this.time >= this.duration) { this.playing = false; this.onEnd?.(); }
  }
}
