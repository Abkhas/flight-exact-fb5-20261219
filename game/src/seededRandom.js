// Deterministic randomness: every sortie, island and screenshot is generated from a seed, so
// the same seed always gives the same bay, the same gusts and the same frames.
import { lerp } from './mathUtil.js';

export function hashString(text) {
  let h = 2166136261 >>> 0;
  for (let index = 0; index < text.length; index += 1) {
    h ^= text.charCodeAt(index);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: a small fast generator with a reproducible stream per seed. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, lo, hi) {
  return lo + (hi - lo) * random();
}

export function randomInt(random, lo, hi) {
  return lo + Math.floor(random() * (hi - lo + 1));
}

export function randomPick(random, list) {
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

/** Smooth 2D value noise in 0..1, for gust fields and coastline jitter. */
export function createNoise2D(seed) {
  const hash = (i, j) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 144269504)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const fade = (t) => t * t * (3 - 2 * t);
  return function noise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
  };
}
