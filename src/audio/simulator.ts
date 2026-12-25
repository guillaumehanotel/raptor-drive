import type { Voice } from './engine';
import engineUrl from './engine.wasm?url';
import type { Trial } from './trial.worker';

const RATE = 48000;
const LIMIT = 1000; // µs for a block of 2667: the rest of the sound and the game need the others

const asked = new URLSearchParams(location.search).get('engine');
/** `?engine=raw` or `?engine=simulated` in the address: then no test decides. */
export const FORCED: Voice | null = asked === 'raw' || asked === 'simulated' ? asked : null;

/** µs that the simulator needs here for one block. */
export function tryOut(trial: Trial): Promise<number> {
  const worker = new Worker(new URL('./trial.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<number>((done, fail) => {
    worker.onmessage = ({ data }: MessageEvent<number | string>) => (typeof data === 'number' ? done(data) : fail(new Error(data)));
    worker.onerror = (e) => fail(new Error(e.message || 'essai interrompu'));
    worker.postMessage(trial);
  }).finally(() => worker.terminate());
}

export async function fetchSimulator(): Promise<ArrayBuffer> {
  const answer = await fetch(engineUrl);
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return answer.arrayBuffer();
}

/** The engine simulator for the audio thread, if this machine is up to it. Else fails, and says why. */
export async function prepareSimulator(note: (cost: number) => void): Promise<ArrayBuffer> {
  if (FORCED === 'raw') throw new Error('demandé par l’adresse');
  const engine = await fetchSimulator();
  if (FORCED) return engine;
  const cost = Math.round(await tryOut({ engine, rate: RATE }));
  note(cost);
  if (cost > LIMIT) throw new Error(`${cost} µs par bloc`);
  return engine;
}
