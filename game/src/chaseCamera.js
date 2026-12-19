// The chase camera: it sits behind and above the boat, turns a little late (so the boat leads
// the turn), rises with altitude and pulls back with speed. It returns the aircraft's screen
// position and scale for the aircraft renderer, so the two always agree on where the boat is.
import { clamp, damp, lerp } from './mathUtil.js';
import { createCamera } from './projection.js';

export function createChaseCamera() {
  return {
    heading: 0,
    distance: 42,
    height: 12,
    shake: 0,
    camera: createCamera(),
  };
}

/**
 * Update the chase camera from the flight state and the weather.
 * Returns { camera, aircraft: {x, y, scale} } for the renderer.
 */
export function stepChaseCamera(chase, dt, state, weather, field) {
  chase.heading = damp(chase.heading, state.heading, 2.2, dt);
  const targetDistance = lerp(34, 56, clamp(state.airspeed / 70, 0, 1));
  chase.distance = damp(chase.distance, targetDistance, 1.5, dt);
  chase.height = damp(chase.height, 9 + state.y * 0.5, 1.6, dt);
  const buffetShake = (weather.gust ?? 0) * 0.6;
  chase.shake = damp(chase.shake, buffetShake, 4, dt);

  const head = (chase.heading * Math.PI) / 180;
  const camera = chase.camera;
  camera.heading = chase.heading;
  camera.pitch = clamp(state.pitch * 0.5, -8, 8);
  camera.bank = state.bank * 0.35;
  camera.x = state.x - Math.sin(head) * chase.distance;
  camera.z = state.z - Math.cos(head) * chase.distance;
  camera.y = state.y + chase.height;
  camera.width = field.width;
  camera.height = field.height;
  return chase;
}

/** The aircraft's screen rectangle in the chase view: centred, low, scaled with the camera. */
export function aircraftOnScreen(chase, field) {
  return {
    x: field.width / 2 + Math.sin((chase.camera.bank * Math.PI) / 180) * 60,
    y: field.height * 0.62 + chase.camera.pitch * 2,
    scale: clamp(6.5 * (42 / chase.distance), 3.5, 9),
  };
}
