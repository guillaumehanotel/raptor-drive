import * as THREE from 'three';
import { CLOUDS, CLOUD_SHADE_GLSL } from './clouds';
import { dimSun } from './ground';
import { linkSky, SKY } from './sky';

/**
 * What the roots of the Chiendent are drawn with, where they come out of the ground (see landmarks.ts for their shape
 * and their colours, given point by point). One material for all of them.
 */
export const ROOT_MATERIAL = new THREE.MeshStandardMaterial({ name: 'root', vertexColors: true, roughness: 0.9, metalness: 0 });
ROOT_MATERIAL.onBeforeCompile = (shader) => {
  linkSky(shader);
  Object.assign(shader.uniforms, CLOUDS, { uRootNight: SKY.uNight, uRootTime: SKY.uTime });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      varying vec4 vWood;
      ${CLOUD_SHADE_GLSL}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vWood = vec4(position, cloudShade(position.xz + modelMatrix[3].xz));`);
  shader.fragmentShader = dimSun(shader.fragmentShader, 'vWood.w')
    .replace('#include <common>', `#include <common>
      varying vec4 vWood;
      uniform float uRootNight, uRootTime;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      // Only a flower has more blue than green. Neither petrified wood nor young shoots glow.
      float thistle = smoothstep(0.015, 0.14, diffuseColor.b - diffuseColor.g);
      float nearBark = 1.0 - smoothstep(28.0, 62.0, length(vViewPosition));
      if (nearBark > 0.0) {
        // The narrow furrows bend with the longer grain. Use metres from the foot even far from the origin.
        vec3 p = vWood.xyz;
        vec2 fibre = p.xz * vec2(13.0, 17.0) + sin(p.zx * 3.2 + p.y * 1.4) + p.y * vec2(0.65, -0.5);
        float furrow = sin(fibre.x) + 0.85 * cos(fibre.y);
        float vein = smoothstep(0.65, 1.55, furrow);
        diffuseColor.rgb *= 1.0 + nearBark * (1.0 - thistle) * (0.07 - 0.38 * vein);
      }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // Let the bloom keep its colour at dusk, even under the overhanging roots.
      float pulse = 0.9 + 0.1 * sin(uRootTime * 1.45 + vWood.y * 0.32);
      totalEmissiveRadiance += vec3(0.36, 0.018, 0.22) * thistle * pulse * smoothstep(0.0, 0.65, uRootNight);`);
};
ROOT_MATERIAL.customProgramCacheKey = () => 'root-bark';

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
