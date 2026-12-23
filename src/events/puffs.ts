import * as THREE from 'three';
import { HORIZON_GLSL, SKY } from '../sky';

const MAX = 1400;
const FIELDS = 20; // numbers per puff
/** What a card shows. */
export const LOOK = { smoke: 0, dust: 1, wisp: 2, flame: 3, halo: 4, star: 5, beam: 6, drop: 7 } as const;
export type Look = keyof typeof LOOK;

export interface Puff {
  look?: Look;
  /** m */
  size: number;
  /** Turned on itself. */
  spin?: number;
  color: THREE.Color | readonly [number, number, number];
  alpha: number;
  /** 0 = lit by the sky, 1 = shines by itself and adds up. */
  glow?: number;
  /** Colour of the haze taken by distance, 0..1. By default like the rest of the world. */
  haze?: number;
  /** Fades out just above this height. */
  ground?: number;
}

/**
 * Smoke, dust, flames, lights and trails: cards which face the eye, all in one draw, sorted.
 * Nothing is remembered from one image to the next, so an event looks the same however long nobody looked at it.
 */
export class Puffs {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly data = new Float32Array(MAX * FIELDS);
  private readonly sorted = new Float32Array(MAX * FIELDS);
  private readonly depth = new Float32Array(MAX);
  private order: number[] = [];
  private readonly buffer: THREE.InstancedInterleavedBuffer;
  private count = 0;
  private readonly eye = new THREE.Vector3();
  /** Light which falls on them. */
  readonly light = new THREE.Color(1, 1, 1);

  constructor(scene: THREE.Scene, private readonly fog: THREE.Fog) {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.buffer = new THREE.InstancedInterleavedBuffer(this.sorted, FIELDS, 1).setUsage(THREE.DynamicDrawUsage);
    ['from', 'toward', 'color', 'extra', 'more'].forEach((name, k) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, k * 4)));
    geometry.instanceCount = 0;
    const { uSun, uHaze, uNear, uFar, uGlow, uLow } = SKY;
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: {
        uSun, uHaze, uNear, uFar, uGlow, uLow,
        uCards: { value: cards() }, uLight: { value: this.light }, uLimit: { value: 1500 }, uFog: { value: new THREE.Vector2(80, 1200) },
      },
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    scene.add(this.mesh);
  }

  begin(eye: THREE.Vector3): void {
    this.eye.copy(eye);
    this.count = 0;
  }

  get full(): boolean { return this.count >= MAX; }
  get used(): number { return this.count; }

  add(x: number, y: number, z: number, puff: Puff): void {
    this.write(x, y, z, 0, 0, 0, puff);
  }

  /** Stretched from one point to another: a ray of light, a trail, a drop of rain. */
  beam(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, puff: Puff): void {
    this.write(a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, puff);
  }

  private write(x: number, y: number, z: number, dx: number, dy: number, dz: number, puff: Puff): void {
    if (this.count >= MAX || puff.alpha <= 0.003) return;
    const { data } = this, k = this.count * FIELDS, { color } = puff;
    data[k] = x; data[k + 1] = y; data[k + 2] = z; data[k + 3] = puff.size;
    data[k + 4] = dx; data[k + 5] = dy; data[k + 6] = dz; data[k + 7] = puff.spin ?? 0;
    if (color instanceof THREE.Color) { data[k + 8] = color.r; data[k + 9] = color.g; data[k + 10] = color.b; }
    else { data[k + 8] = color[0]; data[k + 9] = color[1]; data[k + 10] = color[2]; }
    data[k + 11] = puff.alpha;
    data[k + 12] = LOOK[puff.look ?? 'smoke'];
    data[k + 13] = puff.glow ?? 0;
    data[k + 14] = puff.haze ?? -1;
    data[k + 15] = puff.ground ?? -1e6;
    data[k + 16] = dx || dy || dz ? 1 : 0;
    this.depth[this.count++] = (x + dx / 2 - this.eye.x) ** 2 + (y + dy / 2 - this.eye.y) ** 2 + (z + dz / 2 - this.eye.z) ** 2;
  }

  flush(limit: number): void {
    const { count, data, sorted, depth, order } = this;
    while (order.length < count) order.push(order.length);
    if (order.length > count) this.order = Array.from({ length: count }, (_, i) => i);
    this.order.sort((a, b) => depth[b] - depth[a]);
    for (let i = 0; i < count; i++) {
      const from = this.order[i] * FIELDS;
      for (let f = 0; f < FIELDS; f++) sorted[i * FIELDS + f] = data[from + f];
    }
    this.mesh.geometry.instanceCount = count;
    this.mesh.visible = count > 0;
    if (count) {
      this.buffer.clearUpdateRanges();
      this.buffer.addUpdateRange(0, count * FIELDS);
      this.buffer.needsUpdate = true;
    }
    const { uniforms } = this.mesh.material;
    uniforms.uLimit.value = limit;
    uniforms.uFog.value.set(this.fog.near, this.fog.far);
  }

  sample(): THREE.Object3D {
    return this.mesh;
  }
}

/** Eight pictures side by side, drawn once: billows, veils, a flame, a halo, a star, a ray and a drop. */
function cards(): THREE.Texture {
  const size = 128, columns = 8, data = new Uint8Array(size * columns * size * 4);
  const hash = (x: number, y: number, s: number) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x: number, y: number, s: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), u = x - ix, v = y - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hash(ix, iy, s) * (1 - a) + hash(ix + 1, iy, s) * a) * (1 - b) + (hash(ix, iy + 1, s) * (1 - a) + hash(ix + 1, iy + 1, s) * a) * b;
  };
  const fbm = (x: number, y: number, s: number) => noise(x, y, s) * 0.5 + noise(x * 2.1, y * 2.1, s + 1) * 0.27 + noise(x * 4.3, y * 4.3, s + 2) * 0.15 + noise(x * 8.7, y * 8.7, s + 3) * 0.08;
  const clamp = (t: number) => Math.min(1, Math.max(0, t)), step = (a: number, b: number, t: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
  for (let c = 0; c < columns; c++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = ((i + 0.5) / size) * 2 - 1, y = ((j + 0.5) / size) * 2 - 1, r = Math.hypot(x, y);
    let alpha = 0, shade = 1;
    if (c < 3) {
      const scale = [2.6, 2, 3.2][c], n = fbm(x * scale + 9 * c, y * scale + 3, 3 + c * 7), edge = r + (0.5 - n) * [0.85, 0.7, 1][c];
      alpha = step(0.95, [0.3, 0, -0.1][c], edge) * step(1, 0.86, r) * [1, 0.85, 0.6][c] * (c === 2 ? step(0.3, 0.7, n) : 1);
      // Lit from above: the slope of the billow.
      shade = 0.72 + 0.28 * clamp(0.5 + 0.5 * y + 1.8 * (n - fbm(x * scale + 9 * c, (y + 0.12) * scale + 3, 3 + c * 7)));
    } else if (c === 3) {
      const n = fbm(x * 2.5, y * 1.6, 40), w = 0.55 * (1 - step(-0.6, 1, y)) + 0.05;
      alpha = step(1, 0.1, Math.abs(x + (n - 0.5) * 0.7) / w) * step(-1, -0.7, y) * step(1, 0.2, y);
      shade = 0.55 + 0.45 * step(0.9, -0.6, y);
    } else if (c === 4) alpha = clamp(0.5 * (1 - r) ** 2.8 + 0.7 * Math.exp(-r * r * 150)) * step(1, 0.9, r);
    else if (c === 5) alpha = clamp((Math.exp(-Math.abs(x) * 26) * (1 - Math.abs(y)) ** 2 + Math.exp(-Math.abs(y) * 26) * (1 - Math.abs(x)) ** 2) * 0.8 + Math.exp(-r * 9)) * step(1, 0.8, r);
    else if (c === 6) alpha = Math.exp(-x * x * 7) * step(1, 0.75, Math.abs(x)); // along y: a ray, evenly
    else alpha = step(1, 0.2, Math.abs(x)) * step(1, 0.4, Math.abs(y));
    const k = (j * size * columns + c * size + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = shade * 255;
    data[k + 3] = alpha * 255;
  }
  const texture = new THREE.DataTexture(data, size * columns, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const VERTEX = `
  attribute vec4 from, toward, color, extra, more;
  uniform float uLimit;
  uniform vec2 uFog;
  varying vec2 vCard;
  varying vec4 vColor;
  varying vec4 vExtra; // look, glow, haze, height above the ground
  varying vec3 vRay;
  varying float vSize;
  void main() {
    vec3 eye = cameraPosition, right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 middle = from.xyz + 0.5 * toward.xyz, at;
    float size = from.w;
    if (more.x > 0.5) {
      vec3 end = from.xyz + toward.xyz * (0.5 + 0.5 * position.y);
      vec3 across = normalize(cross(toward.xyz, end - eye) + vec3(1e-5));
      at = end + across * position.x * size;
    } else {
      float c = cos(toward.w), s = sin(toward.w);
      vec2 p = vec2(c * position.x - s * position.y, s * position.x + c * position.y);
      at = from.xyz + (right * p.x + up * p.y) * size;
    }
    float away = distance(more.x > 0.5 ? at : middle, eye);
    vRay = at - eye;
    vExtra = vec4(extra.xyz, at.y - extra.w);
    if (extra.z < 0.0) vExtra.z = smoothstep(uFog.x, uFog.y, away);
    // Beyond the last plane drawn, the same thing closer and smaller looks alike.
    if (away > uLimit) at = eye + (at - eye) * uLimit / away;
    vCard = position.xy * 0.5 + 0.5;
    vColor = color;
    vColor.a *= more.x > 0.5 ? 1.0 : smoothstep(0.25, 1.0, away / max(size, 0.4));
    vSize = size;
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }`;

const FRAGMENT = `
  uniform sampler2D uCards;
  uniform vec3 uLight;
  varying vec2 vCard;
  varying vec4 vColor;
  varying vec4 vExtra;
  varying vec3 vRay;
  varying float vSize;
  ${HORIZON_GLSL}
  void main() {
    vec2 uv = vec2((vExtra.x + clamp(vCard.x, 0.01, 0.99)) / 8.0, clamp(vCard.y, 0.01, 0.99));
    vec4 card = texture2D(uCards, uv);
    float alpha = card.a * vColor.a * smoothstep(0.0, 0.35 * vSize, vExtra.w);
    if (alpha < 0.004) discard;
    vec3 color = vColor.rgb * card.rgb * mix(uLight, vec3(1.0), vExtra.y);
    // Dust and smoke against the sun shine through.
    vec3 ray = normalize(vRay);
    color *= 1.0 + (1.0 - vExtra.y) * uLow * 0.7 * pow(sunside(ray), 5.0);
    vec3 hazed = horizon(ray);
    float haze = clamp(vExtra.z, 0.0, 1.0);
    // At night the eye opens up for the ground, not for the lamps: they would all turn white.
    #ifdef TONE_MAPPING
      color *= mix(1.0, 1.15 / toneMappingExposure, vExtra.y);
    #endif
    color = mix(color, vExtra.y > 0.5 ? vec3(0.0) : hazed, haze);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // The rest covers what is behind. Lights add themselves to it, each one less than the last: ten lamps in a row do not burn a hole.
    vec3 seen = gl_FragColor.rgb * alpha;
    gl_FragColor = vec4(seen, mix(alpha, max(seen.r, max(seen.g, seen.b)), vExtra.y));
  }`;
