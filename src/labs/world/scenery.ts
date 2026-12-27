import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../../clouds';
import { dimSun } from '../../ground';
import { random } from '../../noise';
import { type Category, CLOSED, type PlaceSpec, type Point, type Realm, type Way } from '../../realm';
import { linkSky } from '../../sky';
import type { Part } from '../contract';
import type { Stage } from '../stage';
import { colorOf } from './view';

const SQUARE = 512; // m, the roads are built by squares
const STEP = 16; // m between two points of a way
const CUT = 4; // rows between two points: the ground has a point every 2 m

/** Roads, railways and pipelines, laid on the ground as far as one sees: the ground itself only paints them near the eye. */
export class Ways implements Part {
  private readonly pieces = new Map<string, { way: Way; from: number; to: number }[]>();
  private readonly shown = new Map<string, THREE.Mesh | null>();
  private readonly material = wayMaterial();
  private wait = 0;

  constructor(private readonly stage: Stage, private readonly realm: Realm, private readonly center: Point, private readonly sight: number) {
    for (const way of realm.ways) {
      const count = way.points.length / 3;
      for (let k = 0, start = 0, key = ''; k < count; k++) {
        const here = `${Math.floor((way.points[k * 3] - center.x) / SQUARE)}:${Math.floor((way.points[k * 3 + 1] - center.z) / SQUARE)}`;
        if (key && (here !== key || k === count - 1)) { const list = this.pieces.get(key), piece = { way, from: start, to: k }; if (list) list.push(piece); else this.pieces.set(key, [piece]); start = k; }
        key = here;
      }
    }
  }

  /** One square per image at most. */
  update(dt: number): void {
    if ((this.wait -= dt) > 0) return;
    const { x, z } = this.stage.camera.position, ci = Math.floor(x / SQUARE), cj = Math.floor(z / SQUARE), reach = Math.ceil(this.sight / SQUARE);
    let best: string | null = null, least = Infinity;
    for (let j = cj - reach; j <= cj + reach; j++) for (let i = ci - reach; i <= ci + reach; i++) {
      const gap = Math.hypot((i + 0.5) * SQUARE - x, (j + 0.5) * SQUARE - z), key = `${i}:${j}`;
      if (gap < Math.min(this.sight, least) && this.pieces.has(key) && !this.shown.has(key)) { least = gap; best = key; }
    }
    if (best) { const mesh = this.build(this.pieces.get(best)!); this.shown.set(best, mesh); if (mesh) this.stage.scene.add(mesh); return; }
    this.wait = 0.5;
    for (const [key, mesh] of this.shown) {
      const [i, j] = key.split(':').map(Number);
      if (Math.hypot((i + 0.5) * SQUARE - x, (j + 0.5) * SQUARE - z) > this.sight + 2 * SQUARE) { if (mesh) { this.stage.scene.remove(mesh); mesh.geometry.dispose(); } this.shown.delete(key); }
    }
  }
  /** Everything around, before the first image. */
  fill(): void { for (let n = 0; n < 900 && this.wait <= 0; n++) this.update(0); this.wait = 0; }

  private build(pieces: { way: Way; from: number; to: number }[]): THREE.Mesh | null {
    const position: number[] = [], paint: number[] = [], index: number[] = [], { realm, center } = this;
    let along = 0;
    for (const { way: { points, kind, width }, from, to } of pieces) {
      let open = false;
      const pipe = kind === 'pipe', sort = { highway: 0, road: 1, track: 2, lane: 3, rail: 4, pipe: 5 }[kind], half = kind === 'rail' ? 1.6 : pipe ? 0.62 : width;
      for (let k = from; k <= to; k++) {
        const x = points[k * 3], z = points[k * 3 + 1], { distance, limit } = realm.border(x, z);
        if (distance < CLOSED[limit] - 40) { open = false; continue; }
        const cut = k < to && !pipe ? CUT : 1;
        const a = Math.max(0, k - 1) * 3, b = Math.min(points.length / 3 - 1, k + 1) * 3, dx = points[b] - points[a], dz = points[b + 1] - points[a + 1], long = Math.hypot(dx, dz) || 1, nx = -dz / long, nz = dx / long;
        const rows: [off: number, up: number][] = pipe ? [[-half, 0.95], [-half * 0.7, 1.4], [half * 0.7, 1.4], [half, 0.95]] : [[-half, 0], [0, 0], [half, 0]], middle = pipe ? realm.height(x, z) : 0;
        const next = k < to ? Math.hypot(points[k * 3 + 3] - x, points[k * 3 + 4] - z) : 0;
        for (let c = 0; c < cut; c++) {
          const first = position.length / 3, t = c / cut, sx = x + (cut > 1 ? t * (points[k * 3 + 3] - x) : 0), sz = z + (cut > 1 ? t * (points[k * 3 + 4] - z) : 0);
          for (const [off, up] of rows) { const px = sx + nx * off, pz = sz + nz * off; position.push(px - center.x, (pipe ? middle : realm.height(px, pz)) + up, pz - center.z); paint.push(off, along + t * next, sort, half); }
          if (open) for (let r = 0; r < rows.length - 1; r++) { const p = first - rows.length + r, q = first + r; index.push(p, q, p + 1, p + 1, q, q + 1); }
          open = true;
        }
        along = (along + (next || STEP)) % 9600;
      }
    }
    if (!index.length) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('paint', new THREE.Float32BufferAttribute(paint, 4));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

function wayMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS);
    // Farther away the ground is coarser than the road: it is lifted out of it.
    shader.vertexShader = `attribute vec4 paint;\nvarying vec4 vPaint;\nvarying float vCloud;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPaint = paint;
      vCloud = cloudShade((modelMatrix * vec4(position, 1.0)).xz);
      transformed.y += 0.05 + 0.0035 * max(0.0, distance(cameraPosition, position) - 40.0);`);
    shader.fragmentShader = dimSun(`varying vec4 vPaint;\nvarying float vCloud;
      float wayHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float wayNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wayHash(i), wayHash(i + vec2(1.0, 0.0)), f.x), mix(wayHash(i + vec2(0.0, 1.0)), wayHash(i + 1.0), f.x), f.y); }
      ${shader.fragmentShader}`.replace('#include <color_fragment>', `
      float across = abs(vPaint.x), kind = floor(vPaint.z + 0.5), blur = fwidth(vPaint.x) + 0.02;
      float worn = wayNoise(vPaint.xy * vec2(0.7, 0.23)), rim = smoothstep(0.0, 0.9 + blur, vPaint.w - across - 0.55 * worn);
      vec3 tone = vec3(0.075, 0.07, 0.068) * (0.8 + 0.5 * worn);
      if (kind < 0.5) {
        tone = mix(tone, vec3(0.62, 0.36, 0.05), (1.0 - smoothstep(0.1, 0.1 + blur, abs(across - 0.28))) * 0.85);
        tone = mix(tone, vec3(0.6), (1.0 - smoothstep(0.09, 0.09 + blur, abs(across - vPaint.w + 0.75))) * 0.75);
      } else if (kind < 1.5) tone = mix(tone, vec3(0.6), (1.0 - smoothstep(0.08, 0.08 + blur, across)) * step(fract(vPaint.y / 12.0), 0.38) * 0.75);
      else if (kind < 3.5) { tone = vec3(0.3, 0.19, 0.115) * (0.85 + 0.35 * worn); rim *= 0.4 + 0.45 * smoothstep(0.75, 0.25, abs(across - 0.95)); }
      else if (kind < 4.5) {
        float sleeper = step(fract(vPaint.y / 0.8), 0.36) * step(across, 1.35) * (1.0 - smoothstep(20.0, 90.0, length(vViewPosition)));
        tone = mix(vec3(0.17, 0.14, 0.12) * (0.8 + 0.4 * worn), vec3(0.085, 0.055, 0.035), sleeper);
        tone = mix(tone, vec3(0.36, 0.26, 0.2), 1.0 - smoothstep(0.05, 0.05 + blur, abs(across - 0.72)));
      } else { tone = vec3(0.1, 0.3, 0.32) * (0.8 + 0.4 * worn); rim = 1.0; }
      diffuseColor = vec4(tone, rim);`), 'vCloud');
  };
  return material;
}

const TALL: Partial<Record<Category, number>> = { capital: 60, city: 46, town: 32, village: 22, relay: 15 };

/** A mast for each place, seen from afar, and stakes round the ground it takes. */
export class Marks implements Part {
  private readonly labels = new Map<string, THREE.Sprite>();
  private wait = 0;
  constructor(private readonly stage: Stage, private readonly realm: Realm, private readonly center: Point, private readonly sight: number) {
    const { places } = realm, mast = new THREE.CylinderGeometry(0.22, 0.42, 1, 7).translate(0, 0.5, 0), disc = new THREE.OctahedronGeometry(1.5, 0), stake = new THREE.CylinderGeometry(0.07, 0.1, 1.5, 6).translate(0, 0.6, 0);
    const paint = new THREE.MeshLambertMaterial({ color: '#efe6d2' }), masts = new THREE.InstancedMesh(mast, paint, places.length), heads = new THREE.InstancedMesh(disc, new THREE.MeshLambertMaterial(), places.length), at = new THREE.Matrix4(), color = new THREE.Color();
    const posts: THREE.Matrix4[] = [];
    places.forEach((p, n) => {
      const x = p.x - center.x, z = p.z - center.z, y = realm.height(p.x, p.z), tall = TALL[p.category] ?? 11, big = 0.7 + tall / 22;
      masts.setMatrixAt(n, at.makeScale(big, tall, big).setPosition(x, y, z));
      heads.setMatrixAt(n, at.makeScale(big, 1.45 * big, big).setPosition(x, y + tall + big, z));
      heads.setColorAt(n, color.set(p.category === 'town' || p.category === 'village' ? '#e9a34b' : colorOf(p.category)).multiplyScalar(1.5));
      if (p.level !== undefined) for (let k = 0, all = Math.max(8, Math.round(p.radius * 6.28 / 30)); k < all; k++) { const a = k / all * Math.PI * 2, sx = p.x + p.radius * Math.sin(a), sz = p.z + p.radius * Math.cos(a); posts.push(new THREE.Matrix4().setPosition(sx - center.x, realm.height(sx, sz), sz - center.z)); }
    });
    const stakes = new THREE.InstancedMesh(stake, new THREE.MeshLambertMaterial({ color: '#c8502e' }), posts.length);
    posts.forEach((m, n) => stakes.setMatrixAt(n, m));
    for (const mesh of [masts, heads, stakes]) { mesh.frustumCulled = false; stage.scene.add(mesh); }
    masts.castShadow = true;
  }

  update(dt: number): void {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.4;
    const { x, z } = this.stage.camera.position, close = new Set(this.realm.near(x + this.center.x, z + this.center.z, this.sight).slice(0, 8).map((p) => p.id));
    for (const [id, label] of this.labels) label.visible = close.has(id);
    for (const id of close) if (!this.labels.has(id)) { const p = this.realm.place(id)!, label = this.label(p); this.labels.set(id, label); this.stage.scene.add(label); return; }
  }

  private label(p: PlaceSpec): THREE.Sprite {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!, font = "700 44px 'Barlow Condensed', sans-serif";
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(p.name).width) + 28, h = 60;
    canvas.width = w; canvas.height = h;
    ctx.fillStyle = 'rgb(24 28 32 / 0.82)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2efe6';
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.fillText(p.name, 14, h / 2 + 3);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map, sizeAttenuation: false, fog: false, depthTest: false, depthWrite: false, toneMapped: false })), tall = TALL[p.category] ?? 11, big = 0.7 + tall / 22, size = 0.024;
    label.scale.set(size * w / h, size, 1);
    label.center.set(0.5, -0.25);
    label.position.set(p.x - this.center.x, this.realm.height(p.x, p.z) + tall + 2.6 * big, p.z - this.center.z);
    return label;
  }
}

/** The line of the realm, a point every 100 m, from the north and clockwise. */
function outlineOf(realm: Realm): { x: number; z: number; storm: boolean; roots: boolean }[] {
  const { config: { width, height } } = realm, out: ReturnType<typeof outlineOf> = [], count = Math.round(1.7 * (width + height) / 100);
  for (let n = 0; n < count; n++) {
    const angle = n / count * Math.PI * 2, u = Math.sin(angle), v = -Math.cos(angle);
    let near = 0, far = Math.hypot(width, height) / 2 + 3000;
    for (let k = 0; k < 18; k++) { const mid = (near + far) / 2; if (realm.inside(u * mid, v * mid)) near = mid; else far = mid; }
    const { limit } = realm.border(u * near, v * near);
    out.push({ x: u * near, z: v * near, storm: limit === 'storm', roots: limit === 'roots' });
  }
  return out;
}

/** What the relief alone does not show of the limits: the wall of the storm, the roots. */
export class Limits implements Part {
  private readonly clock = { value: 0 };
  constructor(stage: Stage, realm: Realm, center: Point) {
    const line = outlineOf(realm);
    this.storm(stage, line.map((p) => ({ ...p, x: p.x - center.x, z: p.z - center.z })), realm, center);
    this.roots(stage, line, realm, center);
  }
  update(dt: number): void { this.clock.value = (this.clock.value + dt) % 3600; }

  private storm(stage: Stage, line: ReturnType<typeof outlineOf>, realm: Realm, center: Point): void {
    const position: number[] = [], uv: number[] = [], index: number[] = [], rows = 12, tall = 900;
    let along = 0;
    line.forEach((p, n) => {
      const q = line[(n + 1) % line.length], before = line[(n + line.length - 1) % line.length];
      along += Math.hypot(p.x - before.x, p.z - before.z);
      if (!p.storm && !q.storm && !before.storm) return;
      const dx = q.x - before.x, dz = q.z - before.z, long = Math.hypot(dx, dz) || 1, foot = realm.height(p.x + center.x, p.z + center.z) - 40, edge = p.storm ? 1 : 0;
      const first = position.length / 3;
      // It leans over whoever comes close, and swells at the top.
      for (let r = 0; r <= rows; r++) { const t = r / rows, lean = 150 * t * t - 60; position.push(p.x + dz / long * -lean, foot + tall * t, p.z + dx / long * lean); uv.push(along, t, edge); }
      if (q.storm || p.storm) for (let r = 0; r < rows; r++) { const a = first + r, b = a + rows + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    });
    // (The last column has no neighbour when the storm does not go round.)
    const count = position.length / 3, faces: number[] = [];
    for (let f = 0; f < index.length; f += 3) { const [a, b, c] = [index[f], index[f + 1], index[f + 2]]; if (Math.max(a, b, c) < count && Math.hypot(position[a * 3] - position[b * 3], position[a * 3 + 2] - position[b * 3 + 2]) < 500) faces.push(a, b, c); }
    if (!faces.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('at', new THREE.Float32BufferAttribute(uv, 3));
    geometry.setIndex(faces);
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: this.clock, uLight: { value: stage.daylight.tint } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 at;\nvarying vec3 vAt;\nvarying float vFar;\nvoid main() { vAt = at; vec4 seen = modelViewMatrix * vec4(position, 1.0); vFar = length(seen.xyz); gl_Position = projectionMatrix * seen; }',
      fragmentShader: `uniform float uTime;\nuniform vec3 uLight;\nvarying vec3 vAt;\nvarying float vFar;
        float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
        void main() {
          vec2 p = vec2(vAt.x / 190.0, vAt.y * 4.6);
          float slow = uTime * 0.05, bend = noise(p * 0.7 + vec2(slow, -slow));
          float billow = noise(p + vec2(1.6 * bend + slow * 2.0, 2.2 * bend - slow)) * 0.55 + noise(p * 2.3 + vec2(slow * 3.5, bend * 3.0 - slow * 2.0)) * 0.3 + noise(p * 5.7 + vec2(slow * 7.0, -slow * 3.0)) * 0.15;
          float top = smoothstep(1.0, 0.45, vAt.y + 0.55 * (0.5 - billow)), solid = top * vAt.z * smoothstep(0.0, 0.15, vAt.z);
          vec3 tone = mix(vec3(0.17, 0.095, 0.06), vec3(0.66, 0.42, 0.26), smoothstep(0.22, 0.78, billow) * (0.45 + 0.65 * vAt.y));
          gl_FragColor = vec4(tone * (0.25 + 0.75 * uLight), solid * (0.97 - 0.35 * smoothstep(90.0, 0.0, vFar)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    stage.scene.add(mesh);
  }

  private roots(stage: Stage, line: ReturnType<typeof outlineOf>, realm: Realm, center: Point): void {
    const shapes = [0, 1, 2].map(rootShape), all = shapes.map((): THREE.Matrix4[] => []), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    line.forEach((p, n) => {
      const next = line[(n + 1) % line.length];
      if (!p.roots) return;
      for (let k = 0; k < 7; k++) {
        const dice = (m: number) => random(n, k, realm.config.seed + 9700 + m), t = (k + dice(0)) / 7, x = p.x + (next.x - p.x) * t, z = p.z + (next.z - p.z) * t, heading = Math.atan2(next.x - p.x, next.z - p.z);
        const back = 130 * dice(1) - 25, dx = Math.cos(heading) * back, dz = -Math.sin(heading) * back, size = 0.6 + 1.1 * dice(2) ** 2, wx = x + dx, wz = z + dz;
        turn.setFromAxisAngle(up, heading + (dice(3) - 0.5) * 1.5);
        all[Math.floor(dice(4) * 3) % 3].push(new THREE.Matrix4().compose(new THREE.Vector3(wx - center.x, realm.height(wx, wz) - 9 * size, wz - center.z), turn, new THREE.Vector3(size, size * (0.8 + 0.7 * dice(5)), size)));
      }
    });
    const bark = new THREE.MeshLambertMaterial({ vertexColors: true });
    shapes.forEach((shape, n) => {
      if (!all[n].length) return;
      const mesh = new THREE.InstancedMesh(shape, bark, all[n].length);
      all[n].forEach((m, k) => mesh.setMatrixAt(k, m));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      stage.scene.add(mesh);
    });
  }
}

/** An arch of twisted roots, about 90 m long and 45 m high, coming out of the ground and going back into it. */
function rootShape(seed: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], color = new THREE.Color();
  for (let strand = 0; strand < 3; strand++) {
    const dice = (n: number) => random(strand, n, seed + 40), points: THREE.Vector3[] = [], long = 62 + 46 * dice(0), high = 24 + 30 * dice(1), twist = dice(2) * 6;
    for (let k = 0; k <= 9; k++) { const t = k / 9, a = twist + t * 5; points.push(new THREE.Vector3(Math.cos(a) * 7 + (strand - 1) * 5, high * Math.sin(t * Math.PI) ** 0.8 + Math.sin(a) * 4, (t - 0.5) * long)); }
    const rings = 26, sides = 8, tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), rings, 1, sides), { position, normal } = tube.attributes, colors = new Float32Array(position.count * 3);
    for (let v = 0; v < position.count; v++) {
      const t = Math.floor(v / (sides + 1)) / rings, a = v % (sides + 1), thick = (3.4 + 3.2 * dice(3)) * (1 - 0.55 * t) * (0.86 + 0.24 * (a % 2)) - 1;
      position.setXYZ(v, position.getX(v) + normal.getX(v) * thick, position.getY(v) + normal.getY(v) * thick, position.getZ(v) + normal.getZ(v) * thick);
      color.setRGB(0.115, 0.068, 0.043).multiplyScalar(0.7 + 0.75 * (a % 2) + 0.35 * random(v, 1, seed)).toArray(colors, v * 3);
    }
    tube.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tube.computeVertexNormals();
    parts.push(tube);
  }
  return mergeGeometries(parts);
}
