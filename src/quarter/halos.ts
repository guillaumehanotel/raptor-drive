import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import type { Lamp } from '../architecture/mesh';

const vertex = `
  attribute float reach;
  uniform float uTall;
  varying float vMuch;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float away = length(mvPosition.xyz);
    // Before the iron that holds it, not behind.
    mvPosition.xyz *= 1.0 - min(0.5, 0.3 / away);
    // A row of them, seen from its end, piles up: each gives less as it goes.
    vMuch = smoothstep(1.2, 4.0, away) * (1.0 - 0.62 * smoothstep(14.0, 90.0, away));
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = max(3.0, uTall * projectionMatrix[1][1] * (0.55 + 0.11 * reach) / away);
    #include <logdepthbuf_vertex>
  }`;
const fragment = `
  uniform float uPower;
  varying float vMuch;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float soft = (1.0 - r) * (1.0 - r), heart = exp(-r * r * 38.0);
    gl_FragColor = vec4((vec3(1.0, 0.36, 0.06) * soft * 0.3 + vec3(1.0, 0.44, 0.08) * heart * 0.3) * vMuch * smoothstep(0.3, 0.75, uPower), 1.0);
    #ifdef TONE_MAPPING
    moonlight = 0.0; // by lamplight colours hold (grade.ts)
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** What a flame does to the air of the night around it: one drawing for all the lamps of a street, nothing by day. */
export function halos(mood: Mood, lamps: readonly Lamp[]): THREE.Points {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(({ at }) => [at.x, at.y, at.z]), 3));
  g.setAttribute('reach', new THREE.Float32BufferAttribute(lamps.map(({ reach }) => reach), 1));
  g.computeBoundingSphere();
  const uTall = { value: 900 }, points = new THREE.Points(g, new THREE.ShaderMaterial({ defines: { LAMPLIT: 1 }, vertexShader: vertex, fragmentShader: fragment, uniforms: { uTall, uPower: mood.uniforms.uPower }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }));
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => { uTall.value = renderer.getDrawingBufferSize(size).y; };
  points.renderOrder = 4;
  points.name = 'halos';
  return points;
}
