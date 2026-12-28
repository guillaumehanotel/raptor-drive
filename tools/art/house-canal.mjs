// Pictures of a house of the right side with what lies before it: the canal, its far bank, the paved street.
//   HOUSE=repose HOUR=15.75 VIEWS='{…}' node tools/lab-shots.mjs <dir> tools/art/house-canal.mjs      views as in house.sh
export default async ({ open, shot, page }) => {
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await open(`quarter-lab&house=${process.env.HOUSE ?? 'repose'}&hour=${process.env.HOUR ?? 15.75}${process.env.FAR ? '&far=1' : ''}`, 1200);
  await page.addStyleTag({ content: '#lab-panel,.lab-panel,aside{display:none!important}' });
  console.log(await page.evaluate(() => __lab.facts.textContent));
  await page.evaluate(async () => {
    const { Builder } = await import('/src/architecture/mesh.ts'), { Model } = await import('/src/architecture/model.ts'), { floorGeometry, floorMaterial } = await import('/src/architecture/ground.ts'), { kerb } = await import('/src/architecture/clay/masonry.ts'), { Path } = await import('/src/architecture/clay/sdf.ts');
    const { stage, mood, turn } = __lab, smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const Mesh = stage.scene.children.find((o) => o.isMesh).constructor;
    for (const one of stage.scene.children) if (one.isMesh && one.receiveShadow && !one.castShadow) one.visible = false;
    const floor = floorMaterial(mood), add = (options) => { const m = new Mesh(floorGeometry(options), floor); m.receiveShadow = true; m.rotation.y = turn; stage.scene.add(m); };
    add({ x0: -22, x1: 22, z0: 3.75, z1: 20, step: 0.4, height: () => 0.0, lay: (x, z) => [1, 0.3 * (1 - smooth(z, 3.8, 5)), 0.12, 0] });
    add({ x0: -30, x1: 30, z0: -30, z1: -0.2, step: 1, height: (x, z) => (Math.abs(x) < 8.2 && z > -7 ? -0.5 : -0.04), lay: () => [0, 0, 0.5, 0] });
    const b = new Builder(false, 0.08);
    b.at([0, 0, 0], turn, () => {
      b.at([0, -0.55, 1.75], 0, () => b.slabFlat(44, 3.6, { color: 0x2c93a6, kind: 'water', ghost: true, front: true, bevel: 0 }));
      b.at([0, -1.6, 3.75], 0, () => b.box(44, 1.5, 0.4, { color: 0xb99a70, kind: 'stone' }));
      kerb(b, new Path([[-20, 0, 3.7], [20, 0, 3.7]]), { wide: 0.42, h: 0.1 });
    });
    const model = new Model(b, mood); model.group.traverse((o) => { o.castShadow = false; }); stage.scene.add(model.group);
  });
  await page.waitForTimeout(600);
  const views = JSON.parse(process.env.VIEWS);
  for (const [n, [at, to]] of Object.entries(views)) { await page.evaluate(([a, t]) => __lab.look(a, t), [at, to]); await page.waitForTimeout(450); await shot(n); }
};
