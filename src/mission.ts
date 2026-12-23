import { type Site, SPACING } from './atlas';
import type { World } from './worldgen';

const NEAREST = 10_000; // m
const FARTHEST = 14_000;
const TRIES = 10;

/** Always one place to reach, far away. Entering it draws the next one. */
export class Mission {
  target: Site | null = null;
  private world: World;

  constructor(private readonly terrain: { readonly generator: World }) {
    this.world = terrain.generator;
  }

  /** The place the player picked, until it is reached. */
  choose(site: Site): void {
    this.target = site;
  }

  /** Returns the place reached on this very call, if any. */
  update(x: number, z: number): Site | null {
    if (this.world !== this.terrain.generator) {
      this.world = this.terrain.generator;
      this.target = null; // another desert
    }
    const { target } = this;
    const reached = target && Math.hypot(target.x - x, target.z - z) < target.radius + 20 ? target : null;
    if (reached || !target) this.target = this.draw(x, z);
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
