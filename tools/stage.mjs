/**
 * The actual game world with a manual clock, for tools/check-*.mjs. In the page, `tick(n)` plays n steps
 * and `reset()` empties the desert and brings the vehicle back to the start.
 */
export async function stage(browser, { viewport = { width: 820, height: 510 }, render = '&render=no-shadows,no-aa', before = async () => {}, hostiles = 'chiendent' } = {}) {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport });
  page.setDefaultTimeout(90000);
  await before(page);
  const errors = [];
  page.on('pageerror', e => { console.error(e); errors.push(e.message); });
  page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text().slice(0,600)); } });
  await page.goto((process.argv.find(arg => arg.startsWith('http')) ?? 'http://localhost:5173/') + `?seed=123&hour=12&hostiles=${hostiles}${render}`); // 'classic': the zombies and the Uruk-hai, as before the Chiendent
  await page.waitForFunction(() => window.__game?.zombies.loaded);
  await page.evaluate(() => {
    const g = window.__game;
    g.renderer.setAnimationLoop(null);
    g.camera.position.set(0,5,-8);
    g.camera.lookAt(0,3,4);
    g.camera.updateMatrixWorld();
    g.menu.play();
    g.menu.update(0,0,12,1);
    const z = g.zombies;
    window.tick = (n = 1) => {
      for (let i=0; i<n; i++) {
        const car = g.vehicle;
        car.update(g.input,1/60);
        z.before(car);
        g.world.step(g.ears.events);
        car.capture();
        car.sync(1);
        z.step(car,g.dirt,1/60);
        if (i%3 === 0 || i === n-1) z.draw(g.camera,1/60);
      }
    };
    /** Hazmat, dual swords, helmet and shield: they load in any order. */
    window.breeds = () => [...z.models.keys()].sort((a, b) => a.file.localeCompare(b.file));
    window.reset = () => {
      z.clear();
      z.spawnIn = 100;
      const car = g.vehicle;
      car.chassis.setTranslation({x:0,y:g.terrain.height(0,0),z:0},true);
      car.chassis.setRotation({x:0,y:0,z:0,w:1},true);
      car.chassis.setAngvel({x:0,y:0,z:0},true);
      car.chassis.setLinvel({x:0,y:0,z:0},true);
      window.tick(5);
    };
  });
  return { page, errors };
}
