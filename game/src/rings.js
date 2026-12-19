// The ring ladder and the runway edge, as the flight screen uses them: the rings are approach
// gates, the runway edge is the water lane's lit boundary with its threshold bars.
import { drawRings, drawRunwayMarkings } from './runway.js';
import { HOME_PAD } from './karstWorld.js';
import { projectPoint } from './projection.js';

export { drawRings };

/** The water lane's edge: two rows of amber buoys down its sides. */
export function drawRunwayEdge(ctx, camera, time) {
  drawRunwayMarkings(ctx, camera);
  const heading = (HOME_PAD.heading * Math.PI) / 180;
  const forwardX = Math.sin(heading);
  const forwardZ = Math.cos(heading);
  const sideX = Math.cos(heading);
  const sideZ = -Math.sin(heading);
  for (let index = 0; index < 10; index += 1) {
    const along = -HOME_PAD.length / 2 + (index / 9) * HOME_PAD.length;
    for (const side of [-1, 1]) {
      const screen = projectPoint(
        camera,
        HOME_PAD.x + forwardX * along + sideX * side * HOME_PAD.width * 0.55,
        HOME_PAD.z + forwardZ * along + sideZ * side * HOME_PAD.width * 0.55,
        0,
      );
      if (!screen) continue;
      const glow = 0.5 + 0.4 * Math.sin(time * 2 + index * 0.7 + side);
      ctx.fillStyle = `rgba(242, 177, 52, ${glow})`;
      const size = Math.max(1, 2.2 * screen.scale);
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
