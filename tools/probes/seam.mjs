// Is the open ground kept around the great shapes the same on both sides of a district border?
import { launchOnCard } from '../gpu.mjs';
const C = Number(process.argv[2] ?? 360);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async (C) => {
  const world = window.__game.terrain.generator, noise = await import('/src/noise.ts'), ss = noise.smoothstep, S = 3072, worst = [];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clear = (i, j, x, z, far) => { let keep = 1; for (const f of world.featuresOf(i, j)) { const beyond = Math.hypot(x - f.x, z - f.z) - f.radius; if (beyond < far) keep *= lerp(ss(60, 160, beyond), ss(far * 0.38, far, beyond), world.court(f, x, z)); } return keep; };
  let n = 0;
  const res = {};
  for (const far of [C, 700]) {
    let bad = 0, most = 0;
    for (const [cx, cz] of [[9000, -6000], [14000, 9500], [7000, 20500], [1300, -13740], [-9000, 2000], [-4000, -9000]]) {
      const i0 = Math.round(cx / S), j0 = Math.round((cz + 512) / S);
      for (let a = -3; a <= 3; a++) for (let b = -3; b < 3; b++) for (let t = 0; t < S; t += 24) {
        const x1 = (i0 + a) * S, z1 = (j0 + b) * S - 512 + t, d1 = Math.abs(clear(i0 + a - 1, j0 + b, x1, z1, far) - clear(i0 + a, j0 + b, x1, z1, far));
        const x2 = (i0 + b) * S + t, z2 = (j0 + a) * S - 512, d2 = Math.abs(clear(i0 + b, j0 + a - 1, x2, z2, far) - clear(i0 + b, j0 + a, x2, z2, far));
        n += 2;
        for (const [d, x, z] of [[d1, x1, z1], [d2, x2, z2]]) if (d > 0.02) { bad++; most = Math.max(most, d); if (far === C && Math.hypot(x, z) > 2500 && worst.length < 8) worst.push([Math.round(x), Math.round(z), +d.toFixed(2)]); }
      }
    }
    res[far] = { bad, most: +most.toFixed(2) };
  }
  return { n: n / 4, res, worst };
}, C);
console.log(JSON.stringify(out));
await browser.close();
