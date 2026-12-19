// The flight model: one function that turns the controls and the weather into the next state of
// the boat. It has no drawing in it, so the same code flies in the browser and in the headless
// asserts. Units are SI: metres, m/s, radians; the instruments convert for display.
import { TUNING } from './config.js';
import { clamp, damp, rad } from './mathUtil.js';

export const PHASE = {
  WATER: 'water',
  TAKEOFF: 'takeoff',
  AIRBORNE: 'airborne',
  SKIP: 'skip',
  WRECKED: 'wrecked',
  LANDED: 'landed',
};

export function createFlightState(overrides = {}) {
  return {
    x: 0,
    z: 0,
    y: 0,
    heading: 0,
    airspeed: 0,
    verticalSpeed: 0,
    bank: 0,
    pitch: 0,
    throttle: 0,
    gear: false,
    flaps: 0,
    phase: PHASE.WATER,
    onWater: true,
    hopCount: 0,
    hopTimer: 0,
    overspeed: false,
    ...overrides,
  };
}

/** Stall speed for the current flap setting, m/s. */
export function stallSpeed(state, massFactor = 1) {
  const base = TUNING.stallClean - state.flaps * TUNING.stallFlap;
  return base * Math.sqrt(massFactor);
}

/** The lift available at `speed` relative to what level flight needs: under 1 means sinking. */
export function liftRatio(state, speed = state.airspeed, massFactor = 1) {
  return (speed * speed) / (stallSpeed(state, massFactor) ** 2);
}

/** How hard the buffet shakes: 0 above stall speed, up to 1 well below it. */
export function buffetLevel(state, speed = state.airspeed, massFactor = 1) {
  const ratio = liftRatio(state, speed, massFactor);
  if (ratio >= 1) return 0;
  return clamp((1 - ratio) * 2.2, 0, 1);
}

/**
 * Advance the flight model by dt seconds.
 * controls: { pitch: -1..1, roll: -1..1, throttleDelta }
 * weather:  { windX, windZ, gust, downdraught, seaState }
 * engine:   { power: 0..1 }  (thrust available, after damage)
 */
export function stepFlight(state, dt, controls, weather, engine) {
  const pitch = controls.pitch ?? 0;
  const roll = controls.roll ?? 0;
  const throttleDelta = controls.throttleDelta ?? 0;
  const throttleTarget = clamp(state.throttle + throttleDelta * dt * 0.5, 0, 1);
  state.throttle = throttleTarget;
  const gust = weather.gust ?? 0;
  const downdraught = weather.downdraught ?? 0;

  // The wing: bank from the stick, limited by speed, held against by the gust.
  const maxBank = TUNING.maxBank;
  const bankTarget = clamp(roll * maxBank + gust * 6, -maxBank, maxBank);
  state.bank = damp(state.bank, state.onWater ? 0 : bankTarget, TUNING.bankRate / 60, dt);

  // Heading turns with bank, faster at speed: a coordinated turn.
  const speedFactor = clamp(state.airspeed / 45, 0.15, 1.4);
  const turnRate = (Math.sin(rad(state.bank)) * TUNING.turnScale * speedFactor * 9.81) / Math.max(20, state.airspeed);
  state.heading += (turnRate * dt * 180) / Math.PI;

  // The boat's motion over the water or through the air.
  const head = rad(state.heading);
  const forwardX = Math.sin(head);
  const forwardZ = Math.cos(head);

  if (state.onWater) {
    const drag = TUNING.waterDragBase + state.airspeed * TUNING.waterDragSpeed;
    const thrust = engine.power * state.throttle * TUNING.thrust;
    state.airspeed = Math.max(0, state.airspeed + (thrust - drag * state.airspeed) * dt);
    const lift = liftRatio(state);
    if (state.airspeed > TUNING.takeoffSpeed && lift > 1.05) {
      state.onWater = false;
      state.phase = PHASE.AIRBORNE;
    }
    state.y = 0;
    state.verticalSpeed = 0;
    state.pitch = damp(state.pitch, -2, 2, dt);
    state.x += forwardX * state.airspeed * dt;
    state.z += forwardZ * state.airspeed * dt;
    return;
  }

  // In the air: thrust, drag with gear and flaps, a climb that costs speed.
  const thrust = engine.power * state.throttle * TUNING.thrust;
  const dragCd = TUNING.cd0 + (state.gear ? TUNING.gearDrag : 0) + state.flaps * TUNING.flapDrag;
  const drag = dragCd * state.airspeed * state.airspeed;
  const climbDemand = Math.max(0, pitch) * 0.9;
  state.airspeed = Math.max(0, state.airspeed + (thrust - drag - climbDemand) * dt);

  const lift = liftRatio(state);
  const sinkBase = lift >= 1 ? 0 : -(1 - lift) * 9;
  const climb = lift >= 1 ? (pitch > 0 ? pitch * 4.5 : -0.3) : sinkBase + pitch * 1.5;
  state.verticalSpeed = damp(state.verticalSpeed, climb - downdraught, 3, dt);
  state.y = Math.max(0, state.y + state.verticalSpeed * dt);
  state.pitch = damp(state.pitch, pitch * 14 + (state.verticalSpeed > 0 ? 4 : -4), 4, dt);

  state.x += (forwardX * state.airspeed + (weather.windX ?? 0)) * dt;
  state.z += (forwardZ * state.airspeed + (weather.windZ ?? 0)) * dt;

  if (state.y <= 0 && state.verticalSpeed < 0) {
    // Touchdown on the water: firm is fine, hard skips, very hard wrecks.
    const descent = -state.verticalSpeed;
    state.y = 0;
    if (descent > 6.5 || state.airspeed < 20) {
      state.onWater = true;
      state.phase = state.airspeed < 20 ? PHASE.WRECKED : PHASE.WATER;
    } else if (descent > 2.6) {
      state.hopCount += 1;
      state.phase = PHASE.SKIP;
      state.verticalSpeed = 2.2;
      state.y = 0.4;
      state.airspeed *= 0.88;
    } else {
      state.onWater = true;
      state.phase = PHASE.WATER;
      state.hopCount = 0;
    }
  }
  return state;
}
