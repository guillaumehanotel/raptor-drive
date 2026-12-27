import * as THREE from 'three';
import { render, ride as given, trial } from './benchmark';
import type { DriveInput } from './input';
import { stats } from './perf';
import { RideMemory } from './ride-memory';
import { COARSE, sizeOf } from './survey';
import type { Delivery, Order } from './survey.worker';
import SurveyWorker from './survey.worker?worker';
import { nameOf, type Terrain } from './terrain';
import { TileLog } from './tile-log';
import type { Vehicle } from './vehicle';
import { World } from './worldgen';

/**
 * `?bench=ride`: the real game on the real clock, along a way that is always the same. The other scenes of the
 * benchmark advance by one step per image, whatever the time it took: they compare pictures, but they never show
 * what a machine cannot do in time. Here the truck is where it must be at each instant, even when the images are late.
 */
const STEP = 1 / 60;
const GAP = 5; // m between two points of the way
const AXLES = 1.5; // m, from the middle of the truck
const DRAIN = 40; // images after the arrival, for the graphics card to give its last times
const SECOND = 1000;
/** Metres to the side of the road, by metre of the way of world 177: on the sand wherever there is room for it. */
const LINE: [number, number][] = [
  [0, 0], [120, 14], [700, 14], [850, 0], [1400, 0], [1550, 20], [3250, 20], [3400, 0], [5450, 0], [5600, 12],
  [6600, 12], [6750, 0], [9000, 0], [9150, 12], [9950, 12], [10100, 0],
];
const HOME = { seed: 177, gen: 3, way: -1 };
/** Of that same way: open desert on a straight road, bends across the border, then a radar, a fuel station and a railway. */
const STRETCHES = { desert: [0, 4000], border: [4000, 6500], places: [6500, 10000] } as const;

interface Point { x: number; z: number; y: number }
type Times = Record<string, number>;
interface Image {
  /** s since the truck left, negative while it is parked. */
  t: number;
  /** m along the way. */
  at: number;
  ms: number;
  steps: number;
  /** ms of JavaScript, sections or not. */
  main: number;
  loaded: number;
  /** 1 when the ground is as fine as it should be. */
  sharp: number;
  waiting: number;
  pending: number;
  /** Height of the picture drawn, in points. */
  lines: number;
  calls: number;
  triangles: number;
  js: Times;
  /** Filled in a few images later. */
  gpu: Times;
}

const round = (n: number, digits = 2) => Number(n.toFixed(digits));
const share = (n: number, of: number) => (of ? round(n / of, 4) : 0);

export class Ride {
  private readonly path: Point[] = [];
  private readonly images: Image[] = [];
  private readonly log = new TileLog();
  private readonly resources: RideMemory;
  private frames = 0;
  private elapsed = 0;
  private readonly speeds: { t: number; ms: number }[] = [];
  private readonly begun = performance.now();
  private state: 'waiting' | 'riding' | 'arriving' | 'done' = 'waiting';
  /** s played by the physics, and s it never played. */
  private time = 0;
  private lost = 0;
  private steps = 0;
  private started = 0;
  private entered = 0;
  private main = 0;
  private drain = DRAIN;
  private hidden = false;
  private nextWitness = 0;
  private sink = 0;
  private readonly turn = new THREE.Quaternion();
  private readonly basis = new THREE.Matrix4();

  constructor(private readonly terrain: Terrain, private readonly renderer: THREE.WebGLRenderer, private readonly rules: NonNullable<typeof given>) {
    this.resources = new RideMemory(rules.length, new URLSearchParams(location.search).get('memory') === '1');
    this.trace();
    renderer.info.autoReset = false; // several passes draw each image
    document.addEventListener('visibilitychange', () => { this.hidden ||= document.hidden; });
    Object.assign(window, { __rideState: this.state });
  }

  /** Measured in a world of its own: the roads of this one must be discovered on the way, as in the game. */
  private trace(): void {
    const { seed, gen, length, view } = this.rules, { atlas } = new World(seed, gen);
    const road = atlas.nearest(0, 0, 400);
    if (!road) throw new Error('No road near the start of this world');
    const home = seed === HOME.seed && gen === HOME.gen, way = home ? HOME.way : 1, middle: Point[] = [];
    let { at } = road;
    for (let s = 0; s <= length + view; s += GAP) {
      const lane = atlas.follow(road.kind, road.index, at);
      if (!lane) break;
      middle.push({ x: lane.x, z: lane.z, y: lane.y });
      at += way * GAP * lane.stride;
    }
    const last = middle.length - 1;
    middle.forEach((p, k) => {
      const [a, b] = [middle[Math.max(0, k - 1)], middle[Math.min(last, k + 1)]], long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const beside = home ? along(LINE, k * GAP) : 0;
      this.path.push({ x: p.x + ((b.z - a.z) / long) * beside, z: p.z - ((b.x - a.x) / long) * beside, y: p.y });
    });
  }

  private point(at: number): Point {
    const s = Math.min(Math.max(at, 0) / GAP, this.path.length - 1.001), k = Math.floor(s), f = s - k, a = this.path[k], b = this.path[k + 1];
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f };
  }

  private get at(): number { return Math.max(0, this.time + this.lost - this.rules.still) * this.rules.speed; }
  private get leaving(): number { return this.time + this.lost - this.rules.still; }

  /** Once the ground is there, before the clock starts. */
  async prepare(): Promise<void> {
    if (trial.ready) this.terrain.stock = await this.compute();
    // On a long memory run the benchmark must not retain an object per tile or per image.
    if (!this.resources.only) this.terrain.log = this.log;
  }

  /** All the ground of the way, by as many threads as there are, each with its own coarse squares. */
  private async compute(): Promise<Map<string, Delivery>> {
    const { seed, gen, view, length } = this.rules, found = new Map<string, Delivery>(), far = length + this.rules.speed * 3, way = Array.from({ length: Math.ceil(far / 30) + 1 }, (_, k) => this.point(k * 30));
    const squares = this.terrain.squares(way), count = Math.max(1, (navigator.hardwareConcurrency || 4) - 1), shares = Array.from({ length: count }, (): typeof squares => []);
    for (const square of squares) {
      const share = sizeOf(square.layer) / sizeOf(COARSE);
      shares[Math.abs(Math.floor(square.i * share) + Math.floor(square.j * share) * 3) % count].push(square);
    }
    await Promise.all(shares.filter((mine) => mine.length).map((mine) => new Promise<void>((done, fail) => {
      const worker = new SurveyWorker();
      let n = 0;
      const next = () => {
        const [{ layer, i, j }, size] = [mine[n], sizeOf(mine[n].layer)];
        worker.postMessage({ seed, gen, layer, i, j, x: (i + 0.5) * size, z: (j + 0.5) * size, view, slow: 0 } satisfies Order);
      };
      worker.onerror = (e) => fail(new Error(e.message));
      worker.onmessage = ({ data }: MessageEvent<Delivery>) => {
        found.set(nameOf(data.order.layer, data.order.i, data.order.j), data);
        document.querySelector('#loading-text')!.textContent = `Terrain calculé d’avance : ${found.size} / ${squares.length}`;
        if (++n < mine.length) return next();
        worker.terminate();
        done();
      };
      next();
    })));
    return found;
  }

  /** What the player would hold: at rest, then everything the truck has. */
  hold(input: DriveInput): void {
    const going = this.leaving >= 0 && this.rules.speed > 0;
    Object.assign(input, { throttle: going ? 1 : 0, boost: going && this.rules.speed > 50, handbrake: !going, reverse: 0, steer: 0 });
  }

  /** At the start of an image. `real`: s since the last one, `played`: what the game makes of them. */
  begin(real: number, played: number): void {
    this.entered = performance.now();
    this.steps = 0;
    this.lost += real - played;
    if (this.state === 'waiting' && this.leaving >= 0) {
      this.enter('riding');
      this.resources.note(0, this.renderer.info);
    }
    if (this.state === 'riding') {
      this.resources.note(this.at, this.renderer.info);
      if (this.at >= this.rules.length) this.enter('arriving');
    }
    if (this.state === 'arriving' && --this.drain < 0) this.finish();
    if (!this.resources.only && this.leaving >= this.nextWitness) this.witness();
  }

  end(): void { this.main = performance.now() - this.entered; }

  /** Before each step of physics: the truck goes where it must be at that instant. */
  place({ chassis }: Vehicle): void {
    this.time += STEP;
    this.steps++;
    const { at } = this, speed = this.leaving > 0 ? this.rules.speed : 0;
    const here = this.point(at), back = this.point(at - AXLES), front = this.point(at + AXLES);
    const ahead = new THREE.Vector3(front.x - back.x, 0, front.z - back.z).normalize(), left = new THREE.Vector3(ahead.z, 0, -ahead.x);
    const ground = (along: number, across: number) => {
      const x = here.x + ahead.x * along + left.x * across, z = here.z + ahead.z * along + left.z * across;
      return this.terrain.deck(x, z, here.y + 1) ?? this.terrain.height(x, z);
    };
    const [fl, fr, rl, rr] = [ground(AXLES, 0.8), ground(AXLES, -0.8), ground(-AXLES, 0.8), ground(-AXLES, -0.8)];
    ahead.set(ahead.x * 2 * AXLES, (fl + fr - rl - rr) / 2, ahead.z * 2 * AXLES).normalize();
    left.y = (fl + rl - fr - rr) / 2 / 1.6;
    const up = new THREE.Vector3().crossVectors(ahead, left).normalize();
    left.crossVectors(up, ahead);
    chassis.setTranslation({ x: here.x, y: (fl + fr + rl + rr) / 4, z: here.z }, true);
    chassis.setRotation(this.turn.setFromRotationMatrix(this.basis.makeBasis(left, up, ahead)), true);
    chassis.setLinvel({ x: ahead.x * speed, y: ahead.y * speed, z: ahead.z * speed }, true);
    chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  /** The image that ends: its interval, its sections, and the passes of the graphics card, known later. */
  record(ms: number, js: Times, gpu: Times): void {
    const { calls, triangles } = this.renderer.info.render;
    this.renderer.info.reset();
    if (this.state === 'arriving' || this.state === 'done' || !(ms > 0)) return;
    if (this.resources.only) {
      if (this.leaving >= 0) { this.frames++; this.elapsed += ms; }
      return;
    }
    const { terrain } = this;
    this.images.push({
      t: this.leaving, at: this.at, ms, steps: this.steps, main: this.main, loaded: terrain.loadedDistance, sharp: terrain.sharpness, waiting: terrain.waiting, pending: terrain.ordered, lines: this.renderer.domElement.height, calls, triangles, js, gpu,
    });
  }

  /** The same small sum every second: when it takes longer, the processor itself has slowed down. */
  private witness(): void {
    const start = performance.now();
    let sum = 0;
    for (let i = 1; i < 60000; i++) sum += Math.sqrt(i) * ((i * 2654435761) % 97);
    this.sink += sum;
    this.speeds.push({ t: this.leaving, ms: performance.now() - start });
    this.nextWitness = Math.floor(this.leaving) + 1;
  }

  private enter(state: Ride['state']): void {
    this.state = state;
    if (state === 'riding') this.started = performance.now();
    Object.assign(window, { __rideState: state });
  }

  private finish(): void {
    if (this.state === 'done') return;
    this.renderer.setAnimationLoop(null);
    const report = this.report();
    Object.assign(window, { __ride: report });
    this.enter('done');
    const link = document.createElement('a');
    link.textContent = `${report.whole.fps} images/s · télécharger le relevé JSON`;
    link.download = `raptor-ride-${this.rules.seed}.json`;
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }));
    link.style.cssText = 'position:fixed;left:16px;top:16px;z-index:99;padding:8px 12px;background:#000c;color:#fff;pointer-events:auto';
    document.body.append(link);
  }

  private report() {
    const gl = this.renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
    const header = {
      date: new Date().toISOString(), version: VERSION, url: location.href, rules: this.rules, trial, render,
      resources: this.resources.report(),
      loading: round((this.started - this.begun) / SECOND - this.rules.still, 1), // s from the ground in place to the start
      device: {
        gpu: String(gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)), userAgent: navigator.userAgent, cores: navigator.hardwareConcurrency,
        screen: `${window.innerWidth}×${window.innerHeight} @${devicePixelRatio}`, drawn: `${this.renderer.domElement.width}×${this.renderer.domElement.height}`, hidden: this.hidden,
      },
    };
    if (this.resources.only) {
      const seconds = this.elapsed / SECOND;
      return { ...header, whole: { images: this.frames, seconds: round(seconds), fps: seconds > 0 ? round(this.frames / seconds, 1) : 0 } };
    }
    const home = this.rules.seed === HOME.seed && this.rules.gen === HOME.gen;
    const parts = home ? Object.fromEntries(Object.entries(STRETCHES).filter(([, [from]]) => from < this.rules.length).map(([name, [from, to]]) => [name, this.sum((i) => i.t >= 0 && i.at >= from && i.at < to)])) : {};
    const columns = (key: 'js' | 'gpu') => {
      const names = [...new Set(this.images.flatMap((i) => Object.keys(i[key])))];
      return Object.fromEntries(names.map((name) => [name, this.images.map((i) => (name in i[key] ? round(i[key][name]) : null))]));
    };
    return {
      ...header, still: this.sum((i) => i.t < 0 && i.t > -this.rules.still + 1), whole: this.sum((i) => i.t >= 0), ...parts,
      witness: this.speeds.map(({ ms }) => round(ms)),
      images: {
        t: this.images.map((i) => round(i.t, 3)), at: this.images.map((i) => round(i.at, 1)), ms: this.images.map((i) => round(i.ms)), steps: this.images.map((i) => i.steps),
        main: this.images.map((i) => round(i.main)), loaded: this.images.map((i) => Math.round(i.loaded)), sharp: this.images.map((i) => round(i.sharp)), waiting: this.images.map((i) => i.waiting), pending: this.images.map((i) => i.pending),
        lines: this.images.map((i) => i.lines), calls: this.images.map((i) => i.calls), triangles: this.images.map((i) => i.triangles), js: columns('js'), gpu: columns('gpu'),
      },
      tiles: this.log.tiles.map((t) => [t.key, ...[t.asked, t.computed, t.placed, t.gone].map((at) => (at ? round((at - this.started) / SECOND, 3) : null)), round(t.ms, 1), Number.isFinite(t.closest) ? Math.round(t.closest) : null, Number(t.urgent)]),
    };
  }

  private sum(within: (image: Image) => boolean) {
    const images = this.images.filter(within), ms = images.reduce((s, i) => s + i.ms, 0), seconds = ms / SECOND;
    if (!images.length) return { images: 0, seconds: 0, fps: 0 };
    const steps = images.reduce((s, i) => s + i.steps, 0), [from, to] = [images[0].t, images.at(-1)!.t + images.at(-1)!.ms / SECOND];
    const during = (at: number) => at && (at - this.started) / SECOND >= from && (at - this.started) / SECOND < to;
    const computed = this.log.tiles.filter((t) => during(t.computed)), placed = this.log.tiles.filter((t) => during(t.placed)), gone = this.log.tiles.filter((t) => during(t.gone));
    const cost = computed.reduce((s, t) => s + t.ms, 0), timed = images.filter((i) => 'scene' in i.gpu);
    const sections = (key: 'js' | 'gpu', of: Image[]) => Object.fromEntries([...new Set(of.flatMap((i) => Object.keys(i[key])))].map((name) => {
      const { mean, p95, max } = stats(of.map((i) => i[key][name] ?? 0));
      return [name, { mean, p95, max }] as const;
    }).sort((a, b) => b[1].mean - a[1].mean));
    return {
      images: images.length, seconds: round(seconds), fps: round(images.length / seconds, 1), ms: stats(images.map((i) => i.ms)),
      over70: images.filter((i) => i.ms > 70).length, over100: images.filter((i) => i.ms > 100).length,
      /** Time of the game over real time. */
      simulated: share(steps * STEP, seconds), steps: stats(images.map((i) => i.steps)),
      /** Share of the time with the ground complete up to the view distance. */
      covered: share(images.filter((i) => i.loaded >= this.rules.view).reduce((s, i) => s + i.ms, 0), ms), loaded: { least: Math.round(Math.min(...images.map((i) => i.loaded))), mean: Math.round(images.reduce((s, i) => s + i.loaded, 0) / images.length) },
      /** Share of the time with every level of ground drawn as far as it should be, and the worst moment. */
      sharp: { time: share(images.filter((i) => i.sharp > 0.99).reduce((s, i) => s + i.ms, 0), ms), least: round(Math.min(...images.map((i) => i.sharp))) },
      ground: {
        /** ms of computing thread by second of driving. */
        cost: round(cost / seconds, 1), computed: round(computed.length / seconds), placed: round(placed.length / seconds), tile: computed.length ? stats(computed.map((t) => t.ms)) : null,
        urgent: placed.filter((t) => t.urgent).length, unseen: gone.filter((t) => t.closest >= t.reach).length, forgotten: gone.filter((t) => !t.placed).length,
        /** ms from the moment a thread takes the tile to the moment it is there. */
        delay: placed.length ? stats(placed.map((t) => t.placed - t.asked)) : null, waiting: Math.max(...images.map((i) => i.waiting)), pending: Math.max(...images.map((i) => i.pending)),
      },
      main: stats(images.map((i) => i.main)), js: sections('js', images),
      gpu: timed.length ? { images: timed.length, total: stats(timed.map((i) => Object.values(i.gpu).reduce((a, b) => a + b, 0))), ...sections('gpu', timed) } : null,
      lines: Math.round(images.reduce((s, i) => s + i.lines * i.ms, 0) / ms), calls: Math.round(images.reduce((s, i) => s + i.calls, 0) / images.length), triangles: Math.round(images.reduce((s, i) => s + i.triangles, 0) / images.length),
    };
  }
}

/** A smooth line through a few values. */
function along(line: [number, number][], at: number): number {
  const k = line.findIndex(([s]) => s > at);
  if (k < 0) return line.at(-1)![1];
  if (!k) return line[0][1];
  const [[s0, a], [s1, b]] = [line[k - 1], line[k]];
  return a + (b - a) * THREE.MathUtils.smoothstep(at, s0, s1);
}
