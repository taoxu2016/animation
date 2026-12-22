import * as THREE from 'three';
import { LIGHT, SURFACE } from '../materials/palette.js';

/**
 * The studio every episode is shot in: a dark room, long soft strip lights that
 * draw clean reflections on metal, one shadow-casting key and a cool rim.
 *
 * `radius` is roughly the size of the subject. Everything scales with it, so the
 * same light works on a computer and on a single transistor.
 */
export class Studio {
  constructor(renderer, scene, { radius = 40, floor = null, shadow = 2048 } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'studio';
    scene.add(this.group);
    scene.environment = environment(renderer);
    scene.environmentIntensity = 1.05;
    this.radius = radius;

    // A spot with a wide soft edge: the subject stands in a pool of light, the room falls away.
    const key = (this.key = new THREE.SpotLight(LIGHT.key, 5.2, 0, 0.42, 0.85, 0));
    key.position.set(radius * 1.35, radius * 2.0, radius * 3.3);
    key.target.position.set(radius * 0.05, -radius * 0.1, radius * 0.1);
    key.castShadow = true;
    key.shadow.mapSize.set(shadow, shadow);
    key.shadow.camera.near = radius * 1.8;
    key.shadow.camera.far = radius * 7;
    key.shadow.normalBias = radius * 0.0012;
    key.shadow.bias = -0.0006;
    key.shadow.radius = 3.5;
    key.shadow.intensity = 0.92;

    const rim = (this.rim = new THREE.DirectionalLight(LIGHT.rim, 0.75));
    rim.position.set(-radius * 1.7, radius * 0.75, -radius * 1.1);
    const fill = (this.fill = new THREE.HemisphereLight(LIGHT.rim, LIGHT.bounce, 0.5));
    this.group.add(key, key.target, rim, rim.target, fill);

    this.backdrop = backdrop(radius * 7);
    this.group.add(this.backdrop);
    if (floor !== null) this.group.add((this.floor = makeFloor(radius, floor)));
    this.group.add((this.motes = motes(radius)));
  }

  update(time) { this.motes.material.uniforms.uTime.value = time; }

  dispose() {
    this.group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    this.key.shadow.map?.dispose();
    this.group.removeFromParent();
  }
}

let envCache = null;
/** Image-based light built from emissive panels, so no HDR file has to be loaded. */
function environment(renderer) {
  if (envCache) return envCache;
  const room = new THREE.Scene();
  room.background = new THREE.Color('#14171b');
  const panel = (w, h, color, power, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  // Series cameras sit slightly above and to the side, so each panel is placed where
  // the faces they look at will mirror it: front faces see the left front, tops the back.
  panel(9, 4, '#fff4e8', 7, [2, 9, 3.5]);          // overhead soft box
  panel(4.2, 9, '#fbf7f2', 3.4, [-6.5, 2.2, 7.5]); // tall soft box, front left
  panel(3.2, 7, '#ffffff', 3.0, [6.5, 2.4, 8]);    // its partner, front right
  panel(1.2, 11, '#ffffff', 6, [10, 2.5, 1]);      // right edge strip
  panel(0.8, 9, '#c9e0f7', 6, [-10, 2, -1]);       // left cool strip
  panel(12, 1.6, '#d3e4f4', 1.9, [-3, 2.6, -10]);  // back line, seen in top faces
  panel(3, 6, '#dfe6ec', 2.2, [8, 1.5, -7]);       // right back, seen in side faces
  panel(12, 5, '#3c4247', 0.8, [0, -7, 2]);        // floor bounce
  panel(3, 1.4, '#ffcfa3', 3, [7, -4, -6]);        // small warm accent
  const pmrem = new THREE.PMREMGenerator(renderer);
  envCache = pmrem.fromScene(room, 0.02, 0.1, 60).texture;
  pmrem.dispose();
  room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return envCache;
}

function backdrop(r) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { a: { value: new THREE.Color(SURFACE.void) }, b: { value: new THREE.Color(SURFACE.haze) }, uLift: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 d; uniform vec3 a, b; uniform float uLift;
      void main() {
        vec3 n = normalize(d);
        float glow = exp(-pow(n.y * 2.2 - 0.05, 2.0)) * (0.55 + 0.45 * smoothstep(-0.6, 0.9, dot(n, normalize(vec3(-0.55, 0.1, -0.8)))));
        gl_FragColor = vec4(mix(a, b, glow) * (0.8 + glow * 1.5) * uLift, 1.0);
      }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m);
  s.renderOrder = -10;
  return s;
}

/** A dark, softly polished floor that fades into the room. */
function makeFloor(radius, y) {
  const m = new THREE.MeshStandardMaterial({ color: SURFACE.floor, roughness: 0.9, metalness: 0.0, transparent: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uR = { value: radius * 3.2 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform float uR;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a = 1.0 - smoothstep(0.2, 0.95, length(vP) / uR);\n#include <opaque_fragment>');
  };
  const f = new THREE.Mesh(new THREE.CircleGeometry(radius * 3.2, 64), m);
  f.rotation.x = -Math.PI / 2;
  f.position.y = y;
  f.receiveShadow = true;
  return f;
}

/** Dust in the light. Barely visible, but it gives the empty air some depth. */
function motes(radius, count = 160) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), s = new Float32Array(count);
  let h = 1;
  const rand = () => ((h = (h * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    p.set([(rand() - 0.5) * radius * 3.6, (rand() - 0.5) * radius * 2.4, (rand() - 0.5) * radius * 3.6], i * 3);
    s[i] = rand();
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uTime: { value: 0 }, uR: { value: radius } },
    vertexShader: /* glsl */ `
      attribute float aS; uniform float uTime, uR; varying float vA;
      void main() {
        vec3 p = position + uR * 0.05 * vec3(sin(uTime * 0.11 + aS * 40.0), sin(uTime * 0.07 + aS * 90.0), cos(uTime * 0.09 + aS * 60.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((1.0 + aS * 2.0) * uR * 1.6 / -mv.z, 1.0, 5.0);
        vA = (0.04 + 0.1 * aS) * smoothstep(uR * 0.3, uR * 0.9, -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.62, 0.8, 1.0) * vA * smoothstep(0.5, 0.0, d), 1.0); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}
