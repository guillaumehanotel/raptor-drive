// The engine synthesizer, from native/engine (C++) to src/audio/engine.wasm, which is kept in git: publishing the game needs no compiler.
//   node tools/build-engine.mjs               needs Docker
//   node tools/build-engine.mjs --reference   the same, then checks core.hpp against the original FIRING ORDER (needs g++ too)
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { isMainThread, workerData } from 'node:worker_threads';
import { answer, bundle, share } from './worklet.mjs';

const COMPILER = 'emscripten/emsdk:7.0.5', SOURCES = 'native/engine', TARGET = 'src/audio/engine.wasm';
const ORIGINAL = { commit: '98f1c42e09', sha256: 'b690af516c67dd290454c26cc700d97ed91b4aed4e8be266023eea20232110a3' }, CACHE = 'bench-results/firing-order';
const TRIAL = 'node_modules/.cache/raptor-tools/tuning.wasm', CELLS = 1 << 15; // Tank::SIZE
const SEEDS = 4; // the pops of an exhaust come at random: each drive is played a few times

/** The engines of motors.hpp. */
const NAMES = [.../NAMES\[\] = \{([^}]*)\}/.exec(readFileSync(`${SOURCES}/motors.hpp`, 'utf8'))[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
const modules = isMainThread ? { motors: await bundle('src/audio/motors.ts'), scenarios: await bundle('src/audio/scenarios.ts') } : workerData, { MOTORS } = await import(modules.motors);

if (!isMainThread) answer(likeTheOriginal);
else {
  await compile();
  if (process.argv.includes('--reference')) await compareWithOriginal();
}

function emscripten(target, exports, ...more) {
  execFileSync('docker', ['run', '--rm', '-u', `${process.getuid()}:${process.getgid()}`, '-e', 'EM_CACHE=/tmp/cache', '-v', `${process.cwd()}:/src`, '-w', '/src', COMPILER,
    'em++', `${SOURCES}/bridge.cpp`, '-o', target, '-O3', '-std=c++17', '-msimd128', '-fno-exceptions', '-fno-rtti', '-ffp-contract=off', '-sSTANDALONE_WASM', '--no-entry',
    '-sINITIAL_MEMORY=1MB', '-sSTACK_SIZE=64KB', '-sALLOW_MEMORY_GROWTH=0', '-sMALLOC=none', '-sFILESYSTEM=0', `-sEXPORTED_FUNCTIONS=${exports.map((name) => `_${name}`).join(',')}`, ...more], { stdio: 'inherit' });
}

/** First a version that measures the engines, then the one of the game, with these measures inside. */
async function compile() {
  const own = ['prepare', 'count', 'name', 'idle', 'redline', 'track', 'choose', 'render'];
  const write = (rows) => writeFileSync(`${SOURCES}/tuned.hpp`, `// Written by tools/build-engine.mjs, from src/audio/motors.ts and a virtual dyno: do not edit.\n#pragma once\n\n#include "core.hpp"\n
struct Setting { double idle, redline; firing::Tuned levels; };
constexpr Setting TUNED[] = {\n${rows.join('\n')}\n};\n`);
  write(NAMES.map(() => '    {800, 6000, {}},'));
  emscripten(TRIAL, [...own, 'tune', 'rehearse', 'act', 'heard'], '-DTUNING');
  const { tune, memory } = await trial();
  const cells = [];
  write(NAMES.map((name, i) => {
    const { idle, redline } = MOTORS[name], [exhaust, intake, mechanical, trim, usual, longest] = new Float64Array(memory.buffer, tune(i, idle, redline), 6);
    if (longest > CELLS) throw new Error(`${name} : tuyaux trop longs pour la mémoire (${longest} cases)`);
    cells.push([usual, longest]);
    return `    {${idle}, ${redline}, {${[exhaust, intake, mechanical, trim].map((x) => x.toPrecision(6)).join(', ')}}}, // ${name}`;
  }));
  emscripten(TARGET, own);
  chmodSync(TARGET, 0o644);
  const needs = WebAssembly.Module.imports(await WebAssembly.compile(readFileSync(TARGET)));
  if (needs.length) throw new Error(`${TARGET} demande ${JSON.stringify(needs)}`);
  console.log(`${TARGET} : ${(readFileSync(TARGET).length / 1024).toFixed(0)} Kio, ${NAMES.length} moteurs, tuyaux ${Math.max(...cells.map(([usual]) => usual))} cases sur ${CELLS}, ${Math.max(...cells.map(([, longest]) => longest))} pour l'échappement le plus long`);
}

async function trial() {
  const { instance: { exports } } = await WebAssembly.instantiate(readFileSync(TRIAL), {});
  exports._initialize?.();
  return exports;
}

async function compareWithOriginal() {
  mkdirSync(CACHE, { recursive: true });
  if (!existsSync(`${CACHE}/firing-order.cpp`)) {
    const answer = await fetch(`https://raw.githubusercontent.com/Meenic/firing-order/${ORIGINAL.commit}/firing-order.cpp`);
    if (!answer.ok) throw new Error(`firing-order.cpp : ${answer.status}`);
    writeFileSync(`${CACHE}/firing-order.cpp`, Buffer.from(await answer.arrayBuffer()));
  }
  const found = createHash('sha256').update(readFileSync(`${CACHE}/firing-order.cpp`)).digest('hex');
  if (found !== ORIGINAL.sha256) throw new Error(`${CACHE}/firing-order.cpp n'est pas la version attendue (${found})`);

  // Each multiplication and addition rounded on its own, in both.
  execFileSync('g++', ['-O2', '-std=c++17', '-ffp-contract=off', '-DPARITY', '-w', '-I', CACHE, '-I', SOURCES, `${SOURCES}/reference.cpp`, '-o', `${CACHE}/reference`, '-pthread', '-ldl'], { stdio: 'inherit' });

  const reports = await share(import.meta.url, NAMES, modules), bad = [];
  for (const { lines, wrong } of Object.values(reports)) { console.log(lines.join('\n')); bad.push(...wrong); }
  if (bad.length) throw new Error(`Écarts : ${bad.join(', ')}`);
}

/** In a thread of its own: one engine, with the original, over a few drives. */
async function likeTheOriginal(name) {
  const { SCENARIOS, TestDrive } = await import(modules.scenarios), w = await trial(), i = NAMES.indexOf(name), { idle, redline } = MOTORS[name], lines = [], wrong = [];
  for (const scene of ['idle', 'revs', 'hundred', 'limiter']) {
    const images = [], drive = new TestDrive(name, SCENARIOS.find((s) => s.id === scene));
    while (!drive.over) { const t = drive.step(); images.push([t.rpm, t.load, t.cut || (t.limiting && Math.floor(drive.time * 14) % 2) ? 1 : 0]); }
    const file = `${CACHE}/${name}-${scene}.txt`;
    writeFileSync(file, images.map((x) => x.join(' ')).join('\n'));
    const { stdout } = await promisify(execFile)(`${CACHE}/reference`, [file, name, idle, redline, SEEDS]), { apart, drift, levels, unsure, bands } = JSON.parse(stdout);
    const ours = Array.from({ length: 32 }, () => [Infinity, -Infinity]);
    for (let seed = 0; seed < SEEDS; seed++) {
      w.rehearse(i, idle, redline, seed);
      for (let k = 1; k < images.length; k++) w.act(...images[k - 1].slice(0, 2), ...images[k]);
      for (let b = 0; b < 32; b++) { const level = w.heard(b >> 3, b & 7); ours[b] = [Math.min(ours[b][0], level), Math.max(ours[b][1], level)]; }
    }
    // The version of the game takes shortcuts: octave by octave, its loudness from the faintest drive to the loudest must meet that of the original, to a decibel.
    // What is 45 dB under the loudest octave does not count.
    const loudest = [0, 8, 16, 24].map((t) => Math.max(...bands.slice(t, t + 8).map(([, most]) => most)));
    const gaps = bands.map(([least, most], b) => (most < loudest[b >> 3] - 45 ? 0 : Math.max(0, ours[b][0] - most) + Math.min(0, ours[b][1] - least)));
    const worst = gaps.reduce((far, gap, b) => (Math.abs(gap) > Math.abs(gaps[far]) ? b : far), 0);
    // The core rounds a little differently at every step, where its twin was nudged only once: chaos carries it further, but no other equation comes that close.
    const same = apart < Math.max(1e-9, 1000 * drift) && levels < Math.max(1e-6, 1000 * unsure), loud = Math.abs(gaps[worst]) < 1;
    if (!same || !loud) wrong.push(`${name} ${scene}`);
    lines.push(`${name.padEnd(12)}${scene.padEnd(9)}cœur ${same ? 'identique' : 'DIFFÉRENT'} (écart ${apart.toExponential(0)}, l'original contre lui-même ${drift.toExponential(0)})`
      + `   jeu ${loud ? 'fidèle' : 'TROP LOIN'}, au pire ${gaps[worst].toFixed(2)} dB (${['échappement G', 'échappement D', 'admission', 'mécanique'][worst >> 3]}, ${62.5 * 2 ** (worst & 7)} Hz)`);
  }
  return { lines, wrong };
}
