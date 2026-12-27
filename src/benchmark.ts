import { generationOf } from './biome-map';
import type { Car } from './vehicle';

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

const seedOf = (fallback: number) => (/^\d{1,6}$/.test(params.get('seed') ?? '') ? Number(params.get('seed')) : fallback);
function amount(key: string, fallback: number, least: number, most: number): number {
  const n = Number.parseFloat(params.get(key) ?? '');
  return n >= least && n <= most ? n : fallback;
}

/** `?bench=ride`: the real game on the real clock, along ten kilometres which are always the same. See ride.ts. */
export const ride = requested === 'ride' && params.has('bench') ? {
  car: (params.get('car') ?? 'landcruiser') as Car,
  seed: seedOf(177),
  gen: params.has('gen') ? generationOf(params.get('gen')) : 3 as const,
  hour: amount('hour', 16, 0, 23.99),
  scale: params.get('scale') === 'auto' ? 'auto' as const : amount('scale', 0.5, 0.25, 1),
  view: amount('view', 1200, 600, 2000),
  speed: amount('speed', 300, 0, 600) / 3.6, // m/s, given in km/h
  length: amount('length', 10000, 100, 200000), // m
  still: amount('still', 5, 0, 600), // s at rest before leaving
} : null;

/** What is being tried. Nothing in the address: the game as it is. */
export const trial = {
  /** Threads that compute the ground. */
  workers: amount('workers', 0, 1, 16),
  /** How many times longer a square of ground takes, as on a slower machine. */
  slow: amount('slow', 0, 1, 20),
  /** Every square of the ride computed beforehand: what is left once the ground costs nothing. */
  ready: params.get('terrain') === 'ready',
};

export const bench = params.has('bench') && !ride ? {
  scene,
  seed: seedOf(seed),
  gen: generationOf(params.get('gen')),
  hour: params.has('hour') && Number(params.get('hour')) >= 0 && Number(params.get('hour')) < 24 ? Number(params.get('hour')) : hour,
  scale: params.get('scale') === '0.5' ? 0.5 : params.get('scale') === '0.75' ? 0.75 : 1,
  warmup: count('warmup', 180), frames: count('frames', 1800),
} : null;

// Select once, before creating the GL context and compiling the materials.
const flags = new Set(params.get('render')?.split(','));
const reference = flags.has('reference');
const reconstruct = flags.has('sharp') || flags.has('temporal') || flags.has('glow');
export const render = {
  tightBounds: !reference && !flags.has('wide-bounds'),
  cullProps: !reference && !flags.has('all-props'),
  terrainVariants: !reference && !flags.has('single-ground') && !flags.has('full-detail') && !flags.has('flat'),
  clouds: !flags.has('no-clouds'),
  skyline: !flags.has('no-skyline'),
  cloudCache: !reference && !flags.has('live-clouds'),
  details: !flags.has('flat'),
  groundCache: !reference && !flags.has('live-ground'),
  lod: !reference && !flags.has('full-detail'),
  diffuse: flags.has('diffuse'),
  tracks: !flags.has('no-tracks'),
  trackWear: !flags.has('no-track-wear'),
  compactTracks: !reference && !flags.has('old-tracks'),
  anisotropy: flags.has('linear') ? 1 : 8,
  shadows: flags.has('no-shadows') ? 0 : flags.has('small-shadows') ? 1024 : 2048,
  mirrors: !flags.has('no-mirrors'),
  smallReflections: flags.has('small-reflections'),
  sharpen: reconstruct,
  temporal: flags.has('temporal'),
  glow: flags.has('glow'),
  msaa: !flags.has('no-aa') && !reconstruct,
  leanGround: !reference && !flags.has('full-ground'), // a lighter shader where there is no water and by day
  // Whole families of things, taken out to see what each one costs.
  ground: !flags.has('no-ground'),
  props: !flags.has('no-props'),
  sites: !flags.has('no-sites'),
  vehicle: !flags.has('no-vehicle'),
  sky: !flags.has('no-sky'),
  spray: !flags.has('no-spray'),
  zombies: !flags.has('no-zombies'),
  events: !flags.has('no-events'),
  // What the graphic overhaul added, one by one: to see what each costs, and for the lighter profiles.
  cumulus: !flags.has('no-cumulus'), // the heaps of cloud in the sky
  ranges: !flags.has('no-ranges'), // the far ranges painted on the horizon
  cloudShade: !flags.has('no-cloud-shade'), // their shadows on the ground
  creep: !flags.has('no-creep'), // sand the wind drives along the ground
  stones: !flags.has('no-stones'), // loose stones, cracks and quartz at our feet: the first forty metres fill half the screen
  cover: !flags.has('no-cover'), // stones and tufts around the eye
  surface: !flags.has('no-surface'),
  characterLight: !flags.has('no-character-light'),
  wind: !flags.has('no-wind'),
  plumes: !flags.has('no-plumes'),
  nightSky: !flags.has('no-night-sky'),
  mist: !flags.has('no-mist'),
  dust: !flags.has('no-dust'), // sand lying on the buildings and the wrecks
  sandTones: !flags.has('plain-sand'), // wide stretches and drifts of colour in the sand
  grade: !flags.has('no-grade'), // the tone curve of the look
};
