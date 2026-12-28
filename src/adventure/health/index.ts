import * as THREE from 'three';
import type { Arena } from '../../labs/contract';
import type { Tank } from './tank';
import { WaterGauge } from './gauge';

/**
 * The water Pete carries in his body. It is his life: a blow spills some, a well or damp ground gives it back.
 * Time never takes any.
 *
 *   const health = new Health(arena, { damp: (x, z) => 0..1 });   // where rooting draws water
 *   health.well({ at, radius, rate });                            // stand in it, or `use` it with the key
 *   health.hurt(1, from);                                         // false while he cannot be hurt; rolled up, a blow slides off him
 *   health.near = (at) => …;                                      // where he may come back: otherwise any firm ground he stood on
 */
export const HEALTH = {
  chambers: 6,
  safe: 1.2, // s after a blow
  shove: 5.2, // m/s away from what hit him
  roots: 0.55, // chambers per s, rooted in damp ground
  wake: 0.5, // share of his water when he comes back
  down: 1.7, // s on the ground
  fall: 21, // m/s of a landing on his feet that costs one: some 16 m, without the poncho and without rolling
  trail: 6, // m between two places kept, to bring him back next to where he fell
};

/** What hits him. A blow slides off his spines when he is rolled up, a blast does not. */
export type Harm = 'blow' | 'blast' | 'fall';
/** Where he drinks. */
export interface Well { at: THREE.Vector3; radius: number; /** chambers per s */ rate: number; ready?(): boolean; /** Told what was drunk. */ drunk?(amount: number): void }

export class Health implements Tank {
  water: number = HEALTH.chambers;
  /** s left without harm. */
  safe = 0;
  /** s left on the ground, or 0. */
  down = 0;
  /** Where he comes back. */
  readonly home = new THREE.Vector3();
  homeHeading = 0;
  /** 0..1, what is seen of his thirst. */
  wilt = 0;
  onDown: () => void = () => {};
  /** He rolled at the right moment. */
  onDodge: (from?: THREE.Vector3) => void = () => {};
  /** Whether he may come back there, asked for the places he walked on. `null`: only `home` counts. */
  near: ((at: THREE.Vector3) => boolean) | null = null;
  private readonly trail: THREE.Vector3[] = [];
  private readonly look = new THREE.Vector3();
  private firm = 0; // s on the same firm ground
  private readonly wells = new Set<Well>();
  private readonly gauge: WaterGauge;
  private readonly skin: { material: THREE.MeshStandardMaterial; fresh: THREE.Color }[] = [];
  private readonly way = new THREE.Vector3();
  private readonly still = (velocity: THREE.Vector3) => { velocity.x = velocity.z = 0; };
  private drinking = 0;
  private flinch = 0;
  private falling = 0; // m/s, before this step
  private enabled = true;

  constructor(private readonly arena: Arena, private readonly options: { damp?: (x: number, z: number) => number } = {}) {
    this.gauge = new WaterGauge(this);
    this.home.copy(arena.focus);
    const seen = new Set<THREE.Material>();
    arena.hero.figure.root.traverse((one) => {
      if (!(one instanceof THREE.Mesh)) return;
      const material = one.material as THREE.MeshStandardMaterial;
      if (seen.has(material) || !/Cuerpo|Espinas/.test(material.name)) return;
      seen.add(material);
      this.skin.push({ material, fresh: material.color.clone() });
    });
    arena.add({ step: (dt) => this.step(dt), update: (dt) => this.update(dt), dispose: () => this.gauge.dispose() });
  }

  get on(): boolean { return this.enabled; }
  set on(yes: boolean) { this.enabled = yes; this.gauge.shown = yes; if (!yes) this.water = this.chambers; }
  get chambers(): number { return HEALTH.chambers; }
  well(well: Well): Well { this.wells.add(well); return well; }

  /** `amount`: chambers. `from`: where the blow comes from. Whether it did anything. */
  hurt(amount: number, from?: THREE.Vector3, harm: Harm = 'blow'): boolean {
    const { arena: { hero, sound, spray, daylight }, way } = this;
    if (!this.enabled || !hero.afoot || this.safe > 0 || this.down > 0) return false;
    if (harm === 'blow' && hero.state === 'ball') { this.safe = 0.35; sound.play('gun-wood', null, 0.4, 20, 1.5); this.onDodge(from); return false; }
    this.water = Math.max(0, this.water - amount);
    this.safe = HEALTH.safe;
    const at = hero.position;
    if (from) { way.copy(at).sub(from).setY(0).normalize().multiplyScalar(HEALTH.shove); hero.shove(way.x, this.water > 0 ? 3 : 1.5, way.z); }
    hero.jolt = Math.max(hero.jolt, 0.6);
    this.flinch = 1;
    sound.play('boing', null, 0.5, 30, 0.65);
    sound.play('puddle-1', null, 0.5, 30, 1.3);
    for (let i = 0; i < 9 * amount; i++) spray.emit(way.set(at.x + 0.4 * (Math.random() - 0.5), at.y + 0.6 + 0.5 * Math.random(), at.z + 0.4 * (Math.random() - 0.5)), DROP.set((Math.random() - 0.5) * 5, 2 + 2 * Math.random(), (Math.random() - 0.5) * 5), 0.6, 0.35, WATER.clone().multiply(daylight.tint));
    if (this.water <= 0) this.fall();
    return true;
  }

  drink(amount: number): number {
    const taken = Math.min(amount, this.chambers - this.water);
    if (taken <= 0 || this.down > 0) return 0;
    this.water += taken;
    this.drinking = 0.25;
    return taken;
  }

  private fall(): void {
    const { controls, sound } = this.arena;
    this.down = HEALTH.down;
    controls.enabled = false;
    sound.play('whoosh', null, 0.4, 30, 0.5);
    this.onDown();
  }

  private step(dt: number): void {
    const { arena: { hero, controls } } = this;
    if (!this.enabled) return;
    this.safe = Math.max(0, this.safe - dt);
    if (this.down > 0) {
      if (hero.state === 'walking') hero.tug = this.still;
      if ((this.down -= dt) <= 0) {
        this.down = 0;
        if (hero.tug === this.still) hero.tug = null;
        controls.enabled = true;
        this.water = Math.max(1, Math.round(this.chambers * HEALTH.wake));
        this.safe = 2;
        const back = this.place();
        hero.stand(back.at.clone(), back.heading);
      }
      return;
    }
    this.walkOn(dt);
    if (!hero.afoot || this.water >= this.chambers) return;
    const { x, y, z } = hero.position, damp = hero.state === 'rooted' && hero.rooted > 0.35 ? this.options.damp?.(x, z) ?? 0 : 0;
    if (damp > 0.25) this.drink(HEALTH.roots * damp * dt);
    for (const well of this.wells) if (Math.hypot(well.at.x - x, well.at.z - z) < well.radius && Math.abs(well.at.y - y) < 1.8 && (!well.ready || well.ready())) { const taken = this.drink(well.rate * dt); well.drunk?.(taken); }
  }

  /** The falls, and the way he came: where he stood on firm ground, the last few places. */
  private walkOn(dt: number): void {
    const { arena: { hero }, trail } = this, { character, walk } = hero;
    if (hero.state === 'walking' && character.grounded) {
      if (this.falling > HEALTH.fall && walk.sinceLanding < 0.1) { this.falling = 0; this.hurt(1, undefined, 'fall'); return; }
      this.falling = 0;
      const { support } = character;
      this.firm = !support?.parent() || support.parent()!.isFixed() ? this.firm + dt : 0;
      if (this.firm > 0.4 && character.normal.y > 0.85 && (!trail.length || trail[trail.length - 1].distanceTo(character.at) > HEALTH.trail)) {
        trail.push(character.at.clone());
        if (trail.length > 24) trail.shift();
      }
    } else {
      this.firm = 0;
      if (hero.state === 'ball' && !hero.rolledByFall) this.falling = 0;
      else if (hero.state === 'thrown' || hero.state === 'walking') this.falling = Math.max(0, -character.velocity.y);
      else if (hero.state !== 'ball') this.falling = 0;
      else if (this.falling > HEALTH.fall) { this.falling = 0; this.hurt(1, undefined, 'fall'); }
    }
  }
  /** The last place he walked on that will do, the view turned as it was; or `home`. */
  private place(): { at: THREE.Vector3; heading: number } {
    if (this.near) for (let i = this.trail.length - 1; i >= 0; i--) if (this.near(this.trail[i])) { const { x, z } = this.arena.camera.getWorldDirection(this.look); return { at: this.trail[i], heading: Math.atan2(x, z) }; }
    return { at: this.home, heading: this.homeHeading };
  }
  /** He is elsewhere for good: the way he came no longer counts. */
  forgetWay(): void { this.trail.length = 0; }

  private update(dt: number): void {
    const { hero, sound } = this.arena, wanted = !this.enabled ? 0 : this.down > 0 ? 1 : 0.72 * THREE.MathUtils.smoothstep(1 - this.water / this.chambers, 0.35, 0.95);
    this.wilt += (wanted - this.wilt) * (1 - Math.exp(-(this.down > 0 ? 5 : 2.5) * dt));
    hero.animator.guard.wilt = this.wilt;
    this.flinch *= Math.exp(-7 * dt);
    for (const { material, fresh } of this.skin) material.color.copy(fresh).lerp(TINT.copy(fresh).multiply(DRY), this.wilt).lerp(HIT, 0.75 * this.flinch);
    // He blinks while nothing can hurt him.
    hero.figure.tilt.visible = this.safe <= 0 || this.down > 0 || Math.sin(this.safe * 38) > -0.35;
    if ((this.drinking -= dt) > 0) sound.loop('drinks', 'water', null, 0.22, 20, 1.6);
    this.gauge.update(dt, this.drinking > 0);
  }
}
const HIT = new THREE.Color('#fff4e0'), WATER = new THREE.Color('#8fd4e2'), DRY = new THREE.Color(1.5, 0.92, 0.42), TINT = new THREE.Color(), DROP = new THREE.Vector3();
