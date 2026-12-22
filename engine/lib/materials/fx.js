import * as THREE from 'three';
import { SIGNAL } from './palette.js';

/**
 * The effect layer. Each component owns one set of these uniforms and every one
 * of its materials reads them, which is what makes fade, dim, highlight and
 * cutaway available on all components without any per-component work.
 */
export function createFx() {
  return {
    uReveal: { value: 1 },
    uDim: { value: 0 },
    uRim: { value: 0 },
    uRimColor: { value: new THREE.Color(SIGNAL.data) },
    uCutOn: { value: 0 },
    uCutPlane: { value: new THREE.Vector4(1, 0, 0, 0) }, // world space: keep where dot(n,p) < w
    uCutColor: { value: new THREE.Color('#12303d') },
  };
}

export const FX_PARS = /* glsl */ `
  uniform float uReveal, uDim, uRim, uCutOn;
  uniform vec3 uRimColor, uCutColor;
  uniform vec4 uCutPlane;
  varying vec3 vFxWorld;
  float fxDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }
  void fxDiscard() {
    if (uReveal < 0.999 && fxDither() > uReveal) discard;
    if (uCutOn > 0.5 && dot(uCutPlane.xyz, vFxWorld) > uCutPlane.w) discard;
  }
`;

const VERTEX_WORLD = /* glsl */ `
  #include <project_vertex>
  vec4 fxPos = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    fxPos = instanceMatrix * fxPos;
  #endif
  vFxWorld = (modelMatrix * fxPos).xyz;
`;

const FRAGMENT_LIGHT = /* glsl */ `
  {
    float fxEdge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6);
    outgoingLight *= mix(1.0, 0.16, uDim);
    outgoingLight += uRimColor * uRim * (0.025 + 0.9 * fxEdge);
    #ifdef OIC_GLASS
      outgoingLight = min(outgoingLight * 0.16, vec3(0.13)); // coated glass: faint reflections, no burnt-out lamps
    #endif
    // Seen from behind at a cut, the inside of a closed shell reads as solid material.
    if (uCutOn > 0.5 && !gl_FrontFacing) outgoingLight = uCutColor + diffuseColor.rgb * 0.25;
  }
  #include <opaque_fragment>
`;

/** Bind a standard or physical material to a component's effect uniforms. */
export function applyFx(material, fx) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, fx);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFxWorld;')
      .replace('#include <project_vertex>', VERTEX_WORLD);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FX_PARS}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  fxDiscard();')
      .replace('#include <opaque_fragment>', FRAGMENT_LIGHT);
  };
  material.customProgramCacheKey = () => 'oic-fx';
  material.userData.fx = fx;
  return material;
}
