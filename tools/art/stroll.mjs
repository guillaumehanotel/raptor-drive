// Pete walks, or drives, from place to place of the street with the keys; only the camera is aimed for him. Says where he gets stuck or falls.
// WAY='[[s, off], …]' MODE=walk|drive
const { MODE = 'walk', WAY = '[[6,1],[16,1.5],[24,1],[36,0.8],[48,1],[60,0.5],[72,0],[90,2],[110,1],[122,0.5],[140,2],[165,1],[186,0]]' } = process.env, points = JSON.parse(WAY);
export default async ({ open, page, shot }) => {
  await open(`quarter-lab&house=street&mode=${MODE}&hour=16`, 1200);
  await page.waitForFunction(() => __lab.ready(), null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(([[s, off], [t, to], drive]) => { const { stage, spot } = __lab, a = spot([s, off, 0]), b = spot([t, to, 0]), h = Math.atan2(b.x - a.x, b.z - a.z); if (drive) stage.place(a.x, a.z, h, a.y); else stage.putPete(a.x, a.z, h, a.y); }, [points[0], points[1], MODE === 'drive']);
  await page.waitForTimeout(400);
  await page.evaluate((list) => {
    const { stage, spot } = __lab, goals = list.slice(1).map(([s, off]) => ({ s, off, at: spot([s, off, 0]) })), trail = (window.__trail = { goal: 0, rows: [], worst: 0, slow: 0, done: false }), key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
    let before = null, still = 0, held = {};
    const hold = (code, on) => { if (!!held[code] !== on) { held[code] = on; key(code, on); } };
    window.__walk = setInterval(() => {
      const out = stage.hero.out, at = out ? stage.hero.position : stage.vehicle.body.position, goal = goals[trail.goal];
      if (!goal) { trail.done = true; hold('KeyW', false); hold('KeyA', false); hold('KeyD', false); clearInterval(window.__walk); return; }
      const dx = goal.at.x - at.x, dz = goal.at.z - at.z, far = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      if (far < (out ? 0.9 : 3)) { trail.rows.push(`${goal.s},${goal.off} atteint, y ${at.y.toFixed(2)} sol ${goal.at.y.toFixed(2)}`); trail.goal++; still = 0; return; }
      if (out) { stage.hero.camera.yaw = want; hold('KeyW', true); hold('ShiftLeft', true); }
      else { const d = stage.vehicle, off = Math.atan2(Math.sin(want - d.viewHeading), Math.cos(want - d.viewHeading)); hold('KeyA', off > 0.06); hold('KeyD', off < -0.06); hold('KeyW', Math.abs(d.speed) < 9); }
      if (before) { const step = Math.hypot(at.x - before.x, at.z - before.z); trail.worst = Math.max(trail.worst, Math.abs(at.y - before.y)); still = step < 0.02 ? still + 1 : 0; if (still > 25) { trail.rows.push(`BLOQUÉ vers ${goal.s},${goal.off} à ${far.toFixed(1)} m, en ${at.x.toFixed(1)},${at.y.toFixed(2)},${at.z.toFixed(1)}`); trail.stuck = [at.x, at.y, at.z]; clearInterval(window.__walk); trail.done = true; } }
      before = { x: at.x, y: at.y, z: at.z };
    }, 50);
  }, points);
  for (let k = 0; k < 4 && !(await page.evaluate(() => __trail.done)); k++) { await page.waitForFunction((n) => __trail.done || __trail.goal >= n, Math.ceil(((k + 1) * (points.length - 1)) / 4), { timeout: 16000 }).catch(() => {}); await shot(`${MODE}-${k}`); }
  console.log('RAPPORT\n' + await page.evaluate(() => [...__trail.rows, `plus grande marche en 50 ms : ${__trail.worst.toFixed(2)} m`, `${__trail.goal} étapes sur ${__trail.rows.length && ''}`, `images/s ${Math.round(__lab.stage.pace.fps)}`].join('\n')));
};
