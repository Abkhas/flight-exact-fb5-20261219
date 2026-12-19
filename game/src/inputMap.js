// Keyboard, mouse and gamepad input. Held controls are read every frame as one state object;
// one-shot presses (confirm, refit cards, checklist ticks) are queued as a bitmask and taken
// once, so a press between two frames is never lost and never counted twice.
export const KEY = {
  UP: 1,
  DOWN: 2,
  LEFT: 4,
  RIGHT: 8,
  THROTTLE_UP: 16,
  THROTTLE_DOWN: 32,
  GEAR: 64,
  FLAPS: 128,
  CONFIRM: 256,
  CANCEL: 512,
  CAMERA: 1024,
  CHECKLIST: 2048,
  PAUSE: 4096,
  VIEW: 8192,
};

const BINDINGS = new Map([
  ['ArrowUp', KEY.UP],
  ['KeyW', KEY.UP],
  ['ArrowDown', KEY.DOWN],
  ['KeyS', KEY.DOWN],
  ['ArrowLeft', KEY.LEFT],
  ['KeyA', KEY.LEFT],
  ['ArrowRight', KEY.RIGHT],
  ['KeyD', KEY.RIGHT],
  ['ShiftLeft', KEY.THROTTLE_UP],
  ['ShiftRight', KEY.THROTTLE_UP],
  ['ControlLeft', KEY.THROTTLE_DOWN],
  ['ControlRight', KEY.THROTTLE_DOWN],
  ['KeyG', KEY.GEAR],
  ['KeyF', KEY.FLAPS],
  ['Space', KEY.CONFIRM],
  ['Enter', KEY.CONFIRM],
  ['Escape', KEY.CANCEL],
  ['KeyC', KEY.CAMERA],
  ['KeyK', KEY.CHECKLIST],
  ['KeyP', KEY.PAUSE],
  ['KeyV', KEY.VIEW],
]);

export function createInputMap(target) {
  let held = 0;
  let queued = 0;
  let mouseX = 0;
  let mouseY = 0;
  let clicked = false;
  const padHeld = new Set();

  const onKey = (event, down) => {
    const bit = BINDINGS.get(event.code);
    if (bit === undefined) return;
    if (down) {
      if (!event.repeat) queued |= bit;
      held |= bit;
    } else {
      held &= ~bit;
    }
    event.preventDefault();
  };

  window.addEventListener('keydown', (event) => onKey(event, true));
  window.addEventListener('keyup', (event) => onKey(event, false));
  window.addEventListener('blur', () => {
    held = 0;
  });
  target.addEventListener('pointermove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
  });
  target.addEventListener('pointerdown', (event) => {
    clicked = true;
    queued |= KEY.CONFIRM;
    mouseX = event.clientX;
    mouseY = event.clientY;
  });

  /** A standard gamepad: left stick as the stick, A as confirm, triggers as throttle. */
  function readPad() {
    padHeld.clear();
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const [ax = 0, ay = 0] = pad.axes;
      if (ax < -0.35) padHeld.add(KEY.LEFT);
      if (ax > 0.35) padHeld.add(KEY.RIGHT);
      if (ay < -0.35) padHeld.add(KEY.UP);
      if (ay > 0.35) padHeld.add(KEY.DOWN);
      if (pad.buttons[7]?.value > 0.2) padHeld.add(KEY.THROTTLE_UP);
      if (pad.buttons[6]?.value > 0.2) padHeld.add(KEY.THROTTLE_DOWN);
      if (pad.buttons[0]?.pressed) {
        if (!padHeld.has(KEY.CONFIRM)) queued |= KEY.CONFIRM;
        padHeld.add(KEY.CONFIRM);
      }
      if (pad.buttons[1]?.pressed) padHeld.add(KEY.CANCEL);
      break;
    }
  }

  return {
    held(bit) {
      readPad();
      return (held & bit) !== 0 || padHeld.has(bit);
    },
    take(bit) {
      const taken = (queued & bit) !== 0;
      queued &= ~bit;
      return taken;
    },
    takeAll() {
      const taken = queued;
      queued = 0;
      return taken;
    },
    peek() {
      return queued;
    },
    mouse() {
      return { x: mouseX, y: mouseY, clicked };
    },
    clearClick() {
      clicked = false;
    },
  };
}
