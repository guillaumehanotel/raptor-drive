import type { Site } from './atlas';
import { keyOf } from './journeys';
import { rankOf } from './site-icons';
import type { World } from './worldgen';

export const UNKNOWN = 'Lieu inconnu';

const STORAGE_KEY = 'raptor-drive:places';
const WORLDS = 30; // remembered, the oldest goes first

/** The places the player went to see, world by world. The others are only a question mark. */
export class Discoveries {
  private readonly worlds = new Map<string, string[]>();
  private world: World | null = null;
  private found = new Set<string>();

  constructor(private readonly terrain: { readonly generator: World }) {
    try {
      for (const [world, places] of JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as [string, string[]][]) this.worlds.set(world, places);
    } catch { /* nothing seen yet */ }
  }

  /** What belongs to the road (bridges, tunnels…) is no mystery. */
  knows(site: Site): boolean {
    return !rankOf(site.kind) || this.here.has(keyOf(site));
  }

  /** Those of this desert, by name: see `keyOf`. */
  list = (): string[] => [...this.here];

  /** Returns whether it is a new one. */
  add(site: Site): boolean {
    if (this.knows(site)) return false;
    const found = this.here.add(keyOf(site)), { seed, gen } = this.terrain.generator, world = `${gen}:${seed}`;
    this.worlds.delete(world); // back at the end: the latest
    this.worlds.set(world, [...found]);
    for (const old of this.worlds.keys()) if (this.worlds.size > WORLDS) this.worlds.delete(old);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.worlds]));
    return true;
  }

  private get here(): Set<string> {
    const { generator } = this.terrain;
    if (this.world !== generator) {
      this.world = generator;
      this.found = new Set(this.worlds.get(`${generator.gen}:${generator.seed}`));
    }
    return this.found;
  }
}
