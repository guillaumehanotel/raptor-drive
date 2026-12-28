import * as THREE from 'three';
import { render } from './benchmark';
import { CLOUDS, CLOUD_SHADE_GLSL } from './clouds';
import { BASALT } from './ground-detail';
import { look } from './look';
import { LAYER_OF_HAZE, linkSky } from './sky';
import { FAR_CELLS, FAR_SIDE, FAR_SIZE, id } from './survey';

/** The coarse relief of a kilometre of desert: heights, slopes and colors of 17 × 17 points. */
export interface Outline { heights: Float32Array; slopes: Int8Array; tones: Uint8Array; middle: number }

const REACH = 6000; // m
const KEPT = 600; // m further, before a square is thrown away
const ROOM = 200; // squares; more would not fit in 16-bit numbers
const POINTS = FAR_SIDE * FAR_SIDE, CORNERS = FAR_CELLS * FAR_CELLS * 6;
const AROUND = 2600; // m, where the level of the haze is looked for
const LIFT = 10; // m above that level, where things start to show
const SORT = { driven: 150, floor: 3 }; // m, how much changes before the squares to draw are chosen again

/** m to a square. */
const away = (i: number, j: number, x: number, z: number) => Math.hypot(Math.max(i * FAR_SIZE - x, 0, x - (i + 1) * FAR_SIZE), Math.max(j * FAR_SIZE - z, 0, z - (j + 1) * FAR_SIZE));

/** Light of the far relief, set by the daylight. */
export const FAR_LIGHT = {
  uFarSun: { value: new THREE.Color() },
  uFarShade: { value: new THREE.Color() },
  uFarToward: { value: new THREE.Vector3(0, 1, 0) },
  /** Light of the sky that dark skins still give back once the sun is low: none by day (character-light.ts). */
  uDuskFill: { value: new THREE.Color(0) },
  /** What the night of a town gives to Pete, who is lit by none of its lamps: 0 in the desert (src/quarter/quarter.ts). */
  uTownNight: { value: new THREE.Color(0) },
};

/**
 * What rises above the haze, up to 6 km: the ground stops much closer, but a volcano or a mesa shows from far, and one
 * drives to it. A single mesh on the far plane, drawn between the ground and the sky. The haze that lies on the ground
 * hides its foot, and the joint with the real ground.
 */
export class Skyline {
  private readonly slots = new Map<number, number>();
  private readonly keys: number[] = [];
  private readonly middles: number[] = [];
  private readonly tops: number[] = [];
  private readonly geometry = new THREE.BufferGeometry();
  private readonly position = new THREE.BufferAttribute(new Float32Array(ROOM * POINTS * 3), 3);
  private readonly slope = new THREE.BufferAttribute(new Int8Array(ROOM * POINTS * 2), 2, true);
  private readonly tone = new THREE.BufferAttribute(new Uint8Array(ROOM * POINTS * 4), 4, true);
  private readonly from = { value: 0 };
  private readonly corners = new Uint16Array(ROOM * CORNERS); // of every square
  private readonly drawn = new THREE.BufferAttribute(new Uint16Array(ROOM * CORNERS), 1); // of those that show
  private sorted = { x: Infinity, z: Infinity, floor: 0, from: 0 }; // when they were last chosen
  private floor = Number.NaN;
  readonly mesh: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    for (let slot = 0, k = 0; slot < ROOM; slot++) for (let v = 0; v < FAR_CELLS; v++) for (let u = 0; u < FAR_CELLS; u++) {
      const a = slot * POINTS + v * FAR_SIDE + u, b = a + 1, c = a + FAR_SIDE, d = c + 1;
      for (const corner of [a, c, b, b, c, d]) this.corners[k++] = corner;
    }
    this.geometry.setIndex(this.drawn);
    this.geometry.setAttribute('position', this.position);
    this.geometry.setAttribute('slope', this.slope);
    this.geometry.setAttribute('tone', this.tone);
    this.geometry.setDrawRange(0, 3); // a triangle without a size: the card prepares the shader while loading
    const material = new THREE.ShaderMaterial({
      name: 'skyline', fog: true, defines: { ABOVE_HAZE: 1 },
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...FAR_LIGHT, ...CLOUDS, uFrom: this.from },
      vertexShader: `
        #include <fog_pars_vertex>
        attribute vec2 slope;
        attribute vec4 tone;
        uniform vec3 uFarSun, uFarShade, uFarToward;
        varying vec3 vLit;
        ${CLOUD_SHADE_GLSL}
        void main() {
          // A cliff is a slope here, 64 m from one point to the next: what is steep is taken for the wall it really is,
          // or it would catch the sun where the real ground beside it stands in its own shade.
          float steep = length(slope);
          vec2 wall = slope * (1.0 + (1.0 / max(steep, 0.001) - 1.0) * 0.7 * smoothstep(0.25, 0.6, steep));
          vec3 normal = vec3(wall.x, sqrt(max(0.0, 1.0 - dot(wall, wall))), wall.y);
          // The shadows of the clouds lie on the far mountains too.
          // The fourth channel is the share of black lava. Its silhouette holds, even across a biome boundary.
          vec3 soil = mix(tone.rgb * tone.rgb, vec3(${render.surface ? BASALT.join(', ') : '0.06, 0.052, 0.05'}), tone.a);
          vLit = soil * (uFarSun * (max(dot(normal, uFarToward), 0.0) * cloudShade(position.xz)) + uFarShade * (0.6 + 0.4 * normal.y));
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          // Behind all that is really there, in front of the sky, and in order.
          gl_Position.z = gl_Position.w * (1.0 - 1.6e-5 * max(0.05, 1.0 - length(mvPosition.xyz) / 9000.0));
          #include <fog_vertex>
        }`,
      fragmentShader: `
        #include <common>
        #include <fog_pars_fragment>
        varying vec3 vLit;
        uniform float uFrom;
        void main() {
          // The real ground is there.
          if (dot(vFogRay.xz, vFogRay.xz) < uFrom * uFrom) discard;
          gl_FragColor = vec4(vLit, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    linkSky(material);
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 999; // right before the sky
    scene.add(this.mesh);
  }

  /** The closest square that is not there yet and not already asked. */
  next(x: number, z: number, asked: Set<number>): { i: number; j: number } | null {
    let best = REACH, found: { i: number; j: number } | null = null;
    if (this.keys.length >= ROOM) return null;
    for (let j = Math.floor((z - REACH) / FAR_SIZE); j * FAR_SIZE < z + REACH; j++) for (let i = Math.floor((x - REACH) / FAR_SIZE); i * FAR_SIZE < x + REACH; i++) {
      const d = away(i, j, x, z), key = id(i, j);
      if (d < best && !this.slots.has(key) && !asked.has(key)) [best, found] = [d, { i, j }];
    }
    return found;
  }

  add(i: number, j: number, { heights, slopes, tones, middle }: Outline): void {
    const key = id(i, j);
    if (this.slots.has(key) || this.keys.length >= ROOM) return;
    const slot = this.keys.length, { array } = this.position;
    for (let v = 0, k = 0, at = slot * POINTS * 3; v < FAR_SIDE; v++) for (let u = 0; u < FAR_SIDE; u++, k++) {
      array[at++] = i * FAR_SIZE + u * (FAR_SIZE / FAR_CELLS);
      array[at++] = heights[k];
      array[at++] = j * FAR_SIZE + v * (FAR_SIZE / FAR_CELLS);
    }
    this.slope.array.set(slopes, slot * POINTS * 2);
    this.tone.array.set(tones, slot * POINTS * 4);
    this.slots.set(key, slot);
    this.keys.push(key);
    this.middles.push(middle);
    this.tops.push(heights.reduce((top, y) => Math.max(top, y), -Infinity));
    this.changed(slot);
  }

  private changed(slot: number): void {
    for (const attribute of [this.position, this.slope, this.tone]) {
      attribute.addUpdateRange(slot * POINTS * attribute.itemSize, POINTS * attribute.itemSize);
      attribute.needsUpdate = true;
    }
    this.sorted.x = Infinity;
  }

  /** Only what rises out of the haze, further than the real ground. */
  private choose(x: number, z: number): void {
    this.sorted = { x, z, floor: this.floor, from: this.from.value };
    let count = 0;
    for (let slot = 0; slot < this.keys.length; slot++) {
      const at = slot * POINTS * 3, { array } = this.position, long = Math.max(Math.abs(array[at] + FAR_SIZE / 2 - x), Math.abs(array[at + 2] + FAR_SIZE / 2 - z));
      if (this.tops[slot] < this.floor + LIFT - SORT.floor || (long + FAR_SIZE / 2) * Math.SQRT2 < this.from.value - SORT.driven) continue;
      const { drawn: { array: out }, corners } = this, low = this.floor + LIFT - SORT.floor, end = (slot + 1) * CORNERS;
      for (let k = slot * CORNERS; k < end; k += 6) {
        // Two triangles: a c b, b c d.
        if (array[corners[k] * 3 + 1] < low && array[corners[k + 1] * 3 + 1] < low && array[corners[k + 2] * 3 + 1] < low && array[corners[k + 5] * 3 + 1] < low) continue;
        for (let n = 0; n < 6; n++) out[count++] = corners[k + n];
      }
    }
    this.geometry.setDrawRange(0, count);
    if (!count) return;
    this.drawn.clearUpdateRanges();
    this.drawn.addUpdateRange(0, count);
    this.drawn.needsUpdate = true;
  }

  /** The last one takes the place of the one that goes. */
  private drop(slot: number): void {
    const last = this.keys.length - 1;
    this.slots.delete(this.keys[slot]);
    if (slot !== last) {
      for (const { array, itemSize } of [this.position, this.slope, this.tone]) array.copyWithin(slot * POINTS * itemSize, last * POINTS * itemSize, (last + 1) * POINTS * itemSize);
      this.keys[slot] = this.keys[last];
      this.middles[slot] = this.middles[last];
      this.tops[slot] = this.tops[last];
      this.slots.set(this.keys[slot], slot);
    }
    this.keys.pop();
    this.middles.pop();
    this.tops.pop();
    if (slot !== last) this.changed(slot);
    this.sorted.x = Infinity;
  }

  clear(): void {
    this.slots.clear();
    this.keys.length = this.middles.length = this.tops.length = 0;
    this.floor = Number.NaN;
    this.geometry.setDrawRange(0, 0);
  }

  /** Once per image. `loaded`: m of real ground. `clear`: 0..1, how much of the usual view the weather leaves. */
  update(dt: number, x: number, z: number, loaded: number, clear: number): void {
    let sum = 0, count = 0, low = Infinity;
    for (let slot = this.keys.length - 1; slot >= 0; slot--) {
      const at = slot * POINTS * 3, { array } = this.position, d = away(Math.round(array[at] / FAR_SIZE), Math.round(array[at + 2] / FAR_SIZE), x, z);
      if (d > REACH + KEPT) { this.drop(slot); continue; }
      if (d > AROUND) continue;
      sum += this.middles[slot];
      count++;
      low = Math.min(low, this.middles[slot]);
    }
    if (count) {
      // Between the plain and the average of what is around: a range of hills keeps its own mist.
      const target = (low + sum / count) / 2;
      this.floor = Number.isNaN(this.floor) ? target : this.floor + (target - this.floor) * (1 - Math.exp(-dt / 5));
    }
    this.from.value = Math.max(0, loaded - 30);
    if (count && (Math.hypot(this.sorted.x - x, this.sorted.z - z) > SORT.driven || Math.abs(this.sorted.floor - this.floor) > SORT.floor || Math.abs(this.sorted.from - this.from.value) > SORT.driven)) this.choose(x, z);
    this.mesh.visible = clear > 0.5 && count > 0;
    LAYER_OF_HAZE.value.set(this.mesh.visible ? look.fog.lift * THREE.MathUtils.smoothstep(clear, 0.5, 0.9) : 0, (count ? this.floor : 0) + LIFT, look.fog.depth, REACH * 0.95);
  }
}
