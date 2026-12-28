import * as THREE from 'three';
import { pace } from '../architecture/pace';
import { Mood, plantMaterial, wallMaterial } from '../architecture/material';
import { loadSkins } from '../architecture/skins';
import type { Stage } from '../labs/stage';
import { Contact } from './contact';
import { atlas, CantonGround, type Atlas } from './ground';
import { Crew } from './crew';
import { CantonLand, fetchLand } from './land';
import { Herds } from './herds';
import { Coach } from '../wagons/coach';
import { Fleet } from '../wagons/fleet';
import { parked } from '../wagons/parked';
import { ribbons } from './ribbons';
import { Mason } from './mason';
import { Sites, type Gear } from './sites';
import { warmPaints } from './warm';
import { Works } from './works';

/** What has to be there before the first image: the land, its threads and its sheets. */
export interface Country { land: CantonLand; crew: Crew; sheets: Atlas }
export async function openCountry(): Promise<Country> {
  const baked = await fetchLand(import.meta.env.BASE_URL), land = new CantonLand(baked), crew = new Crew(baked);
  void loadSkins();
  const sheets = await new Promise<Atlas>((done) => crew.ask({ kind: 'relief' }, (answer) => { if (answer.kind === 'relief') done(atlas(land, answer.normals)); }));
  return { land, crew, sheets };
}

/** The canton on a stage: the ground is already its own (see `groundOf`), here is all that stands on it. */
export class Canton {
  readonly roads: THREE.Group;
  readonly herds: Herds;
  readonly works: Works;
  readonly sites: Sites;
  /** The wagons of the inhabitants, where they left them. */
  readonly fleet: Fleet;
  /** The only one that goes somewhere. */
  readonly coach: Coach;
  /** Dust and lamps of all that people built in the country. The places the player enters have their own. */
  readonly mood = new Mood().set({ uSandy: 0.35, uGrime: 0.4, uMoss: 0 });
  private readonly paints: readonly THREE.Material[];
  private readonly contact: Contact;
  private warmed = false;
  constructor(readonly stage: Stage, readonly country: Country, gear: Gear | null = null) {
    this.roads = ribbons(country.land.roads, country.sheets);
    this.herds = new Herds(stage.world, country.crew, country.sheets);
    const paints = { wall: wallMaterial(this.mood), plant: plantMaterial(this.mood) };
    this.paints = [paints.wall, paints.plant];
    this.works = new Works(stage, country.land, this.mood, paints);
    this.sites = new Sites(this, new Mason(), paints, gear);
    this.fleet = new Fleet(stage.world, this.mood, paints, parked(country.land), (x, z) => country.land.height(x, z));
    this.coach = new Coach(stage, country.land.roads.line('grande-route'), this.mood, paints);
    stage.add(this.coach);
    stage.scene.add(this.roads, this.herds.group, this.fleet.group);
    this.contact = new Contact(stage);
    stage.daylight.lowSun({ sun: 1.45, sky: 0.74 });
    stage.add(this);
  }
  update(dt: number): void {
    const { uClock, uPower } = this.mood.uniforms;
    uClock.value = (uClock.value + dt) % 3600;
    uPower.value = 0.12 + this.stage.daylight.night * 0.9;
    this.herds.update(this.stage.camera, this.stage.focus, dt);
    this.sites.update(dt);
    this.contact.update();
    this.fleet.update(this.stage.camera.position, this.stage.focus);
  }
  /** All that is around the eye, at once: before the first image, and after a jump. */
  async settle(): Promise<void> {
    const { stage, herds } = this, { camera, focus } = stage;
    // The camera only comes with the first image: what is loaded is what is around the player.
    if (stage.mode !== 'orbit' && camera.position.distanceTo(focus) > 60) { camera.position.copy(focus); camera.position.y += 3; }
    // Behind a dark screen: as fast as it goes. Then, while somebody drives, a little per image.
    pace.budget = Infinity;
    if (!this.warmed) { this.warmed = true; await warmPaints(stage, this.paints, () => new Promise((next) => setTimeout(next, 8))); }
    for (let n = 0; n < 900; n++) {
      const left = stage.ground.follow(stage.camera.position, 60), there = this.sites.settle();
      herds.update(stage.camera, stage.focus, 0, true);
      if (!left && there && herds.whole && n > 2) break;
      await new Promise((next) => setTimeout(next, 30));
      if (n === 899) console.warn('Canton, il manque', left, herds.waiting, this.sites.missing);
    }
    herds.update(stage.camera, stage.focus, 0, true);
    pace.budget = 3.5;
  }
  get ground(): CantonGround { return this.stage.ground as CantonGround; }
}
export { CantonGround };
