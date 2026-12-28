/**
 * What is built while somebody drives by goes through here: so many milliseconds in one image, the rest in the next ones.
 * Behind a loading screen nothing waits (`Infinity`, as it is until somebody says otherwise).
 */
export const pace = { budget: Infinity, /** For the benches: who took how long. */ told: null as ((ms: number, work: string) => void) | null };
const queue: (() => void)[] = [];
let awake = false;
const drain = (): void => {
  const start = performance.now();
  do queue.shift()!(); while (queue.length && performance.now() - start < pace.budget);
  if (queue.length) requestAnimationFrame(drain); else awake = false;
};
/** Does it when its turn comes. One piece of work should hold less than 4 ms. */
export function paced<T>(work: () => T): Promise<T> {
  return new Promise((done, fail) => {
    const run = () => { const start = performance.now(); try { done(work()); } catch (error) { fail(error); } pace.told?.(performance.now() - start, work.toString()); };
    if (pace.budget === Infinity && !queue.length) { run(); return; }
    queue.push(run);
    if (!awake) { awake = true; requestAnimationFrame(drain); }
  });
}
/** Every row of something long, a few at a time. */
export async function rows(count: number, row: (k: number) => void): Promise<void> {
  if (pace.budget === Infinity) { for (let k = 0; k < count; k++) row(k); return; }
  for (let k = 0; k < count;) await paced(() => { const start = performance.now(); do row(k++); while (k < count && performance.now() - start < 2); });
}
