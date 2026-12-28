import * as THREE from 'three';
import { Mood, lampPower } from '../../architecture/material';
import { Model } from '../../architecture/model';
import { plantMaterial, wallMaterial } from '../../architecture/material';
import type { Stage } from '../../labs/stage';
import { fetchModel } from '../../quarter/ensemble';

/** m from the eye, to and fro: the drawing for close, the one for away. */
const NEAR = 34, LEAVE = 40;

/** Something sculpted that belongs to the story and not to a place. */
export class Prop {
  readonly group = new THREE.Group();
  private close = true;
  constructor(readonly near: Model, private readonly far: Model | null) { this.group.add(near.group); if (far) { far.group.visible = false; this.group.add(far.group); } }
  look(eye: THREE.Vector3): void {
    if (!this.far || !this.group.visible) return;
    const next = eye.distanceTo(this.group.position) < (this.close ? LEAVE : NEAR);
    if (next !== this.close) { this.close = next; this.near.group.visible = next; this.far.group.visible = !next; }
  }
  put(x: number, y: number, z: number, heading = 0): this { this.group.position.set(x, y, z); this.group.rotation.set(0, heading, 0); return this; }
}

/** All that was sculpted for the first delivery, under one light: the one of the garage when it is under its roof. */
export class Props {
  readonly mood = new Mood().set({ uGrime: 0.3, uSandy: 0.25, uMoss: 0, uGrow: 1, uLife: 1 });
  private readonly paints = { wall: wallMaterial(this.mood), plant: plantMaterial(this.mood) };
  private readonly all: Prop[] = [];
  /** Whose light under the roofs is borrowed. */
  roof: Mood | null = null;
  constructor(private readonly stage: Stage) {}

  async load(name: string, { far = false, parent = this.stage.scene as THREE.Object3D, mood = null as Mood | null } = {}): Promise<Prop> {
    const paints = mood ? { wall: wallMaterial(mood), plant: plantMaterial(mood) } : this.paints, own = mood ?? this.mood;
    const [near, away] = await Promise.all([fetchModel(`stories.first.${name}`), far ? fetchModel(`stories.first.${name}.far`) : null]), prop = new Prop(new Model(near, own, paints), away && new Model(away, own, paints));
    parent.add(prop.group);
    this.all.push(prop);
    return prop;
  }
  /** Stops people and wheels, where it stands now. */
  solidify(...props: Prop[]): void { for (const { near, group } of props) { group.updateMatrixWorld(true); near.solidify(this.stage.world); } }

  update(dt: number): void {
    const { mood: { uniforms: own }, roof, stage: { daylight, camera } } = this;
    own.uClock.value = (own.uClock.value + dt) % 3600;
    own.uPower.value = lampPower(daylight.hour, daylight.night);
    if (roof) { const from = roof.uniforms; own.uVolume.value = from.uVolume.value; own.uBaked.value = from.uBaked.value; own.uBoxMin.value.copy(from.uBoxMin.value); own.uBoxSize.value.copy(from.uBoxSize.value); }
    for (const one of this.all) one.look(camera.position);
  }
}
