import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import { Model } from '../architecture/model';
import type { Line } from '../canton/roads';
import type { Arena, Part } from '../labs/contract';
import { fetchModel } from '../quarter/ensemble';
import { wagon } from './plan';
import { shade } from './shade';

/** m along the main road: from past Pneu-Crevé to before Les Trois-Gouttes, all in the open; it is first met half way, coming. */
const FROM = 6250, TO = 10150, START = 7700;
/** m/s and m/s²: a coach that has nobody to be late for. */
const PACE = 7.5, BRAKE = 2.6, PULL = 0.7;
/** m: half its length and width; from the middle of the road, its lane, and where it moves over for whoever comes fast. */
const LONG = 4, WIDE = 1.05, LANE = 3.2, ASIDE = 5.6, REST = 2.4;
/** m: seen, drawn with everything, solid. It only turns round where nobody can see it. */
const SEEN = 420, NEAR = 32, SOLID = 70, ALONE = 520;
/** m: half of the truck of Pete. */
const TRUCK = { long: 2.5, wide: 1.05 };
const wheelbase = wagon('pod').axles, [fore, hind] = wheelbase;

/** The coach of the Company on the main road, slow. It moves over for the hurried, and stops behind whoever is in its way: it never pushes. */
export class Coach implements Part {
  readonly group = new THREE.Group();
  s = START;
  /** 1: away from the garage. */
  way: 1 | -1 = -1;
  speed = PACE;
  off = LANE;
  private readonly at = new THREE.Vector3();
  private heading = 0;
  private rolled = 0;
  private gap = Infinity;
  private asked = false;
  private far: Model | null = null;
  private near: THREE.Group | null = null;
  private readonly wheels: THREE.Object3D[] = [];
  private body: RAPIER.RigidBody | null = null;
  private readonly turn = new THREE.Quaternion();
  private readonly level = new THREE.Quaternion();
  private readonly lean = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(private readonly arena: Arena, private readonly line: Line, private readonly mood: Mood, private readonly paints: { wall: THREE.Material; plant: THREE.Material }) {
    this.group.name = 'coach';
    this.group.visible = false;
    this.group.add(shade('pod'));
    arena.scene.add(this.group);
    this.place();
  }

  private place(): void {
    const p = this.line.at(this.s), heading = this.way > 0 ? p.heading : p.heading + Math.PI;
    this.heading = heading;
    // The right of the road, whichever way it goes.
    this.at.set(p.x - Math.cos(heading) * this.off, p.y, p.z + Math.sin(heading) * this.off);
    this.level.setFromEuler(this.lean.set(0, heading, 0));
  }

  step(dt: number): void {
    const { arena: { focus, vehicle, hero, world }, at } = this;
    this.gap = at.distanceTo(focus);
    let wanted = PACE, aside = LANE, brake = BRAKE;
    if (this.gap < 260) {
      const sin = Math.sin(this.heading), cos = Math.cos(this.heading), truck = vehicle.body.position, v = vehicle.chassis.linvel(), fast = Math.hypot(v.x, v.z);
      const turned = vehicle.drawnHeading - this.heading, along = Math.abs(Math.cos(turned)), across = Math.abs(Math.sin(turned));
      for (let k = 0; k < 2; k++) {
        const who = k ? hero.position : truck;
        if (k && !hero.out) break;
        // What it takes up on the road, along and across, the way it stands.
        const long = k ? 0.35 : TRUCK.long * along + TRUCK.wide * across, wide = k ? 0.35 : TRUCK.long * across + TRUCK.wide * along;
        const dx = who.x - at.x, dz = who.z - at.z, ahead = dx * sin + dz * cos, side = Math.abs(dx * cos - dz * sin);
        if (Math.abs(who.y - at.y) > 4) continue;
        if (!k && fast > 6 && Math.abs(ahead) < 170 && side < 12) aside = ASIDE;
        // Within its width, and before it: it stops short of it, as hard as it takes.
        if (ahead > 0 && ahead < 45 && side < WIDE + wide + 0.35) {
          const room = ahead - LONG - long;
          wanted = Math.min(wanted, Math.sqrt(1.2 * BRAKE * Math.max(0, room - REST)));
          if (room < REST) brake = Math.max(brake, this.speed ** 2 / (2 * Math.max(0.05, room - 0.5)));
        }
        // Beside it, on foot: it waits.
        if (k && Math.abs(ahead) < LONG + 0.8 && side < WIDE + 0.9) wanted = 0;
      }
    }
    const end = this.way > 0 ? TO : FROM, left = (end - this.s) * this.way;
    wanted = Math.min(wanted, Math.sqrt(2 * PULL * Math.max(0, left)));
    if (left < 1) { aside = ASIDE; if (this.gap > ALONE) { this.way = this.way > 0 ? -1 : 1; this.place(); } }
    this.speed = wanted < this.speed ? Math.max(wanted, this.speed - brake * dt) : Math.min(wanted, this.speed + PULL * dt);
    if (this.speed < 0.02 && wanted < 0.02) this.speed = 0;
    // A coach does not slide sideways: it only moves over while it goes.
    this.off += THREE.MathUtils.clamp(aside - this.off, -0.16 * this.speed * dt, 0.22 * this.speed * dt);
    this.s += this.way * this.speed * dt;
    this.rolled = (this.rolled + (this.speed * dt) / fore.r) % (Math.PI * 2);
    this.place();
    if (!this.body && this.gap < SOLID) {
      this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y + 1.55, at.z).setRotation(this.level));
      world.createCollider(RAPIER.ColliderDesc.cuboid(WIDE, 1.2, LONG - 0.3).setFriction(0.4), this.body);
    } else if (this.body && this.gap > SOLID + 25) { world.removeRigidBody(this.body); this.body = null; }
    if (this.body) { this.body.setNextKinematicTranslation({ x: at.x, y: at.y + 1.55, z: at.z }); this.body.setNextKinematicRotation(this.level); }
  }

  update(): void {
    const { group, at, arena: { camera, terrain } } = this, gap = at.distanceTo(camera.position), seen = gap < SEEN;
    group.visible = seen && !!this.far;
    if (gap < SEEN + 200 && !this.asked) void this.load();
    if (!group.visible) return;
    const sin = Math.sin(this.heading), cos = Math.cos(this.heading), front = terrain.height(at.x + sin * fore.z, at.z + cos * fore.z), back = terrain.height(at.x + sin * hind.z, at.z + cos * hind.z), left = terrain.height(at.x + cos, at.z - sin), right = terrain.height(at.x - cos, at.z + sin);
    // It sways a little on its springs, as long as it goes.
    const sway = 0.006 * Math.min(1, this.speed / 3) * Math.sin(this.s * 1.3);
    group.position.set(at.x, back + ((front - back) * -hind.z) / (fore.z - hind.z), at.z);
    group.quaternion.copy(this.turn.setFromEuler(this.lean.set(-Math.atan2(front - back, fore.z - hind.z), this.heading, Math.atan2(left - right, 2) + sway)));
    const close = !!this.near && gap < NEAR + (this.near.visible ? 5 : 0);
    if (this.near) this.near.visible = close;
    this.far!.group.visible = !close;
    if (close) for (const wheel of this.wheels) wheel.rotation.x = this.rolled;
  }

  private async load(): Promise<void> {
    this.asked = true;
    try {
      const [far, body, wheel, wide] = (await Promise.all(['pod.far', 'pod-body', 'pod-wheel', 'pod-wheel-hind'].map((name) => fetchModel(`wagons.${name}`)))).map((built) => new Model(built, this.mood, this.paints));
      const near = new THREE.Group();
      near.add(body.group);
      for (const { x, r, z } of wheelbase) for (const s of [-1, 1]) {
        const hub = new THREE.Group(), one = (z > 0 ? wheel : wide).group.clone();
        for (const [k, mesh] of one.children.entries()) (mesh as THREE.Mesh).customDepthMaterial = (wheel.group.children[k] as THREE.Mesh).customDepthMaterial;
        one.rotation.y = s < 0 ? Math.PI : 0;
        hub.position.set(s * x, r, z);
        hub.add(one);
        near.add(hub);
        this.wheels.push(hub);
      }
      near.visible = false;
      this.group.add(far.group, near);
      this.far = far;
      this.near = near;
    } catch (error) { console.warn('coach', error); }
  }

  dispose(): void { this.group.removeFromParent(); if (this.body) this.arena.world.removeRigidBody(this.body); }
}
