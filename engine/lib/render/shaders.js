import * as THREE from 'three';

/** Screen-space shaders used by Pipeline.js. */

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function material(fragmentShader, uniforms) {
  const u = {};
  for (const [k, v] of Object.entries(uniforms)) u[k] = v && typeof v === 'object' && 'value' in v ? { value: v.value?.clone?.() ?? v.value } : { value: v };
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
}

const CAMERA = /* glsl */ `
  uniform sampler2D tDepth; uniform float uNear, uFar; uniform vec2 uProj, uTexel; varying vec2 vUv;
  float viewZ(vec2 uv) { float d = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
`;

const COC = /* glsl */ `
  // signed circle of confusion, -1 (near) .. 1 (far); thin-lens shape with a small sharp zone
  float coc(float z, float focus, float aperture) {
    float c = aperture * (z - focus) / z;
    return clamp(sign(c) * max(0.0, abs(c) - 0.06), -1.0, 1.0);
  }
`;

/** Contact shading from depth: 12 taps on a spiral, normals rebuilt from depth. */
export const AO = /* glsl */ `
  ${CAMERA}
  uniform float uRadius;
  vec3 pos(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2.0 - 1.0) * uProj * z, -z); }
  void main() {
    vec3 p = pos(vUv);
    if (-p.z > uFar * 0.9) { gl_FragColor = vec4(1.0); return; }
    vec3 r = pos(vUv + vec2(uTexel.x, 0.0)) - p, l = p - pos(vUv - vec2(uTexel.x, 0.0));
    vec3 u = pos(vUv + vec2(0.0, uTexel.y)) - p, d = p - pos(vUv - vec2(0.0, uTexel.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
    float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
    float occ = 0.0;
    vec2 scale = uRadius / (-p.z) / uProj * 0.5;
    scale = min(scale, vec2(0.12));
    for (int i = 0; i < 12; i++) {
      float f = (float(i) + 0.5) / 12.0, a = float(i) * 2.399963 + spin;
      vec3 q = pos(vUv + vec2(cos(a), sin(a)) * f * scale) - p;
      float len = length(q) + 1e-4;
      float range = smoothstep(uRadius * 2.0, uRadius * 0.4, len);
      occ += max(0.0, dot(n, q) / len - 0.12) * range;
    }
    gl_FragColor = vec4(vec3(pow(clamp(1.0 - occ / 12.0 * 2.1, 0.0, 1.0), 1.35)), 1.0);
  }`;

export const AO_BLUR = /* glsl */ `
  ${CAMERA}
  uniform sampler2D tAo; uniform vec2 uDir;
  void main() {
    float z = viewZ(vUv), sum = 0.0, w = 0.0;
    for (int i = -3; i <= 3; i++) {
      vec2 uv = vUv + uDir * uTexel * float(i);
      float k = exp(-abs(viewZ(uv) - z) * 2.5) * (1.0 - abs(float(i)) * 0.2);
      sum += texture2D(tAo, uv).r * k; w += k;
    }
    gl_FragColor = vec4(vec3(sum / max(w, 1e-4)), 1.0);
  }`;

/** Golden-spiral gather at half resolution. Alpha carries the blur amount. */
export const DOF = /* glsl */ `
  ${CAMERA} ${COC}
  uniform sampler2D tColor, tAo; uniform float uFocus, uAperture, uMaxBlur, uAoOn;
  vec3 col(vec2 uv) { return min(texture2D(tColor, uv).rgb, vec3(12.0)) * mix(1.0, texture2D(tAo, uv).r, uAoOn); }
  void main() {
    float z = viewZ(vUv);
    vec3 sum = col(vUv);
    if (uAperture < 0.001) { gl_FragColor = vec4(sum, 0.0); return; }
    float own = abs(coc(z, uFocus, uAperture)) * uMaxBlur, total = 1.0, peak = own;
    float rad = 0.8;
    for (int i = 0; i < 40; i++) {
      rad += 0.8 / rad;
      if (rad > uMaxBlur) break;
      float a = float(i) * 2.399963;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * uTexel * rad;
      float sz = viewZ(uv), s = abs(coc(sz, uFocus, uAperture)) * uMaxBlur;
      if (sz > z) s = min(s, own * 2.0);
      float m = smoothstep(rad - 0.6, rad + 0.6, s);
      sum += mix(sum / total, col(uv), m);
      peak = max(peak, s * m);
      total += 1.0;
    }
    gl_FragColor = vec4(sum / total, clamp(peak / uMaxBlur, 0.0, 1.0));
  }`;

export const DOWN = /* glsl */ `
  uniform sampler2D tColor; uniform vec2 uTexel; uniform float uFirst; varying vec2 vUv;
  vec3 s(float x, float y) {
    vec3 c = min(texture2D(tColor, vUv + vec2(x, y) * uTexel).rgb, vec3(5.0));
    if (uFirst > 0.5) {
      float l = max(c.r, max(c.g, c.b));
      c *= smoothstep(0.95, 2.4, l);
      c /= 1.0 + 0.12 * l; // tame single bright pixels
    }
    return c;
  }
  void main() {
    vec3 c = s(0.0, 0.0) * 0.125;
    c += (s(-1.0,-1.0) + s(1.0,-1.0) + s(-1.0,1.0) + s(1.0,1.0)) * 0.125;
    c += (s(-2.0,0.0) + s(2.0,0.0) + s(0.0,-2.0) + s(0.0,2.0)) * 0.0625;
    c += (s(-2.0,-2.0) + s(2.0,-2.0) + s(-2.0,2.0) + s(2.0,2.0)) * 0.03125;
    gl_FragColor = vec4(c, 1.0);
  }`;

export const UP = /* glsl */ `
  uniform sampler2D tColor; uniform vec2 uTexel; uniform float uScale; varying vec2 vUv;
  void main() {
    vec2 t = uTexel; vec3 c = texture2D(tColor, vUv).rgb * 4.0;
    c += (texture2D(tColor, vUv + vec2(t.x,0.0)).rgb + texture2D(tColor, vUv - vec2(t.x,0.0)).rgb
        + texture2D(tColor, vUv + vec2(0.0,t.y)).rgb + texture2D(tColor, vUv - vec2(0.0,t.y)).rgb) * 2.0;
    c += texture2D(tColor, vUv + t).rgb + texture2D(tColor, vUv - t).rgb
       + texture2D(tColor, vUv + vec2(t.x,-t.y)).rgb + texture2D(tColor, vUv + vec2(-t.x,t.y)).rgb;
    gl_FragColor = vec4(c / 16.0 * uScale, 1.0);
  }`;

export const GRADE = /* glsl */ `
  ${CAMERA} ${COC}
  #include <tonemapping_pars_fragment>
  uniform sampler2D tColor, tDof, tBloom, tAo;
  uniform float uFocus, uAperture, uAoOn, uDofOn, uBloom, uContrast, uSaturation, uVignette, uGrain, uTime, uFade, uFlash, uAspect;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    vec3 c = texture2D(tColor, vUv).rgb * mix(1.0, texture2D(tAo, vUv).r, uAoOn);
    if (uDofOn > 0.5) {
      vec4 b = texture2D(tDof, vUv);
      float own = abs(coc(viewZ(vUv), uFocus, uAperture));
      c = mix(c, b.rgb, smoothstep(0.03, 0.22, max(own, b.a)));
    }
    c += texture2D(tBloom, vUv).rgb * uBloom;
    vec2 q = (vUv - 0.5) * vec2(mix(1.0, uAspect, 0.4), 1.0);
    c *= 1.0 - uVignette * smoothstep(0.18, 0.95, length(q) * 1.35);
    c += vec3(0.35, 0.83, 1.0) * uFlash * (0.25 + 1.6 * exp(-dot(q, q) * 7.0));
    c = AgXToneMapping(c);
    c = pow(c, vec3(1.0 / 2.2));                       // grade in display space
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, uSaturation);
    c = clamp((c - 0.42) * uContrast + 0.42, 0.0, 1.0);
    c += (hash(gl_FragCoord.xy + uTime * 61.0) - 0.5) * uGrain;
    gl_FragColor = vec4(c * (1.0 - uFade), 1.0);
  }`;
