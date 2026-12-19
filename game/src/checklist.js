// The checklist: a short list for the water landing, each item a condition the model can say
// yes or no to right now. Ticking an item whose condition is true greens it; ticking one whose
// condition is false marks it unticked with the consequence written beside it. The checklist
// never lies about the state: it reads the same model the instruments do.

export function waterLandingChecklist(context) {
  const { speed, stall, sink, gear, flaps, altitude, fuel } = context;
  return [
    { id: 'GEAR', label: 'Gear down', ok: gear === true, consequence: 'belly landing: hull breach' },
    { id: 'FLAPS', label: 'Flaps full', ok: flaps >= 2, consequence: 'high touchdown speed: a skip' },
    { id: 'SPEED', label: 'Speed above stall + 20%', ok: speed > stall * 1.2, consequence: 'stall on short final' },
    { id: 'SINK', label: 'Sink under 3 m/s', ok: Math.abs(sink) < 3, consequence: 'hard touchdown: water in the hull' },
    { id: 'ALT', label: 'Below 90 m on final', ok: altitude < 90, consequence: 'too high: go around' },
    { id: 'FUEL', label: 'Fuel above bingo', ok: fuel > 0.15, consequence: 'an empty tank on the water' },
  ];
}

export function createChecklist(context) {
  return waterLandingChecklist(context).map((item) => ({ ...item, ticked: false }));
}

/** Tick or untick an item by id. Returns a line for the radio. */
export function toggleChecklistItem(items, id) {
  const item = items.find((entry) => entry.id === id);
  if (!item) return null;
  item.ticked = !item.ticked;
  if (!item.ticked) return null;
  return item.ok ? `${item.label}: checked` : `${item.label}: not yet. ${item.consequence}.`;
}

/** How many ticked items are true, for the debrief's discipline score. */
export function checklistScore(items) {
  const ticked = items.filter((item) => item.ticked);
  return {
    correct: ticked.filter((item) => item.ok).length,
    wrong: ticked.filter((item) => !item.ok).length,
    total: items.length,
  };
}
