// Small numeric helpers shared by the flight model, the instruments and the renderer.
export const TAU = Math.PI * 2;

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Frame-rate independent ease of `current` toward `target`. */
export function damp(current, target, rate, dt) {
  return lerp(current, target, 1 - Math.exp(-rate * dt));
}

export function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function approach(value, target, step) {
  if (value < target) return Math.min(value + step, target);
  return Math.max(value - step, target);
}

export function rad(degrees) {
  return (degrees * Math.PI) / 180;
}

export function deg(radians) {
  return (radians * 180) / Math.PI;
}

export function wrapDeg(degrees) {
  return ((degrees % 360) + 360) % 360;
}

/** The signed difference from `b` to `a`, in -180..180. */
export function wrap180(degrees) {
  const d = wrapDeg(degrees);
  return d > 180 ? d - 360 : d;
}

export function angleDiff(a, b) {
  return wrap180(a - b);
}

/** '4:47' from seconds. */
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function formatNumber(value) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function pad3(value) {
  return String(Math.max(0, Math.round(value))).padStart(3, '0');
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

export function compassName(heading) {
  return COMPASS[Math.round(wrapDeg(heading) / 22.5) % 16];
}
