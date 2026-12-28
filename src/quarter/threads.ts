import * as THREE from 'three';
import type { P3 } from '../architecture/mesh';
import { noiseMap, type Mood } from '../architecture/material';

/**
 * Falls from very high: `wide` at the lip, parted in three strands that spread, fray and break into clots, and the mist where
 * they land. `sprays`: that mist alone, where nearer falls strike, or the smoke of a chimney. `life`: 0..1, how much of it all there is. Crossed ribbons, one mesh for them all.
 */
export function threads(mood: Mood, list: readonly { from: P3; to: number; wide: number }[], sprays: readonly { at: P3; wide: number; tall: number; smoke?: boolean }[] = [], life: THREE.IUniform<number> = mood.uniforms.uLife): THREE.Mesh {
  const position: number[] = [], along: number[] = [], index: number[] = [], ROWS = 14;
  const ribbon = (rows: number, seed: number, at: (t: number, side: number) => P3, how: (t: number) => [down: number, share: number]) => {
    const first = position.length / 3;
    for (let k = 0; k <= rows; k++) for (const side of [-1, 1]) { const t = k / rows, [down, share] = how(t); position.push(...at(t, side)); along.push(side, down, seed, share); }
    for (let k = 0; k < rows; k++) { const a = first + k * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  };
  const mist = ([x, y, z]: P3, w: number, tall: number, out: number) => { for (const turn of [0, 1.05, 2.1]) { const c = Math.cos(out + turn), s = -Math.sin(out + turn); ribbon(3, turn + (x + z) % 3, (t, side) => [x + c * w * side, y + tall * (1 - t), z + s * w * side], (t) => [t, 2 + t]); } };
  for (const { from: [x, y, z], to, wide } of list) {
    // The lip lies across the way out from the tower.
    const out = Math.atan2(x, z), tall = y - to;
    for (const [n, [place, share, end]] of ([[-0.3, 0.42, 1], [0.14, 0.62, 1], [0.42, 0.26, 0.74]] as const).entries()) for (const turn of [0, Math.PI / 2]) {
      const seed = (x * 0.37 + z * 0.73 + n * 2.3) % 7, a = out + turn, c = Math.cos(a), s = -Math.sin(a), lip = place * wide, lx = Math.cos(out) * lip, lz = -Math.sin(out) * lip;
      ribbon(ROWS, seed, (t, side) => { const near = 1 + 0.35 * t, sway = 0.5 * t * Math.sin(t * 5 + seed * 3), w = wide * share * (0.7 + 1.9 * t ** 1.4) * 0.5 * side * (turn ? 0.6 : 1); return [x + lx * near + c * w + sway, y - tall * end * t, z + lz * near + s * w + sway * 0.6]; }, (t) => [tall * end * t, t * (end < 1 ? 1.25 : 1)]);
    }
    mist([x, to - 0.2, z], wide * 2.1, 11, out);
  }
  for (const { at, wide, tall, smoke } of sprays) {
    if (!smoke) { mist(at, wide, tall, Math.atan2(at[0], at[2])); continue; }
    // It leans a little, always the same way: there is one wind for the whole town.
    for (const turn of [0.3, 1.87]) ribbon(6, (at[0] + at[2] + turn) % 5, (t, side) => { const w = wide * (0.22 + 0.78 * t) * side; return [at[0] + Math.cos(turn) * w + 0.32 * tall * t * t, at[1] + tall * t, at[2] + Math.sin(turn) * w + 0.12 * tall * t]; }, (t) => [t * tall, 4 + t]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 4));
  g.setIndex(index);
  g.computeBoundingSphere();
  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xf0fbfb });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNoise: { value: noiseMap() }, uClock: mood.uniforms.uClock, uLife: life });
    shader.vertexShader = `attribute vec4 along;\nvarying vec4 vAlong;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAlong = along;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    // Along a strand: x across, y the metres fallen, w from the lip to where it breaks. From 2 on, the mist.
    shader.fragmentShader = `varying vec4 vAlong;\nuniform sampler2D uNoise;\nuniform float uClock, uLife;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      float t = vAlong.w;
      if (t > 3.9) {
        float up = t - 4.0, curl = texture2D(uNoise, vec2(vAlong.x * 0.09 + vAlong.z, vAlong.y * 0.05 - uClock * 0.045)).r;
        diffuseColor.a = uLife * 0.6 * smoothstep(0.0, 0.08, up) * (1.0 - up) * smoothstep(1.0, 0.2, abs(vAlong.x) + (curl - 0.5) * 1.9);
        diffuseColor.rgb = vec3(0.86, 0.82, 0.8);
      } else if (t > 1.9) {
        float up = 3.0 - t, puff = texture2D(uNoise, vec2(vAlong.x * 0.12 + vAlong.z, up * 0.16 - uClock * 0.05)).r;
        diffuseColor.a = uLife * 0.5 * smoothstep(1.0, 0.1, length(vec2(vAlong.x, up * 1.05)) + (puff - 0.5) * 0.8);
      } else {
        float drop = vAlong.y * 0.03 - uClock * 0.42; // (the clock is never multiplied by a place)
        float fine = texture2D(uNoise, vec2(vAlong.x * 0.07 + vAlong.z, drop)).g, broad = texture2D(uNoise, vec2(vAlong.x * 0.025 + vAlong.z * 1.7, drop * 0.5)).r;
        float body = 1.0 - smoothstep(mix(0.45, 0.1, min(t, 1.0)), 1.0, abs(vAlong.x) + (fine - 0.5) * mix(0.8, 1.7, min(t, 1.0)));
        // Whole at the lip, then holes, then nothing but clots.
        float whole = smoothstep(mix(-0.1, 0.5, sqrt(min(t, 1.0))), mix(0.2, 0.74, min(t, 1.0)), fine * 0.35 + broad * 0.4 + 0.36 * texture2D(uNoise, vec2(vAlong.z * 0.31, vAlong.y * 0.011 - uClock * 0.17)).r);
        diffuseColor.a = uLife * body * whole * (0.86 - 0.5 * t) * (1.0 - smoothstep(0.94, 1.22, t));
        diffuseColor.rgb = mix(vec3(0.55, 0.83, 0.86), diffuseColor.rgb, smoothstep(0.3, 0.6, fine) * 0.7 + 0.3);
      }
      if (diffuseColor.a < 0.01) discard;`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = 3;
  mesh.name = 'threads';
  return mesh;
}
