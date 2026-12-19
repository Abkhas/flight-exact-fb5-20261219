// The mechanic crew: the faces and voices at the turnaround. Each crew member watches for one
// thing and says it once, so the refit screen has people on it, not only prices.
export const CREW = [
  { name: 'Anh Tu', job: 'Chief mechanic', watches: 'hull', line: 'Two more hard landings and this hull is a colander. Patch it.' },
  { name: 'Ms. Phuong', job: 'Fuel and load', watches: 'fuel', line: 'You came back on fumes. Fill the tanks or plan a shorter leg.' },
  { name: 'Khoa', job: 'Engine', watches: 'engine', line: 'She is running hot. Tune her or fly her gentle.' },
  { name: 'Linh', job: 'Radio', watches: 'radio', line: 'The wall eats your calls. A new radio would help them hear you.' },
];

/** What the crew says now, from the boat's state: one line each, none if all is well. */
export function crewNotes(turnaround) {
  const notes = [];
  for (const member of CREW) {
    const value = turnaround[member.watches];
    const low = member.watches === 'fuel' ? value < 35 : value < 0.6;
    if (low) notes.push({ ...member, urgent: value < (member.watches === 'fuel' ? 15 : 0.35) });
  }
  return notes;
}
