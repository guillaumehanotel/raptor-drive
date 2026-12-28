// Pictures of Pete's garage. VIEWS: names of the lab ("road,hall"), each with @hour and/or #state after it ("road@21#2"), or JSON { name: [[x, up, z], [x, y, z], [truck x, y, z]] }.
export default async ({ open, shot, page }) => {
  const asked = process.env.VIEWS ?? 'road,face,hall,room', base = Number(process.env.HOUR ?? 17), first = Number(process.env.STATE ?? 1);
  await open(`garage-lab&mode=orbit&hour=${base}&state=${first}`, 900);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  const views = asked.trim().startsWith('{') ? JSON.parse(asked) : Object.fromEntries(asked.split(',').map((id) => [id, id]));
  await page.waitForFunction(() => window.__lab, null, { timeout: 60000 });
  await page.evaluate((wear) => { __lab.stage.setMode('orbit'); __lab.wear(wear ? JSON.parse(wear) : {}); }, process.env.WEAR ?? '');
  let state = first;
  for (const [name, one] of Object.entries(views)) {
    const [, id, at, own] = typeof one === 'string' ? one.match(/^(\w+)(?:@([\d.]+))?(?:#(\d))?$/) : [null, null, null, null], next = own === undefined || own === null ? first : Number(own);
    await page.evaluate(async ([one, id, hour, next, changed]) => {
      __lab.stage.daylight.hour = hour;
      if (changed) { __lab.home.state = next; await __lab.home.light(); __lab.home.live(9); }
      if (id) { const { at, to, truck } = __lab.views[id]; __lab.look(at, to, truck); } else __lab.look(...one);
    }, [one, id, at ? Number(at) : base, next, next !== state]);
    state = next;
    await page.waitForTimeout(500);
    await page.waitForFunction(() => __lab.ready(), null, { timeout: 15000 }).catch(() => console.log('attente'));
    await page.waitForTimeout(450);
    await shot(name.replace(/[@#]/g, '-'));
    console.log(name, await page.evaluate(() => { const { calls, triangles } = __lab.stage.renderer.info.render; return `${calls} appels, ${(triangles / 1e6).toFixed(2)} M triangles`; }));
  }
};
