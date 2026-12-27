// node tools/probes/eval.mjs "<js expression using world>": asks the world of the branch something (world 177, generation 5).
import { launchOnCard } from '../gpu.mjs';
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=${process.env.SEED ?? 177}&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
console.log(JSON.stringify(await page.evaluate((code) => { const world = window.__game.terrain.generator; return new Function('world', `return (${code});`)(world); }, process.argv[2])));
await browser.close();
