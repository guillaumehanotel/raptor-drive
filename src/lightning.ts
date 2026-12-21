import * as THREE from 'three';

const SEGMENTS = 40;
/** Bolts between the two emitters, stray ones from anywhere on the engines, and their glow. */
const BOLTS = [
  { width: 0.034, spread: 0.13, stray: 0 },
  { width: 0.022, spread: 0.2, stray: 0 },
  { width: 0.016, spread: 0.28, stray: 0.12 },
  { width: 0.014, spread: 0.26, stray: 1 },
  { width: 0.014, spread: 0.3, stray: 1 },
  { width: 0.012, spread: 0.34, stray: 1 },
  { width: 0.012, spread: 0.34, stray: 1 },
];
const RATE = { usual: 17, calm: 2 }; // new shapes per second

const VERTEX = /* glsl */ `
  attribute vec4 bolt; // seed, width, spread, stray
  uniform mat4 uLeft, uRight;
  uniform vec3 uFrom, uTo;
  uniform float uTime, uRate, uPower, uWind;
  varying float vSide;
  varying float vGlow;
  varying float vLife;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float jag(float x, float seed) { // straight between random points
    float i = floor(x);
    return mix(hash(i + seed), hash(i + 1.0 + seed), x - i) * 2.0 - 1.0;
  }
  vec3 path(float t, float seed) {
    float stray = bolt.w;
    vec3 a = uFrom, b = uTo;
    // Stray bolts leave from the flanks of the engines.
    a += stray * vec3(0.12, 0.34 * (hash(seed + 3.0) * 2.0 - 1.0), 1.5 * (hash(seed + 5.0) * 2.0 - 1.15));
    b += stray * vec3(-0.12, 0.34 * (hash(seed + 7.0) * 2.0 - 1.0), 1.5 * (hash(seed + 9.0) * 2.0 - 1.15));
    a = (uLeft * vec4(a, 1.0)).xyz;
    b = (uRight * vec4(b, 1.0)).xyz;
    float free = sin(3.14159 * t); // held at both ends
    float slide = uTime * 2.3;
    vec3 off = vec3(0.35, 1.0, 1.0) * vec3(jag(t * 9.0, seed + 11.0), jag(t * 5.0 + slide, seed + 23.0), jag(t * 6.0 - slide, seed + 37.0));
    off += 0.45 * vec3(jag(t * 19.0, seed + 41.0), jag(t * 17.0, seed + 53.0), jag(t * 21.0, seed + 67.0));
    off *= min(1.0, 3.0 * free);
    vec3 p = mix(a, b, t) + off * bolt.z * (0.75 + 0.9 * uPower);
    p.y += free * 0.12 * (hash(seed + 71.0) - 0.2);
    p.z -= free * uWind; // blown back by the speed
    return p;
  }

  void main() {
    float id = bolt.x;
    float turn = uTime * uRate + id * 0.37;
    float seed = floor(turn) * 1.618 + id * 19.7;
    float age = fract(turn);
    // Stray bolts come and go, more often at full power.
    float on = bolt.w < 0.5 ? 1.0 : step(hash(seed + 83.0), 0.22 + 0.6 * uPower);
    vLife = on * mix(1.0, 0.45, age) * (0.7 + 0.3 * hash(seed + 97.0));
    float t = position.x;
    vec4 here = modelViewMatrix * vec4(path(t, seed), 1.0);
    vec4 next = modelViewMatrix * vec4(path(t + 0.012, seed), 1.0);
    vec2 along = next.xy - here.xy;
    vec2 across = normalize(vec2(-along.y, along.x) + 1e-5);
    vGlow = position.z;
    vSide = position.y;
    // At least a pixel or so from afar.
    float width = max(bolt.y * (0.8 + 0.25 * uPower), -here.z * 0.0011) * mix(1.0, 7.0, vGlow);
    here.xy += across * position.y * width * on;
    here.z += 0.02;
    gl_Position = projectionMatrix * here;
  }`;

const FRAGMENT = /* glsl */ `
  uniform float uPower, uOn;
  varying float vSide;
  varying float vGlow;
  varying float vLife;
  void main() {
    float d = abs(vSide);
    vec3 violet = mix(vec3(0.62, 0.2, 1.0), vec3(0.95, 0.35, 1.0), uPower);
    vec3 core = mix(violet * 1.6, vec3(1.0, 0.9, 1.0) * 1.3, smoothstep(0.75, 0.15, d));
    vec3 color = vGlow > 0.5 ? violet * pow(1.0 - d, 2.4) * (0.2 - 0.07 * uPower) : core * smoothstep(1.0, 0.7, d);
    gl_FragColor = vec4(color * vLife * uOn, 1.0);
  }`;

/** The energy that holds the two engines together, drawn entirely by the graphics card. */
export class Lightning {
  readonly mesh: THREE.Mesh;
  private readonly uniforms: Record<string, THREE.IUniform>;

  /** `from` and `to`: the emitters at rest. `left` and `right` move with the engines. */
  constructor(from: THREE.Vector3, to: THREE.Vector3, left: THREE.Matrix4, right: THREE.Matrix4) {
    const position: number[] = [], bolt: number[] = [], index: number[] = [];
    BOLTS.forEach(({ width, spread, stray }, id) => {
      for (const glow of [1, 0]) {
        const first = position.length / 3;
        for (let i = 0; i <= SEGMENTS; i++) for (const side of [-1, 1]) {
          position.push(i / SEGMENTS, side, glow);
          bolt.push(id, width, spread, stray);
        }
        for (let i = 0; i < SEGMENTS; i++) {
          const n = first + 2 * i;
          index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
        }
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('bolt', new THREE.Float32BufferAttribute(bolt, 4));
    geometry.setIndex(index);
    this.uniforms = {
      uFrom: { value: from }, uTo: { value: to }, uLeft: { value: left }, uRight: { value: right },
      uTime: { value: 0 }, uRate: { value: RATE.usual }, uPower: { value: 0 }, uWind: { value: 0 }, uOn: { value: 1 },
    };
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    }));
    this.mesh.frustumCulled = false; // its shape is only known by the shader
  }

  /** `power` 0..1, `wind` in m. */
  update(time: number, power: number, wind: number, calm: boolean): void {
    const { uTime, uRate, uPower, uWind } = this.uniforms;
    uTime.value = time % 600;
    uRate.value = calm ? RATE.calm : RATE.usual;
    uPower.value = power;
    uWind.value = wind;
  }
}
