/** Small numeric helpers shared by geometry, animation and camera code. */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const remap = (v, a, b) => clamp((v - a) / (b - a || 1e-6));

/** Hardware is authored in millimetres; one scene unit at system scale is 1 cm. */
export const mm = (v) => v / 10;

/** Frame-rate independent smoothing. `rate` is roughly "how many times per second". */
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));

export const ease = {
  linear: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  /** Quintic: zero velocity and zero acceleration at both ends. Default for cameras. */
  smooth: (t) => t * t * t * (t * (t * 6 - 15) + 10),
};

/** Seeded random numbers, so a scene looks identical on every load and every render. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.int = (a, b) => Math.floor(next.range(a, b + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}
