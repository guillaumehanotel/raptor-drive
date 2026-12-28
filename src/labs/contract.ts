import type RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';
import type { WorldAudio } from '../audio/world';
import type { Daylight } from '../daylight';
import type { Controls } from '../input';
import type { Hero } from '../player/player';
import type { Spray } from '../spray';
import type { Terrain } from '../terrain';
import type { Vehicle } from '../vehicle';
import type { Actions } from './actions';

/**
 * What the workshops of the Adventure mode share. A thing written against `Arena` (a tool of Pete, a place, an activity)
 * runs in every lab, whose `Stage` is one, and in the real game, wrapped by whoever calls it.
 * Metres, seconds, y up. A heading is `Math.atan2(x, z)`: 0 looks along +z, as the vehicles do.
 */
export interface Arena {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly world: RAPIER.World;
  /** In a lab, only what `LabGround` answers: height, normal, deck, surface, blocked, sunlight. */
  readonly terrain: Terrain;
  readonly daylight: Daylight;
  readonly controls: Controls;
  readonly sound: WorldAudio;
  readonly spray: Spray;
  readonly hero: Hero;
  readonly vehicle: Vehicle;
  readonly actions: Actions;
  /** Where the player is, on foot or at the wheel. */
  readonly focus: THREE.Vector3;
  /** One line on the screen, for a moment. */
  say(text: string, time?: number): void;
  add(part: Part): void;
  remove(part: Part): void;
}

/** Something that lives in an arena. */
export interface Part {
  /** Before each step of the physics, 60 times per second. */
  step?(dt: number): void;
  /** After each step. */
  after?(dt: number): void;
  /** Once per image. `alpha`: where the image stands between the last two steps, 0..1. */
  update?(dt: number, alpha: number): void;
  dispose?(): void;
}

/** State of a place to bring back to life: dry, made safe, water connected, alive again. */
export type Renewal = 0 | 1 | 2 | 3;
