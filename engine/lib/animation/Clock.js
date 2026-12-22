/**
 * A digital clock that components can share. The scene decides how fast it runs;
 * registers, pipelines and counters act on its edges, so they stay in step.
 */
export class DigitalClock {
  constructor({ hz = 1, duty = 0.5 } = {}) {
    Object.assign(this, { hz, duty, phase: 0, cycle: 0, level: 0, running: true });
    this.rise = new Set();
    this.fall = new Set();
  }

  onRise(fn) { this.rise.add(fn); return () => this.rise.delete(fn); }
  onFall(fn) { this.fall.add(fn); return () => this.fall.delete(fn); }

  update(dt) {
    if (!this.running) return;
    const was = this.phase;
    let phase = was + dt * this.hz;
    if (was < this.duty && phase >= this.duty) { this.level = 0; for (const f of this.fall) f(this.cycle); }
    if (phase >= 1) {
      phase %= 1; this.cycle++; this.level = 1;
      for (const f of this.rise) f(this.cycle);
    }
    this.phase = phase;
  }
}
