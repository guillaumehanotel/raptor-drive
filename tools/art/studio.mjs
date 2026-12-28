// The studio of architecture, one picture per wish:  SHOTS='[{"type":"house"},{"type":"house","compare":"state","hour":19}]' node tools/lab-shots.mjs <folder> tools/art/studio.mjs
// Each wish: any field of Design (src/typologies/design.ts), compare, count, joined, hour, away (m), sheet (true: the comparison sheet).
import { writeFile } from 'node:fs/promises';

export default async function ({ open, shot, page, out }) {
  const shots = JSON.parse(process.env.SHOTS ?? '[{}]');
  await open('architecture-lab&bare&hour=16&count=1', 300);
  for (const [k, { hour = 16, away = 0, sheet = false, name = String(k), ...wish }] of shots.entries()) {
    const t = Date.now();
    await page.evaluate(async ([wish, hour, away]) => { const lab = window.__lab; lab.stage.daylight.hour = hour; await lab.set({ count: 3, joined: false, ...wish }); lab.stage.setMode('orbit'); lab.frame(away); }, [wish, hour, away]);
    await page.waitForTimeout(700);
    console.log(name, Date.now() - t, 'ms', await page.evaluate(() => window.__lab.stands.map((s) => `${s.label}: ${Math.round(s.model.triangles / 1000)}k`).join(' | ')));
    if (sheet) await writeFile(`${out}/${name}.png`, Buffer.from((await page.evaluate(async () => (await window.__lab.sheet()).toDataURL('image/png'))).split(',')[1], 'base64'));
    else await shot(name);
  }
}
