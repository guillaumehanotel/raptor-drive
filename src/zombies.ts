import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { loadModel } from './loading';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { GameAudio } from './audio';
import type { Dirt } from './dirt';
import type { Terrain } from './terrain';
import type { Vehicle } from './vehicle';
import { Blood, floorAt } from './blood';
import { Crowd } from './crowd';
import { ImpactRig } from './impact';
import { Ragdoll } from './ragdoll';

const KEY = 'raptor-drive:zombies';
const V = THREE.Vector3;
const MAX = 60;
const MAX_BODIES = 12;
const TAU = Math.PI * 2;
const rand = THREE.MathUtils.randFloat;
const obstacle = new RAPIER.Capsule(0.47, 0.3);
const identity = new THREE.Quaternion();

// Build the alternate index once before cloning, so skeletons share both geometries.
const distant = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const matte = new WeakMap<THREE.Material, THREE.Material>();
function prepareLod(model: GLTF) {
  model.scene.traverse(mesh => {
    if (!(mesh instanceof THREE.SkinnedMesh) || !mesh.userData.distant) return;
    const geometry = new THREE.BufferGeometry();
    for (const name of Object.keys(mesh.geometry.attributes)) geometry.setAttribute(name, mesh.geometry.getAttribute(name));
    geometry.setIndex(mesh.userData.distant);
    delete mesh.userData.distant;
    distant.set(mesh.geometry, geometry);
    matte.set(mesh.material, new THREE.MeshLambertMaterial({ map: mesh.material.map, color: mesh.material.color }));
  });
}

class Walker {
  readonly root = new THREE.Group();
  readonly mixer: THREE.AnimationMixer;
  private readonly meshes: { mesh: THREE.SkinnedMesh; full: THREE.BufferGeometry; material: THREE.Material }[] = [];
  readonly walk: THREE.AnimationAction;
  readonly idle: THREE.AnimationAction;
  action?: THREE.AnimationAction;
  readonly at = this.root.position;
  yaw = 0;
  timer = 0;
  pause = false;
  chase = false;
  elapsed = 0;
  cooldown = 0;
  checkIn = 0;
  speed = 0;
  constructor(model: GLTF) {
    const skin = clone(model.scene);
    this.root.add(skin);
    this.mixer = new THREE.AnimationMixer(skin);
    this.walk = this.mixer.clipAction(THREE.AnimationClip.findByName(model.animations, 'Zombie_Walk_Root')!);
    this.idle = this.mixer.clipAction(THREE.AnimationClip.findByName(model.animations, 'Zombie_Idle')!);
    skin.traverse(o => {
      if (o instanceof THREE.SkinnedMesh) {
        o.frustumCulled = false;
        o.receiveShadow = true;
        this.meshes.push({ mesh: o, full: o.geometry, material: o.material });
      }
    });
  }

  spawn(at: THREE.Vector3) {
    this.mixer.stopAllAction();
    this.at.copy(at);
    this.elapsed = this.cooldown = 0;
    this.checkIn = rand(0, 0.2);
    this.speed = rand(0.48, 0.86);
    this.timer = rand(1, 5);
    this.root.rotation.y = this.yaw = Math.random() * TAU;
    this.pause = Math.random() < 0.25;
    this.chase = false;
    this.root.visible = true;
    this.action = this.pause ? this.idle : this.walk;
    this.action.reset().play();
    this.mixer.update(rand(0, 3));
  }

  detail(distance: number) {
    for (const { mesh, full, material } of this.meshes) {
      mesh.castShadow = distance < 25;
      mesh.geometry = distance < 19 ? full : distant.get(full) ?? full;
      mesh.material = distance < 19 ? material : matte.get(material) ?? material;
    }
  }

  batch(crowd: Crowd, dt: number) {
    const action = this.pause ? this.idle : this.walk;
    const rate = this.pause ? 1 : this.chase ? 2 : this.speed * 1.8;
    action.time = (action.time + (dt + this.elapsed) * rate) % action.getClip().duration;
    this.elapsed = 0;
    crowd.add(this.root,action,this.pause);
  }

  animate(dt: number, distance: number) {
    this.detail(distance);
    const next = this.pause ? this.idle : this.walk;
    if (this.action !== next) {
      this.action?.fadeOut(0.18);
      this.action = next.reset().fadeIn(0.18).play();
    }
    this.walk.timeScale = this.chase ? 2 : this.speed * 1.8;
    this.elapsed += dt;
    if (distance < 24 || this.elapsed >= (distance > 65 ? 0.16 : 0.06)) {
      this.mixer.update(this.elapsed);
      this.elapsed = 0;
    }
  }
}

// A fixed step may cross an entire bike at boost speed. Sweep the relative motion
// against the vehicle's oriented box expanded by the standing zombie's radius.
export function sweptHit(from: THREE.Vector3, to: THREE.Vector3, half: THREE.Vector3): number | null {
  let lo = 0, hi = 1;
  for (const axis of ['x', 'y', 'z'] as const) {
    const delta = to[axis] - from[axis], extent = half[axis];
    if (Math.abs(delta) < 1e-7) {
      if (Math.abs(from[axis]) > extent) return null;
      continue;
    }
    const a = (-extent - from[axis]) / delta, b = (extent - from[axis]) / delta;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
    if (lo > hi) return null;
  }
  return lo;
}

export class Zombies {
  readonly group = new THREE.Group();
  private readonly walkers: Walker[] = [];
  private readonly pool: Walker[] = [];
  private readonly fallen: { actor: Walker; doll: Ragdoll }[] = [];
  private readonly start = new V();
  private readonly startRotation = new THREE.Quaternion();
  private model?: GLTF;
  private crowd?: Crowd;
  private readonly old = new V();
  private readonly projection = new THREE.Matrix4();
  private loading = false;
  private blood?: Blood;
  private spawnIn = 0;
  private groanIn = 0;
  private readonly view = new THREE.Frustum();
  private readonly bounds = new THREE.Sphere(new V(), 1.5);
  enabled = false;
  /** Called when the model arrives, also when zombies are only switched on later. */
  onLoad?: () => void;
  /** Settles once the model is loaded, or has failed to load. */
  ready: Promise<void> = Promise.resolve();

  get loaded(): boolean { return !!this.model; }

  /** A walker near and at mid distance, to prepare their materials before the first group appears. */
  samples(): THREE.Object3D {
    const root = new THREE.Group();
    if (!this.model) return root;
    root.add(new Walker(this.model).root);
    const far = new Walker(this.model).root;
    far.traverse(o => { if (o instanceof THREE.SkinnedMesh) o.material = matte.get(o.material as THREE.Material) ?? o.material; });
    root.add(far);
    root.traverse(o => { if (o instanceof THREE.SkinnedMesh) o.castShadow = true; }); // only within 25 m in the game
    return root;
  }

  constructor(scene: THREE.Scene, private world: RAPIER.World, private terrain: Terrain, private audio: GameAudio,
    private washGarage: () => void) {
    scene.add(this.group);
    this.group.name = 'Zombies';
  }

  /** The setting, readable before the world exists. */
  static wanted(benchmark: boolean): boolean {
    return benchmark ? new URLSearchParams(location.search).has('zombies') : localStorage.getItem(KEY) !== 'off';
  }

  init(benchmark: boolean) {
    const options = document.querySelectorAll<HTMLInputElement>('input[name="zombies"]');
    const on = Zombies.wanted(benchmark);
    for (const radio of Array.from(options)) {
      radio.checked = (radio.value === 'on') === on;
      radio.onchange = () => {
        if (!radio.checked) return;
        localStorage.setItem(KEY, radio.value);
        this.setEnabled(radio.value === 'on');
      };
    }
    this.setEnabled(on);
  }

  private setEnabled(on: boolean) {
    this.enabled = this.group.visible = on;
    if (!on) { this.clear(); return; }
    if (this.model || this.loading) return;
    this.loading = true;
    this.ready = loadModel('hazmat.glb').then(model => {
      prepareLod(model);
      this.crowd = new Crowd(this.group, model, distant, MAX);
      this.model = model;
      this.blood = new Blood(this.group, this.terrain);
    }).catch(error => {
      console.error('Hazmat', error);
      this.enabled = false;
      document.querySelector<HTMLInputElement>('input[name="zombies"][value="off"]')!.checked = true;
    }).finally(() => { this.loading = false; this.onLoad?.(); });
  }

  private recycle(actor: Walker) {
    actor.root.removeFromParent();
    this.pool.push(actor);
  }

  private removeBody(i: number) {
    const [{ actor, doll }] = this.fallen.splice(i, 1);
    doll.dispose();
    this.recycle(actor);
  }

  clear() {
    this.rig?.clear();
    this.rig = undefined;
    while (this.fallen.length) this.removeBody(0);
    for (const w of this.walkers) this.recycle(w);
    this.walkers.length = 0;
    this.crowd?.flush();
    this.spawnIn = this.groanIn = 0;
    this.blood?.clear();
    this.audio.stopZombieSounds();
    this.washGarage();
  }

  wash() { this.blood?.wash(); }

  private free(at: THREE.Vector3) {
    if (this.terrain.blocked(at.x, at.z) || this.terrain.normal(at.x, at.z).y < 0.80 && this.terrain.deck(at.x, at.z, at.y) === undefined) return false;
    return !this.world.intersectionWithShape({ x: at.x, y: at.y + 0.98, z: at.z }, identity, obstacle,
      RAPIER.QueryFilterFlags.ONLY_FIXED);
  }

  private spawn(at: THREE.Vector3) {
    const actor = this.pool.pop() ?? new Walker(this.model!);
    actor.spawn(at);
    this.walkers.push(actor);
    this.group.add(actor.root);
    return actor;
  }

  private populate(center: THREE.Vector3, heading: number) {
    if (MAX - this.walkers.length < 3) return;
    const first = !this.walkers.length;
    const n = Math.min(MAX - this.walkers.length, THREE.MathUtils.randInt(3, 7));
    const sites = this.terrain.generator.atlas;
    let best = -Infinity, anchor = new V();
    for (let i = 0; i < 16; i++) {
      const angle = heading + (i === 0 ? 0 : rand(-Math.PI, Math.PI));
      const d = first && i === 0 ? 72 : rand(67, 142);
      const x = center.x + Math.sin(angle) * d, z = center.z + Math.cos(angle) * d;
      const y = floorAt(this.terrain, x, z, center.y);
      const p = new V(x, y, z);
      if (this.walkers.some(w => w.at.distanceToSquared(p) < 18 ** 2) || !this.free(p)) continue;
      const s = this.terrain.surface(x, z, y);
      const score = (first && !i ? 10 : 0) + Math.max(s.asphalt, s.dirt) * 3 + (sites.nearby(x,z) ? 2 : 0) + Math.cos(angle - heading) + Math.random();
      if (score > best) { anchor = p; best = score; }
    }
    if (!Number.isFinite(best)) return;
    const group = [anchor];
    for (let i = 0; i < 24 && group.length < n; i++) {
      const x = anchor.x + rand(-5,5), z = anchor.z + rand(-5,5);
      const p = new V(x, floorAt(this.terrain, x, z, anchor.y), z);
      if (group.every(q => q.distanceToSquared(p) > 2.25) && this.free(p)) group.push(p);
    }
    if (group.length >= 3) for (const p of group) this.spawn(p);
  }

  private rig?: ImpactRig;

  before(vehicle: Vehicle) {
    if (this.rig?.vehicle !== vehicle) {
      this.rig?.clear();
      this.rig = new ImpactRig(vehicle,this.world);
    }
    this.start.copy(vehicle.chassis.translation());
    let nearby = false;
    for (const { doll } of this.fallen) if (doll.before(this.start)) nearby = true;
    this.rig.before(nearby);
    this.startRotation.copy(vehicle.chassis.rotation()).invert();
  }

  step(vehicle: Vehicle, dirt: Dirt, dt: number) {
    if (!this.enabled || !this.model || !this.blood) return;
    const center = new V().copy(vehicle.chassis.translation());
    const rot = new THREE.Quaternion().copy(vehicle.chassis.rotation());
    const inv = rot.clone().invert();
    const half = new V().copy(vehicle.collider.halfExtents()!);
    const offset = new V().copy(vehicle.collider.translationWrtParent()!);
    const v = new V().copy(vehicle.chassis.linvel());
    const speed = v.length();
    const box = half.clone().add(new V(0.94, 1.52, 0.94));
    const torso = new V(0, 0.81, 0);
    if ((this.spawnIn -= dt) <= 0) {
      this.populate(center, vehicle.drawnHeading);
      this.spawnIn = 0.6;
    }
    this.groanIn -= dt;
    this.blood.step(dt, vehicle);
    for (let i = this.fallen.length - 1; i >= 0; i--) {
      const { doll } = this.fallen[i];
      doll.age += dt;
      const p = new V().copy(doll.position());
      if (doll.age >= 20 || p.distanceToSquared(center) > 92 ** 2) { this.removeBody(i); continue; }
      doll.contacts(dt,this.blood);
    }
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const w = this.walkers[i], at = w.at;
      const distance = center.distanceTo(at);
      if (distance > 172) {
        this.walkers.splice(i, 1);
        this.recycle(w);
        continue;
      }
      w.cooldown -= dt;
      w.chase = distance < 35;
      if (w.chase && this.groanIn <= 0 && distance < 23) {
        this.audio.zombieSound(false, at.clone().sub(center).applyQuaternion(inv), 1);
        this.groanIn = rand(2.2, 5);
      }
      if ((w.timer -= dt) <= 0) {
        w.timer = rand(1, 5);
        w.pause = Math.random() < 0.32;
        w.yaw = Math.random() * TAU;
      }
      if (w.chase && w.cooldown <= 0) {
        w.yaw = Math.atan2(center.x - at.x, center.z - at.z);
        w.pause = false;
      }
      const yaw = w.root.rotation.y;
      w.root.rotation.y += Math.atan2(Math.sin(w.yaw - yaw), Math.cos(w.yaw - yaw)) * (1 - Math.exp(-5 * dt));
      const old = this.old.copy(at);
      if (!w.pause) {
        const d = (w.cooldown > 0 ? 2.8 : w.chase ? 1.3 : w.speed) * dt;
        at.x += Math.sin(w.root.rotation.y) * d;
        at.z += Math.cos(w.root.rotation.y) * d;
        at.y = floorAt(this.terrain, at.x, at.z, old.y);
        w.checkIn -= dt;
        const blocked = w.checkIn <= 0 && !this.free(at);
        if (w.checkIn <= 0) w.checkIn = blocked ? 0 : 0.12;
        if (Math.abs(at.y - old.y) > 0.26 || blocked) {
          at.copy(old);
          w.yaw += Math.PI * 0.7;
          w.timer = 1;
        }
      }
      // Space out the walkers as they converge on a stopped vehicle.
      if (w.chase && w.cooldown <= 0) {
        for (const other of this.walkers) {
          if (other !== w && at.distanceToSquared(other.at) < 0.72 ** 2 && at.distanceToSquared(other.at) < old.distanceToSquared(other.at)) {
            at.copy(old);
            w.pause = true;
            break;
          }
        }
      }
      if (distance > 8 || w.cooldown > 0) continue;
      const a = old.clone().add(torso).sub(this.start).applyQuaternion(this.startRotation).sub(offset);
      const b = at.clone().add(torso).sub(center).applyQuaternion(inv).sub(offset);
      const t = sweptHit(a, b, box);
      if (t === null) continue;
      const contact = this.rig!.strike(w.root,old,this.start,this.startRotation);
      if (!contact) continue;
      if (speed < 10 / 3.6) {
        w.yaw = w.root.rotation.y = Math.atan2(at.x - center.x, at.z - center.z);
        w.pause = false;
        w.cooldown = 0.7;
        continue;
      }
      const {local,point,normal} = contact;
      const strength = Math.min(1, speed / 30);
      dirt.splatter(local, ((vehicle.rider ? 0.78 : 1.4) + strength) * rand(0.66, 0.94));
      this.blood.burst(point,v.clone().addScaledVector(normal,speed*0.33),strength);
      this.audio.zombieSound(true, local, strength);
      this.walkers.splice(i, 1);
      if (this.fallen.length >= MAX_BODIES) this.removeBody(0);
      if (!w.root.parent) this.group.add(w.root);
      const doll = new Ragdoll(this.world,w.root,contact,v);
      this.fallen.push({ actor: w, doll });
    }
  }

  draw(camera: THREE.Camera, dt: number) {
    if (!this.enabled || !this.blood) return;
    camera.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const w of this.walkers) {
      this.bounds.center.copy(w.at).y += 0.9;
      const d = w.at.distanceTo(camera.position);
      const visible = d < 22 || this.view.intersectsSphere(this.bounds);
      // Keep a live skeleton in striking range even with the chase camera zoomed out.
      const close = w.at.distanceToSquared(this.start) < 14 ** 2;
      if (d >= 26 && !close) {
        if (w.root.parent) w.root.removeFromParent();
        if (visible) w.batch(this.crowd!, dt);
      } else {
        if (!w.root.parent) this.group.add(w.root);
        w.root.visible = visible;
        if (visible || close) w.animate(dt, close ? Math.min(23,d) : d);
      }
    }
    this.crowd!.flush();
    for (const { doll, actor } of this.fallen) {
      this.bounds.center.copy(doll.position());
      actor.root.visible = this.view.intersectsSphere(this.bounds);
      if (actor.root.visible) {
        actor.detail(this.bounds.center.distanceTo(camera.position));
        doll.pose();
      }
    }
    this.blood.draw(dt, camera.position);
  }
}
