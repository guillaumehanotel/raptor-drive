import { type Site, SPACING } from './atlas';
import type { Wish } from './journeys';
import type { MapOrder, MapReply, TripOrder, TripReply } from './map-tiles';
import { rankOf } from './site-icons';
import MapWorker from './map.worker?worker';
import type { World } from './worldgen';

const REACH = 2500; // m
const MOST = 6; // places at once
const CLOSE = 120; // m from its edge: the place can be told
const EVERY = 0.5; // s

/** The places worth a detour around the truck. Listing a new district may take 0.2 s: a worker does it. */
export class Surroundings {
  private readonly worker = new MapWorker();
  private readonly districts = new Map<string, Site[]>();
  private world: World | null = null;
  private busy = false;
  private wait = 0;
  private readonly answers: ((stops: Site[]) => void)[] = []; // in the order of the questions
  /** From the nearest to the farthest. */
  places: Site[] = [];
  /** Those the truck is in, or about to enter. */
  close: Site[] = [];

  constructor() {
    this.worker.onmessage = ({ data }: MessageEvent<MapReply | TripReply>) => {
      if ('stops' in data) return this.answers.shift()?.(data.stops);
      this.busy = false;
      this.wait = 0;
      if (this.world?.is(data.seed, data.gen)) this.districts.set(`${data.i},${data.j}`, data.sites.filter((s) => rankOf(s.kind) > 0));
    };
  }

  /** Where to go from here. May take a second. */
  search = (world: World, wish: Wish): Promise<Site[]> => new Promise((answer) => {
    this.answers.push(answer);
    this.worker.postMessage({ seed: world.seed, gen: world.gen, wish } satisfies TripOrder);
  });

  update(world: World, x: number, z: number, dt: number): void {
    if (world !== this.world) {
      this.world = world;
      this.districts.clear();
      this.places = this.close = [];
      this.wait = 0;
    }
    if ((this.wait -= dt) > 0) return;
    this.wait = EVERY;
    const here: [number, number] = [Math.floor(x / SPACING), Math.floor((z + 512) / SPACING)];
    const around = [0, 1, -1].flatMap((a) => [0, 1, -1].map((b) => [here[0] + a, here[1] + b] as const));
    const away = (s: Site) => Math.hypot(s.x - x, s.z - z);
    const known = around.flatMap(([i, j]) => this.districts.get(`${i},${j}`) ?? []);
    this.close = known.filter((s) => away(s) < s.radius + CLOSE);
    this.places = known.filter((s) => away(s) < REACH && away(s) > s.radius).sort((a, b) => away(a) - away(b)).slice(0, MOST);
    if (this.busy) return;
    const next = around.find(([i, j]) => !this.districts.has(`${i},${j}`));
    if (!next) return;
    if (this.districts.size > 60) this.districts.clear();
    this.busy = true;
    this.worker.postMessage({ seed: world.seed, gen: world.gen, i: next[0], j: next[1], step: 0 } satisfies MapOrder);
  }
}
