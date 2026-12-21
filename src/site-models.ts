import * as THREE from 'three';
import { loadModel } from './loading';
import { linkSky } from './sky';

// Hand-built site models (assets/sites/*/build_*.py), three levels of detail per file.
// Until they are loaded, or if loading fails, buildSite keeps the box prototype.
const FILES = ['fuel', 'wreck'] as const;
const LEVELS = [['near', 0], ['mid', 60], ['far', 250]] as const;
// The atlas paints accent surfaces in this colour; its alpha marks them for the per-site accent.
const PAINTED = new THREE.Color(0x437a80);

export const SITE_FILES = FILES.flatMap((file) => LEVELS.map(([lod]) => `sites/${file}_${lod}.glb`));

const scenes = new Map<string, THREE.Object3D>();
const tinted = new Map<string, THREE.Material>();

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

export async function loadSiteModels(): Promise<void> {
  try {
    await Promise.all(FILES.flatMap((file) => LEVELS.map(async ([lod]) => {
      const gltf = await loadModel(`sites/${file}_${lod}.glb`);
      gltf.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        o.userData.shared = true;
        for (const m of [o.material].flat()) prepare(m);
      });
      scenes.set(`${file}_${lod}`, gltf.scene);
    })));
  } catch (error) {
    console.warn('Site models unavailable, keeping the prototype', error);
    scenes.clear();
  }
}

export function hasSiteModels(): boolean {
  return scenes.size === FILES.length * LEVELS.length;
}

function accentMaterial(source: THREE.Material, accent: number): THREE.Material {
  const key = `${source.uuid}:${accent}`;
  let material = tinted.get(key);
  if (!material) {
    const ratio = new THREE.Color(accent);
    ratio.setRGB(ratio.r / PAINTED.r, ratio.g / PAINTED.g, ratio.b / PAINTED.b);
    material = source.clone();
    material.onBeforeCompile = (shader) => {
      linkSky(shader);
      shader.uniforms.uAccent = { value: ratio };
      shader.fragmentShader = 'uniform vec3 uAccent;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          diffuseColor.rgb *= mix(vec3(1.0), uAccent, step(0.5, sampledDiffuseColor.a));
        #endif
        diffuseColor.a = 1.0;`);
    };
    tinted.set(key, material);
  }
  return material;
}

/** A level-of-detail object for node `<base>__<lod>` of `<file>_<lod>.glb`, at the module origin. */
export function siteModel(file: (typeof FILES)[number], base: string, accent?: number): THREE.LOD {
  const lod = new THREE.LOD();
  for (const [level, distance] of LEVELS) {
    const node = scenes.get(`${file}_${level}`)?.getObjectByName(`${base}__${level}`);
    if (!node) continue;
    const copy = node.clone(true);
    copy.position.set(0, 0, 0);
    if (accent !== undefined) copy.traverse((o) => {
      if (o instanceof THREE.Mesh && !Array.isArray(o.material) && o.material.name.startsWith(`${file}_site`)) {
        o.material = accentMaterial(o.material, accent);
      }
    });
    lod.addLevel(copy, distance);
  }
  return lod;
}
