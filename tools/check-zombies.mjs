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
        car.pod?.update(1/60,car.speed,car.boostLevel);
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
  assert.ok(crowd >= 3 && crowd <= 60);
  for (const name of ['ranger','peugeot','harley','tuktuk','verona','vw','teemto']) {
    await page.waitForFunction(n => window.__game.vehicle.car === n, name);
    const result = await page.evaluate(() => {
      const g = window.__game, z = g.zombies, car = g.vehicle;
      window.reset();
      const p = car.body.position.clone();
      const depth = car.collider.halfExtents().z;
      if (car.pod) {
        const axis = p.clone().set(0,1.35,1.5);
        if (z.rig.parts.some(part => part.shape.containsPoint(part.position,part.rotation,axis)))
          throw Error('Blocked space between turbines');
        z.blood.land(p);
        window.tick(2);
        if (z.blood.tires.some(t => t.left)) throw Error('Pod left tire marks');
        z.blood.clear();
      }
      const w = z.spawn(p.clone().setX(car.pod ? 0.92 : 0).setZ(depth + 0.4));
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
      const travel = pelvis && pelvis.z - start.z;
      const struck = z.fallen[0]?.doll.struck;
      const wheels = z.rig.parts.filter(p => p.wheel !== undefined && p.body).length;
      z.clear();
      return {hit, paint, spray, joints, separation, rise, travel, struck, wheels, removed:g.world.impulseJoints.len()};
    });
    console.log(name, result);
    assert.ok(result.hit === 1 && result.paint && result.spray && result.joints === 10 && result.removed === 0 && result.separation < 1.4 && result.struck && result.travel > 1);
    assert.equal(result.wheels, ({harley:2,verona:2,tuktuk:3,teemto:0})[name] ?? 4);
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
    let splashes = 0, slides = 0;
    const blood = z.blood;
    // A full-speed primary impact stays smaller than the original 137–173 drops.
    blood.burst(position(0,0),position(0,40).setY(0),1);
    cases.initialSpray = blood.live >= 79 && blood.live <= 100;
    blood.clear();
    const { land, slide } = blood;
    blood.land = (...args) => { splashes++; land.apply(blood,args); };
    blood.slide = (...args) => { slides++; slide.apply(blood,args); };
    z.spawn(position(0.7, half.z+0.2));
    car.chassis.setLinvel({x:0,y:0,z:13},true);
    window.tick(150);
    cases.landed = z.fallen[0]?.doll.landed && splashes > 0;
    cases.slides = slides > 0;
    Object.assign(blood,{ land, slide });
    cases.tracks = z.blood.prints.batch.mesh.count > 0;
    cases.stains = z.blood.pools.batch.mesh.count > 0;
    // Let the body settle beyond the active rig, then drive back into range.
    const doll = z.fallen[0].doll;
    car.chassis.setLinvel({x:0,y:0,z:0},true);
    car.chassis.setTranslation(position(0,-24),true);
    for (let i = 0; i < 12 && !doll.frozen; i++) window.tick(60);
    cases.asleep = doll.frozen && doll.segments.every(s=>s.body.isSleeping());
    const rest = doll.position();
    car.chassis.setTranslation(position(rest.x,rest.z-8),true);
    window.tick();
    cases.awake = !doll.frozen && z.rig.parts.every(p=>p.body);
    cases.dropsGone = !blood.live && !blood.spray.mesh.count;
    const version = blood.pools.batch.mesh.instanceMatrix.version;
    blood.draw(0.1);
    cases.staticMarks = version === blood.pools.batch.mesh.instanceMatrix.version;
    z.fallen[0].doll.age = 20;
    window.tick();
    cases.expired = z.fallen.length === 0 && !g.world.impulseJoints.len();
    z.blood.draw(91);
    cases.dry = z.blood.pools.batch.mesh.count === 0 && z.blood.prints.batch.mesh.count === 0;
    window.reset();
    const distant = z.spawn(position(0,45));
    z.draw(g.camera,1/60);
    cases.batched = !distant.root.parent && z.crowd.batches.every(b=>b.count === 1);
    distant.at.copy(position(0,5));
    z.draw(g.camera,1/60);
    cases.close = distant.root.parent === z.group && z.crowd.batches.every(b=>!b.count);
    window.reset();
    for(let i=0;i<14;i++) z.spawn(position(0,half.z+0.2));
    car.chassis.setLinvel({x:0,y:0,z:28},true);
    window.tick(2);
    cases.limit = z.fallen.length === 12 && g.world.impulseJoints.len() === 120;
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
  if (process.argv.includes('--profile')) {
    const results = await page.evaluate(() => {
      const g = window.__game, z = g.zombies, car = g.vehicle, camera = g.camera, renderer = g.renderer;
      const pos = (x,d) => car.body.position.clone().set(x,g.terrain.height(x,d),d);
      const scenes = [[0,0],[30,0],[30,8],[60,12]];
      const samples = scenes.map(() => []);
      const calls = [];
      const frames = 120;
      // Warm up, then interleave three runs. Exclude GPU waits and initial spawn costs.
      for (let pass=0; pass<4; pass++) {
        for (const [index,[walkers,bodies]] of scenes.entries()) {
          window.reset();
          const h = car.body.position.y;
          camera.position.set(0,h+3,-8);
          camera.lookAt(0,h+1,3);
          camera.fov = 60;
          camera.updateProjectionMatrix();
          for (let i=0;i<bodies;i++) z.spawn(pos((i%4-1.5)*0.49,2.77+Math.floor(i/4)*0.5));
          if (bodies) car.chassis.setLinvel({x:0,y:0,z:30},true);
          window.tick(4);
          car.chassis.setLinvel({x:0,y:0,z:0},true);
          for (let i=0;i<walkers;i++) z.spawn(pos((Math.floor(i/6)-2)*3,22+i%6*12));
          const start = performance.now();
          for (let i=0;i<frames;i++) {
            car.update(g.input,1/60);
            if (walkers) z.before(car);
            g.world.step(g.ears.events);
            car.capture();
            car.sync(1);
            if (walkers) {
              z.step(car,g.dirt,1/60);
              z.draw(camera,1/60);
            }
          }
          if (pass) samples[index].push((performance.now()-start)/frames);
          if (z.walkers.length!==walkers || z.fallen.length!==bodies) throw Error('Profile population changed');
          if (pass===3) {
            const render = active => {
              z.group.visible = active;
              renderer.info.reset();
              renderer.render(g.scene,camera);
              return renderer.info.render.calls;
            };
            const base = render(false);
            calls[index] = render(true)-base;
          }
        }
      }
      const median = samples.map(s => s.sort((a,b)=>a-b)[1]);
      return scenes.map(([walkers,bodies],i)=>({ walkers,bodies,
        extraCpuMs: +(median[i]-median[0]).toFixed(3), extraDrawCalls: calls[i] }));
    });
    console.table(results);
  }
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
