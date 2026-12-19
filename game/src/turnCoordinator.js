// The turn coordinator and the attitude: the ball shows slip, the wings show the rate of turn,
// the gyro horizon shows bank and pitch. The ball centres only in a coordinated turn, and it
// swings outward in a gust or a downdraught, so a pilot reads the weather from it too.
import { clamp } from './mathUtil.js';

export function createTurnCoordinator() {
  return { ball: 0, turnRate: 0, slip: 0 };
}

/**
 * Advance the coordinator. `lateralG` is the sideways acceleration the turn and the weather
 * give the cabin (m/s^2): the ball swings away from it.
 */
export function stepTurnCoordinator(tc, dt, bank, speed, lateralG) {
  tc.turnRate = (Math.sin((bank * Math.PI) / 180) * 1091) / Math.max(20, speed);
  const centripetal = Math.sin((bank * Math.PI) / 180) * 9.81;
  tc.slip = centripetal - (lateralG ?? 0);
  tc.ball = clamp(tc.slip * 0.12, -1, 1);
  return tc;
}

/** The ball as the panel draws it: -1 (left) to 1 (right) of the tube. */
export function ballDisplacement(tc) {
  return clamp(tc.ball, -1, 1);
}

/** The gyro horizon drifts in a long turn and is fixed by a quick push of the cage; drift is
 *  degrees of error the pilot sees as a slowly tilting horizon. */
export function gyroDrift(state, dt, bank) {
  state.drift = (state.drift ?? 0) + (-Math.sin((bank * Math.PI) / 180) * dt * 2.2);
  state.drift = clamp(state.drift, -20, 20);
  return state.drift;
}

export function cageGyro(state) {
  state.drift = 0;
}

/** The attitude indicator's bank and pitch to draw: the real ones plus the gyro's drift. */
export function attitudeShown(bank, pitch, drift) {
  return { bank: bank + (drift ?? 0) * 0.5, pitch };
}
