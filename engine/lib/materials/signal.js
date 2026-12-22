import * as THREE from 'three';
import { SIGNAL } from './palette.js';

/**
 * The look of electricity in this series. One GLSL function decides how a pulse
 * looks, and traces, links, cables and architecture blocks all use it.
 *
 *   data     irregular packets: some slots are empty, like bits
 *   control  short, regular ticks, the same on every lane
 *   power    a slow, continuous swell with no gaps
 *
 * Speed is in scene units per second. At system scale (1 unit = 1 cm) the default
 * of 15 is one billionth of the real speed in a circuit board, about 15 cm per
 * nanosecond.
 */
export const KIND = { data: 0, control: 1, power: 2 };
export const SIGNAL_SPEED = 15;

export const PULSE_GLSL = /* glsl */ `
  float oicHash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
  float oicPulse(float u, float lane, float t, float spacing, float kind) {
    if (kind > 1.5) return pow(0.5 + 0.5 * sin((u - t * 0.45) * 6.2832 / (spacing * 1.6)), 7.0);
    float shift = kind < 0.5 ? oicHash(vec2(lane * 91.7, 3.1)) : 0.0;
    float x = (u - t) / spacing + shift;
    float cell = floor(x), f = fract(x);
    float len = kind < 0.5 ? 0.42 : 0.2;
    float body = smoothstep(1.0 - len, 1.0, f) * smoothstep(1.0, 0.965, f);
    float bit = kind < 0.5 ? step(0.34, oicHash(vec2(cell, lane * 53.0))) : 1.0;
    return body * bit;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime, uSpeed, uSpacing, uKind, uLevel, uIdle, uGain, uFront, uReveal, uDim, uRound;
  uniform vec3 uColor;
  varying float vU, vV, vLane, vLen;
  ${PULSE_GLSL}
  float dither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }
  void main() {
    float across = 1.0 - smoothstep(0.35, 1.0, abs(vV));
    if (uRound > 0.5) across = pow(max(0.0, 1.0 - vV * vV), 1.5);
    float p = oicPulse(vU, vLane, uTime * uSpeed, uSpacing, uKind);
    float front = smoothstep(uFront, uFront - 0.06, vU / max(vLen, 1e-4));
    float a = (uIdle + p * uGain) * uLevel * front * across * (1.0 - 0.85 * uDim) * uReveal;
    if (a < 0.002) discard;
    vec3 c = mix(uColor, vec3(1.0), clamp(p * 0.35, 0.0, 0.35));
    gl_FragColor = vec4(c * a, 1.0);
  }
`;

function base({ kind = 'data', color, speed, spacing = 3, idle = 0.1, gain = 2.6, round = false } = {}, fx) {
  return {
    transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 }, uSpeed: { value: speed ?? SIGNAL_SPEED }, uSpacing: { value: spacing },
      uKind: { value: KIND[kind] }, uColor: { value: new THREE.Color(color || SIGNAL[kind]) },
      uLevel: { value: 0 }, uIdle: { value: idle }, uGain: { value: gain }, uFront: { value: 1.1 },
      uRound: { value: round ? 1 : 0 },
      uReveal: fx?.uReveal ?? { value: 1 }, uDim: fx?.uDim ?? { value: 0 },
    },
    fragmentShader: FRAGMENT,
  };
}

/** For ribbon geometry from geometry/routes.js. */
export function traceMaterial(options, fx) {
  return new THREE.ShaderMaterial({
    ...base(options, fx),
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      attribute float aU, aV, aLane, aLen;
      varying float vU, vV, vLane, vLen;
      void main() {
        vU = aU; vV = aV; vLane = aLane; vLen = aLen;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
  });
}

/** For animation/links.js: lanes that hang between two moving anchors and face the camera. */
export function linkMaterial(options, fx) {
  const b = base({ round: true, ...options }, fx);
  b.uniforms.uP = { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) };
  b.uniforms.uAx = { value: new THREE.Vector3(1, 0, 0) };
  b.uniforms.uAy = { value: new THREE.Vector3(0, 1, 0) };
  b.uniforms.uBx = { value: new THREE.Vector3(1, 0, 0) };
  b.uniforms.uBy = { value: new THREE.Vector3(0, 1, 0) };
  b.uniforms.uWidth = { value: options?.width ?? 0.05 };
  b.uniforms.uTotal = { value: 1 };
  return new THREE.ShaderMaterial({
    ...b,
    vertexShader: /* glsl */ `
      attribute float aU, aV, aLane;
      attribute vec2 aFrom, aTo;
      uniform vec3 uP[4], uAx, uAy, uBx, uBy;
      uniform float uWidth, uTotal;
      varying float vU, vV, vLane, vLen;
      void main() {
        vec3 a = uAx * aFrom.x + uAy * aFrom.y, b = uBx * aTo.x + uBy * aTo.y;
        vec3 p0 = uP[0] + a, p1 = uP[1] + a, p2 = uP[2] + b, p3 = uP[3] + b;
        float t = aU, s = 1.0 - t;
        vec3 p = s*s*s*p0 + 3.0*s*s*t*p1 + 3.0*s*t*t*p2 + t*t*t*p3;
        vec3 d = 3.0*s*s*(p1-p0) + 6.0*s*t*(p2-p1) + 3.0*t*t*(p3-p2);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vec3 dv = normalize((modelViewMatrix * vec4(d + 1e-5, 0.0)).xyz);
        vec3 side = normalize(cross(dv, normalize(-mv.xyz)));
        // never thinner than about a pixel, so distant links do not shimmer
        float w = max(uWidth, -mv.z * 0.0011);
        mv.xyz += side * aV * w;
        vU = aU * uTotal; vV = aV; vLane = aLane; vLen = uTotal;
        gl_Position = projectionMatrix * mv;
      }`,
  });
}
