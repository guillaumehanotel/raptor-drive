// Drives every engine and its gearbox on an imaginary road, without a browser: node tools/test-drivetrain.mjs [motor…]
// Nobody sits on the limiter, hesitates between two gears, or drones at half its revs flat out.
import { bundle } from './worklet.mjs';

const { TestDrive, STEP } = await import(await bundle('src/audio/scenarios.ts'));
const { MOTORS, limiterOf, revsOf } = await import(await bundle('src/audio/motors.ts'));
const { effort } = await import(await bundle('src/audio/effort.ts'));
const motors = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MOTORS).filter((motor) => motor !== 'verona' && motor !== 'teemto');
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
    check(end.high < redline || (name === 'boost' && MOTORS[motor].gearbox === 'governed'), `${motor} ${name}: ${Math.round(end.high)} rpm, past its red line`);
    if (name !== 'bumps') check(end.gears === 0, `${motor} ${name}: ${end.gears} gear changes at a steady speed`);
    else check(end.gears <= 2, `${motor}: ${end.gears} gear changes in 12 s of bumps`);
    if (name === 'sand' || name === 'boost') check(revsOf(motor, end.high) > 0.6, `${motor} ${name}: only ${percent(motor, end.high)} % of its revs flat out`);
  }

  // From a standstill to flat out: every gear is used once and in order, and the revs never leave their range.
  const drive = new TestDrive(motor, { id: '', label: '', seconds: 30, at: () => ({ road: true, throttle: 1, boost: drive.time > 14 }) });
  let gear = 1, changes = 0;
  while (!drive.over) {
    const t = drive.step();
    check(t.rpm >= MOTORS[motor].idle - 1 && t.rpm <= 1.08 * redline, `${motor}: ${Math.round(t.rpm)} rpm`);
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
  check(MOTORS[motor].gearbox === 'governed' || (top > 0.93 * redline && top < redline), `${motor} through an arch: ${Math.round(top)} rpm`);

  manners(motor);
}

/** Each kind of gearbox is recognized by what it does to its engine. */
function manners(motor) {
  const { gearbox, diesel, idle } = MOTORS[motor];
  const play = (seconds, from, at) => {
    const drive = new TestDrive(motor, { id: '', label: '', seconds, from, at: (t) => at(t, drive) }), images = [];
    while (!drive.over) images.push({ ...drive.step(), time: drive.time });
    return images;
  };
  const neutral = play(4, 0, (t) => ({ airborne: true, throttle: t > 0.4 && t < 3 ? 1 : 0 }));
  if (gearbox !== 'governed') {
    check(neutral.some((t) => t.limiting) === !diesel, `${motor}: ${diesel ? 'a diesel blinks at' : 'never reaches'} its limiter in neutral`);
    check(Math.max(...neutral.map((t) => t.rpm)) <= limiterOf(motor) + 1, `${motor}: beyond its limiter`);
  }
  check(neutral.at(-1).rpm < idle + 0.35 * (MOTORS[motor].redline - idle), `${motor}: still at ${Math.round(neutral.at(-1).rpm)} rpm one second after the pedal`);
  if (gearbox === 'governed') return;

  // Changing up, flat out.
  const up = play(12, 0, () => ({ road: true, throttle: 1 })), first = up.findIndex((t) => t.gear === 2), swap = up.slice(first, first + 40), least = Math.min(...swap.map((t) => t.load)), cuts = swap.filter((t) => t.cut).length;
  const before = up[first - 1].rpm, after = Math.min(...swap.map((t) => t.rpm)), half = swap.findIndex((t) => t.rpm < (before + after) / 2) * STEP;
  if (gearbox === 'manual') check(least < 0.12 && !cuts, `${motor}: the foot stays down (${least.toFixed(2)}) while the clutch is open`);
  if (gearbox === 'sequential') check(least > 0.4 && cuts >= 2 && cuts <= 5, `${motor}: ${cuts} images of cut, load ${least.toFixed(2)}`);
  if (gearbox === 'automatic') check(least > 0.2 && least < 0.6 && half < 0.12, `${motor}: load ${least.toFixed(2)}, ${half.toFixed(2)} s to change`);
  if (gearbox === 'slushbox') check(least > 0.5 && half > 0.12, `${motor}: load ${least.toFixed(2)}, ${half.toFixed(2)} s to change`);

  // Braking hard: whoever has a clutch stabs the throttle for each lower gear.
  const stop = play(8, 0.62, (t) => (t < 1 ? { road: true, throttle: 0.6 } : { road: true, reverse: 0.8 })).filter((t) => t.time > 1.2 && t.speed > 2);
  const stabs = stop.filter((t, i) => i && t.load > 0.3 && stop[i - 1].load <= 0.3).length;
  check(['manual', 'sequential'].includes(gearbox) ? stabs >= 1 : stabs === 0, `${motor}: ${stabs} stabs of throttle while braking`);

  // Foot off on a flat road, then down again: the gear does not go up at that moment.
  const back = play(8, 0.55, (t) => ({ road: true, throttle: t < 2 || t > 4 ? 1 : 0 })), at = back.findIndex((t) => t.time > 4), next = back.slice(at, at + 40);
  check(next.every((t) => t.gear <= back[at - 1].gear), `${motor}: changes up as the foot goes down`);

  // A jump, flat out: the revs rise a little, fall back with a jerk, and the gear stays.
  const jump = play(5, 0.6, (t) => ({ throttle: 1, airborne: t > 1.5 && t < 2.6 })), off = jump.findIndex((t) => t.time > 1.5), down = jump.findIndex((t) => t.time > 2.6);
  const rise = revsOf(motor, jump[down].rpm) - revsOf(motor, jump[off].rpm);
  check(rise > 0.03 && rise < 0.4, `${motor}: ${Math.round(100 * rise)} % more revs in a jump`);
  check(jump[down].load < 0.6 * jump[off].load, `${motor}: works as hard in the air (${jump[down].load.toFixed(2)}) as on the ground (${jump[off].load.toFixed(2)})`);
  check(jump.slice(off, down + 12).every((t) => t.gear === jump[off].gear), `${motor}: changes gear as it lands`);
}

// The same foot, on different ground.
const flat = { pedal: 1, pace: 0.6, gain: 0, slope: 0, soft: 0, slip: 0, contact: 1 }, on = (more) => effort({ ...flat, ...more });
check(on({ pedal: 0 }) === 0, 'foot off, the engine still works');
check(on({ slope: 0.3 }) > on({}) + 0.1 && on({ slope: -0.3 }) < on({}) - 0.1, `a slope is not felt: ${[on({ slope: 0.3 }), on({}), on({ slope: -0.3 })]}`);
check(on({ soft: 1 }) > on({}) + 0.08, 'sand is as easy as asphalt');
check(on({ contact: 0 }) < 0.5 * on({}), 'it pulls in the air');
check(on({ pedal: 0.35 }) < 0.32, `a cruise is loud: ${on({ pedal: 0.35 })}`);
check(on({ gain: 7, soft: 1, slope: 0.3, pace: 1 }) === 1, 'never at full load');
console.table(table);
if (faults.length) { console.error(faults.join('\n')); process.exit(1); }
console.log(`Boîtes de vitesses : ${motors.length} véhicules, aucun au rupteur, aucun va-et-vient.`);
