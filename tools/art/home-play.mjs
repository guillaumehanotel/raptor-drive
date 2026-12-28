// Pete walks through his garage, then drives into it, with the keys; only the camera is aimed for him. Says where he gets stuck, and what the truck wears after each E.
//   node tools/lab-shots.mjs bench-results/home-play tools/art/home-play.mjs        PART=walk|drive|rig, STATE=0|1|2
const { PART = 'walk', STATE = '2' } = process.env;
const WALK = [[1.6, 9], [0.2, 3], [0.2, -1.5], [0.6, -5.2], [-1.2, -6], [-2.6, -5.5], [-4.6, -5.4], [-2.6, -5.5], [0.5, -6.0], [2.2, -6.9], [4.75, -6.9], [4.75, -3.2], [5.2, 0.2], [3.4, 5.8], [1.5, 9.5], [-7.2, 9.6], [-9, 1], [-9, -9.5], [-3, -12], [2, -14], [9.5, -11], [9.5, 0], [2, 12]];
export default async ({ open, page, shot }) => {
  await open(`garage-lab&mode=${PART === 'drive' ? 'drive' : 'walk'}&hour=17&state=${STATE}&view=road`, 900);
  await page.waitForFunction(() => window.__lab?.ready(), null, { timeout: 20000 });
  await page.evaluate(() => {
    const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true })), held = {};
    window.__hold = (code, on) => { if (!!held[code] !== on) { held[code] = on; key(code, on); } };
    window.__steps = (points, near, fast) => new Promise((done) => {
      const { stage } = __lab, rows = []; let goal = 0, before = null, still = 0, worst = 0;
      const timer = setInterval(() => {
        const at = stage.hero.position, to = points[goal]; if (!to) { clearInterval(timer); __hold('KeyW', false); __hold('ShiftLeft', false); rows.push(`plus grande marche en 50 ms : ${worst.toFixed(2)} m`); return done(rows); }
        const dx = to[0] - at.x, dz = to[1] - at.z, far = Math.hypot(dx, dz);
        if (far < near) { goal++; still = 0; return; }
        stage.hero.camera.yaw = Math.atan2(dx, dz); __hold('KeyW', true); __hold('ShiftLeft', fast);
        if (before) { worst = Math.max(worst, Math.abs(at.y - before.y)); still = Math.hypot(at.x - before.x, at.z - before.z) < 0.02 ? still + 1 : 0; if (still > 30) { rows.push(`BLOQUÉ vers ${to} à ${far.toFixed(1)} m, en ${at.x.toFixed(1)}, ${at.y.toFixed(2)}, ${at.z.toFixed(1)}`); goal++; still = 0; stage.putPete(to[0], to[1], 0, 0.1); } }
        before = { x: at.x, y: at.y, z: at.z };
      }, 50);
    });
  });
  if (PART === 'walk') {
    const half = page.evaluate((way) => __steps(way, 0.55, false), WALK.slice(0, 13)); await page.waitForTimeout(7000); await shot('walk-in'); console.log((await half).join('\n')); await shot('walk-shed');
    console.log((await page.evaluate((way) => __steps(way, 0.7, true), WALK.slice(12))).join('\n')); await shot('walk-end');
  } else if (PART === 'drive') {
    for (const pieces of [[], ['rack', 'lamps', 'boards', 'winch', 'engine', 'tyres']]) {
      await page.evaluate((list) => { __lab.wear({ pieces: list }); __lab.stage.vehicle.deliver(0.15, 10.5, Math.PI, 0.1); }, pieces); await page.waitForTimeout(600);
      const roll = (code, until, most) => page.evaluate(([k, limit, time]) => new Promise((done) => { const { vehicle } = __lab.stage, t0 = performance.now(), sign = k === 'KeyW' ? 1 : -1; const timer = setInterval(() => { const { x, y, z } = vehicle.body.position, there = sign > 0 ? z < limit : z > limit, over = performance.now() - t0 > time; __hold(k, !there && !over && Math.abs(vehicle.speed) < 3.2); if (there || over) { clearInterval(timer); __hold(k, false); __hold('Space', true); setTimeout(() => { __hold('Space', false); done(`${there ? 'arrivé' : 'BLOQUÉ'} en ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)} après ${((performance.now() - t0) / 1000).toFixed(1)} s`); }, 500); } }, 30); }), [code, until, most]);
      console.log(pieces.length ? 'équipé' : 'nu', 'entre :', await roll('KeyW', -2.9, 12000)); await shot(`drive-in-${pieces.length}`); console.log('sort :', await roll('KeyS', 7, 12000)); await shot(`drive-out-${pieces.length}`);
    }
  } else {
    await page.evaluate(() => { __lab.rig.strip(); __lab.park([-2.7, 0, 6.6]); });
    const wears = () => page.evaluate(() => { const { paint, pieces, charm } = __lab.rig.outfit; return `${paint} [${pieces}] ${charm ?? '-'} ; ${__lab.rig.capacity} colis ; gardé : ${localStorage.getItem('jpl-home-truck-v1')?.length > 0}`; });
    // Where he stands and what he looks at: four pots, six pieces, three charms. Then each piece once more: all goes back.
    const targets = await page.evaluate(() => { const list = []; __lab.rig.actions((one) => list.push([one.at.x, one.at.z])); return list; }), STAND = [...targets.slice(0, 4).map(([x, z]) => [x, z - 0.62]), [-2.76, -1.5], [-2.76, -2.7], [-2.35, -4.2], [-2.76, -2.14], [2.0, -5.7], [2.35, -7.3], ...targets.slice(10).map(([x, z]) => [x, z - 0.6])], seen = targets.map((to, k) => [STAND[k], to]);
    for (const [k, [[x, z], [tx, tz]]] of [...seen, ...(process.env.BACK ? seen.slice(4, 10) : [])].entries()) {
      await page.evaluate(([a, c, turn]) => { __lab.stage.putPete(a, c, turn, 0.08); }, [x, z, Math.atan2(tx - x, tz - z)]); await page.waitForTimeout(250);
      await page.evaluate(() => __hold('KeyE', true)); await page.waitForTimeout(1050); await page.evaluate(() => __hold('KeyE', false)); await page.waitForTimeout(150); console.log(k, await wears());
    }
    await page.evaluate(() => { __lab.stage.setMode('orbit'); __lab.look([3.2, 1.7, 9.8], [-2.4, 1.1, 6.4], [-2.7, 0, 6.6]); }); await page.waitForTimeout(900); await shot('rig-worn');
  }
  console.log(`images/s ${await page.evaluate(() => Math.round(__lab.stage.pace.fps))}`);
};
