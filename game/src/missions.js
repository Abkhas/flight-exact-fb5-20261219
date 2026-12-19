// The 9 sorties of the rescue run: three storm fronts, each with three sorties, 18 stages in
// all. A mission says where the ring ladder leads, who is waiting, how much fuel the boat leaves
// with and what the storm is doing, and what counts as home.
import { createRandom, randomRange } from './seededRandom.js';

export const MISSION_KINDS = {
  CHECK: 'check',
  NARROWS: 'narrows',
  STORM: 'storm',
  MEDEVAC: 'medevac',
  LOST_JUNK: 'lost junk',
  SUPPLY: 'supply',
  LIGHTHOUSE: 'lighthouse',
  HEAVEN: 'heaven',
  LAST: 'last',
};

/**
 * The nine sorties. Each has two stages (a ring ladder out, and a landing or a pickup home),
 * so the run is 9 sorties, 18 stages, 3 storm fronts, across the day.
 */
export const MISSIONS = [
  { id: 1, kind: MISSION_KINDS.CHECK, name: 'CHECK RIDE', front: 1, rescue: 'fisherman', fuel: 88, rings: 4, note: 'A dawn check of the boat before the weather turns.' },
  { id: 2, kind: MISSION_KINDS.NARROWS, name: 'THE NARROWS', front: 1, rescue: 'pearl diver', fuel: 84, rings: 5, note: 'Thread the karst gaps and pick up a diver under her cage.' },
  { id: 3, kind: MISSION_KINDS.STORM, name: 'FIRST WALL', front: 1, rescue: 'cargo hand', fuel: 80, rings: 5, note: 'The first squall line: fly it on the instruments.' },
  { id: 4, kind: MISSION_KINDS.MEDEVAC, name: 'MEDEVAC', front: 2, rescue: 'medic', fuel: 78, rings: 5, note: 'A crushed leg on a barge: land smooth.' },
  { id: 5, kind: MISSION_KINDS.LOST_JUNK, name: 'LOST JUNK', front: 2, rescue: 'child', fuel: 74, rings: 6, note: 'A junk has drifted off the chart in the middle wall.' },
  { id: 6, kind: MISSION_KINDS.SUPPLY, name: 'SUPPLY', front: 2, rescue: 'lighthouse keeper', fuel: 70, rings: 5, note: 'Batteries and water to the lighthouse: heavy, and it shows.' },
  { id: 7, kind: MISSION_KINDS.LIGHTHOUSE, name: 'LIGHTHOUSE', front: 3, rescue: 'lighthouse keeper', fuel: 66, rings: 6, note: 'The lamp is out in the typhoon edge.' },
  { id: 8, kind: MISSION_KINDS.HEAVEN, name: 'HEAVEN', front: 3, rescue: 'child', fuel: 62, rings: 6, note: 'The last rooftops at the outer islets, before the eye.' },
  { id: 9, kind: MISSION_KINDS.LAST, name: 'LAST LIGHT', front: 3, rescue: 'medic', fuel: 58, rings: 7, note: 'One boat, one lamp, one runway: bring everyone home.' },
];

/** The ring ladder for a mission: a curve out from home, bending over the bay into the front. */
export function buildRings(mission, seed) {
  const random = createRandom(seed + mission.id * 7919);
  const rings = [];
  const count = mission.rings;
  const bend = randomRange(random, -1, 1);
  for (let index = 0; index < count; index += 1) {
    const t = (index + 1) / count;
    const distance = 800 + t * (2400 + mission.front * 700);
    const bearing = 60 + bend * 40 + Math.sin(t * Math.PI * 1.2) * 30 + mission.id * 9;
    const radians = (bearing * Math.PI) / 180;
    rings.push({
      x: Math.sin(radians) * distance,
      z: Math.cos(radians) * distance,
      y: 32 + Math.sin(t * Math.PI) * 52 + randomRange(random, -8, 8),
      radius: 34 - t * 10,
      label: `${mission.id}.${index + 1}`,
    });
  }
  return rings;
}

/** Where a mission's pickup waits, near its last ring. */
export function pickupPoint(mission, rings) {
  const last = rings[rings.length - 1];
  return { x: last.x + 180, z: last.z + 120, y: 0 };
}

/** The summary the board shows: the mission in one line. */
export function missionSummary(mission) {
  return `${mission.name}: ${mission.note}`;
}
