// The drawn world in 3D. VIEWS: { name: [x, z, distance, yaw in degrees, pitch, hour?] }, or the default tour.
// node tools/lab-shots.mjs bench-results/v19-visit tools/v19/shots-visit.mjs
const TOUR = {
  '01-corolle-above': [1000, 800, 5200, 20, 0.5], '02-balcons-rim': [3200, -9450, 900, 60, 0.35], '03-balcons-floor': [3000, -9300, 260, 240, 0.08], '04-port-from-sea': [-10800, -1750, 2600, 100, 0.22],
  '05-rampart': [2000, -13000, 3200, 180, 0.12], '06-yellow-sea': [10500, 800, 1800, 90, 0.2], '07-marches': [3600, -6900, 1500, 0, 0.3], '08-iron': [1200, 12000, 2600, 200, 0.25],
};
export default async ({ open, shot, page }) => {
  const world = process.env.WORLD ?? 'la-grande-rigole', views = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : TOUR, t0 = Date.now();
  await open(`${process.env.LAB ?? 'territory-lab'}&world=${world}&visit=${process.env.AT ?? '-3000,-900'}&mode=${process.env.MODE ?? 'drive'}${process.env.MORE ?? ''}`, 2500);
  console.log(`ouvert en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!process.env.PANEL) await page.addStyleTag({ content: '#panel,.land-mini{display:none!important}' });
  if (process.env.FIRST) await shot('00-start');
  for (const [name, [x, z, distance, yaw, pitch, hour]] of Object.entries(views)) {
    await page.evaluate(async ([x, z, distance, yaw, pitch, hour]) => {
      const { stage, world } = __lab;
      stage.setMode('orbit');
      if (hour) stage.daylight.hour = hour;
      stage.orbit.look(x, z, distance, (yaw * Math.PI) / 180, pitch);
      const t = performance.now();
      while (stage.ground.follow({ x, z }, 200) > 0 && performance.now() - t < 20000) await new Promise((next) => setTimeout(next));
    }, [x, z, distance, yaw, pitch, hour ?? 0]);
    await page.waitForTimeout(1200);
    await shot(name);
    console.log(name, await page.evaluate(() => { const { calls, triangles } = __lab.stage.renderer.info.render; return `${calls} appels, ${(triangles / 1e6).toFixed(2)} M triangles, ${__lab.stage.pace.fps.toFixed(0)} images/s`; }));
  }
};
