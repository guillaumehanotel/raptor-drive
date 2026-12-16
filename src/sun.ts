// Compass used everywhere: north is -Z, east is +X, as on a map seen from above.

/** Where and when the desert is: the sun is placed by astronomy, not by taste. */
const LATITUDE = 25; // degrees north, the Sahara
const DAY_OF_YEAR = 172; // June 21

const RAD = Math.PI / 180;
const DECLINATION = -23.44 * RAD * Math.cos((2 * Math.PI * (DAY_OF_YEAR + 10)) / 365);
const SIN = Math.sin(LATITUDE * RAD) * Math.sin(DECLINATION);
const COS = Math.cos(LATITUDE * RAD) * Math.cos(DECLINATION);

export interface Direction {
  x: number;
  y: number;
  z: number;
}

/** Unit vector from the ground toward the sun. Hours: 12 = sun at its highest. */
export function sunDirection(hour: number, target: Direction = { x: 0, y: 0, z: 0 }): Direction {
  const angle = (hour - 12) * 15 * RAD;
  target.x = -Math.cos(DECLINATION) * Math.sin(angle);
  target.y = SIN + COS * Math.cos(angle);
  target.z = -(Math.cos(LATITUDE * RAD) * Math.sin(DECLINATION) - Math.sin(LATITUDE * RAD) * Math.cos(DECLINATION) * Math.cos(angle));
  return target;
}

/** How long before or after noon the sun stands at this elevation (rad). */
export function hoursFromNoon(elevation: number): number {
  const cos = (Math.sin(elevation) - SIN) / COS;
  return Math.acos(Math.min(1, Math.max(-1, cos))) / (15 * RAD);
}

/** The sun right now, unit vector. Moved by the daylight, read by whoever draws something about it. */
export const SUN: Direction = sunDirection(12);

/** Half of the time a shadow edge takes to cross a point, in hours. */
export const PENUMBRA = 0.15;

/**
 * 1 in the sun, 0 in the shade. The relief hides the sun until `from` and again after `to`: with
 * these two hours per point, the shadows of the dunes turn all day without being computed again.
 */
export function sunlit(from: number, to: number, hour: number): number {
  const ease = (t: number) => {
    const c = Math.min(1, Math.max(0, t));
    return c * c * (3 - 2 * c);
  };
  const width = 2 * PENUMBRA;
  return ease((hour - from) / width + 0.5) * ease((to - hour) / width + 0.5);
}
