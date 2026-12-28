import { bakeVolume, type VolumeOrder } from './volume';

self.onmessage = ({ data }: MessageEvent<VolumeOrder>) => {
  const out = bakeVolume(data);
  (self as unknown as Worker).postMessage(out, [out.buffer]);
};
