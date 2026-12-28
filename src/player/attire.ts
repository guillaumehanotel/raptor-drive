import * as THREE from 'three';

/** What Pete wears in the Adventure mode (tools/build-attire.mjs). Before his figure is made: it takes its matters from the rider's. */
export async function dressForStory(pete: THREE.Object3D): Promise<void> {
  const loader = new THREE.TextureLoader(), [poncho, hat] = await Promise.all(['poncho', 'hat'].map((name) => loader.loadAsync(`${import.meta.env.BASE_URL}textures/pete/${name}.webp`)));
  pete.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const own = o.material as THREE.MeshStandardMaterial, map = own.name === 'Sombrero' ? hat : own.name === 'Poncho_camisa' ? poncho : null;
    if (!map || !own.map || own.map === map) return;
    // On the same points as the picture it replaces.
    const { flipY, wrapS, wrapT, colorSpace, channel, offset, repeat, rotation } = own.map;
    Object.assign(map, { flipY, wrapS, wrapT, colorSpace, channel, rotation, anisotropy: 4 });
    map.offset.copy(offset); map.repeat.copy(repeat);
    own.map = map;
  });
}
