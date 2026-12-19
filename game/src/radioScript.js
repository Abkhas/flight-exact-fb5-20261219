// The radio: the scripted calls of the day and the live ones the state triggers. A line has a
// speaker, a text and a moment; the radio queue shows the latest three, so the cabin feels
// crewed and the warnings have a voice.
export const CALLS = {
  cleared: { speaker: 'Tower', text: 'HaiAu07, the bay is yours. Watch the first wall at the karst line.' },
  takeoff: { speaker: 'HaiAu07', text: 'Rolling on the water lane. Gear up after the step.' },
  ring: { speaker: 'HaiAu07', text: 'Ring. Next one ahead.' },
  deadRing: { speaker: 'HaiAu07', text: 'Dead centre. Keep that line.' },
  missRing: { speaker: 'HaiAu07', text: 'Missed the ring. Bank and come back.' },
  bingo: { speaker: 'Tower', text: 'HaiAu07, you are at bingo. Reserve is all you have beyond home.' },
  lowFuel: { speaker: 'Tower', text: 'HaiAu07, fuel low. Say your intentions.' },
  hotEngine: { speaker: 'Khoa', text: 'She is hot. Throttle back a notch and let her breathe.' },
  stall: { speaker: 'HaiAu07', text: 'Stall warning. Nose down.' },
  wall: { speaker: 'Tower', text: 'You are in the wall. Fly the instruments, not the window.' },
  pickup: { speaker: 'HaiAu07', text: 'Contact with the rescuees. Coming down to the water.' },
  rescued: { speaker: 'HaiAu07', text: 'Everyone aboard. Taking the load home.' },
  lost: { speaker: 'Tower', text: 'HaiAu07, they are still out there. Turn around if you can.' },
  touchdown: { speaker: 'HaiAu07', text: 'Touchdown. Welcome to the water.' },
  crash: { speaker: 'Tower', text: 'HaiAu07, we read a hard impact. Rescue launch is on its way.' },
  turnaround: { speaker: 'Anh Tu', text: 'Bring her in. We will have a look while you plan the next one.' },
  finish: { speaker: 'Tower', text: 'HaiAu07, everyone home. The lamp is lit. Good night.' },
};

export function createRadio() {
  return { lines: [], heard: new Set(), clock: 0 };
}

/** Queue a call once by key; `repeatable` ones may come again. */
export function radioCall(radio, key, repeatable = false) {
  if (!repeatable && radio.heard.has(key)) return null;
  const call = CALLS[key];
  if (!call) return null;
  radio.heard.add(key);
  const line = { ...call, key, at: radio.clock, age: 0 };
  radio.lines.push(line);
  if (radio.lines.length > 3) radio.lines.shift();
  return line;
}

export function stepRadio(radio, dt) {
  radio.clock += dt;
  for (const line of radio.lines) line.age += dt;
}
