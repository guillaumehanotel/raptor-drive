import * as THREE from 'three';
import { groundColor } from './ground';
import type { World } from './worldgen';

const SIDE = 64, CELL = 100; // texels, m each: further than anything is drawn
const HALF = SIDE / 2;

/**
 * Colour of the sand that settles on buildings and wrecks, around the truck. Each thing reads it where it stands, so
 * that a wreck of the next desert keeps its own dust. The picture wraps around: driving only fills in a row of it.
 */
export class SettledSand {
  readonly texture = new THREE.DataTexture(new Uint16Array(SIDE * SIDE * 4), SIDE, SIDE, THREE.RGBAFormat, THREE.HalfFloatType);
  private readonly holds = new Float64Array(SIDE * SIDE * 2).fill(NaN);
  private world: World | null = null;
  private i = NaN;
  private j = NaN;

  constructor() {
    this.texture.wrapS = this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;
  }

  follow(world: World, x: number, z: number): void {
    const i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL);
    if (world === this.world && i0 === this.i && j0 === this.j) return;
    if (world !== this.world) this.holds.fill(NaN);
    [this.world, this.i, this.j] = [world, i0, j0];
    const data = this.texture.image.data as Uint16Array;
    for (let j = j0 - HALF; j < j0 + HALF; j++) for (let i = i0 - HALF; i < i0 + HALF; i++) {
      const k = (((j % SIDE) + SIDE) % SIDE) * SIDE + (((i % SIDE) + SIDE) % SIDE);
      if (this.holds[k * 2] === i && this.holds[k * 2 + 1] === j) continue;
      this.holds[k * 2] = i;
      this.holds[k * 2 + 1] = j;
      const color = groundColor(0, 0, 0.4, 0.4, world.biomesAt((i + 0.5) * CELL, (j + 0.5) * CELL));
      for (let c = 0; c < 3; c++) data[k * 4 + c] = THREE.DataUtils.toHalfFloat(color[c]);
    }
    this.texture.needsUpdate = true;
  }
}
export const SETTLED = new SettledSand();
/** In a vertex shader: colour at a place of the world. */
export const SETTLED_GLSL = `uniform sampler2D uSettled;
  vec3 settledAt(vec2 place) { return texture2D(uSettled, place / ${(SIDE * CELL).toFixed(1)}).rgb; }`;
