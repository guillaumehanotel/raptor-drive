import * as THREE from 'three';
import { noiseMap, type Mood } from '../architecture/material';
import { SKY } from '../sky';

const vertex = `
  attribute vec3 street;
  attribute vec4 beam; // across, up it, its width in m, a number of its own
  uniform vec3 uSun;
  varying vec4 vBeam;
  varying float vNear;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vec3 across = normalize(cross(uSun, street));
    vec4 place = modelMatrix * vec4(position, 1.0);
    // Broader as it comes down, as light does through a gap between two roofs.
    place.xyz += uSun * beam.y * 17.0 + across * beam.x * beam.z * (1.15 - 0.4 * beam.y);
    vBeam = beam;
    // Seen from the end of the street they stand one behind the other: each gives less as it goes, or they burn it.
    float away = distance(place.xyz, cameraPosition);
    vNear = smoothstep(5.0, 15.0, away) * (1.0 - 0.8 * smoothstep(18.0, 60.0, away)) * (1.0 - smoothstep(70.0, 110.0, away));
    gl_Position = projectionMatrix * viewMatrix * place;
    #include <logdepthbuf_vertex>
  }`;
const fragment = `
  uniform sampler2D uNoise;
  uniform float uClock, uShare;
  varying vec4 vBeam;
  varying float vNear;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float side = abs(vBeam.x), dust = texture2D(uNoise, vec2(vBeam.x * 0.05 + vBeam.w, vBeam.y * 0.11 + uClock * 0.004)).r, streak = texture2D(uNoise, vec2(vBeam.x * 0.13 + vBeam.w * 3.1, vBeam.w)).g;
    float much = (1.0 - smoothstep(0.1, 1.0, side)) * smoothstep(0.0, 0.12, vBeam.y) * (1.0 - smoothstep(0.55, 1.0, vBeam.y)) * (0.45 + 0.75 * dust) * (0.4 + 1.1 * streak);
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * much * vNear * uShare * 0.075, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** The low sun between two roofs, in the dust and the mist of the first hours: one drawing for them all, shown by `share`, 0..1. */
export function shafts(mood: Mood, list: readonly { at: readonly [number, number, number]; street: readonly [number, number, number]; wide: number }[], share: THREE.IUniform<number>): THREE.Mesh {
  const position: number[] = [], street: number[] = [], beam: number[] = [], index: number[] = [], ROWS = 6;
  for (const [k, one] of list.entries()) {
    const first = position.length / 3;
    for (let row = 0; row <= ROWS; row++) for (const side of [-1, 1]) { position.push(...one.at); street.push(...one.street); beam.push(side, row / ROWS, one.wide, (k * 0.37) % 1); }
    for (let row = 0; row < ROWS; row++) { const a = first + row * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('street', new THREE.Float32BufferAttribute(street, 3));
  g.setAttribute('beam', new THREE.Float32BufferAttribute(beam, 4));
  g.setIndex(index);
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 20;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { uSun: SKY.uSun, uNoise: { value: noiseMap() }, uClock: mood.uniforms.uClock, uShare: share }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }));
  mesh.renderOrder = 4;
  mesh.name = 'shafts';
  return mesh;
}
