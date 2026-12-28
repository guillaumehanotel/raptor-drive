import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, valueNoise3 } from '../../noise';
import { linkSky } from '../../sky';

/** Everything built here wears it: the colours are those of the points. */
export const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
paint.onBeforeCompile = linkSky;

const place = new THREE.Matrix4(), turned = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), tint = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);

/** Simple solids put together in one geometry: a single draw for a whole place. */
export class Pile {
  private readonly parts: THREE.BufferGeometry[] = [];
  /** Where the next ones go: a corner of the world, and the way it faces. */
  readonly origin = new THREE.Matrix4();

  stand(x: number, y: number, z: number, heading = 0): this { this.origin.compose(at.set(x, y, z), turned.setFromAxisAngle(UP, heading), one); return this; }

  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): this {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone(), n = flat.attributes.position.count, colors = new Float32Array(n * 3);
    tint.set(color);
    // A little unevenness from one piece to the next, darker at the foot: nothing here is new.
    const worn = 0.92 + 0.16 * Math.abs(Math.sin(this.parts.length * 12.9898));
    for (let i = 0; i < n; i++) { colors[i * 3] = tint.r * worn; colors[i * 3 + 1] = tint.g * worn; colors[i * 3 + 2] = tint.b * worn; }
    if (!flat.attributes.color) flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    flat.deleteAttribute('uv');
    flat.applyMatrix4(place.compose(at.set(x, y, z), turned.setFromEuler(new THREE.Euler(rx, ry, rz)), one)).applyMatrix4(this.origin);
    this.parts.push(flat);
    return this;
  }
  /** Standing on `y`. */
  box(w: number, h: number, d: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0): this { return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, x, y, z, rx, ry, rz); }
  tube(bottom: number, top: number, h: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, sides = 12, rx = 0, rz = 0): this { return this.add(new THREE.CylinderGeometry(top, bottom, h, sides).translate(0, h / 2, 0), color, x, y, z, rx, 0, rz); }
  /** A straight bar from one point to another. */
  bar(a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, thick: number, color: THREE.ColorRepresentation): this {
    const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), bar = new THREE.BoxGeometry(thick, way.length(), thick).translate(0, way.length() / 2, 0);
    bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, way.normalize()));
    return this.add(bar, color, ...a);
  }
  get empty(): boolean { return !this.parts.length; }
  geometry(): THREE.BufferGeometry { const all = mergeGeometries(this.parts); all.computeBoundingSphere(); this.parts.length = 0; return all; }
  mesh(shadows = true): THREE.Mesh { const mesh = new THREE.Mesh(this.geometry(), paint); mesh.castShadow = mesh.receiveShadow = shadows; return mesh; }
}

const RED = new THREE.Color(0x9c4f2e), PALE = new THREE.Color(0xc98a58), DARK = new THREE.Color(0x6d3524);
/** A block of layered stone, about 1 m across. `tall`: times its width. */
export function rock(seed: number, tall: number, detail = 2): THREE.BufferGeometry {
  const shape = new THREE.IcosahedronGeometry(1, detail), p = shape.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const bump = 0.62 + 0.6 * valueNoise3(v.x * 1.3 + seed, v.y * 1.3, v.z * 1.3, seed) + 0.16 * valueNoise3(v.x * 4 + seed, v.y * 5, v.z * 4, seed + 7), shelf = 1 + 0.1 * Math.sin(v.y * 9 + seed);
    p.setXYZ(i, v.x * bump * shelf, v.y * bump * tall, v.z * bump * shelf);
  }
  return stone(shape);
}
/** Beds of red and pale stone across a shape, faces left flat. */
export function stone(shape: THREE.BufferGeometry, bed = 2.2): THREE.BufferGeometry {
  const flat = shape.index ? shape.toNonIndexed() : shape, p = flat.attributes.position, colors = new Float32Array(p.count * 3);
  flat.computeVertexNormals();
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, layer = 0.5 + 0.5 * fbm(y * bed + 0.3, 3.7, 2, 5) * 2.2;
    tint.copy(RED).lerp(PALE, THREE.MathUtils.clamp(layer, 0, 1)).lerp(DARK, layer < 0.22 ? 0.6 : 0);
    for (let k = 0; k < 3; k++) tint.toArray(colors, (i + k) * 3);
  }
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  flat.deleteAttribute('uv');
  return flat;
}
