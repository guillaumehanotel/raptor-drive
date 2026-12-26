#!/usr/bin/env node
/**
 * What the physics does of every genome of the bank when something hits it: the trials of the laboratory, on all of them.
 *
 *   node tools/chiendent/trials.mjs [address]      without an address, the build of `dist` is previewed
 *   --report <file>   another report than tools/chiendent/bank.report.json to complete
 *   --bank <file>     another bank than src/chiendent/bank.json
 *
 * Every genome is hit head-on at 80 km/h, on its flank at 150 and from behind at 300 by a box the size of the pick-up, then
 * dropped from 2.2 m, on flat ground, with the articulated body the game gives it (rigid bodies and joints, Rapier). Unlike
 * what `bank.mjs` measures of its gait, this is simulated: the page of the laboratory runs it, without drawing anything.
 * A trial passes when the body breaks into the pieces of its design held by one joint less, lands, never goes through the
 * ground, stays within what such a blow can throw, and comes to rest. The measures go in the report, under `simulated`.
 * Exit code 1 when a genome fails a trial.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { BANK, REPORT } from './bank.mjs';

const args = process.argv.slice(2), valued = ['--report', '--bank'];
const option = (flag, otherwise) => (args.includes(flag) ? resolve(args[args.indexOf(flag) + 1]) : otherwise);
const path = option('--report', REPORT), source = option('--bank', BANK);
const [given] = args.filter((arg, i) => !arg.startsWith('--') && !valued.includes(args[i - 1]));
if (!existsSync(path)) { console.error(`${path} absent : node tools/chiendent/bank.mjs`); process.exit(1); }
const bank = JSON.parse(readFileSync(source, 'utf8')).genomes, told = JSON.parse(readFileSync(path, 'utf8'));
for (const [plan, list] of Object.entries(bank)) {
  const seeds = (told.families?.[plan]?.genomes ?? []).map((one) => one.seed);
  if (seeds.length !== list.length || seeds.some((seed, i) => seed !== list[i].seed)) { console.error(`Le rapport ne décrit pas cette banque (${plan}) : node tools/chiendent/bank.mjs`); process.exit(1); }
}

/** s of trial after which a body that still moves is said never to rest, and what a trial may show at most. */
const PATIENCE = 40;
const TRIALS = [
  { name: 'face à 80 km/h', kmh: 80, side: 'front', far: [2, 400], high: 40 },
  { name: 'flanc à 150 km/h', kmh: 150, side: 'flank', far: [2, 800], high: 40 },
  { name: 'dos à 300 km/h', kmh: 300, side: 'back', far: [2, 1500], high: 40 },
  { name: 'chute de 2,2 m', far: [0, 6], high: 4 },
];

const server = given ? null : await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const address = given ?? server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const failures = [];
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on('pageerror', (error) => failures.push(`erreur de page : ${error.message}`));
  await page.goto(`${address}creature-lab.html`);
  await page.waitForFunction(() => window.desk && window.lab.shown.length > 0, null, { timeout: 180000 });
  for (const [plan, genomes] of Object.entries(bank)) {
    const started = Date.now();
    const results = await page.evaluate(({ genomes, trials, patience }) => {
      const { desk } = window, { trial } = desk, out = [];
      for (const genome of genomes) {
        desk.put(genome);
        const result = {}, pieces = desk.subject().blueprint.design.parts.length;
        for (const { name, kmh, side } of trials) {
          desk.stand();
          const one = desk.subject();
          one.busy = true;
          if (kmh) trial.crash(one, kmh, side); else trial.fall(one);
          for (let k = 0; k < patience * 60 && !(trial.outcome && trial.outcome.rest !== null); k++) desk.advance(1 / 60);
          const o = trial.outcome, y = trial.at?.y ?? null;
          result[name] = { pieces: o.pieces, joints: o.joints, shed: o.shed, far: +o.far.toFixed(2), high: +o.high.toFixed(2), rest: o.rest === null ? null : +o.rest.toFixed(2), y: y === null ? null : +y.toFixed(3) };
        }
        desk.stand();
        trial.clean();
        out.push({ result, pieces });
      }
      return out;
    }, { genomes, trials: TRIALS, patience: PATIENCE });
    const family = told.families[plan];
    let slowest = 0, furthest = 0;
    results.forEach(({ result, pieces }, i) => {
      family.genomes[i].simulated = result;
      for (const { name, far, high } of TRIALS) {
        const hit = result[name], where = `${plan} n° ${i + 1} (graine ${genomes[i].seed}), ${name}`;
        const wrong = [];
        if (hit.pieces !== pieces) wrong.push(`${hit.pieces} pièces, ${pieces} dans son plan`);
        if (hit.joints !== hit.pieces - 1) wrong.push(`${hit.joints} articulations pour ${hit.pieces} pièces`);
        if (hit.rest === null) wrong.push(`ne s’immobilise pas en ${PATIENCE} s`);
        if (!(hit.y > -0.2)) wrong.push(`finit à ${hit.y} m : sous le sol`);
        if (!(hit.far >= far[0] && hit.far <= far[1])) wrong.push(`projeté à ${hit.far} m (attendu entre ${far[0]} et ${far[1]})`);
        if (!(hit.high <= high)) wrong.push(`monte à ${hit.high} m`);
        if (wrong.length) failures.push(`${where} : ${wrong.join(', ')}`);
        slowest = Math.max(slowest, hit.rest ?? PATIENCE);
        if (name.startsWith('dos')) furthest = Math.max(furthest, hit.far);
      }
    });
    console.log(`${plan} : ${results.length} génomes × ${TRIALS.length} essais en ${((Date.now() - started) / 1000).toFixed(0)} s · immobile au plus tard après ${slowest.toFixed(1)} s · projeté jusqu’à ${furthest.toFixed(0)} m à 300 km/h`);
  }
} finally {
  await browser.close();
  await server?.close();
}

// Written as bank.mjs writes it: one genome per line.
const lines = ['{', ...Object.entries(told).filter(([name]) => name !== 'families').map(([name, value]) => `  ${JSON.stringify(name)}: ${JSON.stringify(value)},`), '  "families": {'];
const plans = Object.keys(told.families);
plans.forEach((plan, p) => {
  const { genomes, ...facts } = told.families[plan];
  lines.push(`    ${JSON.stringify(plan)}: {`, ...Object.entries(facts).map(([name, value]) => `      ${JSON.stringify(name)}: ${JSON.stringify(value)},`), '      "genomes": [');
  genomes.forEach((one, i) => lines.push(`        ${JSON.stringify(one)}${i < genomes.length - 1 ? ',' : ''}`));
  lines.push('      ]', `    }${p < plans.length - 1 ? ',' : ''}`);
});
lines.push('  }', '}', '');
writeFileSync(path, lines.join('\n'));
if (failures.length) {
  console.error(`\n${failures.length} échec${failures.length > 1 ? 's' : ''} :\n${failures.slice(0, 40).map((line) => `  ${line}`).join('\n')}`);
  process.exit(1);
}
console.log(`\nChaque génome de la banque tient ses ${TRIALS.length} essais. ${path} complété.`);
