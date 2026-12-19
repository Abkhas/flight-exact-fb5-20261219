// The refit catalogue: what the mechanic crew can do between sorties and what each does. Every
// effect is applied to the turnaround state, so a card's words and its changes are one thing.
export const REFITS = [
  {
    id: 'full-fuel',
    name: 'Full tank',
    cost: 600,
    tag: 'FUEL',
    effect: 'Fills the tanks to capacity: longer legs, more loiter before bingo.',
    apply(t) {
      t.fuel = 90;
      t.hull = Math.min(1, t.hull + 0.02);
    },
  },
  {
    id: 'patch-hull',
    name: 'Patch the hull',
    cost: 900,
    tag: 'HULL',
    effect: 'Seals the hull: no water comes in on the next hard touchdown.',
    apply(t) {
      t.hull = Math.min(1, t.hull + 0.45);
    },
  },
  {
    id: 'engine-tune',
    name: 'Tune the engine',
    cost: 1200,
    tag: 'ENGINE',
    effect: 'Coolant and power restored: cooler, climbs better.',
    apply(t) {
      t.engine = Math.min(1, t.engine + 0.4);
    },
  },
  {
    id: 'radio',
    name: 'New radio',
    cost: 400,
    tag: 'RADIO',
    effect: 'Clearer calls: the rescuees are easier to find in the wall.',
    apply(t) {
      t.radio = Math.min(1, t.radio + 0.5);
    },
  },
];

/** The three cards a turnaround shows: the ones that matter most for the boat's state. */
export function pickRefits(turnaround) {
  const order = ['patch-hull', 'engine-tune', 'full-fuel', 'radio'];
  const sorted = [...REFITS].sort((a, b) => {
    const score = (r) => (r.id === 'patch-hull' ? 1 - turnaround.hull : r.id === 'engine-tune' ? 1 - turnaround.engine : r.id === 'full-fuel' ? 1 - turnaround.fuel / 90 : 1 - turnaround.radio);
    return score(b) - score(a);
  });
  return sorted.slice(0, 3).concat(order.length > 3 ? [] : []);
}
