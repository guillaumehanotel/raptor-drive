import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { GameAudio } from '../audio';
import { WorldAudio } from '../audio/world';
import { render, ride } from '../benchmark';
import type { Daylight } from '../daylight';
import type { Debris } from '../debris';
import type { Terrain } from '../terrain';
import type { Vehicle } from '../vehicle';
import type { Zombies } from '../zombies';
import { Air } from './air';
import { nightAt } from './climate';
import { Director, Schedule } from './director';
import { Field } from './field';
import { KINDS } from './kinds';
import { Bulletins } from '../radio/bulletins';
import { splash } from './kinds/fauna';
import { loadGuests } from './guests';
import { Land } from './land';
import { Litter } from './litter';
import { Puffs } from './puffs';
import { Rain } from './rain';
import { SiteLife } from './site-life';
import { Stage } from './stage';
import type { Spot } from './types';
import { Weather } from './weather';

const KEY = 'raptor-drive:events';

/** The desert goes on living around the truck. */
export class Events {
  readonly stage = new Stage();
  readonly puffs: Puffs;
  readonly sound: WorldAudio;
  readonly weather = new Weather();
  readonly field: Field;
  readonly air = new Air();
  readonly rain: Rain;
  private readonly litter = new Litter();
  readonly places = new SiteLife();
  readonly bulletins: Bulletins;
  /** Those met on the road, once their files are there. */
  guests: Promise<void> = Promise.resolve();
  director!: Director;
  enabled = true;
  /** ms per image spent here, smoothed. */
  cost = 0;
  worst = 0;
  private readonly only = new URLSearchParams(location.search).get('event');

  constructor(scene: THREE.Scene, world: RAPIER.World, private readonly terrain: Terrain, debris: Debris, private readonly zombies: Zombies, audio: GameAudio, private readonly daylight: Daylight, duck: (share: number) => void = () => {}) {
    this.puffs = new Puffs(scene, scene.fog as THREE.Fog);
    this.rain = new Rain(scene, this.puffs.light);
    this.sound = new WorldAudio(audio);
    this.field = new Field(scene, world, terrain, this.stage, this.puffs, this.sound, this.weather, debris, zombies);
    this.field.air = this.air;
    this.field.litter = this.litter;
    this.bulletins = new Bulletins(this.sound, duck);
    this.field.radio = (name, clarity) => this.bulletins.signal(name, clarity);
    this.field.splash = () => splash(this.field);
    this.field.places = this.places;
    scene.add(this.stage.root);
    this.renew();
  }

  /** The setting: on unless one said no. The benchmarks measure without, unless asked. */
  static wanted(benchmark: boolean): boolean {
    if (ride || !render.events) return render.events;
    return benchmark ? new URLSearchParams(location.search).has('events') : localStorage.getItem(KEY) !== 'off';
  }

  /** The horn of the truck: animals bolt, birds take off, and some things wake up. */
  honk(): void {
    if (this.field.honked < 0.35) return;
    this.field.honked = 0;
    this.sound.play('horn', null, 0.5, 1, 1.32);
  }

  init(benchmark: boolean): void {
    this.enabled = Events.wanted(benchmark);
    this.guests = loadGuests();
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="events"]'))) {
      radio.checked = (radio.value === 'on') === this.enabled;
      radio.onchange = () => {
        if (!radio.checked) return;
        localStorage.setItem(KEY, radio.value);
        this.enabled = radio.value === 'on';
        if (!this.enabled) this.clear();
      };
    }
  }

  /** The land of the generator there is now. */
  renew(): void {
    const schedule = new Schedule(this.field.land = new Land(this.terrain.generator), KINDS);
    this.director = new Director(schedule, this.field);
    this.field.spawn = (type, spot, delay = 0, data) => schedule.later(type, spot, this.director.clock, delay, data);
  }

  /** Another desert, or no events any more. */
  clear(): void {
    this.director.clear();
    this.field.clear();
    this.weather.clear();
    this.air.clear();
    this.rain.clear();
    this.litter.clear();
    this.places.clear();
    this.bulletins.clear();
    this.sound.silence();
    this.flush();
    this.renew();
  }

  samples(): THREE.Object3D { return this.stage.samples(); }

  private get now() {
    const { truck } = this.field, { wind, sand, storm, rain } = this.weather;
    return { hour: this.daylight.hour, wind, sand: Math.max(sand, storm), rain, speed: truck.speed, zombies: this.zombies.enabled, truck: { x: truck.x, z: truck.z, heading: truck.heading } };
  }

  /** Once per image. `driving`: the clock of the events only runs on the road. */
  update(dt: number, vehicle: Vehicle, camera: THREE.Camera, driving: boolean, inside: boolean): void {
    const start = performance.now(), { field } = this, { position, quaternion } = vehicle.body, v = vehicle.chassis.linvel();
    field.dt = dt;
    field.time += dt;
    field.honked += dt;
    field.hour = this.daylight.hour;
    field.night = nightAt(this.daylight.hour);
    field.vehicle = vehicle;
    field.shake *= Math.exp(-dt * 2.6);
    camera.getWorldPosition(field.eye);
    const { truck } = field, half = vehicle.collider.halfExtents()!;
    Object.assign(truck, { x: position.x, y: position.y, z: position.z, vx: v.x, vy: v.y, vz: v.z, speed: Math.hypot(v.x, v.z), heading: vehicle.drawnHeading });
    truck.half.set(half.x, half.y, half.z);
    truck.turn.copy(quaternion);
    const sight = this.terrain.viewDistance;
    this.stage.begin(field.eye, sight);
    this.puffs.begin(field.eye);
    this.puffs.light.copy(this.daylight.tint);
    this.sound.begin(field.eye, truck.heading, inside);
    this.weather.begin();
    if (this.enabled) {
      field.begin();
      const known = field.blocks; // of the last image, for those who come first
      field.blocks = [];
      field.across = known;
      if (driving) this.director.update(dt, this.now, !this.only);
      if (this.only && driving && !this.director.schedule.history.size && this.director.clock > 1) this.director.force(this.only, this.now);
      this.litter.update(field, dt);
      this.places.update(field, dt);
      if (driving) this.bulletins.update(dt, this.director.shown.values(), field);
      else this.bulletins.rest();
      field.end(dt);
      this.weather.update(dt, field.time, this.daylight.hour);
      this.air.update(field, dt, field.scene.fog as THREE.Fog);
      this.rain.update(field, dt, camera);
    }
    this.flush();
    if (field.shake > 0.002) {
      const k = Math.min(1, field.shake) * 0.09, t = field.time;
      camera.position.x += k * Math.sin(t * 57);
      camera.position.y += k * Math.sin(t * 71 + 1);
      camera.rotation.z += k * 0.12 * Math.sin(t * 63 + 2);
    }
    const spent = performance.now() - start;
    this.cost += (spent - this.cost) * 0.05;
    this.worst = Math.max(this.worst * 0.999, spent);
  }

  private flush(): void {
    this.stage.flush();
    this.puffs.flush((this.terrain.viewDistance * 1.4) * 0.94);
    this.sound.end();
  }

  force(type: string, spot?: Partial<Spot>) { return this.director.force(type, this.now, spot); }

  debug() {
    const { director, field } = this;
    return {
      clock: Math.round(director.clock), cost: +this.cost.toFixed(3), worst: +this.worst.toFixed(2), puffs: this.puffs.used, drawn: this.stage.drawn, bodies: field.loose.length,
      shown: [...director.shown.values()].map(({ h }) => `${h.type} ${Math.round(field.away(h.at.x, h.at.z))} m, ${Math.round(director.clock - h.start)} s`),
    };
  }
}
