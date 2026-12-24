import * as THREE from 'three';
import type { Lighter } from './lighten.worker';
import type { Part, Raw } from './lighter';

/** m, how far a surface may move at each level of detail: never more than half a point of the screen. */
const LEVELS = [0.002, 0.005];
const LEAST = 300; // triangles: a smaller part has nothing to give
const PATIENCE = 60; // s, for the next part

type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** The triangles of a part, lighter and lighter, then those which cast its shadow. */
interface Lists { shown: THREE.BufferAttribute[]; cast: THREE.BufferAttribute; now: THREE.BufferAttribute }

const lists = new WeakMap<THREE.BufferGeometry, Lists>();
const cast: THREE.Object3D['onBeforeShadow'] = (_renderer, _object, _camera, _light, geometry) => { geometry.index = lists.get(geometry)!.cast; };
const show: THREE.Object3D['onAfterShadow'] = (_renderer, _object, _camera, _light, geometry) => { geometry.index = lists.get(geometry)!.now; };

function raw(attribute: Attribute | undefined): Raw | null {
  if (!attribute) return null;
  const { array, normalized } = attribute, signed = /^Int/.test(array.constructor.name);
  const unit = normalized ? 1 / (2 ** (array.BYTES_PER_ELEMENT * 8 - (signed ? 1 : 0)) - 1) : 1;
  return attribute instanceof THREE.InterleavedBufferAttribute
    ? { array, stride: attribute.data.stride, offset: attribute.offset, unit }
    : { array, stride: attribute.itemSize, offset: 0, unit };
}

/**
 * A vehicle has far more triangles than the screen has points for it. Seen from outside, it is drawn with those that show,
 * and its shadow with fewer still. The points stay the same: only the list of triangles changes.
 */
export class Detail {
  /** Another thread does the work, part after part. Until then the vehicle looks the same, and costs more. */
  readonly ready: Promise<void>;
  private readonly meshes = new Map<THREE.BufferGeometry, THREE.Mesh[]>();

  /** @param body with all its parts */
  constructor(body: THREE.Object3D) {
    body.updateMatrixWorld(true);
    body.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !(o.geometry.index?.count >= LEAST * 3)) return;
      // A window lies less than a millimeter away from its black border: moved, they would go through each other.
      if (![o.material].flat().some(({ transparent }: THREE.Material) => transparent)) this.meshes.set(o.geometry, [...this.meshes.get(o.geometry) ?? [], o]);
    });
    for (const geometry of this.meshes.keys()) if (lists.has(geometry)) this.hang(geometry); // some parts are on several vehicles
    this.ready = this.prepare([...this.meshes.keys()].filter((geometry) => !lists.has(geometry))).catch((error) => console.warn('Allègement', error));
  }

  private prepare(geometries: THREE.BufferGeometry[]): Promise<void> {
    const parts = geometries.map((geometry): Part => {
      const { index, attributes } = geometry, users = this.meshes.get(geometry)!;
      return {
        index: new Uint32Array(index!.array), count: attributes.position.count, points: raw(attributes.position)!, normals: raw(attributes.normal),
        places: Object.values(users[0].material).some((value) => value instanceof THREE.Texture) ? raw(attributes.uv) : null,
        size: Math.max(...users.map(({ matrixWorld }) => matrixWorld.getMaxScaleOnAxis())),
      };
    });
    if (!parts.length) return Promise.resolve();
    const worker = new Worker(new URL('./lighten.worker.ts', import.meta.url), { type: 'module' });
    return new Promise<void>((resolve, reject) => {
      let left = parts.length, late = setTimeout(reject, PATIENCE * 1000, 'sans réponse');
      worker.onmessage = ({ data: { part, lighter } }: MessageEvent<{ part: number; lighter: Lighter }>) => {
        const geometry = geometries[part], whole = geometry.index!;
        const all = lighter.map((triangles) => new THREE.BufferAttribute(whole.array instanceof Uint32Array ? triangles : new Uint16Array(triangles), 1));
        lists.set(geometry, { shown: [whole, ...all.slice(0, -1)], cast: all.at(-1)!, now: whole });
        this.hang(geometry);
        clearTimeout(late);
        if (--left) late = setTimeout(reject, PATIENCE * 1000, 'sans réponse');
        else resolve();
      };
      worker.onerror = ({ message }) => reject(message);
      worker.postMessage({ parts, levels: LEVELS });
    }).finally(() => worker.terminate());
  }

  private hang(geometry: THREE.BufferGeometry): void {
    for (const mesh of this.meshes.get(geometry)!) Object.assign(mesh, { onBeforeShadow: cast, onAfterShadow: show });
  }

  /** @param point what a point of the screen covers on the vehicle, m */
  update(point: number): void {
    const level = LEVELS.filter((error) => error <= point / 2).length;
    for (const geometry of this.meshes.keys()) {
      const list = lists.get(geometry);
      if (list) geometry.index = list.now = list.shown[level];
    }
  }
}
