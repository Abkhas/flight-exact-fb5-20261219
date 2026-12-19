// The people in the bay: who is out there when a sortie calls, where they wait and what they
// say when they are found. A cast entry is a person, not a marker: the board names them, the
// radio speaks for them and the debrief counts them home.
import { randomPick } from './seededRandom.js';

export const CAST_ROLES = [
  { role: 'fisherman', names: ['Chu Ba Minh', 'Nguyen Van Hoa', 'Tran Duc Lan'], line: 'Junk 14 is holed. Two of us on the roof, the water is coming up.' },
  { role: 'pearl diver', names: ['Le Thi Mai', 'Pham Quang Hai'], line: 'I am under the cage. I can hold one more minute.' },
  { role: 'cargo hand', names: ['Vu Thanh Tinh', 'Doan Kim Ngan'], line: 'The barge broke up. Six of us clinging to the boxes.' },
  { role: 'lighthouse keeper', names: ['Hoang Ba Son'], line: 'The lamp is out and the stairs are flooded. I am at the gallery.' },
  { role: 'child', names: ['Bui Linh', 'Ngo Thao'], line: 'My parents are not answering. I am on the roof with the dog.' },
  { role: 'medic', names: ['Dr. Cao Yen'], line: 'I have a man with a crushed leg. We need the boat, not a helicopter.' },
];

export function createRescueCast(seed, random) {
  const people = [];
  for (const entry of CAST_ROLES) {
    people.push({ role: entry.role, name: randomPick(random, entry.names), line: entry.line, saved: false, lost: false });
  }
  return {
    people,
    /** The person a mission calls on, by role. */
    forRole(role) {
      return people.find((p) => p.role === role && !p.saved) ?? people.find((p) => p.role === role);
    },
    markSaved(person) {
      if (person) person.saved = true;
    },
    markLost(person) {
      if (person) person.lost = true;
    },
    savedCount() {
      return people.filter((p) => p.saved).length;
    },
  };
}
