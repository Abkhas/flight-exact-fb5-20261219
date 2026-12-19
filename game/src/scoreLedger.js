// The score ledger: every sortie's points kept in order, with the running total, the best
// sortie and the average. The final card reads it, and the board shows the running total.
export function createScoreLedger() {
  return { rows: [], total: 0 };
}

export function recordScore(ledger, row) {
  ledger.rows.push(row);
  ledger.total += row.points;
  return ledger;
}

export function bestRow(ledger) {
  return ledger.rows.reduce((best, row) => (best === null || row.points > best.points ? row : best), null);
}

export function averagePoints(ledger) {
  if (ledger.rows.length === 0) return 0;
  return Math.round(ledger.total / ledger.rows.length);
}

/** A compact one-line summary for the title and the final card. */
export function ledgerSummary(ledger) {
  const best = bestRow(ledger);
  return `${ledger.rows.length} sorties · ${ledger.total} pts${best ? ` · best ${best.mission} (${best.points})` : ''}`;
}
