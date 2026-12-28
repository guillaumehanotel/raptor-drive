import * as THREE from 'three';
import { plantMaterial, lampPower, Mood, wallMaterial } from '../../architecture/material';
import { Model } from '../../architecture/model';
import { settle, TYPES, type Design } from '../../typologies/design';
import type { Forge } from '../../typologies/forge';
import type { Stage } from '../stage';

/** Fronts look to the west-south-west: in the sun all afternoon. */
export const TURN = -Math.PI / 2 + 0.35;
const ACROSS = new THREE.Vector3(Math.cos(TURN), 0, -Math.sin(TURN)), OUT = new THREE.Vector3(Math.sin(TURN), 0, Math.cos(TURN));
/** From the frame of the row (x along the street, z toward it) to the world. */
export const spot = (x: number, z: number, y = 0): THREE.Vector3 => ACROSS.clone().multiplyScalar(x).addScaledVector(OUT, z).setY(y);

/** One building of the row, with a light and a state of its own. */
export class Stand {
  readonly mood = new Mood();
  readonly tag = document.createElement('div');
  readonly size = new THREE.Box3();
  design: Design = settle({ type: '' });
  label = '';
  far = false;
  x = 0;
  model: Model | null = null;
  ms = 0;
  private turn = 0;
  private readonly materials = { wall: wallMaterial(this.mood), plant: plantMaterial(this.mood) };
  constructor(private readonly stage: Stage, private readonly forge: Forge) {}

  get wide(): number { return Math.max(this.design.width, this.size.isEmpty() ? 0 : this.size.max.x - this.size.min.x); }
  /** What does not ask for another model. */
  dress(): void {
    const { wear, alive, corruption } = this.design;
    this.mood.set({ uGrime: 0.08 + wear * 0.55 + (alive ? 0 : 0.15), uSandy: alive ? 0.08 + wear * 0.2 : 0.62, uMoss: alive ? 0.3 : 0.04, uGrow: alive ? 1 : 0.35, uLife: alive ? 1 - corruption * 0.45 : 0.06 });
  }
  /** The old model stays until the new one is there. False when another wish has come meanwhile. */
  async build(design: Design, far: boolean): Promise<boolean> {
    const own = ++this.turn, { built, ms } = await this.forge.make(design, far);
    if (own !== this.turn) return false;
    const next = new Model(built, this.mood, this.materials);
    this.model?.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.model?.soften(this.stage.world);
    this.model?.group.removeFromParent();
    Object.assign(this, { model: next, design, far, ms });
    this.size.makeEmpty();
    for (const mesh of next.group.children as THREE.Mesh[]) { mesh.geometry.computeBoundingBox(); this.size.union(mesh.geometry.boundingBox!); }
    this.dress();
    next.group.rotation.y = TURN;
    return true;
  }
  put(x: number): void {
    const { model, stage } = this;
    this.x = x;
    if (!model) return;
    model.group.position.copy(spot(x, 0));
    model.group.updateMatrixWorld(true);
    stage.scene.add(model.group);
    model.solidify(stage.world);
  }
  /** Its light, where it stands now. */
  async light(): Promise<void> {
    const { model } = this;
    if (!model) return;
    const { solid, lamps } = model.builder, m = model.group.matrixWorld, v = new THREE.Vector3(), position = new Float32Array(solid.position.length);
    for (let k = 0; k < position.length; k += 3) v.set(solid.position[k], solid.position[k + 1], solid.position[k + 2]).applyMatrix4(m).toArray(position, k);
    await this.mood.bake(position, solid.index, lamps.map(({ at, reach, level }) => ({ at: v.clone().set(at.x, at.y, at.z).applyMatrix4(m), reach, level })), () => 0, 0.24);
  }
  update(dt: number): void {
    const { mood: { uniforms: { uClock, uPower } }, stage: { daylight } } = this;
    uClock.value = (uClock.value + dt) % 3600;
    uPower.value = lampPower(daylight.hour, daylight.night) * (this.design.alive ? 1 : 0);
  }
  get title(): string { const { type, seed } = this.design, { name, plans } = TYPES[type]; return `${name}, ${plans[seed % plans.length].toLowerCase()}`; }
  dispose(): void {
    this.turn++;
    this.tag.remove();
    this.model?.dispose(this.stage.world);
    this.materials.wall.dispose(); this.materials.plant.dispose();
    this.mood.dispose();
  }
}
