import { generationOf } from './biome-map';

const params = new URLSearchParams(location.search);
const scenes = {
  dunes: [4, 12], salt: [3, 14], cliffs: [5, 15], drive: [0, 14],
  cabin: [0, 14], sunset: [2, 18.5], night: [1, 23], storm: [0, 14],
} as const;
const requested = params.get('bench') || 'dunes';
const scene = Object.hasOwn(scenes, requested) ? requested as keyof typeof scenes : 'dunes';
const [seed, hour] = scenes[scene];
function count(key: string, fallback: number): number {
  const n = Number(params.get(key));
  return Number.isInteger(n) && n > 0 && n <= 36000 ? n : fallback;
}

export const bench = params.has('bench') ? {
  scene,
  seed: /^\d{1,6}$/.test(params.get('seed') ?? '') ? Number(params.get('seed')) : seed,
  gen: generationOf(params.get('gen')),
  hour: params.has('hour') && Number(params.get('hour')) >= 0 && Number(params.get('hour')) < 24 ? Number(params.get('hour')) : hour,
  scale: params.get('scale') === '0.5' ? 0.5 : params.get('scale') === '0.75' ? 0.75 : 1,
  warmup: count('warmup', 180), frames: count('frames', 1800),
} : null;

// Select once, before creating the GL context and compiling the materials.
const flags = new Set(params.get('render')?.split(','));
const reference = flags.has('reference');
export const render = {
  tightBounds: !reference && !flags.has('wide-bounds'),
  cullProps: !reference && !flags.has('all-props'),
  terrainVariants: !reference && !flags.has('single-ground') && !flags.has('full-detail') && !flags.has('flat'),
  clouds: !flags.has('no-clouds'),
  cloudCache: !reference && !flags.has('live-clouds'),
  details: !flags.has('flat'),
  groundCache: !reference && !flags.has('live-ground'),
  lod: !reference && !flags.has('full-detail'),
  diffuse: flags.has('diffuse'),
  tracks: !flags.has('no-tracks'),
  compactTracks: !reference && !flags.has('old-tracks'),
  anisotropy: flags.has('linear') ? 1 : 8,
  shadows: flags.has('no-shadows') ? 0 : flags.has('small-shadows') ? 1024 : 2048,
  mirrors: !flags.has('no-mirrors'),
  smallReflections: flags.has('small-reflections'),
  sharpen: flags.has('sharp'),
  msaa: !flags.has('no-aa') && !flags.has('sharp'),
};
