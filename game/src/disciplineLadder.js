// The discipline ladder: how a sortie is scored, rung by rung. Each rung adds or takes points
// and is shown in the debrief, so the number at the end is a sum you can read, not a verdict
// from nowhere.
export function createLadder() {
  return { rungs: [], total: 0 };
}

export function addRung(ladder, id, label, points, detail = '') {
  ladder.rungs.push({ id, label, points, detail });
  ladder.total += points;
  return ladder;
}

/** Standard rungs for one sortie, from what happened. */
export function scoreSortie(outcome) {
  const ladder = createLadder();
  addRung(ladder, 'rings', 'Rings threaded', outcome.rings * 1200, `${outcome.rings} of ${outcome.ringTotal}`);
  if (outcome.deadRings > 0) addRung(ladder, 'dead', 'Dead-centre rings', outcome.deadRings * 400, 'inside the ring hit exactly');
  addRung(ladder, 'grade', `Landing: ${outcome.grade}`, outcome.landingPoints, `sink ${outcome.sink.toFixed(1)} m/s, bank ${Math.round(outcome.bank)}°`);
  if (outcome.hops > 0) addRung(ladder, 'hops', 'Skipped on touchdown', -outcome.hops * 350, `${outcome.hops} hop${outcome.hops === 1 ? '' : 's'}`);
  if (outcome.hullHit) addRung(ladder, 'hull', 'Hull hit the water hard', -900, 'water in the hull');
  if (outcome.rescued) addRung(ladder, 'rescue', 'Everyone aboard', 2500, `${outcome.rescued} home`);
  if (outcome.lost) addRung(ladder, 'lost', 'Someone left in the water', -3000, 'turnaround: go back');
  if (outcome.bingoIgnored) addRung(ladder, 'bingo', 'Flew past bingo', -1200, 'the reserve was spent');
  if (outcome.checklistWrong > 0) addRung(ladder, 'check', 'Checklist ticked wrong', -150 * outcome.checklistWrong, 'the panel said no');
  if (outcome.checklistRight > 0) addRung(ladder, 'check2', 'Checklist ticked right', 80 * outcome.checklistRight);
  if (outcome.engineHot) addRung(ladder, 'hot', 'Engine ran hot', -700, 'over 104 C');
  addRung(ladder, 'time', 'Time', -Math.round(outcome.seconds * 2), `${Math.round(outcome.seconds)} s aloft`);
  return ladder;
}

/** The grade letter for a completed sortie. */
export function gradeFor(ladder, wrecked) {
  if (wrecked) return 'WRECK';
  const total = ladder.total;
  if (total >= 12000) return 'GREASER';
  if (total >= 9000) return 'GOOD';
  if (total >= 6000) return 'FAIR';
  return 'ROUGH';
}
