// Pictures of the V18 canton from where nobody was meant to stand. VIEWS: { name: [x, z, distance, yaw in degrees, pitch] } in the frame of the canton.
// node tools/lab-shots.mjs bench-results/v19-audit/<dir> tools/v19/audit-canton.mjs
export default async ({ open, shot, page }) => {
  await open(`canton-lab&free&mode=orbit&place=${process.env.PLACE ?? 'corolle'}&hour=${process.env.HOUR ?? 16.4}`, 2500);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  const views = JSON.parse(process.env.VIEWS);
  for (const [name, [x, z, distance, yaw, pitch]] of Object.entries(views)) {
    await page.evaluate(async ([x, z, distance, yaw, pitch]) => {
      const { stage, canton } = __lab;
      stage.setMode('orbit');
      stage.orbit.look(x, z, distance, (yaw * Math.PI) / 180, pitch);
      stage.focus.set(x, stage.ground.height(x, z), z);
      await canton.settle();
    }, [x, z, distance, yaw, pitch]);
    await page.waitForTimeout(2500);
    await page.evaluate(() => __lab.canton.settle());
    await page.waitForTimeout(800);
    await shot(name);
    console.log(name, await page.evaluate(() => { const { calls, triangles } = __lab.stage.renderer.info.render; return `${calls} appels, ${(triangles / 1e6).toFixed(2)} M triangles`; }));
  }
};
