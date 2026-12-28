// Pete walks, or drives, through Port-à-Sec with the keys; only the camera is aimed for him. Says where he gets stuck, his height, the pace.
//   PART=ship|market|vases|boats|root|drive|track node tools/lab-shots.mjs bench-results/harbour-play tools/art/harbour-play.mjs
const { PART = 'ship', HOUR = '15', WAY } = process.env;
const WAYS = {
  ship: [[0.3, 5], [-0.5, -6], [-0.6, -17], [1.2, -27.5], [5.8, -36.5], [12.4, -44], [18.6, -50.2], 'aboard:62,14', 'aboard:62,7', 'aboard:59,4', 'aboard:62,7', 'aboard:62,14'],
  market: [[-2, -2], [-12, -3.6], [-16.6, -5.6], [-16.4, -13.8], [-13, -15.4], [-10.6, -20], [-9.6, -24], [-9, -30.4], [-3.6, -31], [-9, -30.4], [-9.6, -24], [-10.6, -20], [-13, -15.4]],
  vases: [[2, 6], [9, 3.4], [19, 5.2], [16.5, 14], [13.4, 24], [13.6, 36], [15.5, 47], [15.6, 56], [15.6, 67.4], [24, 67.5], [33.2, 67.3], [34.6, 70], [37.6, 74.6], [41.4, 80.6], [46, 87.5], [58, 92]],
  boats: [[9, 3.4], [24, 7.6], [30, -2], [31, -14], [27, -26], [29, -38], [34, -47], [29, -38], [27, -26], [31, -14], [30, -2]],
  root: [[59.6, -46], [62, -58], [66.4, -67], [72, -77], [66, -79], 'aboard:101,42', 'aboard:97.6,35.4', 'aboard:95.5,27', 'aboard:93.7,20', 'aboard:93.9,17.4', 'aboard:93.6,20', 'aboard:97.6,35.4'],
  drive: [[4.6, 1.6], [0.6, -8], [-0.6, -17], [1.2, -27.5], [5.8, -36.5], [12.4, -44], [18.6, -50.2], 'aboard:62,19'],
  track: [[9, 3.4], [16, 4.5], [24, 8], [33, 9], [43, 3], [54, -14], [59, -34], [59.6, -50], [62, -58], [66.4, -67], [72, -77]],
  south: [[19, 6], [16.4, 14], [12.7, 23], [12.2, 31], [13.2, 37.5], [17, 44], [25, 47.4], [35, 49.4], [42.6, 57.5], [46, 68], [47.4, 78], [52, 86.5], [61, 92]],
};
export default async ({ open, page, shot }) => {
  const list = WAY ? JSON.parse(WAY) : WAYS[PART], drive = PART === 'drive' || PART === 'track' || PART === 'south', yaw = 0.96;
  const points = list.map((p) => { if (typeof p !== 'string') return p; const [x, z] = p.split(':')[1].split(',').map(Number); return [-28.7 + x * Math.cos(yaw) + z * Math.sin(yaw), -17.5 - x * Math.sin(yaw) + z * Math.cos(yaw)]; });
  await open(`harbour-lab&hour=${HOUR}&mode=${drive ? 'drive' : 'walk'}`, 1500);
  await page.waitForFunction(() => __lab.ready(), null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(([list, drive]) => {
    const { stage, spot } = __lab, [a, b] = list, h = Math.atan2(b[0] - a[0], b[1] - a[1]), y = spot([a[0], 0, a[1]]).y, trail = (window.__trail = { goal: 1, rows: [], worst: 0, done: false, frames: 0, slow: 0, start: performance.now() }), held = {};
    if (drive) stage.place(a[0], a[1], h, y); else stage.putPete(a[0], a[1], h, y);
    const hold = (code, on) => { if (!!held[code] !== on) { held[code] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); } };
    let last = performance.now(); const count = (now) => { trail.frames++; if (now - last > 34) trail.slow++; last = now; if (!trail.done) requestAnimationFrame(count); }; requestAnimationFrame(count);
    let before = null, still = 0;
    const timer = setInterval(() => {
      const out = stage.hero.out, at = out ? stage.hero.position : stage.vehicle.body.position, goal = list[trail.goal], stop = () => { trail.done = true; trail.time = performance.now() - trail.start; for (const code of ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft']) hold(code, false); if (drive) hold('Space', true); clearInterval(timer); };
      if (!goal) return stop();
      const dx = goal[0] - at.x, dz = goal[1] - at.z, far = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      if (far < (out ? 0.7 : 3)) { trail.rows.push(`${goal.map((v) => v.toFixed(1))} atteint, y ${at.y.toFixed(2)}, sol ${spot([goal[0], 0, goal[1]]).y.toFixed(2)}`); trail.goal++; still = 0; return; }
      if (out) { stage.hero.camera.yaw = want; hold('KeyW', true); hold('ShiftLeft', true); }
      else { const v = stage.vehicle, off = Math.atan2(Math.sin(want - v.viewHeading), Math.cos(want - v.viewHeading)); hold('KeyA', off > 0.06); hold('KeyD', off < -0.06); hold('KeyW', Math.abs(v.speed) < 6); }
      if (before) { trail.worst = Math.max(trail.worst, Math.abs(at.y - before.y)); still = Math.hypot(at.x - before.x, at.z - before.z) < 0.02 ? still + 1 : 0; if (still > 40) { trail.rows.push(`BLOQUÉ vers ${goal.map((v) => v.toFixed(1))} à ${far.toFixed(1)} m, en ${at.x.toFixed(1)}, ${at.y.toFixed(2)}, ${at.z.toFixed(1)}`); stop(); } }
      before = { x: at.x, y: at.y, z: at.z };
    }, 50);
  }, [points, drive]);
  for (let k = 1; k < 4; k++) { await page.waitForFunction((n) => __trail.done || __trail.goal >= n, Math.ceil((k * points.length) / 3), { timeout: 18000 }).catch(() => {}); await shot(`${PART}-${k}`); }
  console.log('RAPPORT ' + PART + '\n' + await page.evaluate(() => { const t = __trail; return [...t.rows, `${t.done ? 'fini' : 'PAS FINI'}, plus grande marche en 50 ms ${t.worst.toFixed(2)} m, ${Math.round(t.frames / ((t.time ?? performance.now() - t.start) / 1000))} images/s, ${t.slow} images au-dessus de 34 ms`].join('\n'); }));
};
