import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { SKINS } from '../architecture/skins';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun, SUN_HOUR } from '../ground';
import { linkSky } from '../sky';
import { CAST } from './contact';
import type { Crew } from './crew';
import { GORGE_AIR, GORGE_AIR_GLSL, RELIEF_GLSL, STRATA_GLSL, type Atlas } from './ground';
import { models, type Model } from './models';
import { NEAR_CELL, STRIDE, WIDE_CELL } from './planter';

interface Cell { x: number; z: number; side: number; lists: Map<string, Float32Array> }
interface Herd { type: string; model: Model; levels: { mesh: THREE.InstancedMesh; reach: number }[] }
const NEAR_REACH = 205, WIDE_REACH = 2600, MOVED = 9, TURNED = 0.13, MARGIN = 0.36; // m, m, m, rad, rad
const BODIES = 130; // m around the player where things can be run into
const clock = { value: 0 };

/** All that stands in the canton by the thousand: one draw for each shape and each level of detail, filled again as the eye moves and turns. */
export class Herds {
  readonly group = new THREE.Group();
  private readonly herds: Herd[] = [];
  private readonly cells = new Map<string, Cell>();
  private readonly asked = new Set<string>();
  private readonly bodies = new Map<string, RAPIER.Collider>();
  private readonly hulls = new Map<string, Float32Array>();
  private readonly seen = { x: Infinity, z: Infinity, turn: 0, half: 0 };
  private readonly around = { x: Infinity, z: Infinity };
  private dark: THREE.Material | null = null;
  private queue: Herd[] = [];
  private visible: { cell: Cell; gap: number }[] = [];
  private fresh = false;
  /** Instances drawn, for who measures. */
  count = 0;

  constructor(private readonly world: RAPIER.World, private readonly crew: Crew, sheets: Atlas) {
    const stuffs = { plant: plantMaterial(sheets, true), gear: plantMaterial(sheets, false), stone: stoneMaterial(sheets), shade: shadeMaterial(sheets) };
    this.dark = stuffs.shade;
    for (const [type, model] of models()) {
      const material = model.stuff === 'sign' ? signMaterial(sheets, model.map!) : stuffs[model.stuff];
      this.herds.push({ type, model, levels: model.levels.map(({ geometry, reach }, level) => ({ mesh: this.draw(geometry, material, 64, `${type} ${level}`), reach })) });
      if (model.solid && model.stuff === 'stone') this.hulls.set(type, (model.levels[model.levels.length - 1].geometry.attributes.position.array as Float32Array).slice());
    }
  }
  private draw(geometry: THREE.BufferGeometry, material: THREE.Material, room: number, name: string): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, material, room);
    mesh.name = name;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.visible = false;
    // Over the ground and the roads, which are laid on it.
    if (material === this.dark) { mesh.receiveShadow = false; mesh.renderOrder = 5; }
    this.group.add(mesh);
    return mesh;
  }

  /** `player`: where things can be touched. `all`: before the first image, or after a jump. */
  update(camera: THREE.PerspectiveCamera, player: { x: number; z: number }, dt: number, all = false): void {
    clock.value += dt;
    const { x, z } = camera.position, way = camera.getWorldDirection(ahead), turn = Math.atan2(way.x, way.z), half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) / Math.max(0.35, Math.hypot(way.x, way.z)), { seen } = this, turned = Math.abs(Math.atan2(Math.sin(turn - seen.turn), Math.cos(turn - seen.turn)));
    if (all || Math.hypot(x - seen.x, z - seen.z) > MOVED || turned > TURNED || Math.abs(half - seen.half) > 0.1 || (this.fresh && !this.queue.length)) {
      if (all || Math.hypot(x - seen.x, z - seen.z) > MOVED) this.want(x, z);
      Object.assign(seen, { x, z, turn, half });
      this.fresh = false;
      this.visible = [];
      for (const cell of this.cells.values()) {
        const gap = Math.hypot(Math.max(0, cell.x - x, x - cell.x - cell.side), Math.max(0, cell.z - z, z - cell.z - cell.side));
        if (gap > 70) {
          const u = cell.x + cell.side / 2 - x, v = cell.z + cell.side / 2 - z, far = Math.hypot(u, v), off = Math.atan2(u, v) - turn;
          if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > half + MARGIN + Math.asin(Math.min(1, (cell.side * 0.71) / far))) continue;
        }
        this.visible.push({ cell, gap });
      }
      this.queue = [...this.herds];
    }
    for (let n = 0; this.queue.length && (all || n < 7); n++) this.fill(this.queue.shift()!, x, z);
    if (all || Math.hypot(player.x - this.around.x, player.z - this.around.z) > 18) { this.around.x = player.x; this.around.z = player.z; this.harden(); }
  }
  /** Whether everything around has come. */
  get whole(): boolean { return !this.asked.size; }
  get waiting(): number { return this.asked.size; }

  private want(x: number, z: number): void {
    const ask: { key: string; near: boolean; i: number; j: number; side: number; gap: number }[] = [];
    for (const [near, side, reach] of [[true, NEAR_CELL, NEAR_REACH], [false, WIDE_CELL, WIDE_REACH]] as const) {
      const span = Math.ceil(reach / side), ci = Math.floor(x / side), cj = Math.floor(z / side);
      for (let j = cj - span; j <= cj + span; j++) for (let i = ci - span; i <= ci + span; i++) {
        const gap = Math.hypot(Math.max(0, i * side - x, x - (i + 1) * side), Math.max(0, j * side - z, z - (j + 1) * side)), key = `${near ? 'n' : 'w'}${i}:${j}`;
        if (gap < reach && !this.cells.has(key) && !this.asked.has(key)) ask.push({ key, near, i, j, side, gap: near ? gap : gap * 0.4 });
      }
    }
    for (const [key, { x: cx, z: cz, side }] of this.cells) if (Math.max(cx - x, x - cx - side, cz - z, z - cz - side) > (side === NEAR_CELL ? NEAR_REACH + 64 : WIDE_REACH + 256)) this.cells.delete(key);
    ask.sort((a, b) => a.gap - b.gap);
    for (const { key, near, i, j, side } of ask) {
      this.asked.add(key);
      this.crew.ask({ kind: 'sow', key, near, i, j }, (answer) => { this.asked.delete(key); if (answer.kind === 'sow') { this.cells.set(key, { x: i * side, z: j * side, side, lists: new Map(answer.sown.map(({ type, list }) => [type, list])) }); this.fresh = true; } });
    }
  }

  private fill(herd: Herd, x: number, z: number): void {
    const { type, levels } = herd, most = levels[levels.length - 1].reach, counts = levels.map(() => 0);
    for (const { cell, gap } of this.visible) {
      if (gap > most) continue;
      const list = cell.lists.get(type);
      if (!list) continue;
      for (let k = 0; k < list.length; k += STRIDE) {
        // (A big one is seen from further than a small one of the same kind.)
        const far = Math.hypot(list[k + 12] - x, list[k + 14] - z) / Math.max(0.6, Math.min(2.2, Math.abs(list[k + 5])));
        let level = 0;
        while (level < levels.length && far > levels[level].reach) level++;
        if (level === levels.length) continue;
        let { mesh } = levels[level];
        const to = counts[level]++;
        if (to >= mesh.instanceMatrix.count) {
          const wider = this.draw(mesh.geometry, mesh.material as THREE.Material, mesh.instanceMatrix.count * 2, mesh.name);
          (wider.instanceMatrix.array as Float32Array).set(mesh.instanceMatrix.array); (wider.instanceColor!.array as Float32Array).set(mesh.instanceColor!.array);
          wider.castShadow = mesh.castShadow;
          this.group.remove(mesh); mesh.dispose();
          levels[level].mesh = mesh = wider;
        }
        const matrix = mesh.instanceMatrix.array, tint = mesh.instanceColor!.array;
        for (let c = 0; c < 16; c++) matrix[to * 16 + c] = list[k + c];
        for (let c = 0; c < 3; c++) tint[to * 3 + c] = list[k + 16 + c];
      }
    }
    levels.forEach(({ mesh, reach }, level) => {
      const n = counts[level], before = mesh.count;
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.castShadow = herd.model.shade > 0 && (level === 0 || levels[level - 1].reach < herd.model.shade) && reach > 0;
      this.count += n - before;
      if (!n) return;
      for (const [attribute, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor!, 3]] as const) { attribute.clearUpdateRanges(); attribute.addUpdateRange(0, n * size); attribute.needsUpdate = true; }
    });
  }

  /** What stands near the player can be run into. */
  private harden(): void {
    const { x, z } = this.around, keep = new Set<string>();
    for (const [key, cell] of this.cells) {
      if (cell.side !== WIDE_CELL || Math.max(cell.x - x, x - cell.x - cell.side, cell.z - z, z - cell.z - cell.side) > BODIES) continue;
      for (const { type, model: { solid, stuff } } of this.herds) {
        const list = solid && cell.lists.get(type);
        if (!list) continue;
        for (let k = 0; k < list.length; k += STRIDE) {
          if (Math.hypot(list[k + 12] - x, list[k + 14] - z) > BODIES) continue;
          matrix.fromArray(list, k).decompose(at, turn, size);
          if (stuff === 'stone' && size.x < 0.6) continue;
          const id = `${key}/${type}/${k}`;
          keep.add(id);
          if (this.bodies.has(id)) continue;
          const hull = this.hulls.get(type);
          let shape: RAPIER.ColliderDesc | null;
          if (hull) { const points = hull.slice(); for (let n = 0; n < points.length; n += 3) { points[n] *= size.x; points[n + 1] *= size.y; points[n + 2] *= size.z; } shape = RAPIER.ColliderDesc.convexHull(points); } else {
            shape = RAPIER.ColliderDesc.cuboid(solid.x * size.x, solid.y * size.y, solid.z * size.z);
            at.add(shift.fromArray(solid.at ?? [0, 0, 0]).multiply(size).applyQuaternion(turn));
          }
          if (shape) this.bodies.set(id, this.world.createCollider(shape.setTranslation(at.x, at.y, at.z).setRotation(turn).setFriction(0.7)));
        }
      }
    }
    for (const [id, body] of this.bodies) if (!keep.has(id)) { this.world.removeCollider(body, false); this.bodies.delete(id); }
  }
}
const ahead = new THREE.Vector3(), matrix = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(), shift = new THREE.Vector3(), turn = new THREE.Quaternion();

/** The shade of the relief and of the clouds on a thing, and the air before it, by its foot. */
const FOOT = `
      vec4 footAt = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0), relief = textureLod(uRelief, (footAt.xz - vec2(ORIGIN)) / EXTENT, 0.0);
      vLit = cloudShade(footAt.xz) * mix(1.0, sunlit(4.0 + 16.0 * relief.xy), smoothstep(30.0, 90.0, distance(footAt.xyz, cameraPosition)) * 0.92 + 0.08);
      vSky = smoothstep(0.25, 0.95, relief.z);
      vAir = gorgeAir(footAt.xyz);`;
const footed = (vertex: string, more = '') => {
  const [, origin, extent] = /- vec2\(([^)]+)\)\) \/ ([\d.]+)\)/.exec(RELIEF_GLSL)!;
  return `varying float vLit, vSky;\nvarying vec4 vAir;\nuniform float uClock;\n${more}${CLOUD_SHADE_GLSL}\n${RELIEF_GLSL}\n${GORGE_AIR_GLSL}\n${vertex}`.replace('#include <begin_vertex>', `#include <begin_vertex>${FOOT.replace('ORIGIN', origin).replace('EXTENT', extent)}`);
};
/** The air of the gorge takes them as it takes the ground they stand on. */
const aired = (fragment: string) => `varying vec4 vAir;\n${fragment}`.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vAir.rgb, vAir.a);\n#include <opaque_fragment>');
const SKY_SHADE = 'diffuseColor.rgb *= mix(vec3(0.5, 0.53, 0.62), vec3(1.0), vSky);';

function plantMaterial({ light }: Atlas, alive: boolean): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: alive ? THREE.DoubleSide : THREE.FrontSide });
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS, { uSunHour: SUN_HOUR, uRelief: { value: light }, uClock: clock }, GORGE_AIR);
    shader.vertexShader = footed(shader.vertexShader);
    if (alive) shader.vertexShader = shader.vertexShader.replace('vSky = smoothstep', `
      float gust = sin(uClock * 1.7 + footAt.x * 0.21 + footAt.z * 0.17) + 0.5 * sin(uClock * 4.3 + footAt.x * 0.7 + position.y * 3.0);
      transformed.xz += color.a * color.a * gust * 0.035;
      vSky = smoothstep`);
    shader.fragmentShader = dimSun(`varying float vLit, vSky;\n${aired(shader.fragmentShader)}`.replace('#include <color_fragment>', `#include <color_fragment>\n${SKY_SHADE}`), 'vLit');
    // Leaves are lit as the ball they make, whichever side is seen.
    if (alive) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  material.customProgramCacheKey = () => `canton-plant-${alive}`;
  return material;
}
function signMaterial({ light }: Atlas, map: THREE.Texture): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ map });
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS, { uSunHour: SUN_HOUR, uRelief: { value: light }, uClock: clock }, GORGE_AIR);
    shader.vertexShader = footed(shader.vertexShader);
    shader.fragmentShader = dimSun(`varying float vLit, vSky;\n${aired(shader.fragmentShader)}`.replace('#include <color_fragment>', `#include <color_fragment>\n${SKY_SHADE}`), 'vLit');
  };
  material.customProgramCacheKey = () => 'canton-sign';
  return material;
}
/** The same beds as the walls behind them, the same strokes, and sand on what lies flat. */
function stoneMaterial({ light }: Atlas): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS, { uSunHour: SUN_HOUR, uRelief: { value: light }, uClock: clock, uTone: SKINS.uTone, uForm: SKINS.uForm }, GORGE_AIR);
    shader.vertexShader = footed(shader.vertexShader, 'varying vec3 vAt, vUp;\nvarying float vFoot;\n').replace('vSky = smoothstep', `
      vAt = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
      vUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      vFoot = position.y;
      vSky = smoothstep`);
    shader.fragmentShader = dimSun(`varying float vLit, vSky, vFoot;\nvarying vec3 vAt, vUp;\nuniform highp sampler2DArray uTone, uForm;\n${STRATA_GLSL}\n${aired(shader.fragmentShader)}`.replace('#include <color_fragment>', `
      vec3 up = normalize(vUp), dx = dFdx(vAt), dy = dFdy(vAt), lean = vec3(0.0), tint = vColor.rgb, rock = strata(tint, vAt);
      float away = length(vViewPosition), close = 1.0 - smoothstep(60.0, 300.0, away);
      bool east = abs(up.x) > abs(up.z);
      vec2 side = east ? vAt.zy : vAt.xy, sx = east ? dx.zy : dx.xy, sy = east ? dy.zy : dy.xy;
      vec4 tone = textureGrad(uTone, vec3(side / 4.2, 9.0), sx / 4.2, sy / 4.2), top = textureGrad(uTone, vec3(vAt.xz / 3.1, 10.0), dx.xz / 3.1, dy.xz / 3.1);
      vec2 way = textureGrad(uForm, vec3(side / 4.2, 9.0), sx / 4.2, sy / 4.2).xy * 2.0 - 1.0;
      float flatness = smoothstep(0.62, 0.86, up.y + 0.25 * (tone.b - 0.5));
      rock *= 1.0 + 1.5 * (tone.r - 0.5) * close * (1.0 - flatness);
      // Tops bleached by the sun and dusted, feet in the shade of what they stand on.
      rock = mix(rock, (tint * 1.25 + vec3(0.12, 0.075, 0.04)) * (0.85 + 0.6 * (top.r - 0.5) * close), 0.62 * flatness);
      rock *= mix(0.62, 1.0, smoothstep(-0.25, 0.22, vFoot));
      lean = ((east ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)) * way.x + vec3(0.0, way.y, 0.0)) * 0.95 * close * (1.0 - flatness);
      diffuseColor.rgb = rock;
      ${SKY_SHADE}
      vec3 leaning = normalize(up - lean + up * dot(up, lean));`).replace('#include <normal_fragment_maps>', `
      normal = normalize((viewMatrix * vec4(leaning, 0.0)).xyz);`), 'vLit');
  };
  material.customProgramCacheKey = () => 'canton-stone';
  return material;
}
/**
 * The dark at the foot of a plant or a rock, and beyond what the lamp of the sun covers around the player, the shade it
 * throws: at dawn the whole desert is striped by it. Of each instance, only a foot, sizes (`FEET` in planter.ts), no matrix.
 */
function shadeMaterial({ light, slope }: Atlas): THREE.ShaderMaterial {
  const [, origin, extent] = /- vec2\(([^)]+)\)\) \/ ([\d.]+)\)/.exec(RELIEF_GLSL)!;
  return new THREE.ShaderMaterial({
    uniforms: { ...CLOUDS, ...CAST, ...GORGE_AIR, uSunHour: SUN_HOUR, uRelief: { value: light }, uSlope: { value: slope } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `uniform vec4 uCast;\nuniform vec2 uFocus;\nuniform sampler2D uSlope;\nvarying vec3 vSpot;\nvarying float vDark;\n${CLOUD_SHADE_GLSL}\n${RELIEF_GLSL}\n${GORGE_AIR_GLSL}
      vec2 leanAt(vec2 at) { vec2 n = textureLod(uSlope, (at - vec2(${origin})) / ${extent}, 0.0).rg * 2.0 - 1.0; return -n / sqrt(max(0.05, 1.0 - dot(n, n))); }
      void main() {
        vec3 foot = instanceMatrix[3].xyz;
        float round = instanceMatrix[0].x, high = instanceMatrix[0].y, wide = instanceMatrix[1].x, away = distance(foot, cameraPosition), far = smoothstep(52.0, 68.0, distance(foot.xz, uFocus));
        vec2 at;
        vSpot = position;
        if (position.z < 0.5) { at = position.xy * round * 1.25; vDark = 0.62 * (1.0 - smoothstep(0.4, 0.8, length(instanceMatrix[2].xy))); }
        else {
          vec4 relief = textureLod(uRelief, (foot.xz - vec2(${origin})) / ${extent}, 0.0);
          at = uCast.xy * position.y * min(70.0, high * uCast.z) + vec2(-uCast.y, uCast.x) * position.x * wide * 1.25;
          vDark = uCast.w * far * cloudShade(foot.xz) * sunlit(4.0 + 16.0 * relief.xy);
        }
        vDark *= (1.0 - smoothstep(290.0, 420.0, away)) * (1.0 - gorgeAir(foot).a);
        vec2 lean = instanceMatrix[2].xy;
        if (position.z > 0.5) lean = 0.5 * (leanAt(foot.xz) + leanAt(foot.xz + at));
        vec4 seen = viewMatrix * vec4(foot.x + at.x, foot.y + dot(lean, at) + 0.04, foot.z + at.y, 1.0);
        seen.xyz *= 1.0 - (position.z < 0.5 ? 0.03 : 0.05);
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `varying vec3 vSpot;\nvarying float vDark;
      void main() {
        float dark = vDark * (vSpot.z < 0.5 ? pow(max(0.0, 1.0 - length(vSpot.xy)), 1.5) * 1.6 : smoothstep(1.0, 0.55, abs(vSpot.x)) * smoothstep(1.0, 0.8, vSpot.y) * (1.0 - 0.35 * vSpot.y));
        if (dark < 0.004) discard;
        gl_FragColor = vec4(0.1, 0.045, 0.09, min(0.8, dark));
      }`,
  });
}
