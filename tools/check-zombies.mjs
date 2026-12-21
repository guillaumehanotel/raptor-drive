// Start Vite first. Use the actual game world with a manual clock for deterministic impacts.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 820, height: 510 } });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', e => { console.error(e); errors.push(e.message); });
  page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text().slice(0,600)); } });
  await page.goto((process.argv.find(arg => arg.startsWith('http')) ?? 'http://localhost:5173/') + '?seed=123&hour=12&render=no-shadows,no-aa');
  await page.waitForFunction(() => window.__game?.zombies.model);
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
  const crowd = await page.evaluate(() => {
    const z = window.__game.zombies;
    window.tick(480);
    return z.walkers.length;
  });
  console.log('Population', crowd);
  assert.ok(crowd >= 3 && crowd <= 30);
  for (const name of ['ranger','peugeot','harley','tuktuk','verona','vw']) {
    await page.waitForFunction(n => window.__game.vehicle.car === n, name);
    const result = await page.evaluate(() => {
      const g = window.__game, z = g.zombies, car = g.vehicle;
      window.reset();
      const p = car.body.position.clone();
      const depth = car.collider.halfExtents().z;
      const w = z.spawn(p.clone().setZ(depth + 0.4));
      car.chassis.setLinvel({x:0,y:0,z:38},true);
      window.tick(2);
      const hit = z.fallen.length;
      const paint = g.dirt.count.value;
      const spray = z.blood.spray.mesh.count;
      const joints = g.world.impulseJoints.len();
      const start = z.fallen[0]?.doll.position();
      window.tick(12);
      const head = w.root.getObjectByName('mixamorigHead_06');
      const headAt = head.getWorldPosition(p.clone());
      const pelvis = z.fallen[0]?.doll.position();
      const separation = pelvis && headAt.distanceTo(pelvis);
      const rise = pelvis && pelvis.y - start.y;
      z.clear();
      return {hit, paint, spray, joints, separation, rise, removed:g.world.impulseJoints.len()};
    });
    console.log(name, result);
    assert.ok(result.hit === 1 && result.paint && result.spray && result.joints === 9 && result.removed === 0 && result.separation < 1.4 && result.rise > 0);
    await page.evaluate(() => {
      const g = window.__game;
      g.menu.started = false;
      document.querySelector('#switch-car').click();
    });
  }
  await page.waitForFunction(() => window.__game.vehicle.car === 'ranger');
  const checks = await page.evaluate(async () => {
    const g = window.__game, car = g.vehicle, z = g.zombies;
    const cases = {};
    const position = (x,z) => car.body.position.clone().set(x, g.terrain.height(x,z), z);
    const half = car.collider.halfExtents();
    function strike(x, zPos, vx, vz, high = false) {
      window.reset();
      if (high) car.chassis.setTranslation(position(0,0).add({x:0,y:4,z:0}),true);
      z.spawn(position(x,zPos));
      car.chassis.setLinvel({x:vx,y:0,z:vz},true);
      window.tick(2);
      return z.fallen.length;
    }
    // Place a viaduct above the starting road and check both layers at the same XZ.
    window.reset();
    const atlas = g.terrain.generator.atlas;
    const nearby = atlas.nearby;
    const road = g.terrain.height(0,0);
    atlas.nearby = () => ({kind:'bridge', x:0, z:0, y:road+6});
    const above = z.spawn(position(0,0).setY(road+6.04));
    window.tick(2);
    cases.bridge = above.at.y > road+5.9 && !z.fallen.length;
    z.blood.land(above.at);
    z.blood.land(position(0,0));
    const wet = z.blood.pools.marks.filter(m => m.age < 1);
    cases.layers = wet.some(m => m.at.y > road+6) && wet.some(m => m.at.y < road+0.1);
    atlas.nearby = nearby;
    cases.side = strike(half.x + 0.1, 0, 17, 0) === 1;
    cases.reverse = strike(0, -half.z - 0.1, 0, -12) === 1;
    cases.airborne = strike(0,half.z,0,45,true) === 0;
    cases.bump = strike(0,half.z,0,1) === 0 && z.walkers[0].cooldown > 0;
    cases.boost = strike(0,half.z+0.45,0,75) === 1;
    window.reset();
    z.spawn(position(0.7, half.z+0.2));
    car.chassis.setLinvel({x:0,y:0,z:13},true);
    window.tick(150);
    cases.landed = z.fallen[0]?.doll.landed;
    cases.tracks = z.blood.prints.batch.mesh.count > 0;
    cases.stains = z.blood.pools.batch.mesh.count > 0;
    z.fallen[0].doll.age = 20;
    window.tick();
    cases.expired = z.fallen.length === 0 && !g.world.impulseJoints.len();
    z.blood.draw(91);
    cases.dry = z.blood.pools.batch.mesh.count === 0 && z.blood.prints.batch.mesh.count === 0;
    window.reset();
    for(let i=0;i<10;i++) z.spawn(position(0,half.z+0.2));
    car.chassis.setLinvel({x:0,y:0,z:28},true);
    window.tick(2);
    cases.limit = z.fallen.length === 8 && g.world.impulseJoints.len() === 72;
    document.querySelector('input[name="zombies"][value="off"]').click();
    cases.off = !z.enabled && !g.dirt.count.value && !z.group.visible && !z.fallen.length && !g.world.impulseJoints.len() &&
      !z.blood.spray.mesh.count && !z.blood.pools.batch.mesh.count && localStorage.getItem('raptor-drive:zombies') === 'off';
    document.querySelector('input[name="zombies"][value="on"]').click();
    window.tick();
    cases.back = z.enabled && z.walkers.length >= 3;
    return cases;
  });
  console.log(checks);
  assert.ok(Object.values(checks).every(Boolean));
  if (process.argv.includes('--perf')) {
    const result = await page.evaluate(() => {
      const g=window.__game, z=g.zombies, r=g.renderer, camera=g.camera;
      window.reset();
      const h=g.vehicle.body.position.y;
      camera.position.set(0,h+3,-8);
      camera.lookAt(0,h+1,3);
      camera.fov=60; camera.updateProjectionMatrix();
      g.glare.hidden=true;
      const gl=r.getContext();
      const pixel=new Uint8Array(4);
      const pos=(x,dist)=>g.vehicle.body.position.clone().set(x,g.terrain.height(x,dist),dist);
      for(let i=0;i<4;i++) z.spawn(pos((i-1.5)*0.55,2.4));
      g.vehicle.chassis.setLinvel({x:0,y:0,z:30},true);
      window.tick(4);
      for(let i=0;i<30;i++) z.spawn(pos((Math.floor(i/6)-2)*3,22+(i%6)*12));
      function measure(active) {
        z.group.visible=active;
        const start=performance.now();
        if(active) window.tick();
        r.render(g.scene,camera);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return performance.now()-start;
      }
      measure(false);measure(true);
      const pairs=[];
      for(let i=0;i<12;i++)pairs.push(i%2?[measure(true),measure(false)].reverse():[measure(false),measure(true)]);
      return {actors:z.walkers.length, bodies:z.fallen.length, pairs};
    });
    const sum=i=>result.pairs.reduce((s,p)=>s+p[i],0);
    console.log(result, 'FPS loss', 100*(1-sum(0)/sum(1)));
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
