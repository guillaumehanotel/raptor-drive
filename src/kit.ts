import * as THREE from 'three';
import { dusted } from './dust';
import { linkSky } from './sky';
import { loadModel } from './loading';
import { SETTLED, SETTLED_GLSL } from './settled-sand';

// Vehicles, trains, aircraft, buildings and small things, from CC0 catalogues: tools/build-kit.mjs.
const LEVELS = ['near', 'mid', 'far'] as const;
export type Level = typeof LEVELS[number];
export const KIT_FILES = ['props', 'places', 'vehicles', 'sky'].map((name) => `sites/kit_${name}.glb`);

export interface Part { geometry: THREE.BufferGeometry; material: THREE.Material }
export interface Extras {
  box: number[]; // smallest then largest corner
  wheels?: number[][]; // x, y, z, radius
  [joint: string]: number[] | number[][] | undefined;
}
interface Model { levels: Record<Level, Part[]>; extras: Extras }
const models = new Map<string, Model>();

/**
 * One material for everything that has no picture. The fourth number of the colour is the wear: rust, streaks and
 * peeled paint where it is high, only dust where it is low. In metres of the model, so that big things are not blurred.
 */
export const weathered = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
weathered.onBeforeCompile = (shader) => {
  linkSky(shader);
  shader.uniforms.uSettled = { value: SETTLED.texture };
  shader.vertexShader = `varying vec4 vPlace;\nvarying float vUpward;\nvarying vec3 vSand;\n${SETTLED_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 upward = objectNormal;
    vPlace = vec4(position, 0.0);
    vec4 foot = vec4(0.0, 0.0, 0.0, 1.0);
    #ifdef USE_INSTANCING
      upward = mat3(instanceMatrix) * upward;
      foot = instanceMatrix * foot;
      vPlace.xyz *= length(instanceMatrix[1].xyz);
      vPlace.w = fract(dot(instanceMatrix[3].xz, vec2(0.137, 0.271))) * 40.0;
    #endif
    vSand = settledAt((modelMatrix * foot).xz);
    vUpward = normalize(mat3(modelMatrix) * upward).y;`);
  shader.fragmentShader = `varying vec4 vPlace;\nvarying float vUpward;\nvarying vec3 vSand;
    float grain(vec3 v) {
      vec3 p = fract(v * vec3(0.1031, 0.11369, 0.13787));
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }
    float cloudy(vec3 v) {
      vec3 i = floor(v), f = fract(v);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(grain(i), grain(i + vec3(1, 0, 0)), f.x), mix(grain(i + vec3(0, 1, 0)), grain(i + vec3(1, 1, 0)), f.x), f.y),
        mix(mix(grain(i + vec3(0, 0, 1)), grain(i + vec3(1, 0, 1)), f.x), mix(grain(i + vec3(0, 1, 1)), grain(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    ${shader.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float wear = diffuseColor.a, away = length(vViewPosition);
        vec3 at = vPlace.xyz + vPlace.w;
        float broad = cloudy(at * 0.9), fine = away < 70.0 ? cloudy(at * 7.0) : 0.5;
        float streak = away < 110.0 ? cloudy(vec3(at.x * 5.0, at.y * 0.55, at.z * 5.0)) : 0.5;
        float rusted = smoothstep(1.05 - 0.62 * wear, 1.3 - 0.62 * wear, broad * 0.62 + streak * 0.34 + fine * 0.24) * step(0.05, wear);
        vec3 rust = mix(vec3(0.075, 0.028, 0.014), vec3(0.26, 0.095, 0.032), fine);
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.78 + 0.44 * mix(streak, fine, 0.4)), rust, rusted * 0.88);
        float dust = 0.62 * smoothstep(0.25, 0.95, vUpward) * (0.45 + 0.8 * broad) + 0.5 * smoothstep(1.0, 0.0, abs(vPlace.y)) * (0.5 + 0.7 * fine) * (wear < 0.2 ? 0.35 : 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vSand, min(0.72, dust));
        diffuseColor.a = 1.0;
      }`);
};

export async function loadKit(): Promise<void> {
  try {
    await Promise.all(KIT_FILES.map(async (file) => {
      const { scene } = await loadModel(file), made = new Map<THREE.Material, THREE.Material>();
      scene.updateMatrixWorld(true);
      const matted = (source: THREE.Material): THREE.Material => {
        if (source.name === 'Weathered' || !(source instanceof THREE.MeshStandardMaterial)) return weathered;
        let material = made.get(source);
        if (!material) {
          const { name, map } = source;
          if (map) map.anisotropy = 4;
          material = new THREE.MeshLambertMaterial({ name, map, side: THREE.DoubleSide, color: 0xffffff });
          material.onBeforeCompile = dusted;
          made.set(source, material);
        }
        return material;
      };
      for (const node of scene.children) {
        const [name, level] = node.name.split('__') as [string, Level];
        if (!LEVELS.includes(level)) continue;
        const parts: Part[] = [];
        node.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          parts.push({ geometry: settled(o), material: matted(o.material) });
        });
        const model = models.get(name) ?? { levels: { near: [], mid: [], far: [] }, extras: { box: [0, 0, 0, 0, 0, 0] } };
        model.levels[level] = parts;
        if (level === 'near') model.extras = { ...model.extras, ...node.userData };
        models.set(name, model);
      }
    }));
  } catch (error) {
    console.warn('Kit unavailable', error);
    models.clear();
  }
}

/** The file keeps positions as small integers, scaled by the node: here in metres, so that every instance is just a place. */
function settled(mesh: THREE.Mesh): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = mesh.geometry.clone(), from = geometry.attributes.position, v = new THREE.Vector3();
  const position = new Float32Array(from.count * 3), normal = new Float32Array(from.count * 3), facing = geometry.attributes.normal;
  for (let i = 0; i < from.count; i++) v.fromBufferAttribute(from, i).applyMatrix4(mesh.matrixWorld).toArray(position, i * 3);
  for (let i = 0; i < from.count; i++) v.fromBufferAttribute(facing, i).transformDirection(mesh.matrixWorld).toArray(normal, i * 3);
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return geometry;
}

/** One more model, made elsewhere. */
export const adopt = (name: string, levels: Record<Level, Part[]>, extras: Extras): void => { models.set(name, { levels, extras }); };
export const inKit = (name: string): boolean => models.has(name);
export const hasKit = (): boolean => models.size > 0;
export const kitNames = (): string[] => [...models.keys()];
export const kitParts = (name: string, level: Level = 'near'): Part[] => models.get(name)?.levels[level] ?? [];
export const kitExtras = (name: string): Extras => models.get(name)?.extras ?? { box: [-0.5, 0, -0.5, 0.5, 1, 0.5] };

/** A single object, for what moves on its own. */
export function kitObject(name: string, level: Level = 'near'): THREE.Group {
  const group = new THREE.Group();
  for (const { geometry, material } of kitParts(name, level)) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = level === 'near';
    mesh.userData.shared = true;
    group.add(mesh);
  }
  return group;
}

/** One of each, for the warm-up: what moves on its own may appear anywhere, at any time. */
export function kitSamples(): THREE.Group {
  const root = new THREE.Group();
  for (const name of models.keys()) for (const level of LEVELS) {
    root.add(kitObject(name, level));
    if (level !== 'near') continue;
    for (const { geometry, material } of kitParts(name)) {
      if (material === weathered) continue;
      const many = new THREE.InstancedMesh(geometry, material, 1);
      many.castShadow = many.receiveShadow = true;
      root.add(many);
    }
  }
  return root;
}

export interface Placed { name: string; matrix: THREE.Matrix4 }
const REACH = [0, 95, 270]; // m, distance from which each level is drawn
const CELL = 90; // m: things close to each other share their draws

/** Everything that stands in a place, a few draws for each kind of thing. */
export function kitScene(placed: Placed[]): THREE.Group {
  const root = new THREE.Group(), cells = new Map<string, Placed[]>();
  for (const one of placed) {
    const { elements } = one.matrix, key = `${Math.round(elements[12] / CELL)},${Math.round(elements[14] / CELL)}`;
    cells.set(key, [...cells.get(key) ?? [], one]);
  }
  for (const [key, things] of cells) {
    const lod = new THREE.LOD(), [cx, cz] = key.split(',').map((k) => Number(k) * CELL);
    lod.position.set(cx, 0, cz);
    const kinds = new Map<string, Placed[]>();
    for (const one of things) kinds.set(one.name, [...kinds.get(one.name) ?? [], one]);
    const back = new THREE.Matrix4().makeTranslation(-cx, 0, -cz);
    LEVELS.forEach((level, k) => {
      const group = new THREE.Group();
      for (const [name, all] of kinds) for (const { geometry, material } of kitParts(name, level)) {
        const mesh = new THREE.InstancedMesh(geometry, material, all.length);
        all.forEach(({ matrix }, i) => mesh.setMatrixAt(i, matrix.clone().premultiply(back)));
        mesh.castShadow = mesh.receiveShadow = k === 0;
        mesh.userData.shared = true;
        mesh.userData.things = all;
        group.add(mesh);
      }
      lod.addLevel(group, REACH[k] + (k ? CELL / 2 : 0));
    });
    root.add(lod);
  }
  return root;
}

const GONE = new THREE.Matrix4().makeScale(0, 0, 0);
/** Takes one thing out of a place: it fell, or something else draws it from now on. */
export function hide(root: THREE.Object3D, one: Placed): void {
  root.traverse((mesh) => {
    const k = mesh instanceof THREE.InstancedMesh ? (mesh.userData.things as Placed[] | undefined)?.indexOf(one) ?? -1 : -1;
    if (k < 0) return;
    (mesh as THREE.InstancedMesh).setMatrixAt(k, GONE);
    (mesh as THREE.InstancedMesh).instanceMatrix.needsUpdate = true;
  });
}
