import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

export type Mode = 'idle' | 'walk' | 'chase' | 'roar' | 'attack';
export type Family = 'zombie' | 'uruk';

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
}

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
};

// m/s at which the feet do not slide, from the clips themselves (`extras.speed` in the files).
const RUN = 3.96, CHARGE = 5.87;

const uruk = (file: string, hits: number): Breed => ({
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
  hits,
});

export const URUKS = [uruk('uruk-dual-swords.glb', 2), uruk('uruk-helmet-shield.glb', 3)];
export const BREEDS = [HAZMAT, ...URUKS];

export function clipOf(model: GLTF, { name }: Clip): THREE.AnimationClip {
  const clip = THREE.AnimationClip.findByName(model.animations, name);
  if (!clip) throw new Error(`Missing animation ${name}`);
  return clip;
}
