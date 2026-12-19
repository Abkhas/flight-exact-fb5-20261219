// The camera and the one projection the world renderers share: a pinhole view over a flat sea.
// World metres: x east, z north, y up. Heading is degrees clockwise from north.
import { rad, wrap180 } from './mathUtil.js';

export const FOV_DEG = 68;

export function createCamera(overrides = {}) {
  return {
    x: 0,
    z: 0,
    y: 0,
    heading: 0,
    pitch: 0,
    bank: 0,
    fov: FOV_DEG,
    width: 1024,
    height: 640,
    ...overrides,
  };
}

export function focalLength(camera) {
  return camera.width / 2 / Math.tan(rad(camera.fov) / 2);
}

/** The screen line where the sea meets the sky: nose up moves it down the screen. */
export function horizonY(camera) {
  return camera.height * 0.42 + camera.pitch * 6.5;
}

/**
 * Project a world point to screen space, or null when it is behind the camera or outside the
 * view. `scale` is pixels per metre at that distance.
 */
export function projectPoint(camera, wx, wz, wy) {
  const dx = wx - camera.x;
  const dz = wz - camera.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.5) return null;
  const bearing = (Math.atan2(dx, dz) * 180) / Math.PI;
  const relative = wrap180(bearing - camera.heading);
  if (Math.abs(relative) > camera.fov * 0.8) return null;
  const focal = focalLength(camera);
  return {
    x: camera.width / 2 + Math.tan(rad(relative)) * focal,
    y: horizonY(camera) + (camera.y - wy) * (focal / distance),
    scale: focal / distance,
    distance,
    relative,
  };
}
