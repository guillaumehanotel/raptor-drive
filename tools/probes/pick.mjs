// node tools/probes/pick.mjs "x,z,heading" [hour]: takes the ground view of a place and says which objects of the scene are drawn where the picture is white.
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { launchOnCard } from '../gpu.mjs';
const [x, z, heading] = (process.argv[2] ?? '13461,8359,135').split(',').map(Number), hour = Number(process.argv[3] ?? 16.5);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&hour=${hour}&event=none&look=contrast`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
await page.evaluate(async ({ x, z, heading, hour }) => {
  const g = window.__game, { terrain, vehicle } = g;
  g.events.clear();
  const move = () => {
    const a = heading * Math.PI / 180;
    vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true);
    vehicle.chassis.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, true);
    vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
    vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
  };
  move();
  const ready = terrain.ready(1200), hold = setInterval(move, 50);
  await ready;
  clearInterval(hold);
  move();
  vehicle.reset();
  g.daylight.hour = hour;
  const poll = (g.controls.__poll ??= g.controls.poll.bind(g.controls));
  g.controls.poll = () => { poll(); g.input.throttle = 0; g.input.handbrake = true; };
}, { x, z, heading, hour });
await page.waitForTimeout(Number(process.env.WAIT ?? 5) * 1000);
await page.evaluate(({ ahead, up, down }) => {
  const g = window.__game, { camera, renderer, scene, terrain, vehicle } = g, p = vehicle.body.position, heading = vehicle.drawnHeading;
  g.renderer.setAnimationLoop(null);
  const x = p.x + Math.sin(heading) * ahead, z = p.z + Math.cos(heading) * ahead;
  camera.fov = 60;
  camera.updateProjectionMatrix();
  camera.position.set(x, terrain.height(x, z) + up, z);
  camera.lookAt(x + Math.sin(heading) * 100, camera.position.y - down, z + Math.cos(heading) * 100);
  camera.updateMatrixWorld();
  g.props.aim(camera);
  terrain.aim(camera);
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
}, { ahead: 14, up: 1.7, down: 0 });
const png = await page.screenshot({ type: 'png', style: 'body > :not(#scene), body > :not(#scene) * { visibility: hidden !important }' });
await writeFile(process.env.OUT ?? 'bench-results/refonte/work/pick.png', png);
const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const blobs = [];
for (let py = Math.round(info.height * 0.42); py < info.height; py += 2) for (let px = 0; px < info.width; px += 2) {
  const k = (py * info.width + px) * 3;
  if (data[k] < 228 || data[k + 1] < 228 || data[k + 2] < 228) continue;
  const near = blobs.find((b) => Math.abs(b.x / b.n - px) < 60 && Math.abs(b.y / b.n - py) < 60);
  if (near) { near.x += px; near.y += py; near.n++; } else blobs.push({ x: px, y: py, n: 1 });
}
const spots = blobs.filter((b) => b.n > 12).map((b) => ({ x: Math.round(b.x / b.n), y: Math.round(b.y / b.n), n: b.n }));
console.log('white spots', JSON.stringify(spots));
const found = await page.evaluate((spots) => {
  const g = window.__game, { camera, scene } = g, P = camera.projectionMatrix.elements, V = camera.matrixWorldInverse.elements, out = [];
  const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3], m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3]];
  const seen = (x, y, z) => { const c = mul(P, mul(V, [x, y, z, 1])); return c[3] <= 0 ? null : { x: (c[0] / c[3] + 1) * 960, y: (1 - c[1] / c[3]) * 540, far: c[3] }; };
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isSprite) return;
    if (!shown(o)) return;
    const w = o.matrixWorld.elements, label = () => ({ name: o.name, type: o.type, material: Array.isArray(o.material) ? o.material.map((m) => m.name || m.type).join('+') : o.material?.name || o.material?.type, vertices: o.geometry?.getAttribute?.('position')?.count, parent: o.parent?.name || o.parent?.type });
    if (o.isInstancedMesh) {
      const a = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const p = mul(w, [a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14], 1]), s = seen(p[0], p[1], p[2]);
        if (!s) continue;
        for (const spot of spots) if (Math.abs(s.x - spot.x) < 45 && Math.abs(s.y - spot.y) < 70) out.push({ spot: `${spot.x},${spot.y}`, ...label(), instance: i, of: o.count, far: Math.round(s.far), tall: +Math.hypot(a[i * 16 + 4], a[i * 16 + 5], a[i * 16 + 6]).toFixed(2), at: [Math.round(p[0]), +p[1].toFixed(1), Math.round(p[2])], color: o.instanceColor ? Array.from(o.instanceColor.array.slice(i * 3, i * 3 + 3)).map((v) => +v.toFixed(2)) : null });
      }
    } else {
      const s = seen(w[12], w[13], w[14]);
      if (s) for (const spot of spots) if (Math.abs(s.x - spot.x) < 45 && Math.abs(s.y - spot.y) < 70) out.push({ spot: `${spot.x},${spot.y}`, ...label(), far: Math.round(s.far), at: [Math.round(w[12]), +w[13].toFixed(1), Math.round(w[14])] });
    }
  });
  return out;
}, spots);
for (const f of found) console.log(JSON.stringify(f));
await browser.close();
