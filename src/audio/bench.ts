import type { Cost, Take, Trial } from './bench.worker';

export type { Cost };

function ask<T>(question: Trial | Take): Promise<T> {
  const worker = new Worker(new URL('./bench.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<T>((done, fail) => {
    worker.onmessage = ({ data }: MessageEvent<T>) => done(data);
    worker.onerror = (e) => fail(new Error(e.message));
    worker.postMessage(question);
  }).finally(() => worker.terminate());
}

export const costOf = (trial: Trial): Promise<Cost> => ask(trial);
export const loudnessOf = (take: Take): Promise<number> => ask(take);
