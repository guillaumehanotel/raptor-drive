import type { Cost, Trial } from './bench.worker';

export type { Cost, Trial };

export function measure(trial: Trial): Promise<Cost> {
  const worker = new Worker(new URL('./bench.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<Cost>((done, fail) => {
    worker.onmessage = ({ data }: MessageEvent<Cost>) => done(data);
    worker.onerror = (e) => fail(new Error(e.message));
    worker.postMessage(trial);
  }).finally(() => worker.terminate());
}
