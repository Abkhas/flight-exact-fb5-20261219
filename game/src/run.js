// The run: one entrant's whole rescue day. It holds the board, the boat's turnaround state,
// the scores, the feats and the people, and settles each sortie into a debrief. The screens
// read it; the flight screen only advances the session.
import { createSortieBoard, completeSortie, currentSortie, SORTIE_STATE } from './sortieBoard.js';
import { createScoreLedger, recordScore, ledgerSummary } from './scoreLedger.js';
import { createFeatLedger, recordFeats } from './featLedger.js';
import { scoreSortie, gradeFor } from './disciplineLadder.js';
import { createTurnaround, refitCards, buyRefit } from './turnaroundEconomy.js';
import { pickRefits } from './refitCatalog.js';
import { createRescueCast } from './rescueCast.js';
import { createSortieSession } from './sortieRun.js';
import { createRandom } from './seededRandom.js';
import { decisionSummary } from './sortieDecisions.js';
import { checklistScore } from './checklist.js';

export function createRun(options) {
  const random = createRandom(options.seed);
  const run = {
    seed: options.seed,
    board: createSortieBoard(),
    scores: createScoreLedger(),
    feats: createFeatLedger(),
    cast: createRescueCast(options.seed, random),
    turnaround: createTurnaround({ budget: 2600, fuel: 72, hull: 0.9, engine: 0.85, radio: 0.8 }),
    cards: [],
    debrief: null,
    finishedAll: false,
    gradeStreak: 0,
    sortieIndex: 0,
    summary() {
      return ledgerSummary(run.scores);
    },
  };
  run.cards = refitCards(pickRefits(run.turnaround), run.turnaround);
  return run;
}

/** Start the board's next sortie as a session, with the boat's current loadout. */
export function startNextSortie(run) {
  const entry = currentSortie(run.board);
  const turnaround = run.turnaround;
  const mission = entry.mission;
  const session = createSortieSession({
    mission,
    seed: run.seed + mission.id * 101,
    cast: run.cast,
    loadout: {
      fuel: Math.max(mission.fuel * 0.5, turnaround.fuel),
      engine: turnaround.engine,
      hull: turnaround.hull,
      radio: turnaround.radio,
    },
  });
  run.sortieIndex = mission.id;
  return session;
}

/** Buy one refit card by index at the turnaround, if it is affordable. */
export function buyCard(run, index) {
  const card = run.cards[index];
  if (!card) return false;
  const bought = buyRefit(run.turnaround, card);
  run.cards = refitCards(pickRefits(run.turnaround), run.turnaround);
  return bought;
}

/** Settle a finished session: ladder, grade, score, feats, board, people. */
export function finishSortie(run, session) {
  const landing = session.tracker.last;
  const check = checklistScore(session.checklist);
  const outcome = {
    rings: session.threading.passed,
    ringTotal: session.rings.length,
    deadRings: session.threading.dead,
    grade: landing?.grade ?? (session.wrecked ? 'CRASH' : 'FIRM'),
    landingPoints: landing?.points ?? 0,
    sink: landing?.sink ?? 0,
    bank: landing?.bank ?? 0,
    hops: session.state.hopCount,
    hullHit: session.hull.water > 0.05,
    rescued: session.rescued,
    lost: session.rescued === 0,
    bingoIgnored: session.bingoIgnored,
    checklistWrong: check.wrong,
    checklistRight: check.correct,
    engineHot: session.engine.temperature > 104,
    seconds: session.time,
  };
  const ladder = scoreSortie(outcome);
  const grade = gradeFor(ladder, session.wrecked);
  completeSortie(run.board, session.mission.id, grade, ladder.total);
  recordScore(run.scores, { mission: session.mission.name, points: ladder.total, grade, sortie: session.mission.id });

  run.gradeStreak = ['GREASER', 'SMOOTH', 'GOOD'].includes(grade) ? run.gradeStreak + 1 : 0;
  const stats = {
    rings: outcome.rings,
    deadRings: outcome.deadRings,
    grade,
    bingoHonoured: session.bingoHonoured,
    wall: session.wallMax,
    maxDowndraught: session.maxDowndraught,
    rescued: session.rescued,
    checklistWrong: check.wrong,
    checklistRight: check.correct,
    engineHot: outcome.engineHot,
    fuelAtEnd: session.fuel.litres,
    fronts: session.mission.front >= 3 ? 3 : session.mission.front,
    narrows: session.mission.kind === 'narrows',
    lighthouse: session.mission.kind === 'lighthouse' || session.mission.id >= 7,
    approachSpeed: session.state.airspeed * 1.94,
    gustAtTouchdown: session.weather.gust,
    afterDark: session.clock > 17 * 60,
    sortie: session.mission.id,
    gradeStreak: run.gradeStreak,
  };
  const newFeats = recordFeats(run.feats, stats, session.mission.id);

  // The turnaround after the sortie: fuel spent, hull used, engine heat kept.
  run.turnaround.fuel = Math.max(6, session.fuel.litres);
  run.turnaround.hull = Math.max(0.1, run.turnaround.hull - session.hull.water * 0.5 - (session.wrecked ? 0.3 : 0));
  run.turnaround.engine = Math.max(0.2, run.turnaround.engine - (session.engine.temperature > 104 ? 0.08 : 0.02));
  run.turnaround.budget = 2600;
  run.turnaround.spent = 0;
  run.turnaround.picks = [];
  run.cards = refitCards(pickRefits(run.turnaround), run.turnaround);

  run.finishedAll = run.board.missions.every((m) => m.state === SORTIE_STATE.FLOWN) || session.mission.id === 9;
  const debrief = {
    mission: session.mission.name,
    grade,
    score: ladder.total,
    seconds: session.time,
    ladder,
    recorded: session.wrecked ? '' : 'GREASER S250304 recorded',
    note: session.wrecked ? 'The boat is on the bottom. The crew will read the samples.' : `${decisionSummary(session.decisions)} · ${newFeats.length} new feats`,
    trace: session.trace,
  };
  run.debrief = debrief;
  return { debrief, grade, points: ladder.total };
}
