import * as THREE from 'three';

/**
 * What the roots of the Chiendent are drawn with, where they come out of the ground (see landmarks.ts for their shape
 * and their colours, given point by point). One material for all of them.
 */
export const ROOT_MATERIAL = new THREE.MeshStandardMaterial({ name: 'root', vertexColors: true, roughness: 0.9, metalness: 0 });

/** For the loading screen: the first root may be far down the road. */
export function rootSample(): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
  const mesh = new THREE.Mesh(geometry, ROOT_MATERIAL);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
