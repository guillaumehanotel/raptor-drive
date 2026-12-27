import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { render } from './benchmark';
import { pure, sharesOf } from './biome-map';
import { CLOUDS, CLOUD_SHADE_GLSL } from './clouds';
import { dimSun, SUN_HOUR, SUNLIT_GLSL } from './ground';
import { hash, perlin } from './noise';
import { BREEZE, SWAY_GLSL } from './wind';
import { linkSky, SKY } from './sky';
import { newProbe, type Terrain } from './terrain';
import { groundColor } from './tones';

/**
 * What lies and grows on the ground right around the eye: stones with a shape and a shadow, tufts of dry grass.
 * Nothing to hit and nothing to remember: a pure function of the place, drawn within a few dozen meters, so that the
 * ground in front of the camera is a place and not a slab.
 */
const REACH = 56; // m, nothing shows further
const FADE = 14; // m, over which things grow out of the ground as one comes
const HASTE = 6; // cells filled per image, the closest first
const SCRUB = 240; // m, as far as shrubs show: they are what a plain is made of, seen from the road
const LEAFY = 70; // m: closer than that a shrub has all its leaves, further it is its outline
const MOST = { stones: 1400, pebbles: 2000, tufts: 1400, shrubs: 420, scrub: 2400 };
const CASTING = { stones: 27, pebbles: 13, shrubs: 27 }; // m, as far as they throw a shadow: no further than the shadows of the sun are drawn around the truck

/** A grid of cells around the eye: what each one holds is drawn once, when it comes in reach. */
interface Layer {
  kind: 'pebbles' | 'stones' | 'tufts' | 'shrubs';
  cell: number; // m
  haste: number; // cells filled per image
  ring: number; // cells around the one of the eye
  tries: number; // per cell, most of them give nothing
  span: number;
  /** Every cell of the window from that of the eye, x then z, the closest first. */
  order: Int16Array;
  /** The cell of the eye when the whole window was last found full: nothing to look for until it changes. */
  full: [i: number, j: number];
  /** For each slot of the window, the cell it holds: a cell keeps its slot as long as it is in reach. */
  held: Int32Array;
  counts: Uint8Array;
  matrices: Float32Array;
  colors: Float32Array;
  lights: Float32Array;
}
const layer = (kind: Layer['kind'], cell: number, ring: number, tries: number, haste = HASTE): Layer => {
  const span = 2 * ring + 1, slots = span * span * tries;
  const order = Array.from({ length: span * span }, (_, k) => [k % span - ring, Math.floor(k / span) - ring]).sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
  return { kind, cell, haste, ring, tries, span, order: Int16Array.from(order.flat()), full: [NaN, NaN], held: new Int32Array(span * span * 2).fill(1 << 30), counts: new Uint8Array(span * span), matrices: new Float32Array(slots * 16), colors: new Float32Array(slots * 3), lights: new Float32Array(slots * 2) };
};

/**
 * Per desert, in the order of BIOMES: how stony its open ground is, how grassy, and the color of its dry grass; then
 * how thick its scrub is at its thickest, and the color of its leaves.
 */
const KINDS = [
  { stones: 0.35, tufts: 0.3, straw: [0.36, 0.29, 0.12], shrubs: 0.14, leaf: [0.22, 0.21, 0.06] }, // Sahara
  { stones: 1, tufts: 0.9, straw: [0.33, 0.3, 0.14], shrubs: 1, leaf: [0.21, 0.23, 0.035] }, // Mojave: creosote, as far as one sees
  { stones: 0.6, tufts: 1.5, straw: [0.56, 0.43, 0.11], shrubs: 0.4, leaf: [0.2, 0.22, 0.12] }, // Outback: spinifex, gold on the red earth, and grey saltbush
  { stones: 1.3, tufts: 0.06, straw: [0.3, 0.26, 0.14], shrubs: 0, leaf: [0.3, 0.26, 0.14] }, // Atacama: nothing grows
  { stones: 0.3, tufts: 0.7, straw: [0.44, 0.37, 0.15], shrubs: 0.1, leaf: [0.24, 0.23, 0.07] }, // Namib
  { stones: 0.9, tufts: 0.8, straw: [0.37, 0.3, 0.12], shrubs: 0.6, leaf: [0.17, 0.2, 0.08] }, // Arizona: sage between the cactuses
];

interface Batch {
  mesh: THREE.InstancedMesh;
  light: THREE.InstancedBufferAttribute;
  layers: Layer[];
  /** m: closer than that, they throw a shadow. */
  reach: number;
  /** How many of those drawn throw a shadow: they come first. */
  casting: number;
  /** A cell of it was filled or emptied: its list is made again and sent to the card, and only its own. */
  stale: boolean;
}

/** What crosses the land and leaves it as it was. */
const SPANS = new Set<string>(['bridge', 'broken', 'tunnel', 'pipe', 'aqueduct', 'interchange', 'rail', 'portal']);

export class Cover {
  private readonly stones: Batch;
  private readonly pebbles: Batch;
  private readonly tufts: Batch;
  private readonly shrubs: Batch;
  private readonly scrub: Batch;
  private readonly all: Batch[];
  private readonly probe = newProbe();
  private shown = true;
  private world: unknown = null; // the desert the cells were filled from
  /** The yards of the places built around: x, z and the square of their reach, m. No shrub grows in them. */
  private yards: number[] = [];
  private fresh: number[] = [];
  private known = -1; // how many places the terrain had built when they were listed

  constructor(scene: THREE.Scene, private readonly terrain: Terrain) {
    // Small stones are everywhere, and only seen from near: a fine grid, close by. The larger ones show from further.
    // (And they are most of what is drawn: a pebble has a quarter of the faces of a stone.)
    const stone = coverMaterial('stone');
    this.stones = batch(scene, stoneShape(1, 11), stone, MOST.stones, CASTING.stones, [layer('stones', 10, 5, 12)]);
    this.pebbles = batch(scene, stoneShape(0, 5), stone, MOST.pebbles, CASTING.pebbles, [layer('pebbles', 4, 5, 18)]);
    this.tufts = batch(scene, tuftShape(), coverMaterial('tuft'), MOST.tufts, 0, [layer('tufts', 10, 5, 16)]);
    // Shrubs are few and tall: a coarse grid, as far as they tell a thick plain from a bare one. The same ones twice:
    // with all their leaves close by, as an outline further on (each grid draws the same shrubs in the same cell).
    this.shrubs = batch(scene, shrubShape(true), coverMaterial('shrub'), MOST.shrubs, CASTING.shrubs, [layer('shrubs', 20, Math.ceil(LEAFY / 20) + 1, 6, 16)]);
    this.scrub = batch(scene, shrubShape(false), coverMaterial('scrub'), MOST.scrub, 0, [layer('shrubs', 20, SCRUB / 20, 6, 16)]);
    this.all = [this.stones, this.pebbles, this.tufts, this.shrubs, this.scrub];
    // Only the closest throw a shadow: they come first in the list.
    for (const one of [this.stones, this.pebbles, this.shrubs]) {
      const { mesh } = one;
      let all = 0;
      mesh.castShadow = true;
      mesh.onBeforeShadow = () => { all = mesh.count; mesh.count = one.casting; };
      mesh.onAfterShadow = () => { mesh.count = all; };
    }
  }

  /** Another world: nothing of the old one stays. */
  reset(): void {
    for (const batch of this.all) {
      batch.stale = true;
      for (const one of batch.layers) {
        one.held.fill(1 << 30);
        one.counts.fill(0);
        one.full[0] = NaN;
      }
    }
    this.yards.length = 0;
    this.known = -1;
  }

  /**
   * Lists the yards again, when the terrain builds a place: and a shrub cell that was filled before its place came is
   * asked again. (Poles and what spans the land have no yard: scrub grows under a pipeline and over a tunnel.)
   */
  private survey(): void {
    const { yards, fresh } = this;
    this.known = this.terrain.installed.sites;
    fresh.length = 0;
    for (const { site } of this.terrain.loadedSites()) if (site.radius >= 20 && site.length === undefined && !SPANS.has(site.kind)) fresh.push(site.x, site.z, (site.radius + 5) ** 2);
    for (let n = 0; n < fresh.length; n += 3) {
      let old = false;
      for (let k = 0; k < yards.length && !old; k += 3) old = yards[k] === fresh[n] && yards[k + 1] === fresh[n + 1];
      if (old) continue;
      for (let b = 3; b < this.all.length; b++) for (const grid of this.all[b].layers) {
        const { held, counts, cell } = grid, reach = (Math.sqrt(fresh[n + 2]) + cell) ** 2;
        for (let slot = 0; slot < counts.length; slot++) {
          if (held[slot * 2] === 1 << 30 || ((held[slot * 2] + 0.5) * cell - fresh[n]) ** 2 + ((held[slot * 2 + 1] + 0.5) * cell - fresh[n + 1]) ** 2 > reach) continue;
          held[slot * 2] = 1 << 30;
          counts[slot] = 0;
          grid.full[0] = NaN;
          this.all[b].stale = true;
        }
      }
    }
    this.yards = fresh;
    this.fresh = yards;
  }

  private yard(x: number, z: number): boolean {
    const { yards } = this;
    for (let n = 0; n < yards.length; n += 3) if ((x - yards[n]) ** 2 + (z - yards[n + 1]) ** 2 < yards[n + 2]) return true;
    return false;
  }

  /** One of each, drawn once under the loading screen: the card prepares a shader the first time it is used. */
  samples(): THREE.Object3D {
    const root = new THREE.Group();
    for (const { mesh } of this.all) {
      const one = new THREE.InstancedMesh(mesh.geometry, mesh.material, 1);
      one.castShadow = mesh.castShadow;
      one.frustumCulled = false;
      root.add(one);
    }
    return root;
  }

  /** Follows the eye: a few cells are filled per image, the closest first. */
  update(x: number, z: number): void {
    const on = render.cover && render.props;
    if (on !== this.shown) {
      this.shown = on;
      for (const { mesh } of this.all) mesh.visible = on && mesh.count > 0;
    }
    if (!on) return;
    // Another desert under the same place: nothing of the old one stays.
    if (this.world !== this.terrain.generator) { this.world = this.terrain.generator; this.reset(); }
    if (this.known !== this.terrain.installed.sites) this.survey();
    for (const one of this.all) {
      for (const grid of one.layers) {
        const ci = Math.floor(x / grid.cell), cj = Math.floor(z / grid.cell), { span, held, order, full } = grid;
        if (full[0] === ci && full[1] === cj) continue;
        let done = 0, k = 0;
        for (; k < order.length; k += 2) {
          const i = ci + order[k], j = cj + order[k + 1], slot = wrap(j, span) * span + wrap(i, span);
          if (held[slot * 2] === i && held[slot * 2 + 1] === j) continue;
          if (done++ === grid.haste || !this.fill(grid, slot, i, j)) break;
          one.stale = true;
        }
        if (k === order.length) { full[0] = ci; full[1] = cj; }
      }
      if (one.stale) {
        one.stale = false;
        gather(one, x, z);
      }
    }
  }

  /** What a cell holds. False if its ground is not there yet: asked again later. */
  private fill(grid: Layer, slot: number, i: number, j: number): boolean {
    const { terrain, probe } = this, { kind, cell, tries, matrices, colors, lights } = grid, world = terrain.generator, seed = world.seed * 1000 + 830 + (kind === 'pebbles' ? 0 : kind === 'stones' ? 3 : kind === 'tufts' ? 7 : 11);
    const mx = (i + 0.5) * cell, mz = (j + 0.5) * cell, far = kind === 'shrubs';
    // (What is seen from far stands on the finest ground only: laid on a coarse sheet, it would float or sink when the fine one comes.)
    if (!terrain.probe(mx, mz, probe) || (far && probe.sheet!.level > 0)) return false;
    const shares = probe.sheet ? sharesOf(probe.sheet, probe.point) : pure(0), dunes = world.region(mx, mz).kind.form === 'sand';
    const sand = groundColor(0, probe.salt, probe.gravel, probe.heat, shares), rock = groundColor(1, 0, 0, probe.heat, shares);
    let stony = 0, grassy = 0, bushy = 0, straw0 = 0, straw1 = 0, straw2 = 0, leaf0 = 0, leaf1 = 0, leaf2 = 0;
    for (let n = 0; n < KINDS.length; n++) {
      const share = shares[n], desert = KINDS[n];
      if (!share) continue;
      stony += share * desert.stones;
      grassy += share * desert.tufts;
      bushy += share * desert.shrubs;
      straw0 += share * desert.straw[0];
      straw1 += share * desert.straw[1];
      straw2 += share * desert.straw[2];
      leaf0 += share * desert.leaf[0];
      leaf1 += share * desert.leaf[1];
      leaf2 += share * desert.leaf[2];
    }
    // Scrub covers whole districts and leaves others bare, and stands in thickets within: a plain is never evenly dotted.
    const district = far ? THREE.MathUtils.smoothstep(perlin(mx / 330, mz / 330, world.seed * 1000 + 833), -0.3, 0.12) : 0, thicket = far ? THREE.MathUtils.smoothstep(perlin(mx / 52, mz / 52, world.seed * 1000 + 834), -0.32, 0.3) : 0;
    // Stones lie in fields and grass grows in patches, with bare ground between them: an even sprinkle would be a pattern.
    const field = THREE.MathUtils.smoothstep(perlin(mx / 46, mz / 46, world.seed * 1000 + 831), -0.15, 0.35), patch = THREE.MathUtils.smoothstep(perlin(mx / 34, mz / 34, world.seed * 1000 + 832), 0, 0.4);
    let count = 0;
    for (let n = 0; n < tries; n++) {
      const a = i * 31 + n, b = j * 37, x = (i + roll(a, b, 0, seed)) * cell, z = (j + roll(a, b, 1, seed)) * cell, at = slot * tries + count;
      if (!terrain.probe(x, z, probe) || probe.route > 0.02) continue;
      if (far) {
        if (probe.sheet!.level > 0) return false;
        if (probe.salt > 0.15 || probe.steep > 0.5 || this.yard(x, z)) continue;
        if (roll(a, b, 2, seed) >= (0.08 + 0.92 * district) * (0.4 + 0.6 * thicket) * (0.6 + 0.4 * probe.gravel) * (1 - probe.rock) * bushy * (dunes ? 0.12 : 1)) continue;
        // Many of a metre, a few as tall as a man: and one in nine is dead, grey as old straw.
        const size = 0.85 + 1.7 * roll(a, b, 3, seed) ** 2.2, tone = 0.8 + 0.4 * roll(a, b, 4, seed), dry = roll(a, b, 7, seed) < 0.11, girth = size * (1.1 + 0.5 * roll(a, b, 6, seed));
        turn.setFromEuler(euler.set(0, roll(a, b, 5, seed) * Math.PI * 2, 0));
        matrix.compose(position.set(x, probe.height - 0.03 * size, z), turn, scale.set(girth, size, girth));
        colors[at * 3] = tone * (0.88 * (dry ? 0.5 * straw0 : leaf0) + 0.12 * sand[0]);
        colors[at * 3 + 1] = tone * (0.88 * (dry ? 0.5 * straw1 : leaf1) + 0.12 * sand[1]);
        colors[at * 3 + 2] = tone * (0.88 * (dry ? 0.5 * straw2 : leaf2) + 0.12 * sand[2]);
      } else if (kind === 'tufts') {
        if (probe.salt > 0.2 || probe.steep > 0.45) continue;
        // Dunes move: little grows on them.
        if (roll(a, b, 2, seed) >= (0.03 + 0.97 * patch) * (0.45 + 0.55 * probe.gravel) * (1 - probe.rock) * grassy * (dunes ? 0.3 : 1)) continue;
        const size = 0.3 + 0.45 * roll(a, b, 3, seed) ** 2, tone = 0.8 + 0.4 * roll(a, b, 4, seed);
        turn.setFromEuler(euler.set(0, roll(a, b, 5, seed) * Math.PI * 2, 0));
        matrix.compose(position.set(x, probe.height - 0.02, z), turn, scale.set(size * 1.25, size * (0.75 + 0.5 * roll(a, b, 6, seed)), size * 1.25));
        // Dry grass takes some of the color of the dust that covers it.
        colors[at * 3] = tone * (0.75 * straw0 + 0.25 * sand[0]);
        colors[at * 3 + 1] = tone * (0.75 * straw1 + 0.25 * sand[1]);
        colors[at * 3 + 2] = tone * (0.75 * straw2 + 0.25 * sand[2]);
      } else {
        if (probe.salt > 0.35 || probe.steep > 0.55) continue;
        // Gravel is made of them, the foot of a cliff sheds them, and open sand keeps a few where they gather. Nothing lies on a dune for long.
        const ground = 0.1 + 0.85 * probe.gravel + 0.4 * probe.rock, chance = kind === 'pebbles' ? (0.12 + 0.88 * field) * ground : (0.06 + 0.8 * field) * (0.25 + 0.75 * ground);
        if (roll(a, b, 2, seed) >= chance * stony * (dunes ? 0.08 : 1)) continue;
        // Many small ones for a few large ones.
        const size = kind === 'pebbles' ? 0.05 + 0.17 * roll(a, b, 3, seed) ** 2.5 : 0.2 + 0.5 * roll(a, b, 3, seed) ** 3;
        const flat = 0.7 + 0.6 * roll(a, b, 4, seed), tone = 0.62 + 0.3 * roll(a, b, 5, seed), share = 0.3 + 0.5 * roll(a, b, 6, seed);
        turn.setFromEuler(euler.set((roll(a, b, 7, seed) - 0.5) * 0.6, roll(a, b, 8, seed) * Math.PI * 2, (roll(a, b, 9, seed) - 0.5) * 0.6));
        matrix.compose(position.set(x, probe.height - 0.1 * size * flat, z), turn, scale.set(size * (0.8 + 0.5 * roll(a, b, 10, seed)), size * flat, size * (0.8 + 0.5 * roll(a, b, 11, seed))));
        // The rock of the place, darkened and dulled by the sun, under some of its dust.
        const r = sand[0] + (rock[0] - sand[0]) * share, g = sand[1] + (rock[1] - sand[1]) * share, bl = sand[2] + (rock[2] - sand[2]) * share, grey = 0.3 * r + 0.59 * g + 0.11 * bl;
        colors[at * 3] = tone * (r + 0.25 * (grey - r));
        colors[at * 3 + 1] = tone * (g + 0.25 * (grey - g));
        colors[at * 3 + 2] = tone * (bl + 0.25 * (grey - bl));
      }
      matrix.toArray(matrices, at * 16);
      lights[at * 2] = probe.from;
      lights[at * 2 + 1] = probe.to;
      count++;
    }
    grid.counts[slot] = count;
    grid.held[slot * 2] = i;
    grid.held[slot * 2 + 1] = j;
    return true;
  }
}

/** A draw between 0 and 1, the same for the same numbers. */
const roll = (a: number, b: number, k: number, seed: number) => hash(a, b + k * 7919, seed) / 4294967296;
const wrap = (n: number, span: number) => ((n % span) + span) % span;
const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler();

function batch(scene: THREE.Scene, shape: THREE.BufferGeometry, material: THREE.Material, most: number, reach: number, layers: Layer[]): Batch {
  const light = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2);
  shape.setAttribute('instanceLight', light);
  const mesh = new THREE.InstancedMesh(shape, material, most);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3);
  mesh.receiveShadow = true;
  // They are all around the eye: testing each against the view would cost more than drawing them.
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, light, layers, reach, casting: 0, stale: false };
}

/** Puts side by side what the cells in reach hold: the card draws the first ones of the list. Those close enough to throw a shadow come first. */
function gather(batch: Batch, x: number, z: number): void {
  const { mesh, light, layers, reach } = batch;
  const most = mesh.instanceMatrix.count, to = mesh.instanceMatrix.array as Float32Array, tint = mesh.instanceColor!.array as Float32Array, hours = light.array as Float32Array;
  let n = 0;
  for (const close of [true, false]) {
    for (const { cell, ring, span, tries, held, counts, matrices, colors, lights } of layers) {
      const ci = Math.floor(x / cell), cj = Math.floor(z / cell);
      for (let dj = -ring; dj <= ring; dj++) for (let di = -ring; di <= ring; di++) {
        const i = ci + di, j = cj + dj, slot = wrap(j, span) * span + wrap(i, span), count = Math.min(counts[slot], most - n), from = slot * tries;
        if (!count || held[slot * 2] !== i || held[slot * 2 + 1] !== j) continue;
        if ((Math.max(Math.abs((i + 0.5) * cell - x), Math.abs((j + 0.5) * cell - z)) < reach) !== close) continue;
        to.set(matrices.subarray(from * 16, (from + count) * 16), n * 16);
        tint.set(colors.subarray(from * 3, (from + count) * 3), n * 3);
        hours.set(lights.subarray(from * 2, (from + count) * 2), n * 2);
        n += count;
      }
    }
    if (close) batch.casting = n;
  }
  mesh.count = n;
  mesh.visible = n > 0;
  // Only what is drawn goes to the card: most of the room is for the thickest places.
  for (const values of [mesh.instanceMatrix, mesh.instanceColor!, light]) {
    values.clearUpdateRanges();
    values.addUpdateRange(0, n * values.itemSize);
    values.needsUpdate = n > 0;
  }
}

/** A stone one m across, lying on y = 0: a ball cut by a few planes, as rock breaks, darker where it meets the ground. */
function stoneShape(detail: number, cuts: number): THREE.BufferGeometry {
  const ball = mergeVertices(new THREE.IcosahedronGeometry(0.5, detail).deleteAttribute('uv').deleteAttribute('normal')), at = ball.getAttribute('position') as THREE.BufferAttribute;
  const point = new THREE.Vector3(), cut = new THREE.Vector3();
  for (let n = 0; n < cuts; n++) {
    const draw = (k: number) => roll(n, 0, k, 4711);
    cut.set(draw(0) * 2 - 1, draw(1) * 1.3 - 0.4, draw(2) * 2 - 1).normalize();
    // (Cut less from above: a stone stands, a slab is something else.)
    const depth = 0.22 + 0.2 * draw(3) + 0.14 * Math.max(0, cut.y);
    for (let v = 0; v < at.count; v++) {
      const over = point.fromBufferAttribute(at, v).dot(cut) - depth;
      if (over > 0) at.setXYZ(v, point.x - over * cut.x, point.y - over * cut.y, point.z - over * cut.z);
    }
  }
  // The lower part is in the ground.
  for (let v = 0; v < at.count; v++) at.setY(v, Math.max(at.getY(v), -0.1) + 0.1);
  // Faces, not a pebble from a river: the material lights each one flat. Corners stay shared: five times fewer points to move.
  const shades = new Float32Array(at.count * 3);
  for (let v = 0; v < at.count; v++) shades.fill(0.55 + 0.45 * THREE.MathUtils.smoothstep(at.getY(v), 0, 0.25), v * 3, v * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  ball.computeVertexNormals(); // (for the bias of the shadows only)
  return ball;
}

/** A tuft one m tall: blades that leave upright and bend away from its middle, darker at the foot, no two of the same tone. */
function tuftShape(): THREE.BufferGeometry {
  const BLADES = 22, points: number[] = [], shades: number[] = [], normals: number[] = [], index: number[] = [];
  for (let n = 0; n < BLADES; n++) {
    const draw = (k: number) => roll(n, 0, k, 2203);
    const way = (n + draw(0)) / BLADES * Math.PI * 2 * 2.4, out = [Math.cos(way), Math.sin(way)], side = [-out[1], out[0]];
    const foot = 0.1 * draw(1), lean = 0.1 + 0.8 * draw(2) ** 1.4, length = 0.45 + 0.55 * draw(3), wide = 0.028 + 0.022 * draw(4), dye = 0.72 + 0.45 * draw(5), first = points.length / 3;
    // Foot, knee and tip.
    const spine = [[foot, 0], [foot + 0.22 * lean * length, 0.55 * length], [foot + lean * length, length * (1 - 0.35 * lean)]];
    for (let k = 0; k < 3; k++) {
      const [away, up] = spine[k], half = k === 2 ? 0 : wide * (k ? 0.9 : 1), tone = dye * (0.3 + 0.8 * (up / length));
      for (const s of k === 2 ? [0] : [-1, 1]) {
        points.push(out[0] * away + side[0] * half * s, up, out[1] * away + side[1] * half * s);
        normals.push(out[0] * 0.3, 0.95, out[1] * 0.3);
        shades.push(tone, tone, tone);
      }
    }
    index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2, first + 2, first + 3, first + 4);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  shape.setIndex(index);
  return shape;
}

/**
 * A shrub one m tall: a dark heart, and sprays of leaves that leave it on every side, the darkest below; a few long
 * twigs stand out of them. Lit as one round volume, as a painter would: leaf by leaf it would glitter.
 * (`fine`: with all its leaves, some hundred and fifty triangles, for the few close by; else its outline, some
 * thirty, for the hundreds seen from far.)
 */
function shrubShape(fine: boolean): THREE.BufferGeometry {
  const SPRAYS = fine ? 10 : 9, LEAVES = fine ? 6 : 1, TWIGS = fine ? 8 : 0, HEART = [0, 0.4, 0], points: number[] = [], shades: number[] = [], normals: number[] = [], index: number[] = [];
  /** Lit from the heart outward, and from above. */
  const point = (x: number, y: number, z: number, tone: number): number => {
    const far = Math.hypot(x, y - HEART[1], z) || 1, nx = x / far, ny = (y - HEART[1]) / far + 0.45, nz = z / far, long = Math.hypot(nx, ny, nz);
    points.push(x, Math.max(0.01, y), z);
    normals.push(nx / long, ny / long, nz / long);
    shades.push(tone, tone, tone);
    return points.length / 3 - 1;
  };
  /** A leaf, or a twig: a kite from its foot to its tip, widest at `belly` of its length. */
  const leaf = (from: number[], way: number[], long: number, half: number, belly: number, dark: number, light: number): void => {
    const flat = Math.hypot(way[0], way[2]), side = flat > 0.05 ? [-way[2] / flat, 0, way[0] / flat] : [1, 0, 0], at = (t: number, s: number) => [from[0] + way[0] * long * t + side[0] * s, from[1] + way[1] * long * t, from[2] + way[2] * long * t + side[2] * s] as const;
    const foot = point(...at(0, 0), dark), left = point(...at(belly, half), 0.5 * (dark + light)), right = point(...at(belly, -half), 0.5 * (dark + light)), tip = point(...at(1, 0), light);
    index.push(foot, left, right, left, tip, right);
  };
  // The heart: what one does not see through.
  const ball = mergeVertices((fine ? new THREE.IcosahedronGeometry(1, 0) : new THREE.OctahedronGeometry(1, 0)).deleteAttribute('uv').deleteAttribute('normal')), corners = ball.getAttribute('position'), faces = ball.getIndex()!, first = points.length / 3;
  for (let v = 0; v < corners.count; v++) {
    const bump = 0.85 + 0.3 * roll(0, v + 1, 6, 3301), y = HEART[1] + corners.getY(v) * 0.36 * bump;
    point(corners.getX(v) * 0.4 * bump, y, corners.getZ(v) * 0.4 * bump, 0.26 + 0.34 * Math.min(1, Math.max(0, y) / 0.7));
  }
  for (let f = 0; f < faces.count; f++) index.push(first + faces.getX(f));
  // The sprays: one on top, a ring that rises, a ring that spreads.
  for (let n = 0; n < SPRAYS; n++) {
    const draw = (k: number) => roll(n, 0, k, 3301), ring = !n ? 0 : n < 5 ? 1 : 2, turn = n * 2.4 + 0.6 * draw(0), rise = [1.5, 0.75 + 0.3 * draw(1), 0.1 + 0.3 * draw(1)][ring];
    const axis = [Math.cos(turn) * Math.cos(rise) * (ring ? 1 : 0.15), Math.sin(rise), Math.sin(turn) * Math.cos(rise) * (ring ? 1 : 0.15)], dye = (0.78 + 0.4 * draw(2)) * [1.08, 1, 0.82][ring];
    const from = [HEART[0] + axis[0] * 0.24, HEART[1] + axis[1] * 0.2, HEART[2] + axis[2] * 0.24];
    if (!fine) { leaf(from, axis, 0.5 + 0.2 * draw(3), 0.2, 0.4, 0.42 * dye, 1.05 * dye); continue; }
    // (Two directions square to the axis, to fan the leaves around it.)
    const across = Math.hypot(axis[0], axis[2]) > 0.3 ? [-axis[2], 0, axis[0]] : [1, 0, 0], al = Math.hypot(...across), u = across.map((c) => c / al), w = [axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]];
    for (let k = 0; k < LEAVES; k++) {
      const around = (k + draw(10 + k)) / LEAVES * Math.PI * 2, open = 0.55 + 0.5 * draw(20 + k), way = [0, 1, 2].map((c) => axis[c] + open * (Math.cos(around) * u[c] + Math.sin(around) * w[c])), wl = Math.hypot(...way);
      leaf(from, way.map((c) => c / wl), 0.34 + 0.2 * draw(30 + k), 0.055 + 0.03 * draw(40 + k), 0.45, 0.4 * dye, (1 + 0.2 * draw(50 + k)) * dye);
    }
  }
  // Twigs that go further than the leaves: the outline of a shrub is never round.
  for (let n = 0; n < TWIGS; n++) {
    const draw = (k: number) => roll(n, 1, k, 3307), turn = n * 2.4 + 0.7 * draw(0), rise = 0.5 + 0.8 * draw(1), way = [Math.cos(turn) * Math.cos(rise), Math.sin(rise), Math.sin(turn) * Math.cos(rise)];
    leaf([way[0] * 0.2, HEART[1] + way[1] * 0.15, way[2] * 0.2], way, 0.62 + 0.3 * draw(2), 0.022, 0.3, 0.45, 1.1);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  shape.setIndex(index);
  return shape;
}

/** Lit like the ground they are on: the shade of the relief and of the clouds, the haze, and the wind in the grass. */
function coverMaterial(kind: 'stone' | 'tuft' | 'shrub' | 'scrub'): THREE.Material {
  const tuft = kind === 'tuft', shrub = kind === 'shrub' || kind === 'scrub';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: kind === 'stone' ? THREE.FrontSide : THREE.DoubleSide, flatShading: kind === 'stone' });
  material.name = `cover-${kind}`;
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    shader.uniforms.uSunHour = SUN_HOUR;
    shader.uniforms.uNight = SKY.uNight;
    Object.assign(shader.uniforms, BREEZE, CLOUDS);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 instanceLight;
        ${tuft || shrub ? SWAY_GLSL : ''}
        varying vec2 vCoverLight;
        varying float vCoverCloud;
        ${CLOUD_SHADE_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCoverLight = instanceLight;
        vCoverCloud = cloudShade(instanceMatrix[3].xz);
        {
          // They grow out of the ground as one comes near, the small ones from closer: none pops up.
          float reach = ${shrub ? `mix(${(SCRUB * 0.55).toFixed(1)}, ${SCRUB.toFixed(1)}, smoothstep(0.8, 1.5, length(instanceMatrix[1].xyz)))` : `mix(22.0, ${REACH.toFixed(1)}, smoothstep(0.16, 0.34, length(instanceMatrix[0].xyz)))`};
          float away = distance(instanceMatrix[3].xz, cameraPosition.xz);
          transformed *= 1.0 - smoothstep(reach - ${FADE.toFixed(1)} * reach / ${REACH.toFixed(1)}, reach, away);
          ${shrub ? `transformed *= ${kind === 'shrub' ? '1.0 - ' : ''}step(${LEAFY.toFixed(1)}, away);` : ''}
        }
        ${tuft || shrub ? `{
          // Gusts cross the desert: neighbors bend one after the other. The foot does not move.
          transformed.xz += sway(instanceMatrix, ${shrub ? '0.034' : '0.125'} * transformed.y * transformed.y);
        }` : ''}`);
    shader.fragmentShader = `varying vec2 vCoverLight;\nvarying float vCoverCloud;\nuniform float uNight;\n${SUNLIT_GLSL}\n${dimSun(shader.fragmentShader, 'sunlit(vCoverLight) * vCoverCloud')}`
      // Blades stand upright: under a low sun they would glow above ground that hardly gets any light. Grass is lit like its ground.
      // So is a stone under the moon, which is low and set for the ground: its sides would take it full on, and shine in the dark.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(normal, normalize(viewMatrix[1].xyz), ${tuft ? '0.85' : shrub ? 'mix(0.6, 0.85, smoothstep(0.0, 0.25, uNight))' : '0.85 * smoothstep(0.0, 0.25, uNight)'}));`);
  };
  material.customProgramCacheKey = () => `cover-${kind}`;
  return material;
}
