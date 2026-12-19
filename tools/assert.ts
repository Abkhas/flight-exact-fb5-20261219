// Headless asserts for SQUALL LINE: the rules the game promises, checked without a browser.
// Every check runs the real module, so a failure here is a real disagreement in the game.
//   node tools/assert.ts
import { readInstruments } from '../game/src/instrumentPanel.js';
import { createFlightState } from '../game/src/flightModel.js';
import { createEngineHealth, engineIsHot } from '../game/src/engineHealth.js';
import { createFuelState, atBingo } from '../game/src/fuelPlanner.js';
import { createTurnCoordinator, stepTurnCoordinator, ballDisplacement } from '../game/src/turnCoordinator.js';
import { annunciatorCascade } from '../game/src/annunciatorCascade.js';
import { createChecklist, toggleChecklistItem, checklistScore } from '../game/src/checklist.js';
import { gradeLanding, createTouchdownRecorder, recordApproach, LANDING } from '../game/src/landingGrader.js';
import { createRingThreading, stepRingThreading } from '../game/src/ringThreading.js';
import { createSortieSession, advanceSortie, autoPilot } from '../game/src/sortieRun.js';
import { createRun, startNextSortie, finishSortie, buyCard } from '../game/src/run.js';
import { MISSIONS } from '../game/src/missions.js';
import { UNIT } from '../game/src/config.js';

let failures = 0;
let checks = 0;

function check(name, condition, detail = '') {
  checks += 1;
  if (condition) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
}

// ── the panel reads the model ──────────────────────────────────────────────────────────────
{
  const state = createFlightState();
  state.y = 40;
  state.airspeed = 40;
  state.heading = 123.4;
  state.verticalSpeed = 1.5;
  state.throttle = 0.6;
  const engine = createEngineHealth();
  const fuel = createFuelState();
  const ins = readInstruments({ state, engine, fuel, heading: state.heading, massFactor: 1, drift: 0 });
  check('airspeed dial = model x knots', Math.abs(ins.airspeed - state.airspeed * UNIT.KT) < 1e-9);
  check('altimeter dial = model x feet', Math.abs(ins.altitude - state.y * UNIT.FT) < 1e-9);
  check('V/S dial = model x fpm', Math.abs(ins.verticalSpeed - state.verticalSpeed * UNIT.FPM) < 1e-9);
  check('heading wraps to 0..360', ins.heading >= 0 && ins.heading < 360 && Math.abs(ins.heading - 123.4) < 1e-9);
  check('fuel dial = tank', ins.fuelLitres === fuel.litres);
  check('oil temperature = engine', ins.oilTemperature === engine.temperature);
  check('hot flag = engine over 104', ins.hot === engineIsHot(engine));
}

// ── the ball ──────────────────────────────────────────────────────────────────────────────
{
  const tc = createTurnCoordinator();
  stepTurnCoordinator(tc, 1, 0, 50, 0);
  check('wings level, no sideways force: ball centred', Math.abs(ballDisplacement(tc)) < 1e-9);
  stepTurnCoordinator(tc, 1, 20, 50, 0);
  check('a bank without the matching turn: ball swings out', ballDisplacement(tc) > 0.1, `${ballDisplacement(tc)}`);
  check('the ball never leaves the tube', Math.abs(ballDisplacement(stepTurnCoordinator(tc, 1, 89, 10, -80))) <= 1);
}

// ── the annunciator cascade ───────────────────────────────────────────────────────────────
{
  const state = createFlightState();
  state.airspeed = 40;
  const engine = createEngineHealth();
  const fuel = createFuelState({ litres: 4 });
  const base = { fuel, distanceHome: 9000, speed: 40, throttle: 0.6, enginePower: 1, gear: false, waterInHull: 0 };
  const lit = annunciatorCascade(base, state, engine);
  check('low fuel lights LOW FUEL', lit.includes('LOW FUEL'), lit.join(','));
  check('far from home with little fuel lights BINGO', lit.includes('BINGO'), lit.join(','));
  check('a healthy engine is not HOT ENG', !lit.includes('HOT ENG'));
  const hot = { ...engine, temperature: 110 };
  check('an engine over 104 lights HOT ENG', annunciatorCascade(base, state, hot).includes('HOT ENG'));
  check('a cold engine does not light HOT ENG', !annunciatorCascade(base, state, engine).includes('HOT ENG'));
  const gearState = { ...createFlightState(), airspeed: 40, gear: true };
  check('gear down lights GEAR', annunciatorCascade(base, gearState, engine).includes('GEAR'));
  check('an unstable approach lights GO AROUND', annunciatorCascade({ ...base, goAround: true }, state, engine).includes('GO AROUND'));
}

// ── the checklist ────────────────────────────────────────────────────────────────────────
{
  const items = createChecklist({ speed: 22, stall: 20, sink: 1, gear: true, flaps: 2, altitude: 60, fuel: 40 });
  const gear = items.find((item) => item.id === 'GEAR');
  check('gear down is a true item', gear.ok === true);
  toggleChecklistItem(items, 'GEAR');
  check('ticking a true item greens it', gear.ticked === true && gear.ok === true);
  const speed = items.find((item) => item.id === 'SPEED');
  toggleChecklistItem(items, 'SPEED');
  check('ticking a false item shows its consequence', speed.ticked && !speed.ok && speed.consequence.includes('stall'));
  const score = checklistScore(items);
  check('the checklist scores right and wrong ticks', score.correct === 1 && score.wrong === 1);
}

// ── bingo ────────────────────────────────────────────────────────────────────────────────
{
  const fuel = createFuelState({ litres: 30 });
  check('full tanks far from home: not bingo', !atBingo(fuel, 8000, 45, 0.6, 1));
  check('the same fuel close to home: not bingo', !atBingo(fuel, 800, 45, 0.6, 1));
  check('the reserve gone: bingo', atBingo(createFuelState({ litres: 2 }), 3000, 45, 0.6, 1));
}

// ── the landing grader ───────────────────────────────────────────────────────────────────
{
  const recorder = createTouchdownRecorder();
  for (let index = 0; index < 60; index += 1) recordApproach(recorder, { sink: 1, speed: 30 });
  const touch = { sink: 0.3, speed: 30, bank: 2, pitch: 4, onRunway: true };
  check('a soft touch, nose up, on the lane: GREASER', gradeLanding(recorder, touch, true).grade === LANDING.GREASER);
  check('a 3 m/s arrival: SKIP', gradeLanding(recorder, { ...touch, sink: 3 }, true).grade === LANDING.SKIP);
  check('a 5 m/s arrival: HARD', gradeLanding(recorder, { ...touch, sink: 5 }, true).grade === LANDING.HARD);
  check('an 8 m/s arrival: CRASH', gradeLanding(recorder, { ...touch, sink: 8 }, true).grade === LANDING.CRASH);
  check('a slow arrival: CRASH', gradeLanding(recorder, { ...touch, speed: 12 }, true).grade === LANDING.CRASH);
  check('off the lane is never better than FIRM', gradeLanding(recorder, touch, false).grade === LANDING.FIRM);
  check('a greaser is worth more than a hard arrival', gradeLanding(recorder, touch, true).points > gradeLanding(recorder, { ...touch, sink: 5 }, true).points);
}

// ── ring threading ──────────────────────────────────────────────────────────────────────
{
  const rings = [{ x: 0, z: 100, y: 50, radius: 20, label: '1.1', passed: false }, { x: 0, z: 200, y: 50, radius: 20, label: '1.2', passed: false }];
  const threading = createRingThreading(rings);
  check('a ring ahead is not passed early', stepRingThreading(threading, 0, 40, 30) === null);
  check('through the centre is a dead-centre pass', stepRingThreading(threading, 0, 100, 50) === 'dead' && threading.passed === 1 && threading.dead === 1);
  check('a ring left far behind at the wrong height is missed once', stepRingThreading(threading, 0, 400, 10) === 'miss' && threading.missed === 1);
  check('the same ring is not missed twice', stepRingThreading(threading, 0, 400, 10) === null && threading.missed === 1);
  check('the next ring is now current', threading.current === 1);
}

// ── deterministic sorties and runs ───────────────────────────────────────────────────────
{
  const flyOne = (mission, seed) => {
    const session = createSortieSession({ mission, seed });
    for (let index = 0; index < 60 * 700 && !session.finished; index += 1) advanceSortie(session, 1 / 60, autoPilot(session));
    return session;
  };
  const first = flyOne(MISSIONS[0], 5);
  const second = flyOne(MISSIONS[0], 5);
  check('the same seed flies the same sortie', first.state.x === second.state.x && first.state.y === second.state.y && first.clock === second.clock);
  check('the autopilot finishes a sortie', first.finished === true);
  check('the autopilot rescues the mission target', first.rescued === first.rescueTarget);
  check('the autopilot lands without wrecking', first.wrecked === false, `wrecked at ${first.state.x.toFixed(0)},${first.state.z.toFixed(0)}`);

  const runA = createRun({ seed: 9 });
  const runB = createRun({ seed: 9 });
  const fly = (run) => {
    const session = startNextSortie(run);
    for (let index = 0; index < 60 * 700 && !session.finished; index += 1) advanceSortie(session, 1 / 60, autoPilot(session));
    return finishSortie(run, session);
  };
  const resultA = fly(runA);
  const resultB = fly(runB);
  check('the same seed scores the same', resultA.points === resultB.points, `${resultA.points} vs ${resultB.points}`);

  // A whole run: every sortie lands (the engine must not cook itself on the takeoff run,
  // and the autopilot must not climb into a stall), and the people add up across it.
  const run = createRun({ seed: 20261228 });
  let landed = 0;
  for (let index = 0; index < 9; index += 1) {
    const session = startNextSortie(run);
    for (let step = 0; step < 60 * 700 && !session.finished; step += 1) advanceSortie(session, 1 / 60, autoPilot(session));
    if (session.finished && !session.wrecked) landed += 1;
    finishSortie(run, session);
    buyCard(run, 0);
  }
  check('every sortie of a run lands without wrecking', landed === 9, `${landed} of 9 landed`);
  check('the run brings its whole cast home', run.cast.savedCount() === run.cast.people.length, `${run.cast.savedCount()} of ${run.cast.people.length}`);
}

console.log(`\n${checks - failures}/${checks} checks passed`);
if (failures > 0) process.exit(1);
