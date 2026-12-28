// Pictures of Port-à-Sec. VIEWS: names of the lab ("quay,market"), or JSON { name: [[x, up, z], [x, y over the quay, z]] }, or { name: { far: [[x, y, z], [x, y, z]] } }.
export default async ({ open, shot, page }) => {
  const asked = process.env.VIEWS ?? 'quay,market,climb,gate', pete = process.env.PETE !== '0';
  await open(`harbour-lab&mode=walk&hour=${process.env.HOUR ?? 19.15}`, 900);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  const views = asked.trim().startsWith('{') ? JSON.parse(asked) : Object.fromEntries(asked.split(',').map((id) => [id, id]));
  await page.waitForTimeout(+(process.env.SETTLE ?? 2500));
  await page.evaluate(() => { __lab.stage.setMode('orbit'); __lab.harbour.aim(1.15); });
  for (const [name, one] of Object.entries(views)) {
    await page.evaluate(([one, pete]) => { if (typeof one === 'string') { const { at, to } = __lab.views[one]; __lab.look(at, to); } else if (one.far) __lab.far(...one.far); else __lab.look(...one); __lab.harbour.aim(1.15); void pete; }, [one, pete]);
    await page.waitForTimeout(400);
    await page.waitForFunction(() => __lab.ready(), null, { timeout: 15000 }).catch(() => console.log('attente'));
    await page.waitForTimeout(350);
    await page.evaluate(() => __lab.harbour.aim(1.15));
    await shot(name);
    console.log(name, await page.evaluate(() => { const { calls, triangles } = __lab.stage.renderer.info.render; return `${calls} appels, ${(triangles / 1e6).toFixed(2)} M triangles`; }));
  }
};
