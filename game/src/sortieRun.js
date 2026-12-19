// One sortie, running: it holds the boat, the bay, the storm, the fuel, the engine, the hull,
// the ring ladder, the radio, the checklist and the clocks, and advances them together in fixed
// steps. The screens only read it and call its actions; nothing here touches the canvas.
import { TUNING } from './config.js';
import { createFlightState, buffetLevel, liftRatio, PHASE, stallSpeed, stepFlight } from './flightModel.js';
import { createEngineHealth, stepEngineHealth, createHullState, stepHull } from './engineHealth.js';
import { createFuelState, stepFuel } from './fuelPlanner.js';
import { createTurnCoordinator, stepTurnCoordinator, gyroDrift } from './turnCoordinator.js';
import { createStormFronts, sampleWeather } from './stormFronts.js';
import { createKarstWorld, HOME_PAD } from './karstWorld.js';
import { buildRings, pickupPoint } from './missions.js';
import { createRingThreading, stepRingThreading } from './ringThreading.js';
import { createRadio, radioCall, stepRadio } from './radioScript.js';
import { createChecklist } from './checklist.js';
import { createTouchdownTracker, recordTouchdown, trackApproach } from './touchdownRecorder.js';
import { createMissionGoals, updateGoals } from './missionGoals.js';
import { createSortieDecisions } from './sortieDecisions.js';
import { createChartPlotter, plotTrack } from './chartPlotter.js';
import { createDebriefTrace, recordTrace } from './debrief.js';
import { createCrashInvestigator, recordCrashSample } from './crashInvestigator.js';
import { createRescueCast } from './rescueCast.js';
import { createRandom } from './seededRandom.js';
import { clamp } from './mathUtil.js';

/**
 * Start a sortie.
 * options: { mission, seed, loadout: { fuel, engine, hull, radio } }
 */
export function createSortieSession(options) {
  const { mission } = options;
  const seed = options.seed ?? 1;
  const loadout = options.loadout ?? {};
  const random = createRandom(seed + mission.id);
  const storm = createStormFronts(seed);
  const world = createKarstWorld(seed);
  const rings = buildRings(mission, seed);
  const pickup = pickupPoint(mission, rings);

  const state = createFlightState({
    x: HOME_PAD.x - Math.sin((HOME_PAD.heading * Math.PI) / 180) * 260,
    z: HOME_PAD.z - Math.cos((HOME_PAD.heading * Math.PI) / 180) * 260,
    heading: HOME_PAD.heading,
    throttle: 0.35,
    airspeed: 14,
    onWater: true,
  });
  const fuel = createFuelState({ litres: Math.min(TUNING.fuelCapacity, loadout.fuel ?? mission.fuel) });
  const engine = createEngineHealth({ health: loadout.health ?? loadout.engine ?? 1, coolant: clamp((loadout.engine ?? 1) * 0.7 + 0.3, 0.3, 1) });
  const hull = createHullState({ integrity: loadout.hull ?? 1 });
  const tc = createTurnCoordinator();
  const threading = createRingThreading(rings);
  const radio = createRadio();
  const tracker = createTouchdownTracker();
  const goals = createMissionGoals(mission);
  const decisions = createSortieDecisions();
  const chart = createChartPlotter(seed);
  const trace = createDebriefTrace();
  const investigator = createCrashInvestigator();
  // A run's sorties share its cast, so the people brought home add up across the day.
  const cast = options.cast ?? createRescueCast(seed, random);

  return {
    mission,
    seed,
    random,
    storm,
    world,
    rings,
    pickup,
    state,
    fuel,
    engine,
    hull,
    tc,
    threading,
    radio,
    tracker,
    goals,
    decisions,
    chart,
    trace,
    investigator,
    cast,
    gyro: { drift: 0 },
    weather: sampleWeather(storm, state.x, state.z, 0),
    time: 0,
    clock: 4 * 60 + 47,
    view: 'cockpit',
    cameraMode: 'cockpit',
    finished: false,
    wrecked: false,
    rescued: 0,
    rescueTarget: 1,
    bingoHonoured: false,
    bingoIgnored: false,
    wasAtBingo: false,
    airborneOnce: false,
    maxDowndraught: 0,
    wallMax: 0,
    checklist: createChecklist({ speed: 14, stall: 24, sink: 0, gear: state.gear, flaps: state.flaps, altitude: state.y, fuel: 1 }),
    controls: { pitch: 0, roll: 0, throttleDelta: 0 },
  };
}

/** The distance home, for bingo and the chart. */
export function distanceHome(state) {
  return Math.hypot(state.x - HOME_PAD.x, state.z - HOME_PAD.z);
}

/**
 * Advance one fixed step.
 * input: { pitch, roll, throttleDelta }  autoFly: the shot director and attract mode fly it.
 */
export function advanceSortie(session, dt, input = {}) {
  if (session.finished) return session;
  const { state, engine, fuel, hull, tc } = session;
  const controls = {
    pitch: input.pitch ?? session.controls.pitch,
    roll: input.roll ?? session.controls.roll,
    throttleDelta: input.throttleDelta ?? session.controls.throttleDelta,
  };
  session.controls = controls;

  session.time += dt;
  session.clock += dt;
  const weather = sampleWeather(session.storm, state.x, state.z, session.time);
  session.weather = weather;
  session.storm.step(dt, session.time);
  session.maxDowndraught = Math.max(session.maxDowndraught, weather.downdraught);
  session.wallMax = Math.max(session.wallMax, weather.wall);

  // The boat.
  stepFlight(state, dt, controls, weather, engine);
  stepEngineHealth(engine, dt, state.throttle, state.airspeed, hull.water * 2);
  stepFuel(fuel, dt, state.throttle, engine.power);
  stepHull(hull, dt, state.onWater);
  stepTurnCoordinator(tc, dt, state.bank, state.airspeed, weather.gust * 3 - weather.downdraught * 0.4);
  gyroDrift(session.gyro, dt, state.bank);

  // The ladder.
  const ringResult = stepRingThreading(session.threading, state.x, state.z, state.y);
  if (ringResult === 'pass') radioCall(session.radio, 'ring', true);
  if (ringResult === 'dead') radioCall(session.radio, 'deadRing', true);
  if (ringResult === 'miss') radioCall(session.radio, 'missRing', true);

  // The pickup: close to the rescue point and low.
  const pickupDistance = Math.hypot(state.x - session.pickup.x, state.z - session.pickup.z);
  const atPickup = pickupDistance < 500 && state.y < 15 && !state.onWater;
  if (atPickup && session.rescued < session.rescueTarget) {
    session.rescued = session.rescueTarget;
    radioCall(session.radio, 'pickup');
    radioCall(session.radio, 'rescued');
    session.cast.markSaved(session.cast.forRole(session.mission.rescue));
  }

  // The warnings.
  if (session.threading.passed >= 1 && weather.wall > 0.6) radioCall(session.radio, 'wall');
  if (engine.temperature > 104) radioCall(session.radio, 'hotEngine', true);
  if (buffetLevel(state) > 0.1) radioCall(session.radio, 'stall', true);

  // Bingo: crossing it once sets the mode; ignoring it is a choice the debrief prices.
  const home = distanceHome(state);
  const bingoNow = fuel.litres < 18 + home * 0.02;
  if (bingoNow && !session.wasAtBingo) {
    session.wasAtBingo = true;
    radioCall(session.radio, 'bingo');
  }
  if (session.wasAtBingo && home < 400) {
    session.bingoHonoured = session.bingoHonoured || fuel.litres > 2;
  }
  if (session.wasAtBingo && home > 500 && fuel.litres < 8) session.bingoIgnored = true;

  // Touchdown: only after the boat has flown (leaving the water is not a landing).
  if (!state.onWater) session.airborneOnce = true;
  if (session.airborneOnce && state.onWater && state.airspeed > 6 && session.tracker.last === null) {
    const result = recordTouchdown(session.tracker, {
      sink: -state.verticalSpeed,
      speed: state.airspeed,
      bank: state.bank,
      pitch: state.pitch,
    }, distanceHome(state) < HOME_PAD.length);
    if (result.grade === 'CRASH') {
      session.wrecked = true;
      session.finished = true;
      radioCall(session.radio, 'crash');
    } else {
      radioCall(session.radio, 'touchdown');
    }
  }
  trackApproach(session.tracker, state);
  recordTrace(session.trace, state, dt);
  plotTrack(session.chart, state.x, state.z, dt);
  recordCrashSample(session.investigator, {
    sink: -state.verticalSpeed,
    speed: state.airspeed,
    bank: state.bank,
    hot: engine.temperature > 104,
  });
  stepRadio(session.radio, dt);
  updateGoals(session.goals, {
    rings: session.threading.passed,
    atPickup,
    landed: session.tracker.last !== null && state.onWater,
    wrecked: session.wrecked,
  });

  // The sortie ends when the boat is back on the water, slow, after it has flown: the landing
  // settles it, and the debrief prices whether the rescue was made.
  if (!session.finished && session.airborneOnce && state.onWater && state.airspeed < 15) {
    session.finished = true;
  }
  if (state.phase === PHASE.WRECKED) {
    session.wrecked = true;
    session.finished = true;
  }
  return session;
}

/** The short one-line status for the HUD: rings, fuel, the next thing. */
export function sortieStatus(session) {
  return `RING ${Math.min(session.threading.current + 1, session.rings.length)}/${session.rings.length} · FUEL ${Math.round(session.fuel.litres)} L · ${session.rescued > 0 ? 'RESCUEES ABOARD' : 'TO THE PICKUP'}`;
}

/**
 * The auto pilot the shot director and the attract mode fly with: take off from the lane, climb
 * through the ring ladder, come down to the pickup, then turn home and land. It only sets the
 * same controls a person has: pitch, roll and the throttle lever.
 */
export function autoPilot(session) {
  const { state, threading, rings, pickup } = session;
  const home = distanceHome(state);
  const ring = rings[threading.current];

  if (state.onWater && !session.airborneOnce) {
    return { pitch: 0.1, roll: 0, throttleDelta: 1 };
  }

  // After the ladder: reach the pickup, then turn home and settle onto the water.
  const ladderDone = threading.current >= rings.length;
  if (ladderDone && session.rescued === 0) {
    const bearing = ((Math.atan2(pickup.x - state.x, pickup.z - state.z) * 180) / Math.PI + 360) % 360;
    const diff = ((bearing - state.heading + 540) % 360) - 180;
    const distance = Math.hypot(pickup.x - state.x, pickup.z - state.z);
    const pitch = state.y > 12 ? -0.35 : 0.05;
    return { roll: clamp(diff / 30, -1, 1), pitch, throttleDelta: distance < 600 ? -0.4 : state.airspeed < 38 ? 0.4 : 0 };
  }
  const done = ladderDone || session.rescued > 0;
  if (done) {
    const bearing = ((Math.atan2(HOME_PAD.x - state.x, HOME_PAD.z - state.z) * 180) / Math.PI + 360) % 360;
    const diff = ((bearing - state.heading + 540) % 360) - 180;
    if (state.onWater) return { roll: clamp(diff / 35, -1, 1), pitch: 0, throttleDelta: -1 };
    if (home < 700) {
      const target = 3 + home * 0.02;
      const pitch = state.y > target ? -0.5 : -0.08;
      return { roll: clamp(diff / 35, -1, 1), pitch, throttleDelta: state.airspeed < 22 ? 0.3 : -0.7 };
    }
    // Homeward at a held height until the lane is under the nose.
    const hold = state.y < 40 ? 0.18 : state.y > 60 ? -0.12 : 0.02;
    return { roll: clamp(diff / 35, -1, 1), pitch: hold, throttleDelta: state.airspeed < 38 ? 0.4 : -0.1 };
  }

  // Out: aim at the pickup once the rings are done, else at the next ring.
  const target = ring ?? pickup;
  const bearing = ((Math.atan2(target.x - state.x, target.z - state.z) * 180) / Math.PI + 360) % 360;
  const diff = ((bearing - state.heading + 540) % 360) - 180;
  const targetAltitude = ring ? ring.y : 40;
  // Speed first, height second: a steep climb at low speed stalls the boat, so the climb is
  // only as steep as the speed can carry, and it levels off when the speed drops.
  const slow = state.airspeed < stallSpeed(state) + 8;
  const wantClimb = state.y < targetAltitude - 6;
  const wantDescent = state.y > targetAltitude + 6;
  const pitch = slow && wantClimb ? 0.04 : wantClimb ? 0.32 : wantDescent ? -0.3 : 0.04;
  // Hold a cruise the engine can keep: faster when slow, slower when hot.
  const hot = session.engine.temperature > 98;
  const throttleDelta = slow ? 1 : state.airspeed > 48 ? -0.5 : hot ? -0.3 : 0.05;
  return { pitch, roll: clamp(diff / 30, -1, 1), throttleDelta };
}

export { liftRatio, stallSpeed };
