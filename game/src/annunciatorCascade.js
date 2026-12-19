// The annunciator cascade: which warnings are lit, in what order they come on, and what each
// one means for the pilot. A warning is a state, never a decoration: the panel lights it
// because the model says so.
import { atBingo } from './fuelPlanner.js';
import { buffetLevel, liftRatio } from './flightModel.js';
import { engineIsHot } from './engineHealth.js';

export const ANNUNCIATORS = [
  { id: 'LOW FUEL', tone: 'amber', detail: 'below a quarter tank' },
  { id: 'BINGO', tone: 'amber', detail: 'fuel left is the reserve beyond home' },
  { id: 'HOT ENG', tone: 'red', detail: 'oil over 104 C: throttle back' },
  { id: 'POWER', tone: 'red', detail: 'the engine is losing power' },
  { id: 'STALL', tone: 'red', detail: 'the wing is not flying: nose down, buffet' },
  { id: 'GEAR', tone: 'amber', detail: 'gear down: drag in transit' },
  { id: 'FLAPS', tone: 'amber', detail: 'flaps moving: drag in transit' },
  { id: 'ELEC', tone: 'red', detail: 'the panel is on the battery' },
  { id: 'WATER', tone: 'amber', detail: 'water in the hull after a hard landing' },
  { id: 'GO AROUND', tone: 'amber', detail: 'the approach is not stable: the go-around is priced' },
];

/**
 * Which annunciators are on now, from the same model the instruments read.
 * context: { fuel, distanceHome, speed, throttle, enginePower, stall, gear, gearTransit,
 *            flapsTransit, electrical, waterInHull }
 */
export function annunciatorCascade(context, flightState, engine, massFactor = 1) {
  const lit = [];
  const { fuel, distanceHome, speed, throttle, enginePower } = context;

  if (fuel.litres < fuel.capacity * 0.25) lit.push('LOW FUEL');
  if (atBingo(fuel, distanceHome, Math.max(20, speed), throttle, enginePower)) lit.push('BINGO');
  if (engineIsHot(engine)) lit.push('HOT ENG');
  if (enginePower < 0.8) lit.push('POWER');
  if (context.stall || buffetLevel(flightState, flightState.airspeed, massFactor) > 0.05) lit.push('STALL');
  if (flightState.gear) lit.push('GEAR');
  if (context.gearTransit) lit.push('GEAR');
  if (context.flapsTransit) lit.push('FLAPS');
  if (context.electrical === false) lit.push('ELEC');
  if (context.waterInHull > 0.05) lit.push('WATER');
  if (context.goAround) lit.push('GO AROUND');
  return [...new Set(lit)];
}

/** The tone of a lit annunciator: 'red', 'amber', or 'green' for a healthy one. */
export function annunciatorTone(id, lit) {
  if (!lit) return 'green';
  const found = ANNUNCIATORS.find((a) => a.id === id);
  return found ? found.tone : 'amber';
}

/** Short horn/speak text for the radio when a warning first lights. */
export function annunciatorCallout(id) {
  const calls = {
    'LOW FUEL': 'Fuel low',
    BINGO: 'Bingo fuel',
    'HOT ENG': 'Engine hot, throttle back',
    POWER: 'Engine power dropping',
    STALL: 'Stall, stall',
    GEAR: 'Gear down',
    FLAPS: 'Flaps in transit',
    ELEC: 'Electrical fault',
    WATER: 'Water in the hull',
  };
  return calls[id] ?? id;
}
