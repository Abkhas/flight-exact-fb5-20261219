// The bay as one thing: the karst world, the home water lane, the lighthouse and the junk
// anchorage, built from a seed. The run and the screens share it.
import { createKarstWorld, HOME_PAD, JUNK_ANCHORAGE, LIGHTHOUSE } from './karstWorld.js';

export function createBay(seed) {
  const world = createKarstWorld(seed);
  return {
    world,
    home: HOME_PAD,
    lighthouse: LIGHTHOUSE,
    junkAnchorage: JUNK_ANCHORAGE,
    seed,
  };
}

/** The nearest karst tower to a point and its distance: for the narrows and the crash text. */
export function nearestKarst(bay, x, z) {
  let best = null;
  let bestDistance = Infinity;
  for (const karst of bay.world.karsts) {
    const distance = Math.hypot(karst.x - x, karst.z - z);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = karst;
    }
  }
  return { karst: best, distance: bestDistance };
}
