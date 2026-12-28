import * as THREE from 'three';
import { CELLAR, HALL, LANTERN, SKYLIGHT, TRAP, WELL } from './plan';
import { REST } from './sand';

const VERTEX = `
  varying vec2 vAt; varying vec3 vAcross, vEye;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vAt = uv; vAcross = normalMatrix * normal;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vEye = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }`;
const FRAGMENT = `
  uniform float uTime, uSpeed, uForce, uGrain, uTop, uSoft; uniform vec2 uScale; uniform vec3 uColor;
  varying vec2 vAt; varying vec3 vAcross, vEye;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  float luck(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float w = uScale.x; vec2 a = vec2(mod(i.x, w), i.y), b = vec2(mod(i.x + 1.0, w), i.y); return mix(mix(luck(a), luck(b), f.x), mix(luck(a + vec2(0.0, 1.0)), luck(b + vec2(0.0, 1.0)), f.x), f.y); }
  void main() {
    #include <logdepthbuf_fragment>
    float rim = abs(dot(normalize(vAcross), normalize(vEye)));
    vec2 p = vec2(vAt.x * uScale.x + vAt.y * uGrain * 2.0, vAt.y * uScale.y - uTime * uSpeed);
    float n = 0.62 * grain(p) + 0.38 * grain(vec2(p.x, p.y * 2.7 + 7.0));
    float strength = uForce * mix(smoothstep(0.05, 0.75, rim), rim * rim * rim, uSoft) * smoothstep(0.0, 1.0 + 2.0 * uSoft, vEye.z - 0.3) * mix(1.0, 0.12 + 2.6 * n * n, uGrain) * smoothstep(0.0, mix(0.05, 0.45, uSoft), vAt.y) * (1.0 - smoothstep(uTop * 0.72, uTop, vAt.y));
    if (strength < 0.004) discard;
    gl_FragColor = vec4(uColor * mix(1.0, 0.62 + 0.7 * n, uGrain), min(1.0, strength));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

interface Breath { speed: number; grain: number; scale: [number, number]; color: number; light?: boolean }
const breath = (time: { value: number }, { speed, grain, scale, color, light = false }: Breath) => new THREE.ShaderMaterial({ name: 'Air de la poste', vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: light ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uTime: time, uSpeed: { value: speed }, uForce: { value: 0 }, uGrain: { value: grain }, uTop: { value: 1 }, uSoft: { value: Number(light) }, uScale: { value: new THREE.Vector2(...scale) }, uColor: { value: new THREE.Color(color) } } });

/** A tube by its radii: [r, y] from the foot up. */
const tube = (profile: readonly (readonly [number, number])[], sides = 28): THREE.BufferGeometry => new THREE.LatheGeometry(new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(26), sides);

/** A sheet that runs, rounded across: its sides turn away from the eye, and fade there. */
const tongue = (w: number, h: number): THREE.BufferGeometry => { const g = new THREE.PlaneGeometry(w, h, 14, 6), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, 0.42 * Math.sqrt(Math.max(0, 1 - (2 * p.getX(k) / w) ** 2))); g.computeVertexNormals(); return g; };

/** What passes through the air of the house, in the frame of the site: the sand that falls, the sand that is blown back, the light that comes in. One program for all. */
export class Air {
  readonly group = new THREE.Group();
  readonly indoors = new THREE.Group();
  private readonly time = { value: 0 };
  private readonly made: THREE.ShaderMaterial[] = [];
  private readonly fall: THREE.Mesh[]; private readonly blow: THREE.Mesh[]; private readonly light: THREE.Mesh;
  private readonly pour: THREE.Mesh; private readonly slide: THREE.Mesh; private wide = 0;
  private readonly base: THREE.Color[]; private shade = -1;
  /** 0..1 */
  falling = 0; blowing = 0; pouring = 0;
  /** How high the column goes: 1 = over the tower. */
  reach = 1;

  constructor() {
    const { time } = this, own = (shape: THREE.BufferGeometry, look: Breath, to: THREE.Group, order: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> => { const m = breath(time, look), mesh = new THREE.Mesh(shape, m); mesh.renderOrder = order; mesh.frustumCulled = true; this.made.push(m); to.add(mesh); return mesh; };
    const drop = CELLAR + 0.3, flow = [[1.15, drop], [0.55, drop + 0.7], [0.62, -2.4], [0.86, -0.5]] as const;
    this.fall = [own(tube(flow), { speed: -5, grain: 1, scale: [14, 5], color: 0xc08a52 }, this.indoors, 3), own(tube(flow.map(([r, y]) => [r * 0.6, y] as const)), { speed: -6.4, grain: 1, scale: [9, 4], color: 0xd6a468 }, this.indoors, 2)];
    const up = [[0.86, CELLAR + 0.45], [0.8, -2.5], [0.88, 0], [0.98, 5], [1.2, 10], [1.3, 13], [1.6, 16.5], [2.5, 20], [4.4, 23]] as const;
    this.blow = [own(tube(up, 36), { speed: 9, grain: 1, scale: [22, 9], color: 0xcf9d62 }, this.group, 5), own(tube(up.map(([r, y]) => [r * 0.55, y] as const)), { speed: 12, grain: 1, scale: [13, 7], color: 0xe6bf86 }, this.group, 4)];
    this.pour = own(tongue(1.7, 1.6).rotateX(-0.75).translate(-3.4, 0.62, -3.4), { speed: -2.4, grain: 1, scale: [9, 3], color: 0xc08a52 }, this.indoors, 3);
    // What runs down the sides of the hole, on the sand itself.
    this.slide = own(funnel(), { speed: -1.1, grain: 1, scale: [52, 6], color: 0xb8854c }, this.indoors, 1);
    // Shafts of light, one drawing: from the lantern, the skylight, the well and the three windows.
    const beams: THREE.BufferGeometry[] = [], beam = (x: number, z: number, from: number, to: number, r0: number, r1: number, dx = 0, dz = 0, sides = 14) => { const g = new THREE.CylinderGeometry(r0, r1, from - to, sides, 6, true); g.rotateY(Math.PI / sides); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (from - to) / 2 - p.getY(k), q = t / (from - to); p.setXYZ(k, p.getX(k) + x + dx * q, p.getY(k) + (from + to) / 2, p.getZ(k) + z + dz * q); } g.computeVertexNormals(); seam(g, sides); beams.push(g); };
    beam(LANTERN.x, LANTERN.z, 11.6, 0.1, 1.5, 1.9, 0.9, -0.7); beam(SKYLIGHT.x, SKYLIGHT.z, 7.6, 4.2, 0.95, 1.2, 0.35, -0.3); beam(WELL.x, WELL.z, 6.4, CELLAR + 0.2, 0.75, 0.85); beam(TRAP.x, TRAP.z, -0.5, CELLAR + 0.5, 1.2, 1.5, 0.5, -0.35);
    for (const x of [-4.2, 0, 4.2]) beam(x, HALL.z1 + 0.2, 6.4, 0.3, x ? 0.75 : 1.15, x ? 1.0 : 1.4, 0.7, -3.6);
    this.light = own(merge(beams), { speed: 0.12, grain: 0.35, scale: [5, 1.4], color: 0xffd9a0, light: true }, this.indoors, 1);
    this.base = this.made.map((m) => (m.uniforms.uColor.value as THREE.Color).clone());
    this.group.add(this.indoors);
  }
  /** The hole in the sand of the hall, each time it was drawn again: its middle, the height of the sand that has not moved yet, the skin itself. */
  crater(level: number, full: number, skin: (x: number, z: number) => number): void {
    const p = this.slide.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, skin(p.getX(k), p.getZ(k)) + 0.13); p.needsUpdate = true;
    this.wide = Math.min(1, Math.max(0, (full - level) / REST / FUNNEL));
  }
  /** Once per image. `day`: 0..1. */
  update(dt: number, day: number): void {
    this.time.value = (this.time.value + dt) % 512;
    this.put(this.fall[0], 0.85 * this.falling, 2); this.put(this.fall[1], 0.95 * this.falling, 2);
    this.put(this.blow[0], 0.42 * this.blowing, this.reach); this.put(this.blow[1], 0.4 * this.blowing, this.reach);
    this.put(this.slide, 0.62 * this.falling * Math.min(1, this.wide * 6), Math.max(0.02, this.wide));
    this.put(this.pour, 0.9 * this.pouring, 2);
    this.put(this.light, 0.22 * day);
    const shade = 0.16 + 0.84 * day;
    if (Math.abs(shade - this.shade) > 0.004) { this.shade = shade; for (const [k, m] of this.made.entries()) if (m.blending === THREE.NormalBlending) (m.uniforms.uColor.value as THREE.Color).copy(this.base[k]).multiplyScalar(shade); }
  }
  private put(mesh: THREE.Mesh, force: number, top = 1): void { const { uniforms } = mesh.material as THREE.ShaderMaterial; mesh.visible = force > 0.01; uniforms.uForce.value = force; uniforms.uTop.value = top; }
  dispose(): void { this.group.removeFromParent(); this.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const one of this.made) one.dispose(); }
}

const FUNNEL = 5; // m, how far it reaches
/** The slope of a sand that runs to the trap, laid just over it: uv.y goes outwards. `crater` gives it the height of the sand. */
function funnel(): THREE.BufferGeometry {
  const rings = 12, sides = 40, at: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2, r = 0.3 + (j / rings) * FUNNEL, x = THREE.MathUtils.clamp(TRAP.x + Math.sin(a) * r, HALL.x0, HALL.x1), z = THREE.MathUtils.clamp(TRAP.z + Math.cos(a) * r, HALL.z0, HALL.z1);
    at.push(x, REST * r, z); uv.push(i / sides, j / rings);
    if (i < sides && j < rings) { const k = j * (sides + 1) + i; index.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
/** The first and the last column of a tube are the same edge: one light on both, or it shows as a line. */
function seam(g: THREE.BufferGeometry, sides: number): void {
  const n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let k = 0; k < n.count; k += sides + 1) { a.fromBufferAttribute(n, k).add(b.fromBufferAttribute(n, k + sides)).normalize(); n.setXYZ(k, a.x, a.y, a.z); n.setXYZ(k + sides, a.x, a.y, a.z); }
}

function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const all = new THREE.BufferGeometry(), index: number[] = [], arrays: Record<string, number[]> = { position: [], normal: [], uv: [] };
  for (const g of list) { const first = arrays.position.length / 3; for (const name of Object.keys(arrays)) arrays[name].push(...g.attributes[name].array); index.push(...[...g.index!.array].map((k) => k + first)); g.dispose(); }
  for (const [name, array] of Object.entries(arrays)) all.setAttribute(name, new THREE.Float32BufferAttribute(array, name === 'uv' ? 2 : 3));
  all.setIndex(index); all.computeBoundingSphere();
  return all;
}
