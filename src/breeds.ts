import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Blueprint } from './chiendent/blueprint';

export type Mode = 'idle' | 'walk' | 'chase' | 'roar' | 'attack';
export type Family = 'zombie' | 'uruk' | 'wilted' | 'beet' | 'spider' | 'thistle' | 'bestiary';

/** `rate` gives the playback speed at a walking speed (m/s). */
interface Clip { name: string; rate(speed: number): number }

/** What tells one kind of walker from another. They share everything else: rules, bodies, blood. */
export interface Breed {
  file: string;
  family: Family;
  clips: Record<'idle' | 'walk' | 'chase', Clip> & Partial<Record<'roar' | 'attack', Clip>>;
  /** Slowest and fastest (m/s), wandering then after the vehicle. */
  wander: [number, number];
  chase: [number, number];
  sight: number;  // m, notices the vehicle
  grip: number;   // m further before it gives up
  space: number;  // m kept between two of them
  height: number; // m, half of what must be on screen for it to be drawn
  tall: number;   // m, standing, for who aims at it
  wide: number;   // m, half its width
  hits: number;   // bullets it takes
  /** Runs in a band, goes around what is in its way, and is feared from further away. */
  fierce: boolean;
  /** How many of them come together. */
  pack: [number, number];
  torso: number;  // m above its feet: what a bumper meets first
  girth: number;  // m around that point within which a bumper may touch a limb
  long: number;   // m, half its length, for who aims at it from the side
  sturdy: number; // m/s: a vehicle slower than that only pushes it aside
  heavy: number;  // 0..1: how little a bumper throws it
  agile: number;  // 1/s: how fast it turns towards where it goes
  /** Odds of stopping to roar before a charge. Without it, one in two does. */
  roars?: number;
  /** rad: how far aside of its prey it runs while it is still far from it, so that a band comes from all around. */
  flank?: number;
  /** Odds that one that wanders heads for its nearest fellow of the same family rather than anywhere: they keep together. */
  flock?: number;
  /** For what rolls: how much a slope changes its pace, faster down and slower up (share of its speed per unit of slope). */
  slope?: number;
  /** How much of its speed the ground gives back to it once it is hit: a rag keeps nothing, a ball half of it. */
  bounce?: number;
  blow: number;   // s into its attack, when it lands
  strike: number; // m: how far that blow reaches
  /** What it leaves when hit: 0 blood, then the saps of the Chiendent. */
  sap: number;
  voices: { growl: Voice; roar?: Voice; attack?: Voice; cry: Cry };
  /** Grown from a genome instead of read from a file. */
  blueprint?: Blueprint;
}

export type Voice = 'groan' | 'uruk-growl' | 'uruk-roar' | 'uruk-attack' | 'creak' | 'snort' | 'bellow' | 'chitter' | 'hiss' | 'rustle' | 'rattle';
export type Cry = 'pain' | 'uruk-pain' | 'crack' | 'squelch' | 'snap' | 'crunch';

/** What the ones read from a file have in common. */
const BODY = { torso: 0.81, girth: 0.94, sturdy: 10 / 3.6, heavy: 0, agile: 5, blow: 0.45, strike: 1.7, sap: 0, pack: [3, 7] as [number, number] };

const steady = () => 1;

export const HAZMAT: Breed = {
  file: 'hazmat.glb',
  family: 'zombie',
  clips: {
    idle: { name: 'Zombie_Idle', rate: steady },
    walk: { name: 'Zombie_Walk_Root', rate: (speed) => speed * 1.8 },
    chase: { name: 'Zombie_Walk_Root', rate: () => 2 },
  },
  wander: [0.48, 0.86],
  chase: [1.3, 1.3],
  sight: 35,
  grip: 0,
  space: 0.72,
  height: 1.5,
  tall: 1.72,
  wide: 0.3,
  hits: 1,
  ...BODY,
  long: 0.3,
  fierce: false,
  voices: { growl: 'groan', cry: 'pain' },
};

// m/s at which the feet do not slide, from the clips themselves (`extras.speed` in the files).
export const RUN = 3.96, CHARGE = 5.87;

const uruk = (file: string): Breed => ({
  file,
  family: 'uruk',
  clips: {
    idle: { name: 'Idle', rate: steady },
    walk: { name: 'Run', rate: (speed) => speed / RUN },
    chase: { name: 'Charge', rate: (speed) => speed / CHARGE },
    roar: { name: 'Roar', rate: steady },
    attack: { name: 'Attack', rate: steady },
  },
  wander: [2.7, 3.5],
  chase: [5.2, 6.2],
  sight: 50,
  grip: 12,
  space: 1.1,
  height: 2.1, // blades held high
  tall: 1.9,
  wide: 0.36,
  hits: 1,
  ...BODY,
  long: 0.36,
  fierce: true,
  voices: { growl: 'uruk-growl', roar: 'uruk-roar', attack: 'uruk-attack', cry: 'uruk-pain' },
});

export const URUKS = [uruk('uruk-dual-swords.glb'), uruk('uruk-helmet-shield.glb')];
export const BREEDS = [HAZMAT, ...URUKS];

export function clipOf(model: GLTF, { name }: Clip): THREE.AnimationClip {
  const clip = THREE.AnimationClip.findByName(model.animations, name);
  if (!clip) throw new Error(`Missing animation ${name}`);
  return clip;
}
