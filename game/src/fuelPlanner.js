// The fuel planner: litres left, litres a minute at this power, endurance, range and the fuel
// needed (plus reserve) to reach home. The bingo decision reads it: fly on past bingo and the
// reserve you were keeping is now the margin you are spending.
import { TUNING } from './config.js';
import { clamp } from './mathUtil.js';

export function createFuelState(overrides = {}) {
  return { litres: TUNING.fuelCapacity, capacity: TUNING.fuelCapacity, burned: 0, ...overrides };
}

/** Litres a minute at this throttle and engine power. */
export function burnRate(throttle, enginePower = 1) {
  return (TUNING.fuelBurnIdle + throttle * TUNING.fuelBurnPower) * 60 * (0.6 + enginePower * 0.4);
}

export function stepFuel(fuel, dt, throttle, enginePower) {
  const used = burnRate(throttle, enginePower) * (dt / 60);
  fuel.litres = clamp(fuel.litres - used, 0, fuel.capacity);
  fuel.burned += used;
  return fuel;
}

/** Minutes of flight left at this power. */
export function enduranceMinutes(fuel, throttle, enginePower) {
  return fuel.litres / Math.max(0.001, burnRate(throttle, enginePower));
}

/** Litres needed to fly `distance` metres at `speed` m/s and this throttle. */
export function litresForLeg(distance, speed, throttle, enginePower) {
  if (speed < 1) return Infinity;
  const minutes = distance / speed / 60;
  return minutes * burnRate(throttle, enginePower);
}

export const BINGO_RESERVE = 0.12;

/** True when the fuel left is only the reserve beyond the trip home. */
export function atBingo(fuel, distanceHome, speed, throttle, enginePower) {
  const needed = litresForLeg(distanceHome, speed, throttle, enginePower) * (1 + BINGO_RESERVE);
  return fuel.litres <= needed;
}

/** The throttle that stretches what is left the furthest, for the planner's hint. */
export function bestEconomyThrottle() {
  return 0.55;
}
