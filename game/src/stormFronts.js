// The storm fronts: three walls of rain that roll across the bay, each with gust cells (stronger
// in patches), downdraught columns (sink under the wall's edge) and a sea state that rises with
// the wind. The map's fronts drift, so the same sortie crosses them at the same places.
import { clamp, lerp } from './mathUtil.js';
import { createNoise2D } from './seededRandom.js';

export const FRONT_NAMES = ['FIRST WALL', 'THE MIDDLE', 'TYPHOON EDGE'];

export function createStormFronts(seed) {
  const noise = createNoise2D(seed);
  const fronts = [
    { name: FRONT_NAMES[0], x: 3000, z: 6500, radius: 3200, strength: 0.55, drift: 40 },
    { name: FRONT_NAMES[1], x: -4200, z: 12500, radius: 3800, strength: 0.75, drift: 55 },
    { name: FRONT_NAMES[2], x: 3600, z: 19000, radius: 4200, strength: 1.0, drift: 70 },
  ];
  return {
    fronts,
    noise,
    /** Advance the fronts; the typhoon edge creeps faster. */
    step(dt, time) {
      for (const front of fronts) front.z += front.drift * dt * 0.1;
    },
  };
}

/**
 * The weather at a point: wind vector, gust, downdraught and sea state. In a front's wall the
 * gust is high and the downdraught strongest at its inner edge; between fronts the bay is only
 * breezy. `time` moves the cells so they are not static.
 */
export function sampleWeather(storm, x, z, time) {
  let gust = 0.08;
  let downdraught = 0;
  let wall = 0;
  let rain = 0;
  for (const front of storm.fronts) {
    const dx = x - front.x;
    const dz = z - front.z;
    const distance = Math.hypot(dx, dz);
    if (distance > front.radius * 1.6) continue;
    const inside = 1 - clamp(distance / front.radius, 0, 1);
    const edge = 1 - Math.abs(inside - 0.18) * 3.2;
    const cell = storm.noise(x * 0.0009 + time * 0.01, z * 0.0009);
    const strength = front.strength * clamp(inside * 1.4 + cell * 0.5, 0, 1.3);
    gust += strength * 1.1;
    downdraught += Math.max(0, edge) * front.strength * (0.6 + cell * 0.9);
    wall = Math.max(wall, clamp(inside * 1.6, 0, 1));
    rain = Math.max(rain, clamp(inside * 1.8 + cell * 0.4, 0, 1));
  }
  const windSpeed = 6 + gust * 14;
  const windAngle = (storm.noise(time * 0.01, 0) * 360 - 180) * 0.6 + 200;
  const windRadians = (windAngle * Math.PI) / 180;
  return {
    windX: Math.sin(windRadians) * windSpeed,
    windZ: Math.cos(windRadians) * windSpeed,
    gust,
    downdraught: downdraught * 7,
    seaState: 1 + gust * 4.2,
    wall,
    rain,
    seaHeight: lerp(0.4, 2.6, clamp(gust, 0, 1)),
  };
}

/** How far into the wall the aircraft is: 0 clear, 1 in the heaviest rain. */
export function wallDistance(storm, x, z) {
  let nearest = Infinity;
  for (const front of storm.fronts) nearest = Math.min(nearest, Math.hypot(x - front.x, z - front.z));
  return nearest;
}
