// Engine health, coolant and damage. The engine has a temperature that rises with power and
// falls with airflow and coolant; over the limit it cooks, and a cooked engine loses power in
// steps. Damage from hard landings and hostile water hits the hull, the engine or the floats.
import { clamp, damp } from './mathUtil.js';

export const DAMAGE = {
  HULL: 'hull',
  ENGINE: 'engine',
  FLOAT: 'float',
  PROP: 'prop',
};

export function createEngineHealth(overrides = {}) {
  return {
    temperature: 62,
    coolant: 1,
    health: 1,
    power: 1,
    damageFlags: [],
    ...overrides,
  };
}

/**
 * Advance the engine by dt. Throttle heats it, airspeed cools it, a coolant leak (coolant < 1)
 * makes the heat climb faster. Full throttle settles just over 104 C (so it climbs and cooks
 * slowly); cruise at three-quarter throttle settles near 90 C. Over 104 C the HOT ENG
 * annunciator lights and the power falls away. Throttling back lets it cool again.
 */
export function stepEngineHealth(engine, dt, throttle, airspeed, damage = 0) {
  const cooling = 0.5 + airspeed * 0.04;
  // The prop blast cools too, so the takeoff run does not cook the engine before it lifts.
  const heat = throttle * throttle * 5.2 * (2 - engine.coolant) + damage * 4;
  const airflow = cooling + throttle * 0.5;
  engine.temperature += (heat - airflow * (engine.temperature - 30) * 0.04) * dt;
  engine.temperature = clamp(engine.temperature, 20, 130);
  if (engine.temperature > 104) {
    engine.health = clamp(engine.health - dt * 0.02 * (engine.temperature - 104), 0, 1);
  }
  engine.power = clamp(engine.health, 0, 1);
  return engine;
}

export function engineIsHot(engine) {
  return engine.temperature > 104;
}

/** Apply a damage event: `kind` from DAMAGE, `severity` 0..1. Returns the annunciator text. */
export function applyDamage(engine, kind, severity) {
  if (kind === DAMAGE.ENGINE) {
    engine.health = clamp(engine.health - 0.25 * severity, 0, 1);
    engine.coolant = clamp(engine.coolant - 0.1 * severity, 0.2, 1);
    return 'ENGINE DAMAGE';
  }
  if (kind === DAMAGE.PROP) {
    engine.health = clamp(engine.health - 0.15 * severity, 0, 1);
    return 'PROP DAMAGE';
  }
  if (!engine.damageFlags.includes(kind)) engine.damageFlags.push(kind);
  return kind === DAMAGE.HULL ? 'HULL BREACH' : 'FLOAT DAMAGE';
}

/** Water taken in after a hard touchdown or a bad hop: heavy, it costs speed and climbs. */
export function createHullState(overrides = {}) {
  return { integrity: 1, water: 0, ...overrides };
}

export function stepHull(hull, dt, onWater) {
  if (onWater && hull.water > 0) hull.integrity = clamp(hull.integrity - hull.water * dt * 0.02, 0, 1);
  return hull;
}

export function flushHull(hull) {
  hull.water = damp(hull.water, 0, 0.4, 1);
  return hull;
}
