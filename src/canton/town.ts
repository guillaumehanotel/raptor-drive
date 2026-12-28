import * as THREE from 'three';
import { Mood, plantMaterial, wallMaterial, wallShadow } from '../architecture/material';
import type { State } from '../cities/city';
import { Trimmed } from '../cities/trim';
import type { Stage } from '../labs/stage';
import { Bumps, unfold } from './cast';
import type { Mason } from './mason';
import type { TownPiece } from './mason.worker';
import type { Near } from './sites';

interface Quarter { group: THREE.Group; meshes: Trimmed[]; turn: number; when?: State; above: number; hidden: 0 | 1 | 2 }
const STEP = Math.PI / 4, ZERO = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** A whole town in the canton: drawn by another thread, stood up one piece per image, its solids only around the player. */
export class Town implements Near {
  readonly group = new THREE.Group();
  readonly mood = new Mood().set({ uGrime: 0.18, uSandy: 0.12, uMoss: 0.25, uPower: 1 });
  triangles = 0;
  private readonly quarters: Quarter[] = [];
  private readonly bumps: { turn: number; one: Bumps }[] = [];
  private readonly near = new THREE.Vector3();
  private last = 0;
  private gone = false;

  private constructor(private readonly stage: Stage, private readonly deck: (x: number, z: number, y: number) => number | undefined, private readonly state: State) { stage.ground.decks.push(deck); }

  /** `frame`: waits for the next image. */
  static async raise(stage: Stage, mason: Mason, frame: () => Promise<void>, seed = 1, state: State = 'alive'): Promise<Town> {
    const { corolla } = await import('../cities/corolla'), town = new Town(stage, corolla(seed, { alone: true }).deck!, state), paints = { wall: wallMaterial(town.mood), plant: plantMaterial(town.mood) }, waiting: TownPiece[] = [];
    // Each piece goes to the card on its own image.
    stage.scene.add(town.group);
    let shade: Awaited<ReturnType<Mason['town']>> | null = null;
    void mason.town(seed, state, (piece) => waiting.push(piece)).then((one) => { shade = one; });
    while (!shade || waiting.length) { const piece = waiting.shift(); if (piece && !town.gone) town.add(piece, paints); await frame(); }
    const { position, index, lamps } = shade as Awaited<ReturnType<Mason['town']>>, list = Array.from({ length: lamps.length / 5 }, (_, k) => ({ at: new THREE.Vector3(lamps[k * 5], lamps[k * 5 + 1], lamps[k * 5 + 2]), reach: lamps[k * 5 + 3], level: lamps[k * 5 + 4] }));
    if (!town.gone) await town.mood.bake(position, index, list, (x, z) => stage.ground.height(x, z), 0.6);
    return town;
  }

  private add({ walls, plants, blocks, orders, when, turns, far, above, hidden }: TownPiece, paints: { wall: THREE.Material; plant: THREE.Material }): void {
    if (when && when !== this.state) return;
    const sheets = [[walls, paints.wall], [plants, paints.plant]] as const, whole = sheets.flatMap(([sheet, material]) => (sheet ? [{ shape: unfold(sheet), material }] : []));
    for (const turn of turns) {
      const group = new THREE.Group(), meshes = whole.map(({ shape, material }, n) => {
        const own = new THREE.BufferGeometry();
        for (const [name, attribute] of Object.entries(shape.attributes)) own.setAttribute(name, attribute);
        own.setIndex(new THREE.BufferAttribute(new (orders[n].index[0].constructor as Uint32ArrayConstructor)(0), 1));
        own.boundingSphere = shape.boundingSphere;
        const mesh = new THREE.Mesh(own, material);
        mesh.castShadow = !far;
        mesh.receiveShadow = true;
        if (material === paints.wall) mesh.customDepthMaterial = wallShadow();
        group.add(mesh);
        return new Trimmed(mesh, orders[n], turn, far);
      });
      group.rotation.y = turn;
      group.updateMatrixWorld(true);
      group.traverse((o) => { o.matrixAutoUpdate = false; });
      this.group.add(group);
      this.quarters.push({ group, meshes, turn, when, above, hidden });
      if (blocks.length) this.bumps.push({ turn, one: new Bumps(this.stage.world, blocks, ZERO, new THREE.Quaternion().setFromAxisAngle(UP, turn), 70) });
    }
    this.triangles += (orders.reduce((sum, { index }) => sum + index[0].length, 0) / 3) * turns.length;
  }

  show(on: boolean): void { this.group.visible = on; }
  update(dt: number): void {
    const { stage, quarters, mood: { uniforms: { uClock, uPower } } } = this, eye = stage.camera.position, // (Outside the walls, what counts is how high one stands over the town, not over one's own feet.)
      high = Math.hypot(eye.x, eye.z) < 1200 ? eye.y - stage.ground.height(eye.x, eye.z) : eye.y, around = stage.mode === 'orbit' ? stage.orbit.target : stage.focus;
    uClock.value = (uClock.value + dt) % 3600;
    uPower.value = Math.min(1, 0.22 + stage.daylight.night * 0.95);
    // From inside the bend of the first street, the other quarters are behind its houses.
    const inside = high < 9 && eye.z < -78 && eye.z > -232 && Math.abs(eye.x - 16) < 22;
    let written = false;
    for (let n = 0; n < quarters.length; n++) {
      const k = (this.last + 1 + n) % quarters.length, { group, meshes, turn, above, hidden } = quarters[k];
      group.visible = high > above && !(inside && hidden && Math.abs(turn - Math.PI) > (hidden === 1 ? STEP * 1.1 : 0.1));
      if (!group.visible) continue;
      for (const one of meshes) {
        const moved = one.eye.distanceToSquared(eye);
        if (moved < 9 || (written && moved < 900)) continue;
        // From far, one step changes nothing.
        if (moved < (Math.hypot(eye.x, eye.z) - 1300) * 0.6) continue;
        one.write(eye, high, around);
        if (moved < 900) { written = true; this.last = k; }
      }
    }
    let one = true;
    for (const { turn, one: bump } of this.bumps) if (one) one = bump.follow(this.near.copy(stage.focus).applyAxisAngle(UP, -turn));
  }
  settle(): void { this.update(0); for (const { turn, one } of this.bumps) one.follow(this.near.copy(this.stage.focus).applyAxisAngle(UP, -turn), true); }

  dispose(): void {
    this.gone = true;
    const { decks } = this.stage.ground;
    decks.splice(decks.indexOf(this.deck), 1);
    for (const { one } of this.bumps) one.dispose();
    this.group.removeFromParent();
    this.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    this.mood.dispose();
  }
}
