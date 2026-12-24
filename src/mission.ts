import { type Site, SPACING } from './atlas';
import type { World } from './worldgen';

const NEAREST = 10_000; // m
const FARTHEST = 14_000;
const TRIES = 10;

/** The place to reach: the one the player picked, or if they like, always one far away. */
export class Mission {
  target: Site | null = null;
  private suggests = false;
  private suggested = false; // the target was drawn, not picked
  private world: World;

  constructor(private readonly terrain: { readonly generator: World }) {
    this.world = terrain.generator;
  }

  /** Whether another one is drawn as soon as there is none. */
  suggest(suggests: boolean): void {
    this.suggests = suggests;
    if (!suggests && this.suggested) this.target = null;
  }

  /** The place the player picked, until it is reached or picked again. */
  choose(site: Site): void {
    const { target } = this;
    this.target = target && target.x === site.x && target.z === site.z ? null : site;
    this.suggested = false;
  }

  /** Returns the place reached on this very call, if any. */
  update(x: number, z: number): Site | null {
    if (this.world !== this.terrain.generator) {
      this.world = this.terrain.generator;
      this.target = null; // another desert
    }
    const { target } = this;
    const reached = target && Math.hypot(target.x - x, target.z - z) < target.radius + 20 ? target : null;
    if (reached) this.target = null;
    if (!this.target && this.suggests) {
      this.target = this.draw(x, z);
      this.suggested = true;
    }
    return reached;
  }

  /** One district per try: computing the whole ring would freeze a frame. */
  private draw(x: number, z: number): Site | null {
    let spare: Site | null = null;
    let reach = 0;
    for (let n = 0; n < TRIES; n++) {
      const angle = Math.random() * Math.PI * 2;
      const far = NEAREST + 500 + Math.random() * (FARTHEST - NEAREST - 1000);
      const [px, pz] = [x + Math.cos(angle) * far, z + Math.sin(angle) * far];
      const sites = this.world.atlas.places(Math.floor(px / SPACING), Math.floor((pz + 512) / SPACING));
      const fit = sites.filter((s) => {
        const d = Math.hypot(s.x - x, s.z - z);
        if (d > reach && d < FARTHEST) [reach, spare] = [d, s];
        return d >= NEAREST && d <= FARTHEST;
      });
      if (fit.length) return fit[Math.floor(Math.random() * fit.length)];
    }
    return spare;
  }
}
