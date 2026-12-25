import type { Site } from './atlas';
import type { Trip, Wish } from './journeys';
import type { World } from './worldgen';

const AGAIN = 1500; // m driven before asking again, when nothing was found

/** Where to go: a place the player picked, a trip through several, or if they like, always a place far away. */
export class Mission {
  /** What is left of it, the next one first. */
  stops: Site[] = [];
  trip: Trip | null = null;
  /** Places of the trip, those reached included. */
  total = 0;
  /** The trip being looked for. */
  searching: Trip | null = null;
  private suggests = false;
  private suggested = false; // the target was drawn, not picked
  private world: World;
  private asked = 0; // only the last question counts
  private asking = false;
  private readonly rolls = new Map<Trip | null, number>();
  private tried: { x: number; z: number } | null = null;

  /** `search` answers later: it may take a second. */
  constructor(private readonly terrain: { readonly generator: World }, private readonly search: (world: World, wish: Wish) => Promise<Site[]>, private readonly known: () => string[] = () => []) {
    this.world = terrain.generator;
  }

  get target(): Site | null { return this.stops[0] ?? null; }

  /** Whether another one is drawn as soon as there is none. */
  suggest(suggests: boolean): void {
    this.suggests = suggests;
    this.tried = null;
    if (suggests) return;
    if (this.suggested) this.set([]);
    else if (!this.searching) this.forget();
  }

  /** The place the player picked, until it is reached or picked again. */
  choose(site: Site): void {
    const { target } = this;
    this.set(target && target.x === site.x && target.z === site.z ? [] : [site]);
  }

  /** Off to several places. The same trip again: no longer. */
  async leave(trip: Trip, x: number, z: number): Promise<void> {
    if (this.trip === trip || this.searching === trip) return this.set([]);
    this.set([]);
    this.searching = trip;
    await this.ask(trip, x, z);
  }

  /** Whatever is being looked for comes too late. */
  private forget(): void {
    this.asked++;
    this.asking = false;
    this.searching = null;
  }

  private set(stops: Site[], trip: Trip | null = null, suggested = false): void {
    this.forget();
    this.stops = stops;
    this.trip = stops.length ? trip : null;
    this.total = stops.length;
    this.suggested = suggested;
  }

  private async ask(trip: Trip | null, x: number, z: number): Promise<void> {
    const question = ++this.asked, roll = this.rolls.get(trip) ?? 0;
    this.asking = true;
    this.rolls.set(trip, roll + 1);
    let stops: Site[] = [];
    try { stops = await this.search(this.world, { trip, x, z, roll, known: this.known() }); } catch (e) { console.error('No trip found', e); }
    if (question === this.asked) this.set(stops, trip, !trip);
  }

  /** Returns the place reached on this very call, if any. */
  update(x: number, z: number): Site | null {
    if (this.world !== this.terrain.generator) {
      this.world = this.terrain.generator;
      this.set([]); // another desert
      this.rolls.clear();
      this.tried = null;
    }
    const { target } = this;
    const reached = target && Math.hypot(target.x - x, target.z - z) < target.radius + 20 ? target : null;
    if (reached) {
      this.stops = this.stops.slice(1);
      if (!this.stops.length) this.trip = null;
      this.tried = null;
    }
    if (!this.target && this.suggests && !this.asking && !(this.tried && Math.hypot(this.tried.x - x, this.tried.z - z) < AGAIN)) {
      this.tried = { x, z };
      void this.ask(null, x, z);
    }
    return reached;
  }
}
