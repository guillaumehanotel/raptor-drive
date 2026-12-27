import { render } from './benchmark';
import type { Weather } from './events/weather';
import type { Terrain } from './terrain';
import { BREEZE, gustAt } from './wind';
import * as THREE from 'three';

/** Side of the square around the truck where ruts are kept, in meters. */
export const TRACK_SIZE = 160;
/** Points along that side. */
export const TRACK_TEXELS = 2048;
/** Smaller and smaller copies of the texture kept up to date. In the last one, a point is 5 m wide. */
export const TRACK_LEVELS = 6;
const CLEAR_TILES = 16;
const TILE = TRACK_SIZE / CLEAR_TILES;
const MASK = CLEAR_TILES - 1; // power of two, including when coordinates are negative
const TIRE_WIDTH = 0.34;
const MAX_QUADS = 512;
const NEARBY = 64; // points between two marks drawn together

/** A rectangle of the texture, in points. */
interface Area { left: number; right: number; bottom: number; top: number }
type Sky = Pick<Weather, 'storm' | 'sand' | 'wet' | 'rain' | 'hail'>;
type Soil = Pick<Terrain, 'surface'>;

/** Subtract a little from the two existing channels. The loose shoulders disappear first.
 * The strip rolling into view uses the very same shader, with a loss of one. */
const VERTEX = `
  varying vec2 vUv;
  varying float vAmount;
  void main() {
    vUv = uv;
    vAmount = position.z;
    gl_Position = projectionMatrix * vec4(position.xy, 0.0, 1.0);
  }`;

export interface TireMark {
  x: number;
  z: number;
  heading: number; // rad, where the truck points
}

/**
 * Tire ruts, painted into a texture that wraps around the truck: driving on reuses the
 * area left behind. Red = groove, green = sand pushed up on the sides.
 */
export class Tracks {
  readonly target = new THREE.WebGLRenderTarget(TRACK_TEXELS, TRACK_TEXELS, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
    format: render.compactTracks ? THREE.RGFormat : THREE.RGBAFormat,
    anisotropy: render.anisotropy,
    depthBuffer: false,
  });
  readonly center = new THREE.Vector2();

  private readonly camera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  private readonly weathering = render.tracks && render.trackWear ? new Weathering() : null;
  private readonly clearing = new QuadBatch(new THREE.ShaderMaterial({
    depthTest: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: VERTEX,
    fragmentShader: `
      varying float vAmount;
      void main() { gl_FragColor = vec4(vAmount, vAmount * 1.35, 0.0, 0.0); }`,
  }));
  private readonly stamping = new QuadBatch(new THREE.ShaderMaterial({
    depthTest: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    vertexShader: VERTEX,
    fragmentShader: `
      varying vec2 vUv; // x: -1..1 across. y: metres along the tyre, -1..1 along the boot.
      varying float vAmount; // tyre slip, -1 for a boot, -2 for a slide
      void main() {
        float a = abs(vUv.x), groove, berm;
        if (vAmount < -0.5) {
          // A heel and a broader toe, just three texels long. A slide leaves a continuous furrow.
          float toe = length(vec2(a * 1.69, (vUv.y - 0.32) * 1.47));
          float heel = length(vec2(a * 2.0, (vUv.y + 0.57) * 2.27));
          float outline = min(toe, heel);
          if (vAmount < -1.5) outline = length(vec2(a * 1.8, vUv.y * 0.72));
          groove = 0.88 * (1.0 - smoothstep(0.64, 1.2, outline));
          berm = 0.48 * smoothstep(0.72, 1.08, outline) * (1.0 - smoothstep(1.08, 1.55, outline));
        } else {
          float lugs = 0.79 + 0.21 * sin((vUv.y + a * 0.15) * 15.7);
          // At full lock the blocks smear into one deep skid.
          groove = (1.0 - smoothstep(0.46, 0.66, a)) * mix(lugs, 1.0, vAmount);
          berm = smoothstep(0.46, 0.74, a) * (1.0 - smoothstep(0.8, 1.0, a)) * mix(0.73, 1.0, vAmount);
        }
        gl_FragColor = vec4(groove, berm, 0.0, 1.0);
      }`,
  }));
  private readonly last: ({ x: number; z: number; along: number } | null)[] = [null, null, null, null];
  private tile: { x: number; z: number } | null = null;
  private levels?: WebGLFramebuffer[];

  /** Extend the rut of one wheel to its new contact point (null = wheel in the air). */
  mark(wheel: number, mark: TireMark | null): void {
    if (!render.tracks) return;
    const from = this.last[wheel];
    if (!mark) {
      this.last[wheel] = null;
      return;
    }
    if (!from) {
      this.last[wheel] = { x: mark.x, z: mark.z, along: 0 };
      return;
    }
    const [dx, dz] = [mark.x - from.x, mark.z - from.z];
    const length = Math.hypot(dx, dz);
    if (length < 0.04) return;
    const along = from.along + length;
    if (length < 3) {
      // A tire pushed sideways plows a wider rut.
      const slip = mark.heading - Math.atan2(dx, dz);
      const half = (TIRE_WIDTH * Math.abs(Math.cos(slip)) + 0.75 * Math.abs(Math.sin(slip))) * 0.5 / 0.56;
      const reach = 0.5 + 0.06 / length; // small overlap hides the joints
      this.paint(from.x + dx / 2, from.z + dz / 2, dz * half / length, -dx * half / length,
        dx * reach, dz * reach, from.along, along, Math.min(1, Math.abs(Math.sin(slip)) * 1.8));
    }
    from.x = mark.x;
    from.z = mark.z;
    from.along = along;
  }

  /** Both shaders at work once, under the loading screen: prepared at the first rut, they stop the game at full speed. */
  warmUp(renderer: THREE.WebGLRenderer): void {
    if (!render.tracks) return;
    this.clearing.wipe(0, 0);
    this.stamping.add(0, 0, 0, 0, 0, 0, 0, 0, 0);
    this.render(renderer, 0, 0);
    this.clear();
  }

  /** The next drawing starts from a blank ground. */
  clear(): void {
    this.tile = null;
    this.last.fill(null);
    this.clearing.reset();
    this.stamping.reset();
    this.weathering?.reset();
  }

  render(renderer: THREE.WebGLRenderer, x: number, z: number, dt = 0, sky?: Sky, terrain?: Soil): void {
    if (!render.tracks) return;
    this.center.set(x, z);
    const first = this.tile === null;
    this.clearEntering(x, z);
    if (this.weathering && sky && terrain) {
      this.weathering.advance(dt, sky, this.clearing);
      if (!this.stamping.empty) this.weathering.register(terrain, this.tile!.x, this.tile!.z);
    }
    if (!first && this.clearing.empty && this.stamping.empty) return;

    const { autoClear } = renderer;
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.autoClear = this.target.texture.generateMipmaps = first; // blank all the way down
    const areas = first || !this.clearing.empty ? this.clearing.draw(renderer, this.camera) : [];
    renderer.autoClear = this.target.texture.generateMipmaps = false;
    if (!this.stamping.empty) areas.push(...this.stamping.draw(renderer, this.camera));
    this.shrink(renderer, areas);
    renderer.setRenderTarget(previous);
    renderer.autoClear = autoClear;
  }

  /** Redraws the smaller copies where the texture has changed: a few points, against four million for all of it. */
  private shrink(renderer: THREE.WebGLRenderer, areas: Area[]): void {
    const gl = renderer.getContext() as WebGL2RenderingContext, { state } = renderer;
    const { __webglTexture: texture } = renderer.properties.get(this.target.texture) as { __webglTexture: WebGLTexture };
    const levels = this.levels ??= Array.from({ length: TRACK_LEVELS + 1 }, (_, level) => {
      const buffer = gl.createFramebuffer()!;
      state.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, level);
      return buffer;
    });
    for (let level = 0; level < TRACK_LEVELS; level++) {
      state.bindFramebuffer(gl.READ_FRAMEBUFFER, levels[level]);
      state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, levels[level + 1]);
      // Whole points of the smaller copy: each is the mean of four.
      for (const a of areas) {
        a.left >>= 1; a.right = (a.right + 1) >> 1;
        a.bottom >>= 1; a.top = (a.top + 1) >> 1;
      }
      for (const { left, right, bottom, top } of areas) {
        gl.blitFramebuffer(left * 2, bottom * 2, right * 2, top * 2, left, bottom, right, top, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      }
    }
    state.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Wipe the strips that just came into range: they still hold ruts from the other side. */
  private clearEntering(x: number, z: number): void {
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    const old = this.tile;
    if (old && old.x === tx && old.z === tz) return;
    const now = { x: tx, z: tz };
    this.tile = now;
    if (!old) return;
    const half = CLEAR_TILES / 2;
    const kept = (a: number, b: number) => a >= b - half && a < b + half;
    for (let tz = now.z - half; tz < now.z + half; tz++) {
      for (let tx = now.x - half; tx < now.x + half; tx++) {
        if (kept(tx, old.x) && kept(tz, old.z)) continue;
        this.clearing.wipe(tx & MASK, tz & MASK);
        this.weathering?.forget(tx & MASK, tz & MASK);
      }
    }
  }

  /** A footprint, or the wider smear of a slide or a roll. m and rad. */
  stamp(x: number, z: number, heading: number, width: number, length: number): void {
    if (!render.tracks) return;
    const sin = Math.sin(heading), cos = Math.cos(heading), w = width / 2 / 0.56, l = length / 2;
    this.paint(x, z, cos * w, -sin * w, sin * l, cos * l, -1, 1, width < 0.25 ? -1 : -2);
  }

  /** Centre, half width and half length vectors. Draw once per period touched, even across a corner. */
  private paint(x: number, z: number, ax: number, az: number, bx: number, bz: number, v0: number, v1: number, amount: number): void {
    const w = Math.abs(ax) + Math.abs(bx), h = Math.abs(az) + Math.abs(bz);
    this.weathering?.touch(x - w, z - h, x + w, z + h);
    for (let ox = Math.floor((x - w) / TRACK_SIZE); ox <= Math.floor((x + w) / TRACK_SIZE); ox++) {
      for (let oz = Math.floor((z - h) / TRACK_SIZE); oz <= Math.floor((z + h) / TRACK_SIZE); oz++) {
        this.stamping.add(x / TRACK_SIZE - ox, z / TRACK_SIZE - oz, ax / TRACK_SIZE, az / TRACK_SIZE, bx / TRACK_SIZE, bz / TRACK_SIZE, v0, v1, amount);
      }
    }
  }
}

/** Only tiles with a rut still in them. A sweep takes half a second, spread over frames. */
class Weathering {
  private readonly fresh = new Uint16Array(CLEAR_TILES); // one bit per column
  private readonly left = new Uint8Array(CLEAR_TILES ** 2); // upper bound on the deepest groove, in bytes
  private readonly since = new Float64Array(this.left.length);
  private readonly soil = new Float32Array(this.left.length * 4);
  private readonly x = new Float64Array(this.left.length);
  private readonly z = new Float64Array(this.left.length);
  private count = 0;
  private time = 0;
  private sweep = 0;

  reset(): void {
    this.fresh.fill(0);
    this.left.fill(0);
    this.count = this.time = this.sweep = 0;
  }

  forget(col: number, row: number): void {
    const k = row * CLEAR_TILES + col;
    if (this.left[k]) this.count--;
    this.left[k] = 0;
  }

  touch(x0: number, z0: number, x1: number, z1: number): void {
    for (let j = Math.floor(z0 / TILE); j <= Math.floor(z1 / TILE); j++) {
      for (let i = Math.floor(x0 / TILE); i <= Math.floor(x1 / TILE); i++) this.fresh[j & MASK] |= 1 << (i & MASK);
    }
  }

  /** After the newly entered strips are cleared. Sample once at each corner, not once per wheel.
   * Hard salt and tarmac hold a skid longer. Interpolation keeps the boundaries of tiles invisible. */
  register(terrain: Soil, tx: number, tz: number): void {
    const x0 = tx - CLEAR_TILES / 2, z0 = tz - CLEAR_TILES / 2;
    for (let row = 0; row < CLEAR_TILES; row++) {
      if (!this.fresh[row]) continue;
      for (let col = 0; col < CLEAR_TILES; col++) {
        if (!(this.fresh[row] & (1 << col))) continue;
        const k = row * CLEAR_TILES + col;
        if (!this.left[k]) {
          this.count++;
          this.since[k] = this.time;
          const x = this.x[k] = (x0 + ((col - x0) & MASK)) * TILE;
          const z = this.z[k] = (z0 + ((row - z0) & MASK)) * TILE;
          for (let i = 0; i < 4; i++) this.soil[k * 4 + i] = terrain.surface(x + TILE * (i & 1), z + TILE * (i >> 1)).firm;
        }
        this.left[k] = 255;
      }
      this.fresh[row] = 0;
    }
  }

  advance(dt: number, sky: Sky, batch: QuadBatch): void {
    if (!this.count || dt <= 0) return;
    this.time += dt;
    const first = Math.floor(this.sweep);
    this.sweep = (this.sweep + Math.min(2, dt * CLEAR_TILES * 2)) % CLEAR_TILES; // two rows at most per frame
    const stop = Math.floor(this.sweep);
    if (first === stop) return;
    // Wet sand resists the wind. Rain and hail wash the rubber off the road.
    const wash = 0.076 * sky.rain + 0.045 * sky.hail;
    const drift = render.wind ? 0.022 * BREEZE.uFlow.value.z ** 2 * (1 - 0.8 * sky.wet) : 0;
    const sand = render.wind ? 0.13 * sky.storm + 0.044 * sky.sand : 0;
    for (let row = first; row !== stop; row = (row + 1) & MASK) {
      for (let col = 0; col < CLEAR_TILES; col++) {
        const k = row * CLEAR_TILES + col, elapsed = this.time - this.since[k];
        if (!this.left[k] || elapsed < 0.2) continue;
        this.since[k] = this.time;
        const a = this.loss(k, 0, elapsed, wash, drift, sand), b = this.loss(k, 1, elapsed, wash, drift, sand);
        const c = this.loss(k, 2, elapsed, wash, drift, sand), d = this.loss(k, 3, elapsed, wash, drift, sand);
        const left = this.left[k] - Math.min(a, b, c, d);
        if (left <= 0) {
          this.forget(col, row);
          batch.wipe(col, row);
        } else {
          this.left[k] = left;
          batch.wipe(col, row, a / 255, b / 255, c / 255, d / 255);
        }
      }
    }
  }

  /** Integer loss matches the eight-bit target. Even faint marks eventually reach exactly zero. */
  private loss(k: number, i: number, elapsed: number, wash: number, drift: number, sand: number): number {
    const firm = this.soil[k * 4 + i], gust = gustAt(this.x[k] + TILE * (i & 1), this.z[k] + TILE * (i >> 1));
    const rate = 0.01 + (1 + firm) * wash + (1 - 0.87 * firm) * (sand + drift * gust * gust);
    return Math.max(1, Math.round(255 * elapsed * Math.min(0.34, rate)));
  }
}

class QuadBatch {
  private readonly scene = new THREE.Scene();
  private readonly geometry = new THREE.BufferGeometry();
  private readonly position = new THREE.BufferAttribute(new Float32Array(MAX_QUADS * 12), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly uv = new THREE.BufferAttribute(new Float32Array(MAX_QUADS * 8), 2).setUsage(THREE.DynamicDrawUsage);
  private count = 0;
  private areas: Area[] = [];

  constructor(material: THREE.Material) {
    const index: number[] = [];
    for (let i = 0; i < MAX_QUADS; i++) index.push(...[0, 1, 2, 2, 1, 3].map((k) => i * 4 + k));
    this.geometry.setIndex(index);
    this.geometry.setAttribute('position', this.position);
    this.geometry.setAttribute('uv', this.uv);
    const mesh = new THREE.Mesh(this.geometry, material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  get empty(): boolean {
    return this.count === 0;
  }

  reset(): void {
    this.count = 0;
    this.areas = [];
  }

  wipe(col: number, row: number, a = 1, b = 1, c = 1, d = 1): void {
    if (this.count >= MAX_QUADS) return;
    const x = col / CLEAR_TILES, z = row / CLEAR_TILES, s = 1 / CLEAR_TILES, i = this.count * 4;
    this.position.setXYZ(i, x, z, a);
    this.position.setXYZ(i + 1, x + s, z, b);
    this.position.setXYZ(i + 2, x, z + s, c);
    this.position.setXYZ(i + 3, x + s, z + s, d);
    this.include(x, z, x + s, z + s);
  }

  add(x: number, z: number, ax: number, az: number, bx: number, bz: number, v0: number, v1: number, amount: number): void {
    if (this.count >= MAX_QUADS) return;
    for (let k = 0; k < 4; k++) {
      const a = k % 2 === 0 ? -1 : 1, b = k < 2 ? -1 : 1;
      this.position.setXYZ(this.count * 4 + k, x + ax * a + bx * b, z + az * a + bz * b, amount);
      this.uv.setXY(this.count * 4 + k, a, k < 2 ? v0 : v1);
    }
    const w = Math.abs(ax) + Math.abs(bx), h = Math.abs(az) + Math.abs(bz);
    this.include(x - w, z - h, x + w, z + h);
  }

  private include(x0: number, z0: number, x1: number, z1: number): void {
    this.count++;
    const left = Math.floor(Math.max(x0, 0) * TRACK_TEXELS), right = Math.ceil(Math.min(x1, 1) * TRACK_TEXELS);
    const bottom = Math.floor(Math.max(z0, 0) * TRACK_TEXELS), top = Math.ceil(Math.min(z1, 1) * TRACK_TEXELS);
    for (const a of this.areas) {
      if (left >= a.right + NEARBY || right <= a.left - NEARBY || bottom >= a.top + NEARBY || top <= a.bottom - NEARBY) continue;
      a.left = Math.min(left, a.left); a.right = Math.max(right, a.right);
      a.bottom = Math.min(bottom, a.bottom); a.top = Math.max(top, a.top);
      return;
    }
    this.areas.push({ left, right, bottom, top });
  }

  /** Gives what it has painted. */
  draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera): Area[] {
    const { areas } = this;
    this.geometry.setDrawRange(0, this.count * 6);
    this.position.clearUpdateRanges();
    this.uv.clearUpdateRanges();
    if (this.count) {
      this.position.addUpdateRange(0, this.count * 12);
      this.uv.addUpdateRange(0, this.count * 8);
      this.position.needsUpdate = this.uv.needsUpdate = true;
    }
    renderer.render(this.scene, camera);
    this.reset();
    return areas;
  }
}
