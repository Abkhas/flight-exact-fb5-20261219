// The feat ledger: the run's 20 feats, earned by what the boat did, kept for every sortie so
// far. A feat is a small named achievement with a condition the game can check and a line for
// the debrief; the ledger never invents one.
export const FEATS = [
  { id: 'first-ring', name: 'First Ring', test: (s) => s.rings >= 1, line: 'A ring threaded.' },
  { id: 'dead-centre', name: 'Perfect Thread', test: (s) => s.deadRings >= 1, line: 'A ring hit dead centre.' },
  { id: 'greaser', name: 'Greaser', test: (s) => s.grade === 'GREASER', line: 'A landing no one heard.' },
  { id: 'smooth', name: 'Smooth Touch', test: (s) => s.grade === 'SMOOTH' || s.grade === 'GREASER', line: 'A landing that read as what it was.' },
  { id: 'bingo-return', name: 'Bingo Bravo', test: (s) => s.bingoHonoured, line: 'Turned for home at bingo, and made it.' },
  { id: 'storm-wall', name: 'Into the Wall', test: (s) => s.wall >= 0.6, line: 'Flew into the heaviest of a squall wall.' },
  { id: 'downdraught', name: 'Held in the Downdraught', test: (s) => s.maxDowndraught >= 4, line: 'Lost more than 4 m/s to a downdraught and flew out of it.' },
  { id: 'everyone', name: 'Everyone Aboard', test: (s) => s.rescued > 0, line: 'Brought someone home.' },
  { id: 'no-hop', name: 'No Hop', test: (s) => s.grade !== 'SKIP' && s.grade !== 'WRECK', line: 'Touched down without skipping.' },
  { id: 'check-clean', name: 'Checklist Clean', test: (s) => s.checklistWrong === 0 && s.checklistRight >= 3, line: 'Ticked the water landing right.' },
  { id: 'cool-head', name: 'Cool Head', test: (s) => !s.engineHot, line: 'Never let the engine cook.' },
  { id: 'low-fuel', name: 'Dry Tank', test: (s) => s.fuelAtEnd < 12, line: 'Landed with almost nothing left.' },
  { id: 'three-fronts', name: 'Three Fronts', test: (s) => s.fronts >= 3, line: 'Flew all three storm fronts in one sortie.' },
  { id: 'narrows', name: 'Narrows Threader', test: (s) => s.narrows === true, line: 'Threaded the karst gap.' },
  { id: 'lighthouse', name: 'Lamp Lit', test: (s) => s.lighthouse === true, line: 'Reached the lighthouse in the outer edge.' },
  { id: 'fast-approach', name: 'Hot Approach', test: (s) => s.approachSpeed > 110, line: 'Came in over 110 knots and still stopped.' },
  { id: 'crosswind', name: 'Crosswind Landing', test: (s) => s.gustAtTouchdown > 0.7, line: 'Landed in the gust, ball off centre.' },
  { id: 'night', name: 'Last Light', test: (s) => s.afterDark === true, line: 'Flew home after the light went.' },
  { id: 'full-run', name: 'Everyone Home', test: (s) => s.sortie === 9, line: 'The last sortie flown.' },
  { id: 'streak', name: 'Streak', test: (s) => s.gradeStreak >= 3, line: 'Three landings in a row graded SMOOTH or better.' },
];

export function createFeatLedger() {
  return { earned: new Map() };
}

/** Check every feat against one sortie's stats and record the new ones. */
export function recordFeats(ledger, stats, sortieNumber) {
  const newlyEarned = [];
  for (const feat of FEATS) {
    if (ledger.earned.has(feat.id)) continue;
    let holds = false;
    try {
      holds = feat.test(stats) === true;
    } catch {
      holds = false;
    }
    if (holds) {
      ledger.earned.set(feat.id, { sortie: sortieNumber, line: feat.line });
      newlyEarned.push(feat);
    }
  }
  return newlyEarned;
}

export function featCount(ledger) {
  return ledger.earned.size;
}
