import * as THREE from 'three';

/** One light of the place. `turn`: when its turn comes, in s after the switch; `size`: m, its bulb; `halo`: m, what the air takes of it; `pool`: m, on the ground below. */
export interface Glow { at: THREE.Vector3; turn: number; size: number; halo: number; pool?: number; color?: number; level?: number }

const HALO_VERTEX = `
  attribute vec4 aSpot; attribute vec4 aHue; varying vec2 vAt; varying vec4 vHue;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vec4 mvPosition = viewMatrix * vec4(aSpot.xyz, 1.0);
    float far = length(mvPosition.xyz), wide = max(aSpot.w, far * 0.0045 * max(1.0, aSpot.w * 0.9));
    mvPosition.xyz += normalize(-mvPosition.xyz) * min(0.5, far * 0.2);
    mvPosition.xy += position.xy * wide;
    vAt = position.xy; vHue = vec4(aHue.rgb, aHue.a * mix(1.0, 0.8, smoothstep(60.0, 600.0, far)));
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }`;
const HALO_FRAGMENT = `
  varying vec2 vAt; varying vec4 vHue;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vAt);
    if (r > 1.0 || vHue.a < 0.003) discard;
    float soft = 1.0 - r; soft = soft * soft * soft * 0.8 + 0.6 * smoothstep(0.2, 0.0, r);
    gl_FragColor = vec4(vHue.rgb * soft * vHue.a, 1.0);
    #include <colorspace_fragment>
  }`;
const POOL_VERTEX = `
  attribute vec4 aHue; varying vec2 vAt; varying vec4 vHue;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() { vAt = uv; vHue = aHue; vec4 mvPosition = viewMatrix * vec4(position, 1.0);
    mvPosition.xyz *= 0.91; // nearer the eye, at the same place of the image: a flag or a stone takes the light instead of cutting it
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }`;
const POOL_FRAGMENT = `
  varying vec2 vAt; varying vec4 vHue;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vAt), soft = max(0.0, 1.0 - r);
    if (vHue.a < 0.003) discard;
    gl_FragColor = vec4(vHue.rgb * soft * soft * vHue.a, 1.0);
    #include <colorspace_fragment>
  }`;
const add = (vertexShader: string, fragmentShader: string, name: string) => new THREE.ShaderMaterial({ name, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const SPOKES = 20, RINGS = [0.3, 0.62, 1], EACH = 1 + SPOKES * RINGS.length;

/** All the small lights at once: bulbs, what the air and the ground take of them. No light of three.js. World frame. */
export class Lamps {
  readonly group = new THREE.Group();
  private readonly bulbs: THREE.InstancedMesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly spots: THREE.InstancedBufferAttribute; private readonly hues: THREE.InstancedBufferAttribute;
  private readonly pools: THREE.Mesh<THREE.BufferGeometry> | null = null; private readonly under: Glow[];
  private readonly color = new THREE.Color(); private readonly spot = new THREE.Matrix4();
  private before = '';
  constructor(readonly glows: Glow[], floor: (x: number, z: number) => number) {
    const count = glows.length, quad = new THREE.InstancedBufferGeometry();
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshBasicMaterial({ name: 'Ampoules du bistrot', toneMapped: false }), count);
    this.bulbs.setColorAt(0, this.color); this.bulbs.frustumCulled = false;
    quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); quad.instanceCount = count;
    quad.setAttribute('aSpot', this.spots = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4)); quad.setAttribute('aHue', this.hues = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4));
    const halos = new THREE.Mesh(quad, add(HALO_VERTEX, HALO_FRAGMENT, 'Halos du bistrot'));
    halos.frustumCulled = false; halos.renderOrder = 6;
    this.group.add(this.bulbs, halos);
    this.under = glows.filter(({ pool }) => pool);
    if (this.under.length) {
      const own = new THREE.BufferGeometry(), position: number[] = [], uv: number[] = [], index: number[] = [];
      this.under.forEach(({ at, pool = 1 }, k) => {
        const put = (u: number, v: number): void => { const x = at.x + u * pool, z = at.z + v * pool; position.push(x, floor(x, z) + 0.035 + 0.012 * Math.hypot(u, v) * pool, z); uv.push(u, v); }, first = k * EACH;
        put(0, 0);
        RINGS.forEach((r) => { for (let i = 0; i < SPOKES; i++) { const a = (i / SPOKES) * Math.PI * 2; put(Math.sin(a) * r, Math.cos(a) * r); } });
        for (let i = 0; i < SPOKES; i++) { const n = (i + 1) % SPOKES; index.push(first, first + 1 + i, first + 1 + n); for (let j = 0; j < RINGS.length - 1; j++) { const a = first + 1 + j * SPOKES, b = a + SPOKES; index.push(a + i, b + i, b + n, a + i, b + n, a + n); } }
      });
      own.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); own.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); own.setAttribute('aHue', new THREE.BufferAttribute(new Float32Array(this.under.length * EACH * 4), 4)); own.setIndex(index);
      const mesh = this.pools = new THREE.Mesh(own, add(POOL_VERTEX, POOL_FRAGMENT, 'Lumière au sol du bistrot'));
      mesh.renderOrder = 5; mesh.frustumCulled = false; this.group.add(mesh);
    }
    this.move();
  }
  /** After `at` of some of them changed. */
  move(): void { this.glows.forEach(({ at: { x, y, z }, size, halo }, k) => { this.spots.setXYZW(k, x, y, z, halo); this.bulbs.setMatrixAt(k, this.spot.makeScale(size, size, size).setPosition(x, y, z)); }); this.spots.needsUpdate = this.bulbs.instanceMatrix.needsUpdate = true; }
  /** `clock`: s since the switch, `night`: 0..1. */
  update(clock: number, night: number): void {
    const now = `${clock > 30 ? 'all' : clock.toFixed(2)} ${night.toFixed(2)}`;
    if (now === this.before) return;
    this.before = now;
    const { color } = this, level = (one: Glow): number => { const t = clock - one.turn; return t <= 0 ? 0 : t < 0.5 ? Math.min(1, t * 6) * (0.55 + 0.45 * Math.abs(Math.cos(t * 16))) : 1; };
    this.glows.forEach((one, k) => {
      const lit = level(one), { r, g, b } = color.setHex(one.color ?? 0xffa645), own = one.level ?? 1;
      this.hues.setXYZW(k, r, g, b, lit * own * (0.1 + 0.9 * night));
      const bright = 0.34 + lit * (0.7 + 1.5 * night); this.bulbs.setColorAt(k, color.setRGB(Math.min(1, r * bright + 0.06), Math.min(1, g * bright + 0.05 * lit), Math.min(1, b * bright)));
    });
    this.hues.needsUpdate = this.bulbs.instanceColor!.needsUpdate = true;
    if (!this.pools) return;
    const hues = this.pools.geometry.attributes.aHue as THREE.BufferAttribute;
    this.under.forEach((one, k) => { const { r, g, b } = color.setHex(one.color ?? 0xff9436), force = level(one) * night * 0.42 * (one.level ?? 1); for (let i = 0; i < EACH; i++) hues.setXYZW(k * EACH + i, r, g, b, force); });
    hues.needsUpdate = true; this.pools.visible = night > 0.02 && clock > 0;
  }
}

/** The strings the bulbs hang from: they follow the pot. */
export class Strings {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private static readonly ALONG = 20; private static readonly SIDES = 4;
  private readonly position: THREE.BufferAttribute;
  constructor(private readonly ends: readonly THREE.Vector3[], private readonly each: number, readonly glows: readonly Glow[], private readonly floor: number) {
    const { ALONG, SIDES } = Strings, geometry = new THREE.BufferGeometry(), index: number[] = [];
    ends.forEach((_, n) => { const first = n * ALONG * SIDES; for (let i = 0; i < ALONG - 1; i++) for (let k = 0; k < SIDES; k++) { const a = first + i * SIDES + k, b = first + i * SIDES + ((k + 1) % SIDES); index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); } });
    geometry.setAttribute('position', this.position = new THREE.BufferAttribute(new Float32Array(ends.length * ALONG * SIDES * 3), 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ends.length * ALONG * SIDES * 3).fill(0.577), 3)); geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ name: 'Guirlandes du bistrot', color: 0x3b2c26 })); this.mesh.frustumCulled = false; this.mesh.castShadow = false;
  }
  /** `hang`: how much they sag, m. */
  draw(from: THREE.Vector3, hang: number): void {
    const { ALONG, SIDES } = Strings, { ends, each, glows, position, floor } = this;
    const at = (to: THREE.Vector3, t: number, out: THREE.Vector3): THREE.Vector3 => { out.lerpVectors(from, to, t); out.y = Math.max(floor + 0.09, out.y - 4 * hang * t * (1 - t)); return out; }, p = new THREE.Vector3();
    ends.forEach((to, n) => {
      for (let i = 0; i < ALONG; i++) { at(to, i / (ALONG - 1), p); for (let k = 0; k < SIDES; k++) { const a = (k / SIDES) * Math.PI * 2; position.setXYZ((n * ALONG + i) * SIDES + k, p.x + 0.016 * Math.cos(a), p.y + 0.016 * Math.sin(a), p.z + 0.016 * Math.cos(a)); } }
      for (let k = 0; k < each; k++) { at(to, (k + 0.75) / (each + 0.4), glows[n * each + k].at); glows[n * each + k].at.y -= 0.1; }
    });
    position.needsUpdate = true;
  }
}
