// Pictures of the street of the Clock. VIEWS: { name: [[s, off, up], [s, off, up]] }, or { name: { far: [[x, y, z], [x, y, z]] } } in the frame of the town.
export default async ({ open, shot, page }) => {
  await open(`quarter-lab&house=street&mode=orbit&hour=${process.env.HOUR ?? 15.75}`, 1200);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  const views = JSON.parse(process.env.VIEWS ?? '{"bakery":[[24.6,2.6,1.75],[50,-0.6,3.4]],"gate":[[-34,1,1.8],[20,0,7]],"back":[[62,0.5,1.7],[30,0.6,2.6]],"square":[[66,3,1.8],[80,-16,2.6]],"up":[[96,-1,1.7],[140,0,9]],"above":{"far":[[40,60,-330],[0,40,-60]]},"road":{"far":[[180,22,-760],[0,70,0]]},"plan":{"far":[[60,75,-215],[8,10,-180]]}}');
  for (const [name, one] of Object.entries(views)) {
    await page.evaluate((one) => (one.far ? __lab.far(...one.far) : __lab.look(...one)), one);
    await page.waitForTimeout(500);
    await page.waitForFunction(() => __lab.ready(), null, { timeout: 15000 }).catch(() => console.log('attente'));
    await page.waitForTimeout(300);
    await shot(name);
  }
  console.log(await page.evaluate(() => JSON.stringify(__lab.stage.renderer.info.render)));
};
