// What the revolver looks like: the seventeen pictures asked by docs/plan-pete-revolver.md, taken in the game around Pete, and the hand on the hammer measured on the bench.
// Start Vite first. OUT=folder node tools/check-revolver-animation.mjs [bench|still|moving|night] — the parts can run side by side. Look at the sheets: a machine only checks the numbers.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { launchOnCard } from './gpu.mjs';
import { range } from './range.mjs';

const { OUT = 'bench-results/revolver' } = process.env, asked = process.argv.slice(2).filter((arg) => !arg.startsWith('http')), wants = (part) => !asked.length || asked.includes(part);
const address = process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/';
await mkdir(OUT, { recursive: true });
const browser = await launchOnCard();
try {
  if (wants('bench')) {
    const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
    await page.goto(`${address}tools/lab/revolver.html`);
    await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
    for (const rate of [20, 30, 60, 120, 240]) {
      const { shots, close, touch, short } = await page.evaluate((fps) => {
        const { lab } = window, near = [];
        lab.aiming.yaw = 0; lab.aiming.pitch = 0; lab.motion.speed = 0;
        lab.hold([0.1, 1.1]);
        let short = 0, touch = [], least = 1;
        for (let i = 0, last = 0; i < 1.2 * fps; i++) {
          lab.draw(1 / fps);
          const n = lab.shots.length;
          least = Math.min(least, lab.pose.gap);
          if (n > last) { if (lab.shots[n - 1].fanned) { near.push(lab.pose.gap); touch.push(least); } least = 1; }
          short = Math.max(short, lab.pose.short);
          last = n;
        }
        return { shots: lab.shots.length, close: near, touch, short };
      }, rate);
      console.log(`${String(rate).padStart(4)} images/s: ${shots} shots, palm to hammer on the image of the shot ${close.map((g) => (100 * g).toFixed(1)).join(' ')} cm, at the closest just before it ${touch.map((g) => (100 * g).toFixed(1)).join(' ')} cm, an arm short of ${(100 * short).toFixed(1)} cm at most`);
      assert.equal(shots, 6);
      assert.ok(Math.max(...close) < 0.08, 'the hand is on the gun when it fires');
      if (rate >= 120) assert.ok(Math.max(...touch) < 0.03, 'the palm touches the hammer');
    }
    await page.close();
  }
  if (['still', 'moving', 'night'].some(wants)) {
    const { page, errors } = await range(browser, { viewport: { width: 960, height: 640 }, hour: wants('night') && !wants('still') && !wants('moving') ? 23 : 12 });
    await page.evaluate(() => {
      const { hero, camera } = __game, walk = hero.camera, own = walk.update;
      for (const element of document.querySelectorAll('body > :not(main, script, canvas)')) element.style.visibility = 'hidden';
      document.querySelectorAll('canvas').forEach((c) => (c.style.visibility = 'visible'));
      /** Around him: rad from his front, m, m. null: as the player sees him. */
      window.around = (angle, far = 2.6, up = 0.95, at = 0.8) => {
        walk.update = angle === null ? own : (who) => {
          const a = hero.heading + angle;
          camera.position.set(who.at.x + far * Math.sin(a), who.at.y + up, who.at.z + far * Math.cos(a));
          camera.lookAt(who.at.x, who.at.y + at, who.at.z);
          camera.near = 0.05; camera.fov = 45; camera.updateProjectionMatrix();
        };
      };
      window.redraw = () => tick(1, 6000); // hardly any time
      window.at = (state, age) => { for (let i = 0; i < 1200; i++) { const g = gun(); if (g.state === state && g.age >= age - 1e-4) return; tick(1, 120); } throw new Error(`never ${state} ${age}: ${JSON.stringify(gun())}`); };
    });
    const FRONT = 0.55, LEFT = 1.45, RIGHT = -1.35, BACK = 2.6;
    const sheet = async (name, cells, columns) => {
      const pictures = [];
      for (const [setup, angle, far, up] of cells) {
        await page.evaluate(([code, a, f, u]) => { around(a, f, u); (0, eval)(code); redraw(); }, [setup, angle, far, up]);
        pictures.push(await page.screenshot({ clip: { x: 160, y: 0, width: 640, height: 640 } }));
      }
      const size = 420, lines = Math.ceil(cells.length / columns);
      const layers = await Promise.all(pictures.map(async (input, i) => ({ input: await sharp(input).resize(size, size).toBuffer(), left: size * (i % columns), top: size * Math.floor(i / columns) })));
      await sharp({ create: { width: size * columns, height: size * lines, channels: 3, background: '#000' } }).composite(layers).png().toFile(`${OUT}/${name}.png`);
      console.log('sheet ', `${OUT}/${name}.png`);
    };
    const fresh = 'clean(); tick(30);', foes = 'for (let i = 0; i < 6; i++) foe((i - 2.5) * 2, 9);';
    if (wants('still')) {
      await sheet('1-holster-and-draw', [
        [fresh, FRONT], ['', RIGHT], ['', BACK], ['', LEFT], // in the holster
        [`${fresh} ${foes} tap = () => { press(); tick(1); release(); }; tap(); at('drawing', 0.03)`, RIGHT], ['at("drawing", 0.06)', RIGHT], ['at("drawing", 0.1)', RIGHT], ['at("firing", 0)', RIGHT], // the hand takes it, and it comes out
        ['at("firing", 0.05)', FRONT], ['at("ready", 0.2)', FRONT], ['', RIGHT], ['', LEFT], // the kick, then the pose
      ], 4);
      const cycle = [-0.055, -0.04, -0.025, -0.012, 0, 0.012, 0.03, 0.055, 0.08, 0.105];
      const steps = (angle, far, up) => cycle.map((t, i) => [`${i ? '' : `${fresh} ${foes} press(); until = 0; while (gun().shots < 3) tick(1, 120); while (!(gun().next < ${-cycle[0] + 0.001})) tick(1, 240);`} ${i ? `tick(${Math.round((t - cycle[i - 1]) * 480)}, 480);` : ''}`, angle, far, up]);
      await sheet('2-fanning-front', steps(FRONT, 2, 1), 5); // the left hand leaves, touches, fire, kick, and it comes back
      await sheet('3-fanning-left', steps(LEFT, 2, 0.95), 5);
      await sheet('4-fanning-right', steps(RIGHT, 2, 0.95), 5);
      await sheet('5-fanning-back', steps(BACK, 2.4, 1.2), 5);
      await sheet('6-from-one-to-the-next', Array.from({ length: 8 }, (_, i) => [i ? 'tick(4)' : `${fresh} for (const x of [-7, 7, -6, 6]) foe(x, 6); press(); shotsNow = 0; while (gun().shots < 1) tick(1);`, FRONT, 3.4, 1.3]), 4);
      await sheet('7-reload', [0.05, 0.15, 0.24, 0.34, 0.47, 0.62, 0.72, 0.85, 0.95, 1.02, 1.1, 1.2].map((t, i) => [`${i ? '' : `${fresh} press(); while (gun().shots < 6) tick(1); release();`} at("reloading", ${t})`, FRONT, 2.1, 1]), 6);
      for (const [name, times] of Object.entries({ classic: [0.1, 0.22, 0.34, 0.46, 0.6, 0.72, 0.8, 0.9], double: [0.1, 0.3, 0.5, 0.7, 0.9, 1.05, 1.15, 1.3], quick: [0.03, 0.08, 0.13, 0.18, 0.24, 0.29, 0.34, 0.4], blow: [0.2, 0.45, 0.62, 0.75, 1, 1.25, 1.5, 1.7], admire: [0.2, 0.5, 0.8, 1, 1.2, 1.35, 1.5, 1.65], clumsy: [0.2, 0.4, 0.56, 0.7, 0.8, 1.1, 1.4, 1.6] }))
        await sheet(`8-away-${name}`, times.map((t, i) => [`${i ? '' : `${fresh} __game.hero.combat.gun.choose = () => '${name}'; tap(); while (gun().state !== 'holstering') tick(2);`} at("holstering", ${t})`, name === 'blow' ? FRONT : RIGHT, 2.1, 1]), 8);
    }
    if (wants('moving')) {
      const keys = (code) => `for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space']) key(k, false); ${fresh} ${code}`;
      const row = (code, angle, n = 6, every = 5) => Array.from({ length: n }, (_, i) => [i ? `tick(${every})` : keys(code), angle, 3, 1.2]);
      await sheet('9-running', [...row(`${foes} key("KeyW", true); tick(40); press(); tick(12);`, FRONT), ...row('for (let i = 0; i < 6; i++) foe(7, 3 + 3 * i); key("KeyW", true); tick(40); press(); tick(12);', RIGHT), ...row(`${foes} key("KeyD", true); tick(30); press(); tick(14);`, FRONT), ...row(`${foes} key("KeyS", true); press(); tick(20);`, RIGHT)], 6);
      await sheet('10-jumping', [...row(`${foes} tick(20); press(); tick(4); key("Space", true); tick(4);`, FRONT, 6, 6), ...row(`${foes} key("KeyW", true); tick(30); key("Space", true); tick(3); press(); tick(6);`, RIGHT, 6, 6)], 6);
      await sheet('11-other-poses', [[keys('key("KeyW", true); key("ShiftLeft", true); tick(60);'), RIGHT], ['tick(6)', BACK], [keys('key("Space", true); tick(16);'), RIGHT], [keys('key("ControlLeft", true); key("ControlLeft", false); tick(50);'), RIGHT], [keys('__game.hero.character.place(__game.hero.position.clone().add({ x: 0, y: 25, z: 0 })); tick(20); key("Space", true); tick(50);'), RIGHT, 4], ['', BACK, 4]], 6);
    }
    if (wants('night')) await sheet('12-night', [
      [`${fresh} ${foes} press(); while (gun().shots < 1) tick(1);`, FRONT, 2.6, 1], ['tick(1)', FRONT, 2.6, 1], ['tick(4)', FRONT, 2.6, 1], ['while (gun().shots < 4) tick(1)', RIGHT, 2.6, 1], ['while (gun().shots < 6) tick(1)', LEFT, 2.6, 1], [`${fresh} ${foes} press(); while (gun().shots < 2) tick(1);`, null], ['while (gun().shots < 6) tick(1)', null], ['tick(24)', null],
    ], 4);
    assert.deepEqual(errors, []);
  }
} finally { await browser.close(); }
