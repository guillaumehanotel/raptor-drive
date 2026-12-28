import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { SKINS } from '../architecture/skins';
import { pure } from '../biome-map';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun, SUN_HOUR, SUNLIT_GLSL } from '../ground';
import { LabGround, type Land } from '../labs/ground';
import { linkSky, SKY } from '../sky';
import type { Surface } from '../terrain';
import { CONTACT, CONTACT_GLSL } from './contact';
import type { Crew } from './crew';
import type { CantonLand } from './land';
import { CELLS, sideOf, squareIndex, type SquareMesh } from './mesh';
import { GRID, PLACES } from './plan';

export const SIGHT = 9500; // m, of the ground drawn
const AIR = 13000; // m, where the haze would hide everything
/** Sizes of squares. The first is only for the places; the third and those below bear the wheels. */
const LEVELS = 8, SOLID = 2, SPLIT = 1.02;
const FINE = [...PLACES.filter(({ id }) => id === 'trois-gouttes' || id === 'garage').map(({ x, z, radius }) => ({ x, z, radius: radius + 6 })), { x: 0, z: 0, radius: 268 }, { x: 5400, z: -2250, radius: 60 }, { x: 6260, z: 1590, radius: 16 }];

interface Square { mesh: THREE.Mesh; collider: RAPIER.Collider | null }
interface Wanted { key: string; level: number; i: number; j: number; gap: number }

/** Relief shadows and slopes of the whole canton, read by everything that stands in it. */
export interface Atlas { slope: THREE.DataTexture; light: THREE.DataTexture }
export function atlas(land: CantonLand, normals: Uint8Array): Atlas {
  const half = GRID.size / 2, { light } = land.baked, rgba = new Uint8Array(half * half * 4);
  for (let k = 0; k < half * half; k++) { rgba[k * 4] = light[k * 3]; rgba[k * 4 + 1] = light[k * 3 + 1]; rgba[k * 4 + 2] = light[k * 3 + 2]; rgba[k * 4 + 3] = 255; }
  const texture = (data: Uint8Array, size: number, format: THREE.PixelFormat) => {
    const one = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, size, size, format);
    one.magFilter = THREE.LinearFilter;
    one.minFilter = THREE.LinearMipmapLinearFilter;
    one.generateMipmaps = true;
    one.anisotropy = 8;
    one.needsUpdate = true;
    return one;
  };
  return { slope: texture(normals, GRID.size, THREE.RGFormat), light: texture(rgba, half, THREE.RGBAFormat) };
}

/**
 * The land of the canton under the wheels and in the picture: squares made by the threads of `Crew`, finer near the eye.
 * What is asked of it (height, soil) is answered at once by the data, whatever is drawn.
 */
export class CantonGround extends LabGround {
  private readonly near = new Map<string, Square>();
  private readonly asked = new Set<string>();
  private readonly old = new Set<string>();
  private readonly ready: { key: string; level: number; i: number; j: number; mesh: SquareMesh }[] = [];
  private readonly index = new THREE.BufferAttribute(squareIndex(), 1);
  private wanted = new Map<string, Wanted>();
  private readonly seen = { x: Infinity, z: Infinity };
  /** Milliseconds of the longest arrival, for who measures. */
  slowest = 0;

  constructor(scene: THREE.Scene, world: RAPIER.World, readonly canton: CantonLand, private readonly crew: Crew, sheets: Atlas) {
    const land: Land = { height: (x, z) => canton.height(x, z), sight: AIR, haze: 500, surface: (x, z) => canton.surface(x, z), biomesAt: () => MIXED };
    super(scene, world, land, landMaterial(sheets));
  }
  override surface(x: number, z: number, y?: number): Surface { return super.surface(x, z, y); }
  override sunlight(x?: number, z?: number): number { if (x === undefined || z === undefined) return 1; const [from, to] = this.canton.daytime(x, z); return SUN_HOUR.value > from && SUN_HOUR.value < to ? 1 : 0; }

  override follow(eye: { x: number; z: number }, most = 2): number {
    if (Math.hypot(eye.x - this.seen.x, eye.z - this.seen.z) > 4) { this.seen.x = eye.x; this.seen.z = eye.z; this.choose(eye); }
    const start = performance.now(), hurry = most > 30;
    let made = 0;
    while (this.ready.length && (hurry || made < most) && (hurry || performance.now() - start < 2.5)) {
      const one = this.ready.shift()!;
      this.asked.delete(one.key);
      if (this.wanted.has(one.key) || this.old.has(one.key)) this.arrive(one);
      made++;
    }
    const missing = [...this.wanted.values()].filter(({ key }) => !this.near.has(key) || this.old.has(key)).sort((a, b) => a.gap - b.gap);
    for (const { key, level, i, j } of missing) {
      if (!hurry && !this.crew.idle) break;
      if (this.asked.has(key)) continue;
      this.asked.add(key);
      this.old.delete(key);
      this.crew.ask({ kind: 'square', key, level, i, j, solid: level <= SOLID }, (answer) => { if (answer.kind === 'square') this.ready.push({ key, level, i, j, mesh: answer.mesh }); });
    }
    this.leave(missing.length === 0);
    if (made) this.slowest = Math.max(this.slowest, performance.now() - start);
    return missing.length;
  }

  /** Which squares should be there. */
  private choose(eye: { x: number; z: number }): void {
    const wanted = this.wanted = new Map<string, Wanted>(), top = LEVELS - 1, wide = sideOf(top);
    const visit = (level: number, i: number, j: number) => {
      const side = sideOf(level), gap = Math.hypot(Math.max(0, i * side - eye.x, eye.x - (i + 1) * side), Math.max(0, j * side - eye.z, eye.z - (j + 1) * side));
      if (gap > SIGHT) return;
      const cx = (i + 0.5) * side, cz = (j + 0.5) * side;
      if (level && gap < SPLIT * side && (level > 1 || FINE.some((p) => Math.hypot(Math.max(0, Math.abs(p.x - cx) - side / 2), Math.max(0, Math.abs(p.z - cz) - side / 2)) < p.radius))) for (let k = 0; k < 4; k++) visit(level - 1, i * 2 + (k & 1), j * 2 + (k >> 1));
      else { const key = `${level}:${i}:${j}`; wanted.set(key, { key, level, i, j, gap }); }
    };
    const reach = Math.ceil(SIGHT / wide), ci = Math.floor(eye.x / wide), cj = Math.floor(eye.z / wide);
    for (let j = cj - reach; j <= cj + reach; j++) for (let i = ci - reach; i <= ci + reach; i++) visit(top, i, j);
  }

  /** One stays until all that replaces it is there. */
  private leave(whole: boolean): void {
    for (const [key, one] of this.near) {
      if (this.wanted.has(key)) continue;
      if (!whole) {
        const [level, i, j] = key.split(':').map(Number);
        if (!this.covered(level, i, j)) continue;
      }
      this.scene.remove(one.mesh);
      one.mesh.geometry.setIndex(null); // shared by all
      one.mesh.geometry.dispose();
      if (one.collider) this.world.removeCollider(one.collider, false);
      this.near.delete(key);
    }
  }
  /** Whether what is wanted over a square is drawn: a bigger one, or all the smaller ones. */
  private covered(level: number, i: number, j: number): boolean {
    for (let l = level + 1, a = i >> 1, b = j >> 1; l < LEVELS; l++, a >>= 1, b >>= 1) if (this.wanted.has(`${l}:${a}:${b}`)) return this.near.has(`${l}:${a}:${b}`);
    const below = (l: number, a: number, b: number): boolean => {
      const key = `${l}:${a}:${b}`;
      if (this.wanted.has(key)) return this.near.has(key);
      return l === 0 || [0, 1, 2, 3].every((k) => below(l - 1, a * 2 + (k & 1), b * 2 + (k >> 1)));
    };
    return level === 0 || [0, 1, 2, 3].every((k) => below(level - 1, i * 2 + (k & 1), j * 2 + (k >> 1)));
  }

  private arrive({ key, level, i, j, mesh: { position, normal, loose, stone, solid, low, high } }: { key: string; level: number; i: number; j: number; mesh: SquareMesh }): void {
    const before = this.near.get(key), side = sideOf(level), geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
    geometry.setAttribute('loose', new THREE.BufferAttribute(loose, 4, true));
    geometry.setAttribute('stone', new THREE.BufferAttribute(stone, 4, true));
    geometry.setIndex(this.index);
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(side / 2, (low + high) / 2, side / 2), Math.hypot(side * 0.708, (high - low) / 2));
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.position.set(i * side, 0, j * side);
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    mesh.castShadow = level <= 2;
    mesh.name = 'ground';
    this.scene.add(mesh);
    if (before) { this.scene.remove(before.mesh); before.mesh.geometry.setIndex(null); before.mesh.geometry.dispose(); if (before.collider) this.world.removeCollider(before.collider, false); }
    const collider = solid ? this.world.createCollider(RAPIER.ColliderDesc.heightfield(CELLS, CELLS, solid, { x: side, y: 1, z: side }, RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES).setTranslation((i + 0.5) * side, 0, (j + 0.5) * side).setFriction(0.9)) : null;
    this.near.set(key, { mesh, collider });
  }

  /** The land has changed inside a circle: what is there stays until the new one comes. */
  override refresh(x = 0, z = 0, radius = Infinity): void {
    for (const key of this.near.keys()) { const [level, i, j] = key.split(':').map(Number), side = sideOf(level); if (level < 5 && Math.hypot(Math.max(0, i * side - x, x - (i + 1) * side), Math.max(0, j * side - z, z - (j + 1) * side)) < radius) this.old.add(key); }
  }
  /** Whether the ground under a place bears a vehicle. */
  bears(x: number, z: number): boolean { for (let level = 0; level <= SOLID; level++) if (this.near.get(`${level}:${Math.floor(x / sideOf(level))}:${Math.floor(z / sideOf(level))}`)?.collider) return true; return false; }
  get count(): number { return this.near.size; }
  override dispose(): void { this.wanted.clear(); this.leave(true); this.material.dispose(); }
}
const MIXED = pure(1);

/** Beds of stone of the canton: the same on a wall of the canyon and on a boulder beside the road. `rock`: linear colour of the place. */
export const STRATA_GLSL = `
  float cHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float cNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(cHash(i), cHash(i + vec2(1.0, 0.0)), f.x), mix(cHash(i + vec2(0.0, 1.0)), cHash(i + 1.0), f.x), f.y);
  }
  // Which way that noise goes up, and how fast.
  vec2 cSlope(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    float a = cHash(i), b = cHash(i + vec2(1.0, 0.0)), c = cHash(i + vec2(0.0, 1.0)), d = cHash(i + 1.0);
    return 6.0 * f * (1.0 - f) * (vec2(b - a, c - a) + (a - b - c + d) * u.yx);
  }
  // Broad beds of a painter, each of its own tone, with a thin dark line under the hard ones.
  vec3 strata(vec3 rock, vec3 at) {
    float y = at.y + 5.0 * cNoise(at.xz * 0.006) + 1.1 * cNoise(at.xz * 0.045);
    float broad = cNoise(vec2(y * 0.085, 1.7)), middle = cNoise(vec2(y * 0.31, 7.3)), thin = cNoise(vec2(y * 1.15, 3.1));
    vec3 color = mix(rock * 0.74, rock * vec3(1.5, 1.38, 1.22), smoothstep(0.26, 0.74, 0.62 * broad + 0.38 * middle));
    color = mix(color, rock * vec3(1.75, 1.75, 1.62) + 0.03, 0.72 * smoothstep(0.71, 0.8, broad) * smoothstep(0.35, 0.6, middle));
    return color * (0.86 + 0.24 * thin) * (1.0 - 0.38 * smoothstep(0.3, 0.2, middle) * smoothstep(0.7, 0.35, thin));
  }`;
/** Shade the relief throws, hour by hour, and how much sky a place sees. `at`: x, z. */
export const RELIEF_GLSL = `
  uniform sampler2D uRelief;
  ${SUNLIT_GLSL}
  vec4 reliefAt(vec2 at) { return texture2D(uRelief, (at - vec2(${GRID.x0.toFixed(1)}, ${GRID.z0.toFixed(1)})) / ${(GRID.size * GRID.cell).toFixed(1)}); }`;

/** The air of the gorge, over the ground one sees from inside it: the uniforms of Echo (src/cliff/echo.ts), filled in by the town while one is there. */
export const GORGE_AIR = { uAirBase: { value: 0 }, uAirShare: { value: 0 }, uAir: { value: new THREE.Color() }, uAirHigh: { value: new THREE.Color() }, uAirSun: { value: new THREE.Color() }, uSunWay: { value: new THREE.Vector3(0, 1, 0) }, /** What the lit wall and the sky send to its rock, for the steep ground at its ends. */ uEcho: { value: new THREE.Color(0) }, uFill: { value: new THREE.Color(0) } };
/** What the sky of a town adds to the night, over the land around it: the same as on its own floors, or their edge is seen. `uTown`: x, z, m to its last house. */
export const TOWN_NIGHT = { uTownFill: { value: new THREE.Vector3() }, uTown: { value: new THREE.Vector3(0, 0, 1) } };
export const TOWN_NIGHT_GLSL = `#include <lights_fragment_end>
  reflectedLight.indirectDiffuse += diffuseColor.rgb * uTownFill * (1.0 - smoothstep(uTown.z, uTown.z + 330.0, distance(vAt.xz, uTown.xy)));`;
/** That air between the eye and a place of the country, and how much of it: the same for the ground, the roads and all that stands on them. */
export const GORGE_AIR_GLSL = `
  uniform float uAirBase, uAirShare;
  uniform vec3 uAir, uAirHigh, uAirSun, uSunWay;
  vec4 gorgeAir(vec3 at) {
    vec4 there = vec4(0.0);
    if (uAirShare > 0.0) {
      vec3 airWay = at - cameraPosition;
      float airFar = max(0.01, length(airWay)), airDepth = clamp(-(cameraPosition.y - uAirBase + 0.5 * airWay.y) / 60.0, -0.8, 1.0), air = 1.0 - exp(-max(0.0, airFar - 34.0) * (0.0031 + 0.0026 * airDepth)), airSun = pow(max(0.0, dot(airWay / airFar, uSunWay)), 5.0);
      there = vec4(mix(mix(uAirHigh, uAir, clamp(0.5 + 0.8 * airDepth, 0.0, 1.0)), uAirSun, airSun * 0.8), uAirShare * min(0.9, air * (1.0 + 0.25 * airSun)));
    }
    return there;
  }`;
export const AIR_GLSL = `
  vec4 between = gorgeAir(vAt);
  outgoingLight = mix(outgoingLight, between.rgb, between.a);
  #include <opaque_fragment>`;

function landMaterial({ slope, light }: Atlas): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS, { uSunHour: SUN_HOUR, uRelief: { value: light }, uSlope: { value: slope }, uTone: SKINS.uTone, uForm: SKINS.uForm, uMoonlit: SKY.uNight }, GORGE_AIR, TOWN_NIGHT, CONTACT);
    shader.vertexShader = `attribute vec4 loose, stone;\nvarying vec4 vLoose, vStone;\nvarying vec3 vAt, vUp;\nvarying float vCloud;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLoose = vec4(loose.rgb * loose.rgb, loose.a);
      vStone = vec4(stone.rgb * stone.rgb, stone.a);
      vAt = (modelMatrix * vec4(position, 1.0)).xyz;
      vUp = normal;
      vCloud = cloudShade(vAt.xz);`);
    shader.fragmentShader = dimSun(`varying vec4 vLoose, vStone;\nvarying vec3 vAt, vUp;\nvarying float vCloud;
      uniform sampler2D uSlope;
      uniform float uMoonlit;
      uniform vec3 uTownFill, uTown, uEcho, uFill;
      uniform highp sampler2DArray uTone, uForm;
      float lit;
      ${STRATA_GLSL}\n${RELIEF_GLSL}\n${CONTACT_GLSL}\n${GORGE_AIR_GLSL}\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      float away = length(vViewPosition);
      vec2 broadSlope = texture2D(uSlope, (vAt.xz - vec2(${GRID.x0.toFixed(1)}, ${GRID.z0.toFixed(1)})) / ${(GRID.size * GRID.cell).toFixed(1)}).rg * 2.0 - 1.0;
      vec3 up = normalize(vUp), broadUp = vec3(broadSlope.x, sqrt(max(0.02, 1.0 - dot(broadSlope, broadSlope))), broadSlope.y);
      // Far away the triangles are too wide for the edge of a cliff: the slopes come from the whole map.
      up = normalize(mix(up, broadUp, smoothstep(140.0, 520.0, away)));
      vec4 relief = reliefAt(vAt.xz);
      vec2 hours = 4.0 + 16.0 * relief.xy;
      lit = vCloud * mix(1.0, sunlit(hours), smoothstep(30.0, 90.0, away) * 0.92 + 0.08);
      float near = 1.0 - smoothstep(70.0, 260.0, away), salt = vLoose.a, stony = vStone.a;
      float broad = cNoise(vAt.xz * 0.021), middle = cNoise(vAt.xz * 0.17), patchy = cNoise(vAt.xz * 0.061 + 40.0);
      vec3 dx = dFdx(vAt), dy = dFdy(vAt), lean = vec3(0.0);
      // Sand, then earth and its pebbles where water ran, each at two sizes so that no tile shows.
      float grit = smoothstep(0.34, 0.72, stony * 0.7 + 0.45 * patchy) * (1.0 - salt), value = 0.5, high = 0.5;
      vec2 wind = vec2(vAt.x * 0.94 - vAt.z * 0.34, vAt.x * 0.34 + vAt.z * 0.94) + 1.6 * vec2(broad, middle);
      if (near > 0.0) {
        vec2 a = wind / 5.2, b = vAt.zx / 4.1, c = wind.yx / 19.0;
        vec2 wide = textureGrad(uTone, vec3(c, 11.0), dx.xz / 19.0, dy.xz / 19.0).rb;
        vec4 sandTone = textureGrad(uTone, vec3(a, 11.0), dx.xz / 5.2, dy.xz / 5.2), earthTone = textureGrad(uTone, vec3(b, 10.0), dx.xz / 4.1, dy.xz / 4.1);
        vec2 sandWay = textureGrad(uForm, vec3(a, 11.0), dx.xz / 5.2, dy.xz / 5.2).xy * 2.0 - 1.0, earthWay = textureGrad(uForm, vec3(b, 10.0), dx.xz / 4.1, dy.xz / 4.1).xy * 2.0 - 1.0;
        // The pebbles stand out of the sand before the earth does.
        float mixed = smoothstep(0.35, 0.65, grit + 0.5 * (earthTone.b - 0.5));
        value = mix(sandTone.r, earthTone.r, mixed) + 0.35 * (wide.x - 0.5);
        lean.xz = mix(vec2(sandWay.x * 0.94 + sandWay.y * 0.34, sandWay.y * 0.94 - sandWay.x * 0.34) * (0.42 + 0.5 * broad), earthWay.yx * 0.85, mixed) * (1.0 - 0.7 * salt);
        high = mix(sandTone.b, earthTone.b, mixed);
      }
      vec3 color = vLoose.rgb * (0.84 + 0.2 * broad + 0.14 * middle) * mix(vec3(1.0), vec3(0.8, 0.74, 0.72), grit * 0.55);
      color *= 1.0 + 1.5 * (value - 0.5) * near + 0.1 * (high - 0.5) * near;
      color = mix(color, color * vec3(1.13, 1.08, 1.0), smoothstep(0.6, 0.9, patchy) * (1.0 - grit));
      // The crust of the salt: plates of one to three metres, pushed up against one another, dust in their hollows. Further, only its broad stains.
      if (salt > 0.02) {
        vec2 stretch = vec2(cNoise(vAt.xz * 0.0052 + 9.0), cNoise(vAt.xz * 0.013 + 31.0));
        float damp = smoothstep(0.42, 0.6, 0.6 * stretch.x + 0.4 * stretch.y + 0.1 * (middle - 0.5)), close = 1.0 - smoothstep(55.0, 190.0, away);
        vec3 crust = vLoose.rgb * mix(vec3(0.9, 0.89, 0.88), vec3(0.62, 0.53, 0.45), damp) * (0.93 + 0.14 * middle);
        // Sand the wind drew across it.
        float veil = smoothstep(0.6, 0.86, cNoise(vec2(vAt.x * 0.94 - vAt.z * 0.34, (vAt.x * 0.34 + vAt.z * 0.94) * 0.16) * 0.11 + 3.0)) * (0.45 + 0.4 * patchy);
        if (close > 0.0) {
          vec2 cell = vAt.xz * 0.46 + 0.75 * vec2(middle, cNoise(vAt.zx * 0.19 + 5.0)), id = floor(cell), f = fract(cell), to = vec2(0.0), next = vec2(0.0), mine = id;
          float first = 9.0, second = 9.0;
          for (int n = 0; n < 9; n++) { vec2 o = vec2(float(n % 3) - 1.0, float(n / 3) - 1.0), h = o + 0.12 + 0.76 * vec2(cHash(id + o), cHash(id + o + 17.0)) - f; float d = dot(h, h); if (d < first) { second = first; next = to; first = d; to = h; mine = id + o; } else if (d < second) { second = d; next = h; } }
          vec2 across = next - to;
          float gap = (second - first) / (2.0 * max(0.05, length(across))) / 0.46, own = cHash(mine + 3.0), blur = 0.6 * length(fwidth(vAt.xz)), wide = 0.13 + 0.1 * own + 0.5 * blur, rim = exp(-gap * gap / (wide * wide)), sharp = close * (0.13 + 0.1 * own) / wide;
          // The rim rises, white; a dark line runs along it where it split.
          lean.xz += normalize(across + 1e-5) * rim * (gap / wide) * 1.5 * sharp * smoothstep(0.0, 0.05, gap);
          crust *= mix(1.0, (0.9 + 0.17 * own) * (1.0 + 0.3 * rim) - 0.3 * smoothstep(0.42, 0.0, gap) * smoothstep(0.02, 0.3, gap) * (1.0 - rim), sharp);
          crust *= 1.0 - 0.5 * smoothstep(0.035 + blur, 0.0, gap) * sharp * step(0.35, own);
        }
        color = mix(color, mix(crust, vec3(0.6, 0.38, 0.23) * (0.8 + 0.3 * middle), veil * 0.6), salt);
      }
      // La Corolle from afar: what it waters is green around it. Close by, its own gardens are there.
      if (away > 420.0 && dot(vAt.xz, vAt.xz) < 1.0e6) {
        float grown = smoothstep(420.0, 900.0, away) * smoothstep(980.0, 360.0, length(vAt.xz)) * smoothstep(0.4, 0.58, 0.62 * cNoise(vAt.xz * 0.013 + 70.0) + 0.38 * cNoise(vAt.xz * 0.05 + 12.0));
        color = mix(color, vec3(0.17, 0.2, 0.075) * (0.8 + 0.5 * middle), 0.72 * grown);
      }
      // Bare stone where it is steep, and its rubble just under.
      float bare = smoothstep(0.86, 0.7, up.y + 0.09 * (middle - 0.5) + 0.06 * (patchy - 0.5)) * (1.0 - salt);
      if (bare > 0.004) {
        vec3 beds = strata(vStone.rgb, vAt);
        float close = 1.0 - smoothstep(150.0, 700.0, away);
        if (close > 0.0) {
          // Laid flat on the face it covers: one way in eight, upright or leaning, and the noise hides where they meet.
          float turn = floor(atan(up.z, up.x) / 0.7854 + 0.5 + 0.5 * (middle - 0.5)) * 0.7854;
          vec3 face = vec3(cos(turn), 0.0, sin(turn)), across = vec3(-face.z, 0.0, face.x), rise = up.y + 0.16 * (patchy - 0.5) > 0.45 ? vec3(-0.707 * face.x, 0.707, -0.707 * face.z) : vec3(0.0, 1.0, 0.0);
          vec2 side = vec2(dot(vAt, across), dot(vAt, rise)), sx = vec2(dot(dx, across), dot(dx, rise)), sy = vec2(dot(dy, across), dot(dy, rise));
          vec4 tone = textureGrad(uTone, vec3(side / 9.0, 9.0), sx / 9.0, sy / 9.0), wide = textureGrad(uTone, vec3(side / 37.0 + 0.3, 9.0), sx / 37.0, sy / 37.0);
          vec2 way = textureGrad(uForm, vec3(side / 9.0, 9.0), sx / 9.0, sy / 9.0).xy * 2.0 - 1.0;
          float mark = 1.25 * (tone.r - 0.5) + 1.1 * (wide.r - 0.5), ledge = 0.0, thin = 1.0 - smoothstep(60.0, 150.0, away);
          if (away < 34.0) {
            // The grain of the stone itself, under one's nose.
            float fine = 1.0 - smoothstep(14.0, 34.0, away);
            mark += 1.15 * fine * (textureGrad(uTone, vec3(side / 2.3 + 0.17, 9.0), sx / 2.3, sy / 2.3).r - 0.5);
            way += 0.8 * fine * (textureGrad(uForm, vec3(side / 2.3 + 0.17, 9.0), sx / 2.3, sy / 2.3).xy * 2.0 - 1.0);
          }
          if (thin > 0.0) {
            // Hard beds stand out by a hand: a lit edge, and its shade just under.
            float bed = vAt.y / 0.85 + 1.3 * middle + 2.2 * patchy + 0.5 * (tone.b - 0.5), at = fract(bed), strong = thin * smoothstep(0.12, 0.5, cHash(vec2(floor(bed), 4.0)));
            ledge = strong * (smoothstep(0.62, 0.8, at) - smoothstep(0.93, 1.0, at));
            beds *= 1.0 + 0.24 * ledge - 0.42 * strong * smoothstep(0.4, 0.58, at) * smoothstep(0.7, 0.6, at);
            way.y -= 0.7 * ledge;
          }
          beds *= 1.0 + mark * close;
          lean = mix(lean, (across * way.x + rise * way.y) * 0.9 * close, bare);
        }
        color = mix(color, beds, bare);
      }
      // What fell from it, at its foot: broken stone of its colour over the sand.
      float fallen = away < 60.0 ? smoothstep(0.965, 0.88, up.y) * (1.0 - bare) * (1.0 - salt) * (1.0 - smoothstep(30.0, 60.0, away)) : 0.0;
      if (fallen > 0.02) {
        vec2 lie = vAt.xz / 1.9 + 0.12 * middle;
        vec4 shard = textureGrad(uTone, vec3(lie, 10.0), dx.xz / 1.9, dy.xz / 1.9);
        vec2 tilt = textureGrad(uForm, vec3(lie, 10.0), dx.xz / 1.9, dy.xz / 1.9).xy * 2.0 - 1.0;
        float there = fallen * smoothstep(0.4, 0.52, shard.b + 0.3 * (patchy - 0.5));
        color = mix(color * (1.0 - 0.2 * fallen * smoothstep(0.5, 0.35, shard.b)), vStone.rgb * (1.1 + 1.3 * (shard.r - 0.5)), 0.8 * there);
        lean.xz = mix(lean.xz, tilt * 1.2, there);
      }
      // A low sky lights the ground from one side: its hollows and swells, which nobody sees at noon, are all there is to see then.
      if (uLow * near > 0.0) lean.xz += uLow * near * (1.0 - bare) * (1.0 - salt) * (0.26 * cSlope(vAt.xz * 0.15 + 0.4 * middle) + 0.17 * cSlope(vAt.zx * 0.52).yx);
      // What sees little of the sky is darker, and bluer: it has no other light.
      color *= mix(vec3(0.5, 0.53, 0.62), vec3(1.0), smoothstep(0.25, 0.95, relief.z));
      if (away < 40.0) color *= contactAt(vAt);
      diffuseColor.rgb = color;
      lean *= 1.0 - 0.68 * uMoonlit; // a low moon turns every ripple and pebble into a hard spot of light
      vec3 leaning = normalize(up - lean + up * dot(up, lean));`).replace('#include <normal_fragment_maps>', `
      normal = normalize((viewMatrix * vec4(leaning, 0.0)).xyz);`).replace('#include <lights_fragment_end>', `${TOWN_NIGHT_GLSL}
      reflectedLight.indirectDiffuse += diffuseColor.rgb * (uEcho * 0.72 + uFill * 0.6) * smoothstep(0.92, 0.55, up.y) * (1.0 - smoothstep(380.0, 560.0, distance(vAt.xz, uTown.xy)));
      if (uLow > 0.0) {
        float toward = dot(leaning.xz, normalize(uSun.xz + 1e-5)) * (1.0 - 0.75 * salt); // (the plates of the salt already stand out)
        reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.62, 0.66, 0.86), uLow * smoothstep(0.02, -0.4, toward));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uNear * uLow * 0.55 * smoothstep(-0.12, 0.42, toward);
      }`).replace('#include <opaque_fragment>', AIR_GLSL), 'lit');
  };
  return material;
}
