import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clamp, lerp, ease } from '../core/math.js';

/**
 * One camera, two hands on it.
 *
 *   film  the timeline drives it through `filmPose`
 *   free  the viewer orbits it, or goTo() glides it to a shot
 *
 * Grabbing the picture hands control to the viewer without stopping the film.
 * returnToFilm() glides back.
 *
 * A shot is { position, target, fov, aperture, focusOn, drift }. Poses blend in
 * spherical coordinates around the target, so moves arc instead of cutting
 * through the subject.
 */
export class CameraRig {
  constructor(camera, dom) {
    this.camera = camera;
    this.mode = 'film';
    this.lens = { focus: 60, aperture: 0.8 };
    this.filmPose = null;
    this.pose = null;
    this.blend = null;
    this.aspect = 1.6;
    this.inset = { left: 0, right: 0, top: 0, bottom: 0 };
    this.onModeChange = null;
    this.controls = new OrbitControls(camera, dom);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.62, zoomSpeed: 0.7, panSpeed: 0.6 });
    this.controls.addEventListener('start', () => this.take());
  }

  /** Limits and clipping planes that suit a subject of this radius. */
  setRange(radius) {
    this.radius = radius;
    this.camera.near = radius * 0.035;
    this.camera.far = radius * 14;
    this.controls.minDistance = radius * 0.16;
    this.controls.maxDistance = radius * 5.5;
    this.camera.updateProjectionMatrix();
  }

  static pose(shot) {
    const target = new THREE.Vector3(...shot.target);
    const sph = new THREE.Spherical().setFromVector3(new THREE.Vector3(...shot.position).sub(target));
    return {
      target, r: sph.radius, phi: sph.phi, theta: sph.theta, fov: shot.fov ?? 30, aperture: shot.aperture ?? 0.8,
      focusOn: shot.focusOn ? new THREE.Vector3(...shot.focusOn) : target.clone(),
    };
  }

  /** A shot after it has been running for `t` seconds. drift = [azimuth, elevation, distance] per second. */
  static drifted(shot, t) {
    const p = CameraRig.pose(shot), d = shot.drift;
    if (d) { p.theta += (d[0] || 0) * t; p.phi -= (d[1] || 0) * t; p.r *= Math.exp((d[2] || 0) * t); }
    return p;
  }

  static mix(a, b, k) {
    let dt = b.theta - a.theta;
    dt = ((dt + Math.PI * 3) % (Math.PI * 2)) - Math.PI; // shortest way round
    return {
      target: a.target.clone().lerp(b.target, k), focusOn: a.focusOn.clone().lerp(b.focusOn, k),
      r: Math.exp(lerp(Math.log(a.r), Math.log(b.r), k)), phi: lerp(a.phi, b.phi, k), theta: a.theta + dt * k,
      fov: lerp(a.fov, b.fov, k), aperture: lerp(a.aperture, b.aperture, k),
    };
  }

  /** The viewer takes the camera. */
  take() {
    this.blend = null;
    if (this.mode === 'free') return;
    this.mode = 'free';
    if (this.pose) this.controls.target.copy(this.pose.target);
    this.onModeChange?.('free');
  }

  returnToFilm(duration = 1.8) {
    if (this.mode === 'film') return;
    this.blend = { from: this._current(), t: 0, duration };
    this.mode = 'film';
    this.onModeChange?.('film');
  }

  /** Glide to a shot and leave the viewer in control there. */
  goTo(shot, duration = 1.6) {
    const from = this._current();
    this.mode = 'free';
    this.blend = { from, to: CameraRig.pose(shot), t: 0, duration };
    this.onModeChange?.('free');
  }

  /** Jump straight to a shot. */
  cut(shot) { this.mode = 'free'; this.blend = null; this._apply(CameraRig.pose(shot)); this.controls.target.copy(this.pose.target); }

  /** A shot that fills the frame with a bounding sphere, keeping the current direction by default. */
  frame(sphere, { direction, fov = 28, margin = 1.25, aperture = 1.2, extent } = {}) {
    const dir = direction ? new THREE.Vector3(...direction).normalize()
      : this.camera.position.clone().sub(this.pose.target).normalize();
    // fit the free area between the interface panels, whichever way round it is
    const half = Math.tan((fov * Math.PI) / 360), { left, right, top, bottom } = this.inset;
    const free = Math.min(this.width - left - right, this.height - top - bottom) / this.height;
    // extent [half width, half height] fits long flat subjects better than their sphere does
    const room = (px) => half * Math.max(0.2, px / this.height);
    const dist = (extent ? margin * Math.max(extent[0] / room(this.width - left - right), extent[1] / room(this.height - top - bottom))
      : (sphere.radius * margin) / Math.sin(Math.atan(half * Math.max(0.2, free)))) / this._fit();
    return {
      target: sphere.center.toArray(), position: sphere.center.clone().addScaledVector(dir, dist).toArray(), fov, aperture,
    };
  }

  /** Shots are composed for 16:10. Narrower frames step back so nothing is cropped. */
  _fit() {
    const w = Math.max(80, this.width - this.inset.left - this.inset.right), h = Math.max(80, this.height - this.inset.top - this.inset.bottom);
    return clamp(Math.pow(1.6 / (w / h), 0.86), 1, 3) * clamp(this.height / h, 1, 1.6);
  }

  _current() {
    const p = this.pose, off = this.camera.position.clone().sub(this.mode === 'free' ? this.controls.target : p.target);
    const s = new THREE.Spherical().setFromVector3(off);
    const target = (this.mode === 'free' ? this.controls.target : p.target).clone();
    return { ...p, target, focusOn: target.clone(), r: s.radius / this._fit(), phi: s.phi, theta: s.theta };
  }

  _apply(p) {
    this.pose = p;
    const v = new THREE.Vector3().setFromSphericalCoords(p.r * this._fit(), clamp(p.phi, 0.05, Math.PI - 0.05), p.theta);
    this.camera.position.copy(p.target).add(v);
    this.camera.lookAt(p.target);
    this.camera.fov = p.fov;
    this.camera.updateProjectionMatrix();
    this.lens.focus = this.camera.position.distanceTo(p.focusOn);
    this.lens.aperture = p.aperture;
  }

  setViewport(w, h, inset) {
    this.width = w; this.height = h;
    if (inset) this.inset = inset;
    this.camera.aspect = w / h;
    const { left, right, top, bottom } = this.inset;
    this.camera.setViewOffset(w, h, (right - left) / 2, (bottom - top) / 2, w, h);
  }

  update(dt, time) {
    if (this.blend) {
      this.blend.t += dt;
      const k = ease.smooth(clamp(this.blend.t / this.blend.duration));
      const to = this.blend.to || this.filmPose;
      this._apply(CameraRig.mix(this.blend.from, to, k));
      this.controls.target.copy(this.pose.target);
      if (this.blend.t >= this.blend.duration) this.blend = null;
      return;
    }
    if (this.mode === 'film' && this.filmPose) {
      const p = { ...this.filmPose };
      p.theta += Math.sin(time * 0.21) * 0.004; // the slight float of a real camera head
      p.phi += Math.sin(time * 0.17 + 1.3) * 0.003;
      this._apply(p);
      this.controls.target.copy(p.target);
      return;
    }
    this.controls.update();
    this.lens.focus = this.camera.position.distanceTo(this.controls.target);
  }
}
