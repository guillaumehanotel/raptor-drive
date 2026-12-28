// Pete walks, or drives, through Les Balcons with the keys; only the camera is aimed for him. Says where he gets stuck, his height, the pace.
//   PART=corniche|cafe|down|up|bridge|road|deck node tools/lab-shots.mjs bench-results/cliff-play tools/art/cliff-play.mjs
const { PART = 'corniche', HOUR = '17.5' } = process.env;
// [x, z] with an optional height in the frame of the town; 'r:x,off' along the road; 'b:x,z' along the bridge.
const WAYS = {
  corniche: ['r:8,-1.9', 'r:-6,-1.9', 'r:-14,1.4', 'r:-23.4,0.4', 'r:-34,0', 'r:-46,1', 'r:-57,-3.4', 'r:-60,1', 'r:-64,2.4', 'r:-72,2.4', 'r:-84,1', 'r:-96,0'],
  cafe: ['r:9,-1.5', [5.6, -4.95, 0.12], [1.3, -8.6], [-2.9, -12.1, 0.95], [-4.18, -12.17], [-6.99, -11.45], [-9.3, -10.85], [-9.9, -10.5, 0.97], [-14.3, -16], [-18.6, -21.4], [-23, -27], [-27.4, -32.4, 4.05], [-29.5, -32.6, 4]],
  down: [[-34, -31, 4], [-41.6, -30], [-42.1, -28.3, 4], [-42.7, -24.2, 1.6], [-40.2, -22.6], [-40.3, -20.4], [-41.9, -19.3], [-43.2, -18.7, 1.6], [-52.4, -14.1, -7.4], [-53.6, -15.4], [-52, -16.2], [-49.6, -17], [-48, -16.4], [-47.8, -15], [-46.9, -15, -7.4], [-40.6, -17.3, -13.6], [-39.4, -17.2], [-40.2, -15.6], [-42.4, -15], [-43.4, -14.5, -13.6], [-49, -10.9, -18.4], [-46.4, -10.7], [-45, -11.5], [-44.1, -12.1], [-43, -12, -18.4], [-37, -11, -24.2], [-36, -14, -24.2]],
  up: [[-39, -21.5, 1.6], [-41.4, -20.3, 1.6], [-49.4, -23.8, 10.5], [-50.6, -23.6], [-51.4, -22.5], [-52.4, -23.4, 10.5], [-57.8, -28.4, 16.5], [-59.2, -29.6], [-61, -34], [-62.6, -34.9], [-63.7, -36.6], [-62.5, -37, 16.5], [-54.6, -39.4, 24.8], [-53, -39.4], [-52.9, -40.4], [-54, -40.6, 24.8], [-66.6, -41.8, 33]],
  bridge: ['b:4,-1.6', 'b:14,-1.6', 'b:26,-1.6', 'b:34,-1.4', 'b:40,-1.4', 'b:46,-1.4', 'b:56,-1.8', 'b:66,-1.6', 'b:76,-1.6', 'b:84,-1.4'],
  road: ['r:110,0', 'r:80,0', 'r:55,0', 'r:36,-0.4', 'r:16,-0.4', 'r:0,-0.2', 'r:-12,0', 'r:-23.4,0', 'r:-34,0', 'r:-50,0', 'r:-70,0', 'r:-90,0', 'r:-115,0', 'r:-140,0'],
  deck: ['b:-34,0', 'b:-16,-1.4', 'b:0,-1.6', 'b:8,-1.6', 'b:16,-1.5', 'b:22,-0.9', 'b:29,-0.5', 'b:35,-0.8', 'b:40,-0.9', 'b:45,-1.5', 'b:52,-1.8', 'b:58,-1.8', 'b:64,-1.4', 'b:78,-1.4', 'b:92,-1.2', 'b:106,-0.8'],
};
export default async ({ open, page, shot }) => {
  const drive = PART === 'road' || PART === 'deck';
  await open(`cliff-lab&hour=${HOUR}&mode=${drive ? 'drive' : 'walk'}`, 1500);
  await page.waitForFunction(() => window.__lab?.ready(), null, { timeout: 25000 }).catch(() => {});
  await page.evaluate(async ([ways, drive]) => {
    const { stage } = __lab, plan = await import('/src/cliff/plan.ts');
    const list = ways.map((p) => { if (typeof p !== 'string') return p; const [x, z] = p.slice(2).split(',').map(Number); if (p[0] === 'b') { const [px, py, pz] = plan.onBridge(x, 0, z); return [px, pz, py]; } const [px, pz] = plan.WAY.beside(plan.along(x), z); return [px, pz, plan.roadLevel(px, z)]; });
    const [a, b] = list, h = Math.atan2(b[0] - a[0], b[1] - a[1]), trail = (window.__trail = { goal: 1, total: list.length, rows: [], worst: 0, done: false, frames: 0, slow: 0, start: performance.now() }), held = {};
    if (drive) stage.place(a[0], a[1], h, a[2] + 0.1); else stage.putPete(a[0], a[1], h, a[2] + 0.05);
    const hold = (code, on) => { if (!!held[code] !== on) { held[code] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); } }, f = (v) => v.toFixed(1);
    let last = performance.now(); const count = (now) => { trail.frames++; if (now - last > 34) trail.slow++; last = now; if (!trail.done) requestAnimationFrame(count); }; requestAnimationFrame(count);
    let before = null, still = 0;
    const timer = setInterval(() => {
      const out = stage.hero.out, at = out ? stage.hero.position : stage.vehicle.body.position, goal = list[trail.goal], stop = () => { trail.done = true; trail.time = performance.now() - trail.start; for (const code of ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft', 'KeyS']) hold(code, false); clearInterval(timer); };
      if (!goal) return stop();
      const dx = goal[0] - at.x, dz = goal[1] - at.z, far = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      if (goal[2] !== undefined && at.y < goal[2] - 9 && at.y < (list[trail.goal - 1][2] ?? 1e9) - 9) { trail.rows.push(`TOMBE vers ${goal.map(f)} : ${[at.x, at.z, at.y].map(f)}`); return stop(); }
      if (far < (out ? 0.7 : 3.2)) { trail.rows.push(`${goal.map(f)} atteint, y ${at.y.toFixed(2)}`); trail.goal++; still = 0; return; }
      if (out) { stage.hero.camera.yaw = want; hold('KeyW', true); hold('ShiftLeft', !window.__slow); }
      else { const v = stage.vehicle, off = Math.atan2(Math.sin(want - v.viewHeading), Math.cos(want - v.viewHeading)); hold('KeyA', off > 0.05); hold('KeyD', off < -0.05); hold('KeyW', Math.abs(v.speed) < 7); }
      if (before) { trail.worst = Math.max(trail.worst, Math.abs(at.y - before.y)); still = Math.hypot(at.x - before.x, at.z - before.z) < 0.02 ? still + 1 : 0; if (still > 40) { trail.rows.push(`BLOQUE vers ${goal.map(f)} : ${[at.x, at.z, at.y].map(f)}, reste ${f(far)} m`); return stop(); } }
      before = { x: at.x, y: at.y, z: at.z };
    }, 50);
  }, [WAYS[PART], drive]);
  for (let k = 1; k < 4; k++) { await page.waitForFunction((n) => __trail.done || __trail.goal >= n, Math.ceil((k * WAYS[PART].length) / 3), { timeout: 22000 }).catch(() => {}); await shot(`${PART}-${k}`); }
  console.log('RAPPORT ' + PART + '\n' + await page.evaluate(() => { const t = __trail; return [...t.rows, `${t.done ? 'fini' : 'PAS FINI'} ${t.goal}/${t.total}, plus grande marche en 50 ms ${t.worst.toFixed(2)} m, ${Math.round(t.frames / ((t.time ?? performance.now() - t.start) / 1000))} images/s, ${t.slow} images de plus de 34 ms`].join('\n'); }));
};
