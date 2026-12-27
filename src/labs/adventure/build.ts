import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

/** What a thing is made of: a colour, and a way of growing old drawn by the shader. */
export type Matter = 'plain' | 'plaster' | 'tin' | 'wood' | 'metal' | 'stripes' | 'cloth';
const RANK: Record<Matter, number> = { plain: 0, plaster: 1, tin: 2, wood: 3, metal: 4, stripes: 5, cloth: 6 };
export interface Paint { matter: Matter; color: THREE.ColorRepresentation }
export const PAINT = {
  ochre: { matter: 'plaster', color: '#cf9a5c' }, rose: { matter: 'plaster', color: '#cf7a5a' }, cream: { matter: 'plaster', color: '#e8d2a4' },
  tin: { matter: 'tin', color: '#3f9d97' }, rust: { matter: 'tin', color: '#9a5230' },
  timber: { matter: 'wood', color: '#8c6a47' }, green: { matter: 'wood', color: '#5f8f6b' }, yellow: { matter: 'wood', color: '#e0a83a' }, red: { matter: 'wood', color: '#b8472f' }, cobalt: { matter: 'wood', color: '#3b6ea8' },
  pipe: { matter: 'metal', color: '#2f6fae' }, iron: { matter: 'metal', color: '#4a4543' }, brass: { matter: 'metal', color: '#c79a3c' }, ring: { matter: 'metal', color: '#f2b01e' },
  warning: { matter: 'stripes', color: '#e8a21c' }, straw: { matter: 'cloth', color: '#d9b56b' }, canvas: { matter: 'cloth', color: '#c8623c' }, stone: { matter: 'plaster', color: '#a99a86' },
} satisfies Record<string, Paint>;

export interface Set3 { x?: number; y?: number; z?: number; yaw?: number; pitch?: number; roll?: number }
export interface Solid extends Set3 {
  /** Nothing stops against it. */
  ghost?: boolean;
  friction?: number;
}

const AT = new THREE.Vector3(), TURN = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), EULER = new THREE.Euler();
const matrixOf = ({ x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0 }: Set3) => new THREE.Matrix4().compose(AT.set(x, y, z), TURN.setFromEuler(EULER.set(pitch, yaw, roll, 'YXZ')), ONE);

/** Everything of one place, or of one thing that moves, in a single mesh. */
export class Build {
  private readonly parts: THREE.BufferGeometry[] = [];
  readonly colliders: RAPIER.ColliderDesc[] = [];

  /** A box standing on `y`. Its patterns are in metres, whatever its size. */
  box(paint: Paint, w: number, h: number, d: number, set: Solid = {}): this {
    const geometry = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(0, h / 2, 0), p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getY(i)) > 0.5) { const long = w >= d; uv.setXY(i, long ? p.getZ(i) : p.getX(i), long ? p.getX(i) : p.getZ(i)); } // planks run along the length
      else if (h < 0.35) uv.setXY(i, p.getY(i), p.getX(i) + p.getZ(i)); // a beam
      else uv.setXY(i, p.getX(i) + p.getZ(i), p.getY(i));
    }
    return this.put(geometry, paint, set, RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2), h / 2);
  }

  /** A post, a tank, a pipe laid down with `pitch` or `roll`. It stands on `y`. */
  pole(paint: Paint, radius: number, h: number, set: Solid = {}, top = radius, sides = 10): this {
    const geometry = new THREE.CylinderGeometry(top, radius, h, sides).toNonIndexed().translate(0, h / 2, 0), uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * radius, uv.getY(i) * h);
    return this.put(geometry, paint, set, RAPIER.ColliderDesc.cylinder(h / 2, Math.max(radius, top)), h / 2);
  }

  /** Any shape, without a body. */
  shape(paint: Paint, geometry: THREE.BufferGeometry, set: Set3 = {}): this { return this.put(geometry.index ? geometry.toNonIndexed() : geometry, paint, { ...set, ghost: true }); }

  ring(paint: Paint, radius: number, thick: number, set: Set3 = {}): this { return this.shape(paint, new THREE.TorusGeometry(radius, thick, 8, 26), set); }

  private put(geometry: THREE.BufferGeometry, paint: Paint, set: Solid, collider?: RAPIER.ColliderDesc, lift = 0): this {
    const matrix = matrixOf(set), count = geometry.attributes.position.count, color = new THREE.Color(paint.color), colors = new Float32Array(count * 3), matter = new Float32Array(count);
    geometry.applyMatrix4(matrix);
    for (let i = 0; i < count; i++) { color.toArray(colors, i * 3); matter[i] = RANK[paint.matter]; }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('matter', new THREE.BufferAttribute(matter, 1));
    this.parts.push(geometry);
    if (collider && !set.ghost) {
      matrix.multiply(new THREE.Matrix4().makeTranslation(0, lift, 0));
      const at = new THREE.Vector3().setFromMatrixPosition(matrix), turn = new THREE.Quaternion().setFromRotationMatrix(matrix);
      this.colliders.push(collider.setTranslation(at.x, at.y, at.z).setRotation(turn).setFriction(set.friction ?? 0.8));
    }
    return this;
  }

  mesh(): THREE.Mesh {
    const names = ['position', 'normal', 'uv', 'color', 'matter'], total = this.parts.reduce((n, part) => n + part.attributes.position.count, 0), whole = new THREE.BufferGeometry();
    for (const name of names) {
      const size = this.parts[0].attributes[name].itemSize, array = new Float32Array(total * size);
      let at = 0;
      for (const part of this.parts) { array.set(part.attributes[name].array, at); at += part.attributes[name].array.length; }
      whole.setAttribute(name, new THREE.BufferAttribute(array, size));
    }
    for (const part of this.parts) part.dispose();
    const mesh = new THREE.Mesh(whole, weathered());
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  /** Where it is, for good. `into`: takes the handles of its colliders. */
  settle(scene: THREE.Scene, world: RAPIER.World, into?: Set<number>): THREE.Mesh {
    const mesh = this.mesh();
    scene.add(mesh);
    for (const one of this.colliders) { const { handle } = world.createCollider(one); into?.add(handle); }
    return mesh;
  }
}

let material: THREE.MeshStandardMaterial | null = null;
/** One material for all that is built here: plaster that peels, tin that rusts, wood whose paint wears off. */
export function weathered(): THREE.MeshStandardMaterial {
  if (material) return material;
  material = new THREE.MeshStandardMaterial({ name: 'Terrain d’essai', vertexColors: true, roughness: 0.9 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute float matter;\nvarying float vMatter;\nvarying vec2 vFace;\nvarying vec3 vPlace;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMatter = matter;\nvFace = uv;\nvPlace = position;');
    shader.fragmentShader = `varying float vMatter;\nvarying vec2 vFace;\nvarying vec3 vPlace;
      float wHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + 1.0), f.x), f.y); }
      ${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 spot = vFace + 3.7 * vPlace.xz * 0.13;
        float broadW = wNoise(spot * 0.7), fineW = wNoise(spot * 7.0), ridge = 0.0;
        float near = 1.0 - smoothstep(18.0, 60.0, length(vViewPosition));
        diffuseColor.rgb *= 0.86 + 0.2 * broadW + 0.08 * fineW;
        if (vMatter > 0.5 && vMatter < 1.5) {
          // Plaster: gone in places over the mud bricks, darker at the foot.
          float gone = smoothstep(0.75, 0.79, broadW * 0.75 + 0.3 * fineW);
          vec2 brick = vec2(vFace.x / 0.42 + 0.5 * mod(floor(vFace.y / 0.16), 2.0), vFace.y / 0.16);
          float joint = smoothstep(0.0, 0.1, min(fract(brick.x), 1.0 - fract(brick.x)) * 2.6) * smoothstep(0.0, 0.16, min(fract(brick.y), 1.0 - fract(brick.y)));
          vec3 mud = vec3(0.32, 0.15, 0.075) * (0.75 + 0.5 * wHash(floor(brick))) * mix(0.62, 1.0, joint);
          diffuseColor.rgb = mix(diffuseColor.rgb, mud, gone);
          diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.0, 0.8, vFace.y + 0.25 * fineW));
        } else if (vMatter > 1.5 && vMatter < 2.5) {
          // Corrugated tin: rust runs down from the nails.
          ridge = cos(vFace.x * 41.0) * near;
          float run = wNoise(vec2(vFace.x * 5.0, vFace.y * 0.8)), rust = smoothstep(0.5, 0.78, 0.62 * run + 0.45 * broadW);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.1, 0.035) * (0.7 + 0.6 * fineW), rust);
          diffuseColor.rgb *= 0.9 + 0.14 * ridge;
        } else if (vMatter > 2.5 && vMatter < 3.5) {
          float plank = vFace.x / 0.19, own = wHash(vec2(floor(plank), 3.0)), gap = min(fract(plank), 1.0 - fract(plank));
          float worn = smoothstep(0.5, 0.72, 0.6 * wNoise(vec2(vFace.x * 16.0, vFace.y * 1.6 + 9.0 * own)) + 0.45 * broadW);
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.82 + 0.3 * own), vec3(0.33, 0.24, 0.16) * (0.8 + 0.4 * fineW), 0.8 * worn);
          diffuseColor.rgb *= mix(1.0, smoothstep(0.0, 0.07, gap) * 0.65 + 0.35, 0.3 + 0.7 * near);
        } else if (vMatter > 3.5 && vMatter < 4.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.1, 0.045), 0.75 * smoothstep(0.6, 0.8, 0.55 * fineW + 0.5 * broadW));
        else if (vMatter > 4.5 && vMatter < 5.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.045, 0.04), step(0.5, fract((vFace.x + vFace.y) * 1.6)));
        else if (vMatter > 5.5) diffuseColor.rgb *= 0.86 + 0.14 * sin(vFace.x * 90.0) * sin(vFace.y * 90.0) * near;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vMatter > 1.5 && vMatter < 2.5) roughnessFactor = 0.62;\nif (vMatter > 3.5 && vMatter < 4.5) roughnessFactor = 0.5;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vMatter > 1.5 && vMatter < 2.5) {
          // Which way the ribs go on this face, seen from the camera.
          vec3 vx = dFdx(-vViewPosition), vy = dFdy(-vViewPosition);
          float ux = dFdx(vFace.x), uy = dFdy(vFace.x);
          vec3 ribs = vx * ux + vy * uy;
          normal = normalize(normal + 0.42 * sin(vFace.x * 41.0) * near * ribs / max(1e-5, length(ribs)));
        }`);
  };
  return material;
}
