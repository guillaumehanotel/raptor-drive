// Compass used everywhere: north is -Z, east is +X, as on a map seen from above.

/** Where and when the desert is: the sun is placed by astronomy, not by taste. */
const LATITUDE = 25; // degrees north, the Sahara
const DAY_OF_YEAR = 172; // June 21
export const SOLAR_HOUR = 16.6; // 12 = sun at its highest

const RAD = Math.PI / 180;

/** Elevation above the horizon and azimuth clockwise from north, in radians. */
export function solarPosition(latitude: number, day: number, hour: number): { elevation: number; azimuth: number } {
  const declination = -23.44 * RAD * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const hourAngle = (hour - 12) * 15 * RAD;
  const lat = latitude * RAD;
  const elevation = Math.asin(
    Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle),
  );
  const east = -Math.cos(declination) * Math.sin(hourAngle);
  const north = Math.cos(lat) * Math.sin(declination) - Math.sin(lat) * Math.cos(declination) * Math.cos(hourAngle);
  return { elevation, azimuth: Math.atan2(east, north) };
}

const { elevation, azimuth } = solarPosition(LATITUDE, DAY_OF_YEAR, SOLAR_HOUR);
const DISTANCE = 58; // m, where the shadow camera stands

/** From the ground toward the sun. */
export const SUN = {
  x: Math.sin(azimuth) * Math.cos(elevation) * DISTANCE,
  y: Math.sin(elevation) * DISTANCE,
  z: -Math.cos(azimuth) * Math.cos(elevation) * DISTANCE,
};
