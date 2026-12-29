// Pictures of the workshop of the world, and of a visit. node tools/lab-shots.mjs bench-results/v19-workshop tools/v19/shots-workshop.mjs
export default async ({ open, shot, page }) => {
  const world = process.env.WORLD ?? 'la-grande-rigole';
  await open(`territory-lab&world=${world}`, 5000);
  await shot('01-sheet');
  await open(`territory-lab&world=${world}&ground=slopes&x=3200&z=-9450&u=4`, 5000);
  await shot('02-balcons-slopes');
  await open(`territory-lab&world=${world}&tool=trip&x=0&z=-3000&u=22`, 3000);
  const at = async (x, z) => page.evaluate(([x, z]) => { const { map } = __lab, r = map.root.getBoundingClientRect(); return [r.left + r.width / 2 + (x - map.x) / map.u, r.top + r.height / 2 + (z - map.z) / map.u]; }, [x, z]);
  for (const [x, z] of [[1000, 800], [3200, -9450]]) { const [px, pz] = await at(x, z); await page.mouse.click(px, pz); await page.waitForTimeout(600); }
  await page.waitForTimeout(1500);
  await shot('03-trip');
  await open(`territory-lab&world=${world}&edit=roads&x=-4000&z=-1500&u=9`, 3000);
  { const [px, pz] = await at(-4300, -1250); await page.mouse.click(px, pz); await page.waitForTimeout(1200); }
  await shot('04-road-chosen');
};
