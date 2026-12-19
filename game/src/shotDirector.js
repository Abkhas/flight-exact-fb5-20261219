// The shot director: ?shot=NAME stages a scene of the game itself for a screenshot, through
// the same models the game flies. Each shot builds a sortie, advances it with the autopilot,
// stages the details it is named for, then paints one sheet from the models' state. The page
// sets window.__shotReady when the frame is complete. Shots are named after their files.
import { createSortieSession, advanceSortie, autoPilot, distanceHome } from './sortieRun.js';
import { atBingo } from './fuelPlanner.js';
import { stallSpeed } from './flightModel.js';
import { MISSIONS } from './missions.js';
import { FRONT_NAMES } from './stormFronts.js';
import { DECISIONS } from './sortieDecisions.js';
import { REFITS } from './refitCatalog.js';
import { refitCards } from './turnaroundEconomy.js';
import { createRun, startNextSortie, finishSortie, buyCard } from './run.js';
import { createDebriefTrace } from './debrief.js';
import { currentRingBearing } from './ringThreading.js';
import { drawCoverSheet, drawCockpitSheet, drawTurnaroundSheet, drawHomeSheet } from './shotSheets.js';

export const SHOTS = {
  '1-last-light-on-rails': { mission: 9, note: 'COVER · chase · SORTIE 9/9 LAST LIGHT ON RAILS · x8 BINGO FUEL' },
  '2-medevac-final-approach': { mission: 4, note: 'COCKPIT · MEDEVAC FINAL APPROACH · GO AROUND' },
  '3-turnaround-pick-one': { mission: 5, note: 'TURNAROUND · PICK 1 OF 3' },
  '4-everyone-home': { mission: 9, note: 'EVERYONE HOME · debrief recorder · S grade' },
};

function fly(missionId, seconds, seed) {
  const mission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
  const session = createSortieSession({ mission, seed });
  for (let index = 0; index < seconds * 60; index += 1) {
    if (session.finished) break;
    advanceSortie(session, 1 / 60, autoPilot(session));
  }
  return session;
}

/** A whole-run recorder trace, sampled from nine sorties flown in order. */
function runTrace(seed) {
  const trace = createDebriefTrace();
  for (const mission of MISSIONS) {
    const session = createSortieSession({ mission, seed: seed + mission.id * 101 });
    for (let index = 0; index < 60 * 180; index += 1) {
      advanceSortie(session, 1 / 60, autoPilot(session));
      if (index % 30 === 0) {
        trace.altitude.push(session.state.y);
        trace.speed.push(session.state.airspeed);
        trace.sink.push(Math.max(0, -session.state.verticalSpeed));
      }
    }
  }
  return trace;
}

export function directShot(name) {
  const shot = SHOTS[name];
  if (!shot) return null;
  const seed = 20261219 + shot.mission;

  if (name === '4-everyone-home') {
    // The run's own record, settled: nine sorties scored, everyone home.
    const run = createRun({ seed });
    const sorties = [];
    for (let index = 0; index < 9; index += 1) {
      const session = startNextSortie(run);
      for (let step = 0; step < 60 * 700 && !session.finished; step += 1) advanceSortie(session, 1 / 60, autoPilot(session));
      finishSortie(run, session);
      const entry = run.scores.rows[run.scores.rows.length - 1];
      sorties.push({ sortie: entry.sortie, mission: entry.mission, grade: entry.grade, points: entry.points });
      buyCard(run, 0);
    }
    const people = run.cast.people.map((person) => ({ name: person.name, role: person.role, saved: person.saved }));
    // The last sortie's ladder is the run's closing readout.
    const rungs = run.debrief?.ladder?.rungs ?? [];
    const best = run.scores.rows.reduce((top, row) => (row.points > top.points ? row : top), run.scores.rows[0]);
    return {
      shot,
      sheet: 'home',
      scene: {
        trace: runTrace(seed),
        sorties,
        people,
        feats: run.feats.earned.size,
        saved: run.cast.savedCount(),
        total: run.scores.total,
        rungs,
        clock: '19:52',
        best: { ...best, section: best.mission === 'HEAVEN' ? 'TYPHOON EDGE CLEARED' : 'ALL RINGS THREADED' },
      },
    };
  }

  if (name === '3-turnaround-pick-one') {
    const session = fly(shot.mission, 40, seed);
    session.hull.integrity = 0.42;
    session.fuel.litres = 18;
    session.engine.health = 0.7;
    const turnaround = { budget: 1800, fuel: session.fuel.litres, hull: session.hull.integrity, engine: session.engine.health, radio: 0.9, spent: 0, picks: [] };
    const cards = refitCards(REFITS.slice(0, 3), turnaround);
    const minutes = 23;
    return { shot, sheet: 'turnaround', scene: { cards, turnaround, minutes, sortie: shot.mission, rescued: session.rescued, score: 74200, clock: '18:05' } };
  }

  if (name === '2-medevac-final-approach') {
    const session = fly(shot.mission, 50, seed);
    session.state.y = 26;
    session.state.airspeed = 18;
    session.state.throttle = 0.25;
    session.state.gear = true;
    session.state.flaps = 2;
    session.state.bank = 4;
    session.state.heading = 241;
    session.state.verticalSpeed = -3.6;
    session.fuel.litres = 19;
    session.decisions.pending = DECISIONS.find((d) => d.id === 'push');
    session.checklist.forEach((item) => { item.ticked = false; });
    for (const id of ['GEAR', 'SINK']) {
      const item = session.checklist.find((entry) => entry.id === id);
      if (item && item.ok) item.ticked = true;
    }
    const values = sheetValues(session, 20261228);
    return { shot, sheet: 'cockpit', scene: { ...values, checklist: session.checklist, goals: session.goals.goals, bearing: currentRingBearing(session.threading, session.state.x, session.state.z), radioLine: 'Medevac boat, HaiAu07 is on final. Keep the pad lights on.' } };
  }

  // 1: the cover. The brief's frame: 141 KIAS / 74 ft / 242, the ball off centre, the
  // downdraught, the checklist part-run, bingo fuel and the go-around priced.
  const session = fly(shot.mission, 90, seed);
  const ms = (kias) => kias / 1.943844;
  session.state.airspeed = ms(141);
  session.state.y = 74 / 3.28084;
  session.state.heading = 242;
  session.state.bank = 16;
  session.state.pitch = -2.5;
  session.state.throttle = 0.58;
  session.state.verticalSpeed = -3.6;
  session.state.gear = true;
  session.state.flaps = 2;
  session.fuel.litres = 22;
  session.engine.temperature = 99;
  session.engine.coolant = 0.6;
  session.engine.power = 0.86;
  session.weather = { ...session.weather, downdraught: 5.5, gust: 0.32, wall: 2.8, rain: 0.7, seaState: 4 };
  session.gyro.drift = -3.1;
  session.tc.turnRate = 1.6;
  session.tc.slip = 3.4;
  session.tc.ball = 0.42;
  session.wasAtBingo = true;
  session.checklist.forEach((item) => { item.ticked = false; });
  for (const id of ['GEAR', 'SINK', 'SPEED']) {
    const item = session.checklist.find((entry) => entry.id === id);
    if (item) item.ticked = true;
  }
  session.decisions.pending = DECISIONS.find((d) => d.id === 'push');
  return {
    shot,
    sheet: 'cover',
    session,
    scene: {
      world: session.world,
      fronts: FRONT_NAMES.map((frontName) => ({ name: frontName })),
      goals: session.goals.goals,
      bearing: currentRingBearing(session.threading, session.state.x, session.state.z),
      ringsPassed: session.threading.passed,
      deadRings: session.threading.dead,
      values: sheetValues(session, seed),
      radioLine: 'HaiAu07, you are at bingo. Reserve is all you have beyond home.',
    },
  };
}

/** Every number a sheet prints, read from the session and its models. */
function sheetValues(session, seed) {
  // Bingo is the fuel model's own test: just enough left to get home with the reserve.
  const bingo = atBingo(session.fuel, distanceHome(session.state), session.state.airspeed, session.state.throttle, session.engine.power);
  const clock = 4 * 60 + 47 + Math.round(session.time / 60);
  const landfall = 18 * 60 + 42;
  return {
    mission: session.mission.name,
    ringTotal: session.rings.length,
    clock: `${String(Math.floor((clock % 1440) / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`,
    landfall: `${String(Math.floor(landfall / 60)).padStart(2, '0')}:${String(landfall % 60).padStart(2, '0')}`,
    rescued: `${session.rescued}/${session.rescueTarget}`,
    rescuedCount: session.rescued,
    score: Math.max(0, Math.round(session.threading.passed * 2400 + session.time * 6)),
    speed: session.state.airspeed * 1.943844,
    altitude: session.state.y * 3.28084,
    heading: session.state.heading,
    bank: session.state.bank,
    sink: -session.state.verticalSpeed,
    stall: Math.round(stallSpeed(session.state) * 1.943844),
    stallWarn: session.state.airspeed < stallSpeed(session.state) + 3,
    ball: session.tc.ball,
    throttle: session.state.throttle,
    fuel: session.fuel.litres,
    bingo,
    home: distanceHome(session.state),
    hull: session.hull.integrity,
    water: session.hull.water,
    engine: session.engine.health,
    hot: session.engine.temperature > 104,
    gear: session.state.gear,
    flaps: session.state.flaps > 0,
    goAround: session.state.airspeed > 46 || (session.state.y < 40 && -session.state.verticalSpeed > 4.5),
    gust: session.weather.gust,
    wall: Math.min(4, 1 + (session.storm.fronts.find((front) => front.name === 'TYPHOON EDGE')?.strength ?? 0) * 2),
  };
}
