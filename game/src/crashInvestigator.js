// The crash investigator: reads the last seconds before a wreck and says what the boat did,
// in the order it did it, so a crash is a story with a cause and not a black screen.
import { formatClock } from './mathUtil.js';

export function createCrashInvestigator() {
  return { samples: [] };
}

export function recordCrashSample(inv, sample) {
  inv.samples.push(sample);
  if (inv.samples.length > 300) inv.samples.shift();
  return inv;
}

/** The findings, most telling first: the sink, the speed, the bank, the engine. */
export function investigateCrash(inv, landing) {
  const findings = [];
  const last = inv.samples.slice(-30);
  const speedLow = last.filter((s) => s.speed < 20).length;
  const bankHigh = last.filter((s) => Math.abs(s.bank) > 30).length;
  const hot = last.filter((s) => s.hot).length;
  if (landing) findings.push(`Touchdown at ${Math.abs(landing.sink).toFixed(1)} m/s sink, ${Math.round(landing.speed)} m/s speed.`);
  if (speedLow > 10) findings.push('The wing was slow for the last half minute: the boat was near the stall.');
  if (bankHigh > 10) findings.push('A wing was low in the last seconds: the bank was never levelled.');
  if (hot > 15) findings.push('The engine was over temperature: power may have been falling away.');
  if (findings.length === 0) findings.push('The approach looked steady until the last moment: the sea state is the likely hand.');
  findings.push(`Recorded ${inv.samples.length} samples over ${formatClock(inv.samples.length / 60)}.`);
  return findings;
}
