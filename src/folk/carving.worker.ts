import { carve, type Carved, type Shape } from './carving';

const post = (message: unknown) => (self as unknown as Worker).postMessage(message);
self.onmessage = ({ data }: MessageEvent<Shape[]>) => {
  for (const key of data) {
    const { from, lists } = carve(key);
    post({ key, arrays: Object.fromEntries(Object.entries(from.attributes).map(([name, { array, itemSize, normalized }]) => [name, { list: array, size: itemSize, whole: normalized }])), index: from.index!.array as Uint16Array<ArrayBuffer>, lists } satisfies Carved);
  }
};
post('ready');
