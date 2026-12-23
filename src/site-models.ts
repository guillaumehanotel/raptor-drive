import * as THREE from 'three';
import { loadModel } from './loading';
import { linkSky } from './sky';

// Models that replace the boxes of buildSite, with levels of detail: tools/build-sites.mjs, and assets/sites/wreck for the pick-ups.
// Until they are loaded, or if loading fails, buildSite keeps the boxes.
const LEVELS = ['near', 'mid', 'far'] as const;
/** Distance in metres from which each level is drawn. A pack is one file, except the wrecks with one file per level. */
const PACKS = {
  station: [0, 130, 340],
  poles: [0, 70, 200],
  ruins: [0, 0, 130],
  train: [0, 90, 280],
  wreck: [0, 60, 250],
  pyramid: [0, 170, 600],
} as const;
export type Pack = keyof typeof PACKS;
const packs = Object.keys(PACKS) as Pack[];
const fileOf = (pack: Pack, level: string) => pack === 'wreck' ? `sites/wreck_${level}.glb` : `sites/${pack}.glb`;

export const SITE_FILES = [...new Set(packs.flatMap((pack) => LEVELS.map((level) => fileOf(pack, level))))];

const scenes = new Map<string, THREE.Object3D>();

function prepare(material: THREE.Material): void {
  material.onBeforeCompile = linkSky;
  // The exporter may leave filters unset: tiled asphalt and concrete need mipmaps to avoid moiré.
  for (const value of Object.values(material)) {
    if (!(value instanceof THREE.Texture)) continue;
    value.minFilter = THREE.LinearMipmapLinearFilter;
    value.generateMipmaps = true;
    value.anisotropy = 8;
  }
}

/** Rust, wood and concrete have no reflections: the cheaper material looks the same. */
function matt(source: THREE.Material): THREE.Material {
  if (!(source instanceof THREE.MeshStandardMaterial)) return source;
  const { name, color, map, normalMap, normalScale, side, alphaTest, vertexColors } = source;
  return new THREE.MeshLambertMaterial({ name, color, map, normalMap, normalScale, side, alphaTest, vertexColors });
}

export async function loadSiteModels(): Promise<void> {
  try {
    await Promise.all(SITE_FILES.map(async (file) => {
      const gltf = await loadModel(file);
      const made = new Map<THREE.Material, THREE.Material>();
      gltf.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        o.userData.shared = true;
        const source = o.material as THREE.Material;
        if (!made.has(source)) {
          made.set(source, file.includes('wreck') ? source : matt(source));
          prepare(made.get(source)!);
        }
        o.material = made.get(source);
      });
      scenes.set(file, gltf.scene);
    }));
  } catch (error) {
    console.warn('Site models unavailable, keeping the prototype', error);
    scenes.clear();
  }
}

export function hasSiteModels(): boolean {
  return scenes.size === SITE_FILES.length;
}

/** What the build script wrote on a model. */
export function siteExtras(pack: Pack, base: string): Record<string, unknown> {
  return scenes.get(fileOf(pack, 'near'))?.getObjectByName(`${base}__near`)?.userData ?? {};
}

/** A level-of-detail object for the nodes `<base>__<level>` of a pack, at the module origin. */
export function siteModel(pack: Pack, base: string): THREE.LOD {
  const lod = new THREE.LOD();
  LEVELS.forEach((level, i) => {
    const node = scenes.get(fileOf(pack, level))?.getObjectByName(`${base}__${level}`);
    if (!node) return;
    const copy = node.clone(true);
    copy.position.set(0, 0, 0);
    lod.addLevel(copy, PACKS[pack][i]);
  });
  return lod;
}
