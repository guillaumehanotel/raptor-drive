import * as THREE from 'three';
import { type Mood, receiveVolume } from '../architecture/material';

/** Pete and his vehicle take the shade of the roofs and the light of the lamps too. Once, before the first image: their materials follow this mood alone. */
export function underLamps(mood: Mood, ...roots: THREE.Object3D[]): void {
  const done = new Set<THREE.Material>();
  for (const root of roots) root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const material of [o.material].flat() as THREE.Material[]) {
      if (done.has(material) || !(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshLambertMaterial)) continue;
      done.add(material);
      const before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
      material.onBeforeCompile = (shader, renderer) => { before.call(material, shader, renderer); receiveVolume(shader, mood); };
      material.customProgramCacheKey = () => `${key}-lamps`;
      material.defines = { ...material.defines, LAMPLIT: 1 };
      material.needsUpdate = true;
    }
  });
}
