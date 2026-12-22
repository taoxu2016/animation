import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import * as S from './shaders.js';

/**
 * The film look, in five steps:
 *   scene (HDR, multisampled) -> contact shading -> depth of field -> bloom -> grade
 *
 * The grade is AgX tone mapping plus contrast, vignette and fine grain. Keeping it
 * here means every episode is finished the same way.
 */
export class Pipeline {
  constructor(renderer) {
    this.renderer = renderer;
    this.quad = new FullScreenQuad();
    this.look = { exposure: 1.3, contrast: 1.24, saturation: 1.12, bloom: 0.34, vignette: 0.42, grain: 0.022, ao: 1.0 };
    this.features = { ao: true, dof: true, samples: 4 };
    this.fade = 0; // 0 = picture, 1 = black; used by scene transitions
    this.flash = 0; // push towards signal light during a dive between scales
    this.size = new THREE.Vector2();

    const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this._half = half;
    this.main = this._makeMain(4);
    this.aoA = new THREE.WebGLRenderTarget(1, 1, { ...half, type: THREE.UnsignedByteType });
    this.aoB = this.aoA.clone();
    this.dof = new THREE.WebGLRenderTarget(1, 1, half);
    this.mips = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(1, 1, half));

    const cam = { uNear: { value: 1 }, uFar: { value: 100 }, uProj: { value: new THREE.Vector2() }, uTexel: { value: new THREE.Vector2() } };
    this.mAo = S.material(S.AO, { tDepth: null, uRadius: 1.2, ...cam });
    this.mAoBlur = S.material(S.AO_BLUR, { tAo: null, tDepth: null, uDir: new THREE.Vector2(), ...cam });
    this.mDof = S.material(S.DOF, { tColor: null, tDepth: null, tAo: null, uFocus: 50, uAperture: 0, uMaxBlur: 8, uAoOn: 1, ...cam });
    this.mDown = S.material(S.DOWN, { tColor: null, uTexel: new THREE.Vector2(), uFirst: 0 });
    this.mUp = S.material(S.UP, { tColor: null, uTexel: new THREE.Vector2(), uScale: 1 });
    this.mUp.blending = THREE.CustomBlending;
    this.mUp.blendSrc = this.mUp.blendDst = THREE.OneFactor;
    this.mUp.transparent = true;
    this.mGrade = S.material(S.GRADE, {
      tColor: null, tDof: null, tBloom: null, tDepth: null, tAo: null, uFocus: 50, uAperture: 0, uAoOn: 1, uDofOn: 1,
      uBloom: 0.5, toneMappingExposure: 1, uContrast: 1, uSaturation: 1, uVignette: 0.3, uGrain: 0.02, uTime: 0, uFade: 0, uFlash: 0,
      uAspect: 1, ...cam,
    });
  }

  _makeMain(samples) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    rt.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    return rt;
  }

  setSamples(n) {
    if (this.features.samples === n) return;
    this.features.samples = n;
    const { x, y } = this.size;
    this.main.dispose();
    this.main = this._makeMain(n);
    this.main.setSize(x, y);
  }

  setSize(w, h) {
    this.size.set(w, h);
    this.main.setSize(w, h);
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    this.aoA.setSize(hw, hh); this.aoB.setSize(hw, hh); this.dof.setSize(hw, hh);
    this.mips.forEach((m, i) => m.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
  }

  _pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  }

  render(scene, camera, lens, time) {
    const { renderer: r, look } = this;
    const auto = r.autoClear;
    r.setRenderTarget(this.main);
    r.clear();
    r.render(scene, camera);

    const depth = this.main.depthTexture;
    const e = camera.projectionMatrix.elements;
    for (const m of [this.mAo, this.mAoBlur, this.mDof, this.mGrade]) {
      m.uniforms.uNear.value = camera.near; m.uniforms.uFar.value = camera.far;
      m.uniforms.uProj.value.set(1 / e[0], 1 / e[5]);
      m.uniforms.uTexel.value.set(1 / this.aoA.width, 1 / this.aoA.height);
      m.uniforms.tDepth.value = depth;
    }
    r.autoClear = false;

    const aoOn = this.features.ao && look.ao > 0;
    if (aoOn) {
      this._pass(this.mAo, this.aoA);
      this.mAoBlur.uniforms.tAo.value = this.aoA.texture;
      this.mAoBlur.uniforms.uDir.value.set(1, 0);
      this._pass(this.mAoBlur, this.aoB);
      this.mAoBlur.uniforms.tAo.value = this.aoB.texture;
      this.mAoBlur.uniforms.uDir.value.set(0, 1);
      this._pass(this.mAoBlur, this.aoA);
    }

    const D = this.mDof.uniforms;
    D.tColor.value = this.main.texture; D.tAo.value = this.aoA.texture; D.uAoOn.value = aoOn ? look.ao : 0;
    D.uFocus.value = lens.focus; D.uAperture.value = this.features.dof ? lens.aperture : 0;
    D.uMaxBlur.value = this.dof.height * 0.0125;
    this._pass(this.mDof, this.dof);

    // bloom: progressive down and up, wide and soft
    this.mDown.uniforms.uFirst.value = 1;
    let src = this.dof;
    for (let i = 1; i < this.mips.length; i++) {
      this.mDown.uniforms.tColor.value = src.texture;
      this.mDown.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this._pass(this.mDown, this.mips[i]);
      this.mDown.uniforms.uFirst.value = 0;
      src = this.mips[i];
    }
    for (let i = this.mips.length - 1; i > 1; i--) {
      this.mUp.uniforms.tColor.value = this.mips[i].texture;
      this.mUp.uniforms.uTexel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      this._pass(this.mUp, this.mips[i - 1]);
    }

    const G = this.mGrade.uniforms;
    G.tColor.value = this.main.texture; G.tDof.value = this.dof.texture; G.tBloom.value = this.mips[1].texture;
    G.tAo.value = this.aoA.texture; G.uAoOn.value = aoOn ? look.ao : 0;
    G.uFocus.value = lens.focus; G.uAperture.value = lens.aperture; G.uDofOn.value = this.features.dof ? 1 : 0;
    G.uBloom.value = look.bloom; G.toneMappingExposure.value = look.exposure;
    G.uContrast.value = look.contrast; G.uSaturation.value = look.saturation;
    G.uVignette.value = look.vignette; G.uGrain.value = look.grain; G.uTime.value = time % 97;
    G.uFade.value = this.fade; G.uFlash.value = this.flash; G.uAspect.value = this.size.x / this.size.y;
    this._pass(this.mGrade, null);
    r.autoClear = auto;
  }

  dispose() {
    for (const t of [this.main, this.aoA, this.aoB, this.dof, ...this.mips]) t.dispose();
    this.quad.dispose();
  }
}
