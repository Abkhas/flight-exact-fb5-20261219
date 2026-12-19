// The ring threading: each ring is a gate; passing inside it counts, passing through its middle
// counts more. The ladder advances only on a pass, so a miss costs a turn back.
import { ringPass } from './runway.js';

export function createRingThreading(rings) {
  return { rings, current: 0, passed: 0, dead: 0, missed: 0, lastResult: null, missedThisRing: false };
}

/** Check the current ring against the boat; returns 'pass', 'dead', 'miss' or null. */
export function stepRingThreading(threading, x, z, y) {
  const ring = threading.rings[threading.current];
  if (!ring) return null;
  const check = ringPass(ring, x, z, y);
  const nearest = Math.hypot(x - ring.x, z - ring.z);
  if (check.inside) {
    threading.current += 1;
    threading.passed += 1;
    if (check.dead) threading.dead += 1;
    threading.missedThisRing = false;
    threading.lastResult = check.dead ? 'dead' : 'pass';
    return threading.lastResult;
  }
  // Far past the ring's plane without threading it: one miss per ring, and the ladder keeps it.
  if (nearest > ring.radius * 8 && !threading.missedThisRing) {
    threading.missed += 1;
    threading.missedThisRing = true;
    threading.lastResult = 'miss';
    return 'miss';
  }
  return null;
}

/** The bearing to the current ring, for the heading strip and the chart. */
export function currentRingBearing(threading, x, z) {
  const ring = threading.rings[threading.current];
  if (!ring) return null;
  const bearing = ((Math.atan2(ring.x - x, ring.z - z) * 180) / Math.PI + 360) % 360;
  return Number.isFinite(bearing) ? bearing : null;
}

export function currentRingDistance(threading, x, z) {
  const ring = threading.rings[threading.current];
  if (!ring) return null;
  return Math.hypot(ring.x - x, ring.z - z);
}
