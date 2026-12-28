// The street as the player sees it, behind Pete. SPOTS: [[s, off, s he looks at, off, pitch], …], HOUR.
export default async ({ open, page, shot }) => {
  await open(`quarter-lab&house=street&mode=walk&hour=${process.env.HOUR ?? 15.75}`, 1200);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  for (const [k, [s, off, to, side, pitch = -0.06]] of JSON.parse(process.env.SPOTS ?? '[[30,1,50,0],[12,0,40,1],[72,-9,74,-24],[90,1,130,0]]').entries()) {
    await page.evaluate(([s, off, to, side, pitch]) => { const { stage, spot } = __lab, a = spot([s, off, 0]), b = spot([to, side, 0]), h = Math.atan2(b.x - a.x, b.z - a.z); stage.putPete(a.x, a.z, h, a.y); stage.hero.camera.yaw = h; stage.hero.camera.pitch = pitch; }, [s, off, to, side, pitch]);
    await page.waitForTimeout(900);
    await page.waitForFunction(() => __lab.ready(), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(500);
    await shot(`${process.env.HOUR ?? 15.75}-${k}`);
  }
};
