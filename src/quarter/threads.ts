import * as THREE from 'three';
import type { P3 } from '../architecture/mesh';
import { noiseMap, type Mood } from '../architecture/material';

/**
 * Falls from very high: `wide` at the lip, parted in three strands that thin out and break into clots, and the mist where
 * they land. Crossed ribbons, one mesh for them all.
 */
export function threads(mood: Mood, list: readonly { from: P3; to: number; wide: number }[]): THREE.Mesh {
  const position: number[] = [], along: number[] = [], index: number[] = [], ROWS = 14;
  const ribbon = (rows: number, seed: number, at: (t: number, side: number) => P3, how: (t: number) => [down: number, share: number]) => {
    const first = position.length / 3;
    for (let k = 0; k <= rows; k++) for (const side of [-1, 1]) { const t = k / rows, [down, share] = how(t); position.push(...at(t, side)); along.push(side, down, seed, share); }
    for (let k = 0; k < rows; k++) { const a = first + k * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  };
  for (const { from: [x, y, z], to, wide } of list) {
    // The lip lies across the way out from the tower.
    const out = Math.atan2(x, z), tall = y - to;
    for (const [n, [place, share, end]] of ([[-0.3, 0.42, 1], [0.14, 0.62, 1], [0.42, 0.26, 0.74]] as const).entries()) for (const turn of [0, Math.PI / 2]) {
      const seed = (x * 0.37 + z * 0.73 + n * 2.3) % 7, a = out + turn, c = Math.cos(a), s = -Math.sin(a), lip = place * wide, lx = Math.cos(out) * lip, lz = -Math.sin(out) * lip;
      ribbon(ROWS, seed, (t, side) => { const near = 1 - 0.55 * t, w = wide * share * (0.95 - 0.3 * t) * 0.5 * side * (turn ? 0.55 : 1); return [x + lx * near + c * w, y - tall * end * t, z + lz * near + s * w]; }, (t) => [tall * end * t, t * (end < 1 ? 1.25 : 1)]);
    }
    for (const turn of [0, 1.05, 2.1]) { const c = Math.cos(out + turn), s = -Math.sin(out + turn), w = wide * 1.7; ribbon(3, turn, (t, side) => [x + c * w * side, to + 4.4 - 4.6 * t, z + s * w * side], (t) => [t, 2 + t]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 4));
  g.setIndex(index);
  g.computeBoundingSphere();
  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xf0fbfb });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNoise: { value: noiseMap() }, uClock: mood.uniforms.uClock, uLife: mood.uniforms.uLife });
    shader.vertexShader = `attribute vec4 along;\nvarying vec4 vAlong;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAlong = along;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    // Along a strand: x across, y the metres fallen, w from the lip to where it breaks. From 2 on, the mist.
    shader.fragmentShader = `varying vec4 vAlong;\nuniform sampler2D uNoise;\nuniform float uClock, uLife;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      float t = vAlong.w;
      if (t > 1.9) {
        float up = 3.0 - t, puff = texture2D(uNoise, vec2(vAlong.x * 0.12 + vAlong.z, up * 0.16 - uClock * 0.05)).r;
        diffuseColor.a = uLife * 0.62 * smoothstep(1.0, 0.1, length(vec2(vAlong.x, up * 1.05)) + (puff - 0.5) * 0.8);
      } else {
        float drop = vAlong.y * 0.03 - uClock * 0.42 * (1.0 + 0.2 * t);
        float fine = texture2D(uNoise, vec2(vAlong.x * 0.07 + vAlong.z, drop)).g, broad = texture2D(uNoise, vec2(vAlong.x * 0.025 + vAlong.z * 1.7, drop * 0.5)).r;
        float body = 1.0 - smoothstep(0.45, 1.0, abs(vAlong.x) + (fine - 0.5) * 0.8);
        // Whole at the lip, then holes, then nothing but clots.
        float whole = smoothstep(mix(-0.1, 0.44, sqrt(min(t, 1.0))), mix(0.2, 0.66, min(t, 1.0)), fine * 0.55 + broad * 0.55);
        diffuseColor.a = uLife * body * whole * (0.96 - 0.34 * t) * (1.0 - smoothstep(0.94, 1.22, t));
        diffuseColor.rgb = mix(vec3(0.55, 0.83, 0.86), diffuseColor.rgb, smoothstep(0.3, 0.6, fine) * 0.7 + 0.3);
      }
      if (diffuseColor.a < 0.01) discard;`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = 3;
  return mesh;
}
