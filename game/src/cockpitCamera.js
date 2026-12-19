// The cockpit camera: it sits at the left seat, looks down the boat's heading with a small
// lag and shakes with the buffet, and gives the renderer the eye point and the frame tilt.
import { clamp, damp } from './mathUtil.js';
import { createCamera } from './projection.js';

export function createCockpitCamera() {
  return { camera: createCamera({ fov: 72 }), shake: 0, lag: 0 };
}

export function stepCockpitCamera(cockpit, dt, state, weather, field) {
  cockpit.lag = damp(cockpit.lag, state.bank * 0.18, 3, dt);
  cockpit.shake = damp(cockpit.shake, clamp(weather.gust * 0.5 + (state.onWater ? 0.1 : 0), 0, 1), 5, dt);
  const camera = cockpit.camera;
  camera.width = field.width;
  camera.height = field.height;
  camera.heading = state.heading;
  camera.pitch = clamp(state.pitch * 0.4, -9, 9);
  camera.bank = cockpit.lag;
  camera.x = state.x;
  camera.z = state.z;
  camera.y = state.y + 3.2;
  return cockpit;
}

/** The glareshield's jitter for the frame, in pixels, from the buffet. */
export function cockpitShake(cockpit, time) {
  const amount = cockpit.shake * 1.6;
  return {
    x: Math.sin(time * 61) * amount,
    y: Math.cos(time * 47) * amount * 0.6,
  };
}
