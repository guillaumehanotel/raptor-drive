// Pictures of Les Balcons. VIEWS: { name: [[x, y, z], [x, y, z]] } in the frame of the town, or a list of places of the lab: ["arrival"].
export default async ({ open, shot, page }) => {
  await open(`cliff-lab&mode=${process.env.MODE ?? 'orbit'}&hour=${process.env.HOUR ?? 17.5}`, 1200);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  const asked = JSON.parse(process.env.VIEWS ?? '["arrival"]'), views = Array.isArray(asked) ? Object.fromEntries(asked.map((name) => [name, null])) : asked;
  for (const [name, one] of Object.entries(views)) {
    await page.evaluate(([name, one]) => { const { at, to } = one ? { at: one[0], to: one[1] } : __lab.places[name]; __lab.stage.focus.set(at[0], at[1] - 1.5, at[2]); __lab.far(at, to); }, [name, one]);
    await page.waitForTimeout(500);
    await page.waitForFunction(() => __lab.ready(), null, { timeout: 15000 }).catch(() => console.log('attente'));
    await page.waitForTimeout(400);
    await shot(name);
    console.log(name, await page.evaluate(() => { const { calls, triangles } = __lab.stage.renderer.info.render; return `${calls} appels, ${triangles} triangles`; }));
  }
};
