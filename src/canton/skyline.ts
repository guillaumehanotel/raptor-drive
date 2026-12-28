import * as THREE from 'three';
import { unpack } from '../architecture/clay/pack';
import { geometry } from '../architecture/geometry';
import { SUN } from '../sun';

const BLOCK = 22; // m: the windows of so much town make one glow

/** A finished place as one sees it from kilometres away: one light mesh, made beforehand from the place itself by tools/build-skylines.mjs. */
export class Skyline {
  readonly group = new THREE.Group();
  private constructor(readonly triangles: number, mesh: THREE.Mesh) { this.group.add(mesh); }
  static async fetch(name: string, wall: THREE.Material, at: { x: number; y: number; z: number }, heading: number): Promise<Skyline> {
    const answer = await fetch(`${import.meta.env.BASE_URL}models/canton/${name}.bin`);
    if (!answer.ok) throw new Error(`Silhouette absente : ${name}`);
    const { solid } = unpack(new Uint8Array(await answer.arrayBuffer())), mesh = new THREE.Mesh(geometry(solid), wall), self = new Skyline(solid.index.length / 3, mesh), lights = glows(solid.position, solid.traits);
    if (lights) self.group.add(lights);
    if (name === 'corolle') patina(mesh.geometry);
    self.group.position.set(at.x, at.y, at.z); self.group.rotation.y = heading;
    self.group.updateMatrixWorld(true);
    self.group.traverse((o) => { o.matrixAutoUpdate = false; });
    return self;
  }
  dispose(): void { this.group.removeFromParent(); this.group.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose(); }); }
}

/** The cups of La Corolle are of copper long left to the rain: green, where the sky of the evening turned their blue glass hard. */
function patina({ attributes: { position, tint } }: THREE.BufferGeometry): void {
  for (let v = 0; v < position.count; v++) if (position.getY(v) > 60 && tint.getZ(v) > tint.getX(v) + 0.15) { const light = 0.55 + 0.9 * tint.getY(v); tint.setXYZ(v, 0.27 * light, 0.47 * light, 0.36 * light); }
}
/** The lit windows of a town, too small to be seen from the road, as one light for each block: in the evening one drives toward them. */
function glows(position: ArrayLike<number>, traits: ArrayLike<number>): THREE.Points | null {
  const byte = traits instanceof Uint8Array ? 1 : 255, blocks = new Map<number, [x: number, y: number, z: number, count: number]>();
  for (let v = 0; v * 3 < position.length; v++) {
    const kind = Math.round((traits[v * 4] * byte * 16) / 255), y = position[v * 3 + 1];
    if ((kind !== 3 && kind !== 6) || traits[v * 4 + 1] * byte <= 12) continue;
    const x = position[v * 3], z = position[v * 3 + 2], key = Math.floor(x / BLOCK) * 4096 + Math.floor(z / BLOCK), one = blocks.get(key);
    if (one) { one[0] += x; one[1] += y; one[2] += z; one[3]++; } else blocks.set(key, [x, y, z, 1]);
  }
  if (!blocks.size) return null;
  const at = new Float32Array(blocks.size * 3);
  let k = 0;
  for (const [x, y, z, count] of blocks.values()) at.set([x / count, y / count + 1.5, z / count], 3 * k++);
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute('position', new THREE.BufferAttribute(at, 3));
  cloud.computeBoundingSphere();
  const points = new THREE.Points(cloud, GLOW);
  points.renderOrder = 6;
  points.onBeforeRender = (renderer, _scene, camera) => { GLOW.uniforms.uLit.value = THREE.MathUtils.smoothstep(-SUN.y, -0.1, 0.06); GLOW.uniforms.uPixel.value = renderer.getDrawingBufferSize(SIZE).y * 0.5 * (camera as THREE.PerspectiveCamera).projectionMatrix.elements[5]; };
  return points;
}
const SIZE = new THREE.Vector2();
const GLOW = new THREE.ShaderMaterial({
  uniforms: { uLit: { value: 0 }, uPixel: { value: 900 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float uLit, uPixel; varying float vGlow;
    void main() {
      vec4 seen = modelViewMatrix * vec4(position, 1.0);
      float size = 30.0 * uPixel / -seen.z;
      vGlow = uLit * (0.45 + 0.5 * fract(position.x * 7.13 + position.z * 3.7)) * smoothstep(300.0, 700.0, -seen.z);
      gl_PointSize = vGlow < 0.01 ? 0.0 : clamp(size, 7.0, 40.0);
      gl_Position = projectionMatrix * seen;
    }`,
  fragmentShader: `varying float vGlow;
    void main() {
      float r = 2.0 * length(gl_PointCoord - 0.5);
      if (r > 1.0 || vGlow < 0.01) discard;
      float light = exp(-r * r * 14.0) + 0.16 * (1.0 - r) * (1.0 - r);
      gl_FragColor = vec4(vec3(1.0, 0.56, 0.2) * light * vGlow, 1.0);
    }`,
});
