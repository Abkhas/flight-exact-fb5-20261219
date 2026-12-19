// The sortie's own decisions: what the pilot can say at a waypoint, what each choice costs and
// what it earns. A decision is a priced card (fuel, minutes, risk), taken once, and the debrief
// shows which ones were taken.
export const DECISIONS = [
  {
    id: 'push',
    name: 'Push on into the wall',
    cost: '-8 L more burn, +1 ring chance',
    effect: 'The storm gives the next ring a wider entrance but the downdraught is stronger.',
    fuel: -8,
    risk: 0.15,
    reward: 300,
  },
  {
    id: 'loiter',
    name: 'Loiter for the pickup',
    cost: '-12 L, +40 s',
    effect: 'The rescuees get to the rendezvous: the pickup is smooth.',
    fuel: -12,
    risk: -0.2,
    reward: 400,
  },
  {
    id: 'skip',
    name: 'Skip the ring, save the fuel',
    cost: 'one ring lost',
    effect: 'Turn for home early: less fuel spent, less score.',
    fuel: 6,
    risk: -0.4,
    reward: -500,
  },
  {
    id: 'throttle',
    name: 'Throttle back and stretch',
    cost: '+50 s, cooler engine',
    effect: 'The engine runs cool and the reserve grows.',
    fuel: 4,
    risk: -0.1,
    reward: 150,
  },
];

export function createSortieDecisions() {
  return { taken: [], pending: null, risk: 0 };
}

export function offerDecision(decisions, id) {
  if (decisions.taken.includes(id)) return null;
  const found = DECISIONS.find((d) => d.id === id);
  if (!found) return null;
  decisions.pending = found;
  return found;
}

export function takeDecision(decisions, decision) {
  if (!decision || decisions.taken.includes(decision.id)) return null;
  decisions.taken.push(decision.id);
  decisions.risk += decision.risk;
  decisions.pending = null;
  return decision;
}

/** The line the debrief shows for the decisions taken. */
export function decisionSummary(decisions) {
  const names = decisions.taken.map((id) => DECISIONS.find((d) => d.id === id)?.name ?? id);
  return names.length > 0 ? names.join(' · ') : 'no waypoint decisions taken';
}
