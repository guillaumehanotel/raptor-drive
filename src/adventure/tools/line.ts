import * as THREE from 'three';

const ALONG = 26, AROUND = 6, RADIUS = 0.022; // m
const UP = new THREE.Vector3(0, 1, 0);

function strands(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!;
  canvas.width = canvas.height = 32;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 32, 32);
  g.strokeStyle = '#8d7a5c';
  g.lineWidth = 5;
  for (let i = -32; i < 64; i += 16) { g.beginPath(); g.moveTo(i, 32); g.lineTo(i + 32, 0); g.stroke(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const HEMP = new THREE.Color('#d8b983'), HOT = new THREE.Color('#ff3b1e');
let twisted: THREE.Texture | null = null;

/** A rope as it is drawn: straight when it pulls, hanging when it does not, redder and trembling when it is about to break. */
export class RopeLine {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly position = new THREE.BufferAttribute(new Float32Array(ALONG * AROUND * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly normal = new THREE.BufferAttribute(new Float32Array(ALONG * AROUND * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly points = Array.from({ length: ALONG }, () => new THREE.Vector3());
  private readonly way = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly over = new THREE.Vector3();
  private time = 0;
  /** m, of the wave that runs along it: a shot, a jerk. It fades by itself. */
  wave = 0;
  /** Hemp, unless it is a cable. */
  readonly color = HEMP.clone();

  constructor(private readonly scene: THREE.Scene, private readonly floor: (x: number, z: number) => number, private readonly thick = 1) {
    const geometry = new THREE.BufferGeometry(), index: number[] = [], uv = new Float32Array(ALONG * AROUND * 2);
    for (let i = 0; i < ALONG; i++) for (let k = 0; k < AROUND; k++) {
      uv.set([k / AROUND, i * 1.7], (i * AROUND + k) * 2);
      if (i) { const a = (i - 1) * AROUND + k, b = (i - 1) * AROUND + ((k + 1) % AROUND); index.push(a, a + AROUND, b, b, a + AROUND, b + AROUND); }
    }
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('normal', this.normal);
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(index);
    twisted ??= strands();
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ name: 'Corde', map: twisted, color: HEMP }));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /** `length`: m of rope between the two ends, what is too much hangs. `strain`: 0..1, of what it can bear. */
  draw(from: THREE.Vector3, to: THREE.Vector3, length: number, strain: number, dt: number): void {
    const { points, way, side, over, position, normal, floor, mesh } = this, straight = from.distanceTo(to);
    mesh.visible = straight > 0.05;
    if (!mesh.visible) return;
    this.time += dt;
    this.wave *= Math.exp(-5 * dt);
    const sag = Math.sqrt(0.375 * Math.max(0, length * length - straight * straight)), hum = 0.02 * Math.max(0, strain - 0.55) / 0.45, thick = RADIUS * this.thick;
    way.copy(to).sub(from).divideScalar(straight);
    side.crossVectors(way, UP);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    for (let i = 0; i < ALONG; i++) {
      const t = i / (ALONG - 1), bow = Math.sin(Math.PI * t), p = points[i].lerpVectors(from, to, t);
      p.y -= sag * 4 * t * (1 - t);
      p.addScaledVector(side, bow * (this.wave * Math.sin(9 * t - 42 * this.time) + hum * Math.sin(140 * this.time + 6 * t)));
      if (sag > 0.05 && i && i < ALONG - 1) p.y = Math.max(p.y, floor(p.x, p.z) + thick);
    }
    const at = position.array as Float32Array, n = normal.array as Float32Array;
    for (let i = 0; i < ALONG; i++) {
      way.copy(points[Math.min(ALONG - 1, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize();
      side.crossVectors(way, Math.abs(way.y) > 0.99 ? FORTH : UP).normalize();
      over.crossVectors(side, way);
      for (let k = 0; k < AROUND; k++) {
        const a = (k / AROUND) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), j = (i * AROUND + k) * 3, p = points[i];
        n[j] = side.x * c + over.x * s; n[j + 1] = side.y * c + over.y * s; n[j + 2] = side.z * c + over.z * s;
        at[j] = p.x + n[j] * thick; at[j + 1] = p.y + n[j + 1] * thick; at[j + 2] = p.z + n[j + 2] * thick;
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    mesh.material.color.copy(this.color).lerp(HOT, THREE.MathUtils.smoothstep(strain, 0.55, 1));
  }

  hide(): void { this.mesh.visible = false; }
  dispose(): void { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
const FORTH = new THREE.Vector3(0, 0, 1);
