// In the lab, with the real physics: the map and the ground agree, and what speed is held on each kind of road.
//   MAP="map=recommended" node tools/lab-shots.mjs <out> tools/realm-ride.mjs
export default async ({ open, page }) => {
  await open(`world-lab&${process.env.MAP ?? 'map=recommended'}&visit=0,0&mode=drive&bare`, 500);
  await page.waitForFunction(() => window.__lab.crew.sheet, null, { timeout: 60000 });
  console.log('Carte et sol', JSON.stringify(await page.evaluate(async () => {
    const { realm, crew, stage, center, here } = window.__lab, p = here(), wrong = { points: 0, height: 0, region: 0, places: 0 };
    for (let n = 0; n < 150; n++) {
      const r = 5 + 110 * n / 150, at = { x: p.x + r * Math.cos(n * 2.4), z: p.z + r * Math.sin(n * 2.4) }, facts = await crew.inspect(at);
      wrong.points++;
      if (stage.ground.height(at.x - center.x, at.z - center.z) !== realm.height(at.x - center.x + center.x, at.z - center.z + center.z) || Math.abs(realm.height(at.x, at.z) - facts.height) > 1e-9) wrong.height++;
      if (realm.regionAt(at.x, at.z) !== facts.region) wrong.region++;
    }
    crew.sheet.config.places.forEach((q, n) => { const own = realm.places[n]; if (own.id !== q.id || own.x !== q.x || own.z !== q.z) wrong.places++; });
    return wrong;
  })));
  for (const boost of process.env.BOOST ? [true] : [false, true]) for (const kind of (process.env.KINDS ?? 'highway road track offroad').split(' ')) console.log(boost ? 'boost' : 'sans ', kind, JSON.stringify(await page.evaluate(async ([kind, boost]) => {
    const { realm, stage, center, travel } = window.__lab, { vehicle, controls, ground } = stage, mean = [], length = (w) => { let d = 0; for (let k = 3; k < w.points.length; k += 3) d += Math.hypot(w.points[k] - w.points[k - 3], w.points[k + 1] - w.points[k - 2]); return d; };
    let paths = [];
    if (kind === 'offroad') for (const [a, b] of [['capital', 'town.bis'], ['town.poste-9', 'town.tribord'], ['town.souche', 'town.contre-pente'], ['city.port-a-sec', 'town.midi-moins-cinq']]) paths.push(realm.route(a, b, { offroad: true }).points);
    else { const ways = realm.ways.filter((w) => w.kind === kind).sort((a, b) => length(b) - length(a)), seen = []; for (const w of ways) { const c = [w.points[0], w.points[1]]; if (seen.length < 4 && seen.every((s) => Math.hypot(s[0] - c[0], s[1] - c[1]) > 4000)) { seen.push(c); const pts = []; for (let k = 0; k < w.points.length; k += 3) if (realm.inside(w.points[k], w.points[k + 1], 900)) pts.push([w.points[k], w.points[k + 1]]); if (pts.length > 40) paths.push(pts); } } }
    let lost = 0;
    for (const path of paths) {
      let k = 1;
      await travel({ x: path[0][0], z: path[0][1] }, Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1]));
      stage.paused = true;
      let run = 0, time = 0, x = stage.focus.x, z = stage.focus.z;
      for (let t = 0; t < 75 && k < path.length - 1; t += 1 / 60) {
        const p = vehicle.body.position, v = Math.abs(vehicle.speed), ahead = 9 + v * 0.75;
        while (k < path.length - 1 && Math.hypot(path[k][0] - center.x - p.x, path[k][1] - center.z - p.z) < ahead) k++;
        const turn = (g) => Math.atan2(Math.sin(g - vehicle.drawnHeading), Math.cos(g - vehicle.drawnHeading)), off = turn(Math.atan2(path[k][0] - center.x - p.x, path[k][1] - center.z - p.z));
        let bend = Math.abs(off);
        for (let m = k, d = 0; m < path.length - 1 && d < v * 2.2; m++) { d += Math.hypot(path[m + 1][0] - path[m][0], path[m + 1][1] - path[m][1]); bend = Math.max(bend, Math.abs(turn(Math.atan2(path[m + 1][0] - path[m][0], path[m + 1][1] - path[m][1])))); }
        const wished = Math.max(9, 85 * Math.max(0.12, 1 - 1.15 * bend));
        Object.assign(controls.drive, { throttle: v < wished ? 1 : 0, reverse: v > wished * 1.25 ? 1 : 0, steer: Math.max(-1, Math.min(1, off * 2.6)), handbrake: false, boost: boost && bend < 0.3 });
        stage.advance(1 / 61); vehicle.sync(1);
        if (Math.round(t * 60) % 12 === 0) { ground.follow(p, 12); if (Math.round(t * 60) % 240 === 0) await new Promise((r) => setTimeout(r)); }
        if (t > 8) { run += Math.hypot(p.x - x, p.z - z); time += 1 / 60; }
        x = p.x; z = p.z;
      }
      stage.paused = false;
      if (time > 12) mean.push(Math.round(run / time * 3.6)); else lost++;
    }
    return { kmh: mean, short: lost };
  }, [kind, boost])));
};
