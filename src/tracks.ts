import { render } from './benchmark';
import * as THREE from 'three';

/** Side of the square around the truck where ruts are kept, in meters. */
export const TRACK_SIZE = 160;
const RESOLUTION = 2048;
const CLEAR_TILES = 16;
const TIRE_WIDTH = 0.34;
const MAX_QUADS = 512;

export interface TireMark {
  x: number;
  z: number;
  heading: number; // rad, where the truck points
}

/**
 * Tire ruts, painted into a texture that wraps around the truck: driving on reuses the
 * area left behind. Red = groove, green = sand pushed up on the sides.
 */
export class Tracks {
  readonly target = new THREE.WebGLRenderTarget(RESOLUTION, RESOLUTION, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
    format: render.compactTracks ? THREE.RGFormat : THREE.RGBAFormat,
    anisotropy: render.anisotropy,
    depthBuffer: false,
  });
  readonly center = new THREE.Vector2();

  private readonly camera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  private readonly clearing = new QuadBatch(new THREE.MeshBasicMaterial({ color: 0x000000, depthTest: false, side: THREE.DoubleSide }));
  private readonly stamping = new QuadBatch(new THREE.ShaderMaterial({
    depthTest: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv; // x: -1..1 across the mark, y: meters along it
      void main() {
        float a = abs(vUv.x);
        float lugs = 0.82 + 0.18 * sin((vUv.y + a * 0.15) * 15.7);
        float groove = smoothstep(0.66, 0.46, a) * lugs;
        float berm = smoothstep(0.46, 0.74, a) * smoothstep(1.0, 0.8, a);
        gl_FragColor = vec4(groove, berm, 0.0, 1.0);
      }`,
  }));
  private readonly last: ({ x: number; z: number; along: number } | null)[] = [null, null, null, null];
  private tile: { x: number; z: number } | null = null;

  /** Extend the rut of one wheel to its new contact point (null = wheel in the air). */
  mark(wheel: number, mark: TireMark | null): void {
    const from = this.last[wheel];
    if (!mark) {
      this.last[wheel] = null;
      return;
    }
    if (!from) {
      this.last[wheel] = { x: mark.x, z: mark.z, along: 0 };
      return;
    }
    const [dx, dz] = [mark.x - from.x, mark.z - from.z];
    const length = Math.hypot(dx, dz);
    if (length < 0.04) return;
    const along = from.along + length;
    if (length < 3) {
      // A tire pushed sideways plows a wider rut.
      const slip = mark.heading - Math.atan2(dx, dz);
      const half = (TIRE_WIDTH * Math.abs(Math.cos(slip)) + 0.75 * Math.abs(Math.sin(slip))) * 0.5 / 0.56;
      const [nx, nz] = [(dz / length) * half, (-dx / length) * half];
      const [ex, ez] = [(dx / length) * 0.06, (dz / length) * 0.06]; // small overlap hides the joints
      this.addWrapped(this.stamping, [
        [from.x - ex - nx, from.z - ez - nz], [from.x - ex + nx, from.z - ez + nz],
        [mark.x + ex - nx, mark.z + ez - nz], [mark.x + ex + nx, mark.z + ez + nz],
      ], from.along, along);
    }
    this.last[wheel] = { x: mark.x, z: mark.z, along };
  }

  /** The next drawing starts from a blank ground. */
  clear(): void {
    this.tile = null;
    this.last.fill(null);
  }

  render(renderer: THREE.WebGLRenderer, x: number, z: number): void {
    this.center.set(x, z);
    const first = this.tile === null;
    this.clearEntering(x, z);
    if (!first && this.clearing.empty && this.stamping.empty) return;

    const { autoClear } = renderer;
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.autoClear = first;
    this.clearing.draw(renderer, this.camera);
    renderer.autoClear = false;
    this.stamping.draw(renderer, this.camera);
    renderer.setRenderTarget(previous);
    renderer.autoClear = autoClear;
  }

  /** Wipe the strips that just came into range: they still hold ruts from the other side. */
  private clearEntering(x: number, z: number): void {
    const size = TRACK_SIZE / CLEAR_TILES;
    const now = { x: Math.floor(x / size), z: Math.floor(z / size) };
    const old = this.tile;
    this.tile = now;
    if (!old || (old.x === now.x && old.z === now.z)) return;
    const half = CLEAR_TILES / 2;
    const kept = (a: number, b: number) => a >= b - half && a < b + half;
    for (let tz = now.z - half; tz < now.z + half; tz++) {
      for (let tx = now.x - half; tx < now.x + half; tx++) {
        if (kept(tx, old.x) && kept(tz, old.z)) continue;
        const [x0, z0] = [tx * size, tz * size];
        this.addWrapped(this.clearing, [[x0, z0], [x0 + size, z0], [x0, z0 + size], [x0 + size, z0 + size]], 0, 0);
      }
    }
  }

  private addWrapped(batch: QuadBatch, corners: number[][], v0: number, v1: number): void {
    const u = corners.map((c) => c[0] / TRACK_SIZE);
    const v = corners.map((c) => c[1] / TRACK_SIZE);
    const eps = 1e-6;
    // Draw one copy per texture period the quad overlaps.
    for (let ox = Math.floor(Math.min(...u) + eps); ox <= Math.floor(Math.max(...u) - eps); ox++) {
      for (let oz = Math.floor(Math.min(...v) + eps); oz <= Math.floor(Math.max(...v) - eps); oz++) {
        batch.add(u.map((c) => c - ox), v.map((c) => c - oz), v0, v1);
      }
    }
  }
}

class QuadBatch {
  private readonly scene = new THREE.Scene();
  private readonly geometry = new THREE.BufferGeometry();
  private readonly position = new THREE.BufferAttribute(new Float32Array(MAX_QUADS * 12), 3);
  private readonly uv = new THREE.BufferAttribute(new Float32Array(MAX_QUADS * 8), 2);
  private count = 0;

  constructor(material: THREE.Material) {
    const index: number[] = [];
    for (let i = 0; i < MAX_QUADS; i++) index.push(...[0, 1, 2, 2, 1, 3].map((k) => i * 4 + k));
    this.geometry.setIndex(index);
    this.geometry.setAttribute('position', this.position);
    this.geometry.setAttribute('uv', this.uv);
    const mesh = new THREE.Mesh(this.geometry, material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  get empty(): boolean {
    return this.count === 0;
  }

  add(u: number[], v: number[], v0: number, v1: number): void {
    if (this.count >= MAX_QUADS) return;
    for (let k = 0; k < 4; k++) {
      this.position.setXYZ(this.count * 4 + k, u[k], v[k], 0);
      this.uv.setXY(this.count * 4 + k, k % 2 === 0 ? -1 : 1, k < 2 ? v0 : v1);
    }
    this.count++;
  }

  draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
    this.geometry.setDrawRange(0, this.count * 6);
    this.position.needsUpdate = this.uv.needsUpdate = true;
    renderer.render(this.scene, camera);
    this.count = 0;
  }
}
