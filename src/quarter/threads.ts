import * as THREE from 'three';
import type { P3 } from '../architecture/mesh';
import { noiseMap, type Mood } from '../architecture/material';

/** Thin falls of water: crossed ribbons that widen and break up on their way down. One mesh for them all. */
export function threads(mood: Mood, list: readonly { from: P3; to: number; wide: number }[]): THREE.Mesh {
  const position: number[] = [], along: number[] = [], index: number[] = [], ROWS = 10;
  for (const { from: [x, y, z], to, wide } of list) for (const turn of [0.4, 0.4 + Math.PI / 2]) {
    const first = position.length / 3, seed = (x * 0.37 + z * 0.73) % 7, c = Math.cos(turn), s = Math.sin(turn);
    for (let k = 0; k <= ROWS; k++) for (const side of [-1, 1]) { const t = k / ROWS, w = wide * (0.32 + 0.68 * t) * 0.5 * side; position.push(x + c * w, y + (to - y) * t, z + s * w); along.push(side, (y - to) * t, seed, t); }
    for (let k = 0; k < ROWS; k++) { const a = first + k * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 4));
  g.setIndex(index);
  g.computeBoundingSphere();
  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xe6f7fa });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNoise: { value: noiseMap() }, uClock: mood.uniforms.uClock, uLife: mood.uniforms.uLife });
    shader.vertexShader = `attribute vec4 along;\nvarying vec4 vAlong;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAlong = along;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    shader.fragmentShader = `varying vec4 vAlong;\nuniform sampler2D uNoise;\nuniform float uClock, uLife;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      float drop = vAlong.y * 0.035 - uClock * 0.42 * (1.0 + 0.2 * vAlong.w);
      float fine = texture2D(uNoise, vec2(vAlong.x * 0.09 + vAlong.z, drop)).g, broad = texture2D(uNoise, vec2(vAlong.x * 0.03 + vAlong.z * 1.7, drop * 0.45)).r;
      float body = 1.0 - smoothstep(0.35, 1.0, abs(vAlong.x) + (fine - 0.5) * 0.9);
      diffuseColor.a = uLife * body * smoothstep(0.22, 0.62, fine * 0.55 + broad * 0.6 - 0.12 * vAlong.w) * (0.95 - 0.45 * vAlong.w);
      if (diffuseColor.a < 0.01) discard;`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = 3;
  return mesh;
}
