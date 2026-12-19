// The instrument panel: what each gauge reads, worked out from the flight model. Every number
// the dials show comes from here, so the panel and the cockpit view can never disagree.
import { UNIT, TUNING } from './config.js';
import { buffetLevel, liftRatio, stallSpeed } from './flightModel.js';
import { enduranceMinutes } from './fuelPlanner.js';
import { wrapDeg } from './mathUtil.js';

/**
 * Read every instrument from the model.
 * context: { state, engine, fuel, heading, massFactor, gearTransit, flapsTransit, drift }
 */
export function readInstruments(context) {
  const { state, engine, fuel } = context;
  const massFactor = context.massFactor ?? 1;
  const speed = state.airspeed;
  const stall = stallSpeed(state, massFactor);
  return {
    airspeed: speed * UNIT.KT,
    airspeedKmh: speed * 3.6,
    stallAirspeed: stall * UNIT.KT,
    altitude: state.y * UNIT.FT,
    heading: wrapDeg(context.heading ?? state.heading),
    verticalSpeed: state.verticalSpeed * UNIT.FPM,
    throttle: state.throttle,
    rpm: 1800 + state.throttle * 900,
    manifold: 15 + state.throttle * 15,
    oilTemperature: engine.temperature,
    oilPressure: 40 + engine.power * 30 - (engine.temperature > 104 ? 10 : 0),
    coolant: engine.coolant,
    enginePower: engine.power,
    fuelLitres: fuel.litres,
    fuelEndurance: enduranceMinutes(fuel, state.throttle, engine.power),
    bank: state.bank,
    pitch: state.pitch,
    gear: state.gear,
    flaps: state.flaps,
    buffet: buffetLevel(state, speed, massFactor),
    lift: liftRatio(state, speed, massFactor),
    hot: engine.temperature > 104,
    drift: context.drift ?? 0,
    maxSpeed: TUNING.maxSpeed * UNIT.KT,
  };
}

/** The PAPI lamps for the approach: how many white (high) vs red (low). */
export function papiLamps(altitudeFt, distanceM, glideFt) {
  const error = altitudeFt - glideFt;
  if (error > 60) return { white: 4 };
  if (error > 30) return { white: 3 };
  if (error > -30) return { white: 2 };
  if (error > -60) return { white: 1 };
  return { white: 0 };
}
