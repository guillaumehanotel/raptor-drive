export default async ({ open, shot, page }) => {
  page.on('pageerror', (e) => console.log('ERR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 400)); });
  const id = process.env.HOUSE ?? 'bakery';
  await open(`quarter-lab&house=${id}&hour=${process.env.HOUR ?? 15.75}`, 1500);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  console.log(await page.evaluate(() => __lab.facts.textContent));
  const views = JSON.parse(process.env.VIEWS ?? '{"front":[[1.2,1.9,13],[0,2.9,0]],"left":[[-7,1.8,6.5],[0,2.4,0]],"right":[[7.5,1.7,5.5],[-1,2.3,0]],"near":[[-1.2,1.65,4.6],[-2.6,1.75,0]]}');
  for (const [n, [at, to]] of Object.entries(views)) { await page.evaluate(([a, t]) => __lab.look(a, t), [at, to]); await page.waitForTimeout(450); await shot(n); }
};
