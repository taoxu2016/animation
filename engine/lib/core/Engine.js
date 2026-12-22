import * as THREE from 'three';
import { Pipeline } from '../render/Pipeline.js';
import { CameraRig } from '../camera/CameraRig.js';
import { Stage } from './Stage.js';
import { clamp, damp, ease } from './math.js';

/**
 * Owns the renderer, the clocks and whichever stage is showing.
 *
 * Two clocks:
 *   real     drives camera glides and interface tweens
 *   ambient  drives fans, pulses and digital logic; `ambient` eases it to a stop on pause
 *
 * Nothing in the library reads the wall clock. Call step(dt) yourself with
 * `manual: true` and the engine renders a film frame by frame, identically every time.
 */
export class Engine {
  constructor({ canvas, container = canvas.parentElement, manual = false, pixelRatio } = {}) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: manual });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    this.camera = new THREE.PerspectiveCamera(30, 1.6, 1, 500);
    this.pipeline = new Pipeline(this.renderer);
    this.rig = new CameraRig(this.camera, canvas);
    this.time = 0;
    this.ambient = 1;
    this.ambientNow = 1;
    this.shadowsDirty = true;
    this.stage = null;
    this.tweens = new Map();
    this.listeners = new Map();
    this.manual = manual;
    this.fixedRatio = pixelRatio;
    this.quality = { scale: 1, slow: 0, fast: 0, level: 2 };
    this._frame = 0;
    this._loop = this._loop.bind(this);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    if (!manual) document.addEventListener('visibilitychange', () => { this._last = 0; });
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event).delete(fn);
  }
  emit(event, data) { for (const fn of this.listeners.get(event) || []) fn(data); }

  // ---- stages ---------------------------------------------------------------

  /** Move the picture into another element, so several views can share one renderer. */
  attach(container) {
    if (this.container === container) return;
    this.ro.unobserve(this.container);
    this.container = container;
    container.prepend(this.renderer.domElement);
    this.ro.observe(container);
    this.resize({ left: 0, right: 0, top: 0, bottom: 0 });
  }

  /** Show a scene definition. */
  load(def) {
    const old = this.stage;
    this.tweens.clear();
    this.stage = new Stage(this, def);
    this.rig.setRange(this.stage.radius);
    this.rig.blend = null;
    this.rig.mode = 'film';
    this.pipeline.mAo.uniforms.uRadius.value = this.stage.radius * 0.03;
    this.stage.film.evaluate(0);
    this.stage.update(0, this.time);
    this.rig.update(0, this.time);
    this.shadowsDirty = true;
    old?.dispose();
    this.emit('stage', this.stage);
    return this.stage;
  }

  /** Dive through light from one scale to the next. */
  async dive(def, { duration = 1.1 } = {}) {
    await this.tween('dive', { from: 0, to: 1, dur: duration, ease: 'in', on: (v) => { this.pipeline.flash = v * 1.6; this.pipeline.fade = clamp(v * 3 - 2); } });
    const stage = this.load(def);
    this.tween('dive', { from: 1, to: 0, dur: duration * 1.3, ease: 'out', on: (v) => { this.pipeline.flash = v * 1.2; this.pipeline.fade = clamp(v * 3 - 2); } });
    return stage;
  }

  /** Interface tween on the real clock. Starting one with the same key replaces it. */
  tween(key, { from, to, dur = 1, ease: e = 'inOut', on }) {
    return new Promise((resolve) => {
      this.tweens.set(key, { from, to, dur, e: ease[e] || ease.inOut, on, t: 0, resolve });
      if (dur <= 0) this._tweens(0);
    });
  }
  cancel(key) { this.tweens.delete(key); }

  _tweens(dt) {
    for (const [key, w] of [...this.tweens]) {
      w.t += dt;
      const k = w.dur > 0 ? clamp(w.t / w.dur) : 1;
      w.on(w.from + (w.to - w.from) * w.e(k));
      if (k >= 1 && this.tweens.get(key) === w) { this.tweens.delete(key); w.resolve(); }
    }
  }

  // ---- frame ------------------------------------------------------------------

  /** Advance everything by dt seconds without drawing. */
  step(dt) {
    this.ambientNow = damp(this.ambientNow, this.ambient, 5, dt);
    const s = this.stage;
    if (!s) return;
    s.film.update(dt);
    const adt = this.ambientNow < 0.002 ? 0 : dt * this.ambientNow * s.pace;
    this.time += adt;
    this._tweens(dt);
    s.update(adt, this.time);
    this.rig.update(dt, this.time);
    this.emit('update', dt);
  }

  draw() {
    if (!this.stage) return;
    const sm = this.renderer.shadowMap;
    // moving parts need fresh shadows; a still scene with only fans turning can skip most frames
    sm.needsUpdate = this.shadowsDirty || this._frame % (this.quality.level > 1 ? 2 : 6) === 0;
    this.shadowsDirty = false;
    this._frame++;
    this.renderer.info.reset();
    this.pipeline.render(this.stage.scene, this.camera, this.rig.lens, this.time);
    this.emit('draw');
  }

  start() { if (!this.running) { this.running = true; this._last = 0; requestAnimationFrame(this._loop); } }
  stop() { this.running = false; }

  _loop(now) {
    if (!this.running) return;
    const raw = this._last ? (now - this._last) / 1000 : 1 / 60;
    this._last = now;
    this.step(Math.min(raw, 0.05));
    this.draw();
    if (!this.fixedRatio) this._adapt(raw);
    requestAnimationFrame(this._loop);
  }

  // ---- size and quality ----------------------------------------------------------

  resize(inset) {
    const w = Math.max(2, this.container.clientWidth), h = Math.max(2, this.container.clientHeight);
    const cap = Math.sqrt(2.6e6 / (w * h)); // about 2.6 megapixels at most
    const ratio = this.fixedRatio || Math.min(window.devicePixelRatio || 1, 2, Math.max(cap, 0.75)) * (this.quality?.scale ?? 1);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    this.pipeline.setSize(Math.round(w * ratio), Math.round(h * ratio));
    this.rig.setViewport(w, h, inset);
    this.width = w; this.height = h;
    this.emit('resize');
  }

  /** Trade resolution and effects for a steady frame rate on slower machines. */
  _adapt(dt) {
    const q = this.quality;
    if (dt > 0.5) return; // tab was hidden
    q.slow = dt > 0.026 ? q.slow + 1 : Math.max(0, q.slow - 0.5);
    if (q.slow < 30) return;
    q.slow = 0;
    if (q.scale > 0.7) { q.scale *= 0.84; this.resize(); }
    else if (q.level === 2) { q.level = 1; this.pipeline.features.ao = false; this.pipeline.setSamples(2); }
    else if (q.level === 1) { q.level = 0; this.pipeline.features.dof = false; this.pipeline.setSamples(0); q.scale = 0.6; this.resize(); }
    this.emit('quality', q);
  }

  dispose() {
    this.stop(); this.ro.disconnect(); this.stage?.dispose(); this.pipeline.dispose(); this.rig.controls.dispose(); this.renderer.dispose();
  }
}
