import * as THREE from 'three';
import { adopt, type Part, weathered } from '../kit';
import { linkSky } from '../sky';
import { loadModel } from '../loading';
import { Rider } from '../rider';

/** Vehicles one may drive, met on the road: their file becomes a model of the kit, one mesh and two coarser ones. `cell`, m: lightens the first. */
const GUESTS: { name: string; file: string; rider?: 'sv650'; cell?: number }[] = [
  { name: 'biker', file: 'sv650.glb', rider: 'sv650' },
  { name: 'buggy', file: 'sandshark.glb', cell: 0.018 },
  { name: 'racer', file: 'impala.glb' },
];

/** Merges by picture; what has none keeps its colour in the vertices. */
function flatten(root: THREE.Object3D): Part[] {
  root.updateMatrixWorld(true);
  const groups = new Map<THREE.Texture | null, { position: number[]; normal: number[]; uv: number[]; color: number[]; index: number[] }>(), v = new THREE.Vector3(), c = new THREE.Color();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const source = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.MeshStandardMaterial, map = source.map ?? null;
    if (source.transparent && source.opacity < 0.15) return;
    let g = groups.get(map);
    if (!g) groups.set(map, g = { position: [], normal: [], uv: [], color: [], index: [] });
    const { position, normal, uv, color } = o.geometry.attributes, first = g.position.length / 3, turned = o.matrixWorld.determinant() < 0;
    c.copy(source.color ?? c.set(1, 1, 1));
    if (source.metalness > 0.6) c.multiplyScalar(0.65); // no reflections here
    for (let k = 0; k < position.count; k++) {
      v.fromBufferAttribute(position, k).applyMatrix4(o.matrixWorld); g.position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, k).transformDirection(o.matrixWorld); g.normal.push(v.x, v.y, v.z);
      g.uv.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0);
      const shade = color && source.vertexColors ? [color.getX(k), color.getY(k), color.getZ(k)] : [1, 1, 1];
      g.color.push(c.r * shade[0], c.g * shade[1], c.b * shade[2], 0.12);
    }
    const index = o.geometry.index, count = index?.count ?? position.count;
    for (let k = 0; k < count; k += 3) { const [a, b, d] = [k, k + 1, k + 2].map((n) => first + (index ? index.getX(n) : n)); g.index.push(a, turned ? d : b, turned ? b : d); }
  });
  return Array.from(groups, ([map, g]) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(g.position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(g.normal, 3));
    if (map) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    else geometry.setAttribute('color', new THREE.Float32BufferAttribute(g.color, 4));
    geometry.setIndex(g.index);
    if (!map) return { geometry, material: weathered };
    const material = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, color: 0xffffff });
    material.onBeforeCompile = linkSky;
    return { geometry, material };
  });
}

/** Close vertices become one: enough from afar. */
export function coarse(from: THREE.BufferGeometry, cell: number): THREE.BufferGeometry {
  const at = from.attributes.position, index = from.index!, kept = new Map<string, number>(), order: number[] = [], out: number[] = [], p = new THREE.Vector3();
  const keep = (v: number) => {
    p.fromBufferAttribute(at, v);
    const key = `${Math.round(p.x / cell)},${Math.round(p.y / cell)},${Math.round(p.z / cell)}`;
    let n = kept.get(key);
    if (n === undefined) { kept.set(key, n = order.length); order.push(v); }
    return n;
  };
  for (let k = 0; k < index.count; k += 3) {
    const [a, b, c] = [keep(index.getX(k)), keep(index.getX(k + 1)), keep(index.getX(k + 2))];
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(from.attributes)) {
    const array = new Float32Array(order.length * attribute.itemSize);
    order.forEach((v, k) => { for (let n = 0; n < attribute.itemSize; n++) array[k * attribute.itemSize + n] = attribute.getComponent(v, n); });
    geometry.setAttribute(name, new THREE.BufferAttribute(array, attribute.itemSize));
  }
  return geometry.setIndex(out);
}

/** After the menu has appeared: nothing waits for them, and until then nobody meets them. */
export async function loadGuests(): Promise<void> {
  for (const { name, file, rider, cell } of GUESTS) {
    try {
      const { scene } = await loadModel(file), root = new THREE.Group();
      root.add(scene.clone());
      if (rider) {
        const { pete } = Rider;
        Rider.pete = null; // these ones wear a helmet
        const man = new Rider(rider);
        Rider.pete = pete;
        man.steer(null, 0);
        root.add(man);
      }
      const whole = flatten(root), near = cell ? whole.map((part) => ({ ...part, geometry: coarse(part.geometry, cell) })) : whole, box = new THREE.Box3();
      for (const { geometry } of near) { geometry.computeBoundingBox(); box.union(geometry.boundingBox!); }
      const long = box.max.z - box.min.z, less = (cell: number) => near.map(({ geometry, material }) => ({ geometry: coarse(geometry, cell), material }));
      adopt(name, { near, mid: less(long / 70), far: less(long / 22) }, { box: [...box.min.toArray(), ...box.max.toArray()] });
      await new Promise((done) => setTimeout(done, 30));
    } catch (error) { console.warn(name, error); }
  }
}
