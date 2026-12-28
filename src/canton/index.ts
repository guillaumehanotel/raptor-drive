import type * as THREE from 'three';
import { loadSkins } from '../architecture/skins';
import type { Stage } from '../labs/stage';
import { atlas, CantonGround, type Atlas } from './ground';
import { Crew } from './crew';
import { CantonLand, fetchLand } from './land';
import { Herds } from './herds';
import { ribbons } from './ribbons';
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
  constructor(readonly stage: Stage, readonly country: Country) {
    this.roads = ribbons(country.land.roads, country.sheets);
    this.herds = new Herds(stage.world, country.crew, country.sheets);
    this.works = new Works(stage, country.land);
    stage.scene.add(this.roads, this.herds.group);
    stage.add(this);
  }
  update(dt: number): void { this.herds.update(this.stage.camera, this.stage.focus, dt); }
  /** All that is around the eye, at once: before the first image, and after a jump. */
  async settle(): Promise<void> {
    const { stage, herds } = this;
    for (let n = 0; n < 200; n++) {
      const left = stage.ground.follow(stage.camera.position, 60);
      herds.update(stage.camera, stage.focus, 0, true);
      if (!left && herds.whole && n > 2) break;
      await new Promise((next) => setTimeout(next, 30));
    }
    herds.update(stage.camera, stage.focus, 0, true);
  }
  get ground(): CantonGround { return this.stage.ground as CantonGround; }
}
export { CantonGround };
