// Drives every engine and its gearbox on an imaginary road, without a browser: node tools/test-drivetrain.mjs [motor…]
// Nobody sits on the limiter, hesitates between two gears, or drones at half its revs flat out.
import { bundle } from './worklet.mjs';

const { TestDrive, STEP } = await import(await bundle('src/audio/scenarios.ts'));
const { MOTORS, limiterOf, revsOf } = await import(await bundle('src/audio/motors.ts'));
const motors = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MOTORS).filter((motor) => motor !== 'verona' && motor !== 'teemto');
const HYDRAULIC = ['forklift', 'boomlift']; // their engine does not follow their wheels
const percent = (motor, rpm) => Math.round(100 * revsOf(motor, rpm));

/** The last seconds of a long drive. */
function settle(motor, moment, seconds = 80, from = 0) {
  const drive = new TestDrive(motor, { id: '', label: '', seconds, from, at: (t) => moment(t) }), end = [];
  while (!drive.over) {
    const t = drive.step();
    if (drive.time > seconds - 12) end.push(t);
  }
  const rpm = end.map((t) => t.rpm), gears = end.filter((t, i) => i && t.gear !== end[i - 1].gear).length;
  return { kmh: Math.round(drive.speed * 3.6), gear: end.at(-1).gear, low: Math.min(...rpm), high: Math.max(...rpm), gears };
}

const table = {}, faults = [];
const check = (fine, words) => { if (!fine) faults.push(words); };
for (const motor of motors) {
  const { redline, ratios } = MOTORS[motor], row = table[motor] = {};
  const cases = {
    cruise: () => ({ road: true, throttle: 0.35 }),
    sand: () => ({ throttle: 1 }),
    road: () => ({ road: true, throttle: 1 }),
    climb: () => ({ throttle: 1, slope: 0.12 }),
    boost: () => ({ throttle: 1, boost: true }),
    // Bumps, and a foot that is not steady: the gears must not follow.
    bumps: (t) => ({ throttle: 0.85 + 0.15 * Math.sin(5 * t), slope: 0.05 * Math.sin(3.1 * t) }),
  };
  for (const [name, moment] of Object.entries(cases)) {
    const end = settle(motor, moment);
    row[name] = `${end.kmh} km/h, ${end.gear}: ${percent(motor, end.high)} %`;
    check(end.high < redline, `${motor} ${name}: ${Math.round(end.high)} rpm, past its red line`);
    if (name !== 'bumps') check(end.gears === 0, `${motor} ${name}: ${end.gears} gear changes at a steady speed`);
    else check(end.gears <= 2, `${motor}: ${end.gears} gear changes in 12 s of bumps`);
    if ((name === 'sand' || name === 'boost') && !HYDRAULIC.includes(motor)) check(revsOf(motor, end.high) > 0.6, `${motor} ${name}: only ${percent(motor, end.high)} % of its revs flat out`);
  }

  // From a standstill to flat out: every gear is used once and in order, and the revs never leave their range.
  const drive = new TestDrive(motor, { id: '', label: '', seconds: 30, at: () => ({ road: true, throttle: 1, boost: drive.time > 14 }) });
  let gear = 1, changes = 0;
  while (!drive.over) {
    const t = drive.step();
    check(t.rpm >= MOTORS[motor].idle - 1 && t.rpm <= limiterOf(motor), `${motor}: ${Math.round(t.rpm)} rpm`);
    if (t.gear === gear) continue;
    check(t.gear === gear + 1, `${motor}: from gear ${gear} to ${t.gear} while accelerating`);
    gear = t.gear;
    changes++;
  }
  check(gear >= ratios.length - 1, `${motor}: ends in gear ${gear} of ${ratios.length}`);
  row.changes = changes;

  // Three times faster than its last gear allows: high, and never on the limiter.
  const far = new TestDrive(motor, { id: '', label: '', seconds: 5, at: () => ({ throttle: 1 }) });
  let top = 0;
  while (!far.over) { far.speed = 185; top = Math.max(top, far.step().rpm); }
  check(top > 0.93 * redline && top < redline, `${motor} through an arch: ${Math.round(top)} rpm`);
}
console.table(table);
if (faults.length) { console.error(faults.join('\n')); process.exit(1); }
console.log(`Boîtes de vitesses : ${motors.length} véhicules, aucun au rupteur, aucun va-et-vient.`);
