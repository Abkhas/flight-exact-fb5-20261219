// The landing grader: reads the final seconds before the boat touches the water and says what
// happened, not what should have. A landing is a touchdown at low sink with the nose up; a skip
// is a touchdown that bounced; a crash is the hull arriving too fast or too steep.
import { clamp } from './mathUtil.js';

export const LANDING = {
  GREASER: 'GREASER',
  SMOOTH: 'SMOOTH',
  FIRM: 'FIRM',
  SKIP: 'SKIP',
  HARD: 'HARD',
  CRASH: 'CRASH',
};

/** Record one frame of the approach, so the grader can look back at the last seconds. */
export function createTouchdownRecorder() {
  return { samples: [] };
}

export function recordApproach(recorder, sample) {
  recorder.samples.push(sample);
  if (recorder.samples.length > 240) recorder.samples.shift();
  return recorder;
}

/**
 * Grade the touchdown from the recorded approach and the touchdown frame.
 * sample: { sink, speed, bank, pitch, altitude, onRunway }
 */
export function gradeLanding(recorder, touchdown, onRunway) {
  const approach = recorder.samples.slice(-90);
  const speedAtTouch = touchdown.speed;
  const sink = Math.abs(touchdown.sink);
  const bank = Math.abs(touchdown.bank);
  const noseUp = touchdown.pitch > 0;
  let grade;
  if (sink > 6.5 || speedAtTouch < 18) grade = LANDING.CRASH;
  else if (sink > 4.2) grade = LANDING.HARD;
  else if (sink > 2.6) grade = LANDING.SKIP;
  else if (sink > 1.2 || bank > 12 || !noseUp) grade = LANDING.FIRM;
  else if (sink > 0.5) grade = LANDING.SMOOTH;
  else grade = LANDING.GREASER;

  // A stable approach earns the better grade: a big swing in sink means a lucky smooth touch.
  const swings = approach.reduce((sum, sample, index) => {
    if (index === 0) return sum;
    return sum + Math.abs(sample.sink - approach[index - 1].sink);
  }, 0);
  if (swings > 30 && grade === LANDING.GREASER) grade = LANDING.SMOOTH;
  if (!onRunway && grade !== LANDING.CRASH) grade = LANDING.FIRM;

  const points = {
    [LANDING.GREASER]: 5200,
    [LANDING.SMOOTH]: 3800,
    [LANDING.FIRM]: 2200,
    [LANDING.SKIP]: 900,
    [LANDING.HARD]: 200,
    [LANDING.CRASH]: 0,
  }[grade];
  return {
    grade,
    points,
    sink: clamp(sink, 0, 99),
    speed: speedAtTouch,
    bank,
    onRunway,
    note: grade === LANDING.SKIP ? 'she skipped like a stone: one hop too many' : grade === LANDING.CRASH ? 'the hull arrived before the boat did' : '',
  };
}
