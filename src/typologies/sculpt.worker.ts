import { Builder } from '../architecture/mesh';
import type { Design } from './design';
import { parcel, sculpt } from './sculpt';

self.onmessage = ({ data: { id, design, far } }: MessageEvent<{ id: number; design: Design; far: boolean }>) => {
  const post = (self as unknown as Worker).postMessage.bind(self);
  try {
    const start = performance.now(), { built, owned } = parcel(sculpt(new Builder(far, 0.08), design));
    post({ id, built, ms: performance.now() - start }, owned as ArrayBuffer[]);
  } catch (error) { post({ id, error: String((error as Error).stack ?? error) }); }
};
(self as unknown as Worker).postMessage('ready');
