// Touching down and reading what happened: every landing is recorded for the grader, and the
// recorder keeps the last approach so the debrief can show the sink curve beside the grade.
import { createTouchdownRecorder, gradeLanding, recordApproach } from './landingGrader.js';

export function createTouchdownTracker() {
  return { recorder: createTouchdownRecorder(), last: null, count: 0 };
}

/** One frame of the approach, kept while the boat is low. */
export function trackApproach(tracker, state) {
  if (state.y > 24 && !state.onWater) return;
  recordApproach(tracker.recorder, {
    sink: -state.verticalSpeed,
    speed: state.airspeed,
    bank: state.bank,
    pitch: state.pitch,
    altitude: state.y,
  });
}

/** Grade a touchdown, remember it, and return the result. */
export function recordTouchdown(tracker, touchdown, onRunway) {
  const result = gradeLanding(tracker.recorder, touchdown, onRunway);
  tracker.last = result;
  tracker.count += 1;
  return result;
}
