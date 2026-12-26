import { grownAll } from './vegetal';

// The voices of the Chiendent, computed away from the game: a rate comes in, every take goes back, its memory with it.
self.onmessage = ({ data }: MessageEvent<number>) => {
  const samples = grownAll(data);
  (self as unknown as Worker).postMessage(samples, Object.values(samples).flatMap((takes) => takes.map((take) => take.buffer)));
};
