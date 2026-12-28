import * as THREE from 'three';
import type { Drawn } from './clay/pack';
import { KIND } from './mesh';
import { grainOf } from './skins';

const GRAINED = [KIND.wood, KIND.straw];
/** What comes out of a file is in bytes already. */
const bytes = (list: ArrayLike<number>) => (list instanceof Uint8Array ? list : filled(new Uint8Array(list.length), list, 255));
/** (`from` with a function takes ten times as long, and a place is half a million numbers.) */
function filled<T extends Uint8Array | Int8Array>(to: T, list: ArrayLike<number>, scale: number): T { const low = scale === 255 ? 0 : -128, high = scale === 255 ? 255 : 127; for (let k = 0; k < list.length; k++) { const v = Math.round(list[k] * scale); to[k] = v < low ? low : v > high ? high : v; } return to; }
/** One channel of a builder, ready for the card. */
export function geometry(channel: Drawn): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), { made } = channel;
  if (made) {
    for (const [name, { list, size, whole }] of Object.entries(made.arrays)) g.setAttribute(name, new THREE.BufferAttribute(list, size, whole));
    g.setIndex(new THREE.BufferAttribute(made.index, 1));
    const [x, y, z, r] = made.sphere;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
    return g;
  }
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(channel.position), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(channel.normal instanceof Int8Array ? channel.normal : filled(new Int8Array(channel.normal.length), channel.normal, 127), 3, true));
  g.setAttribute('tint', new THREE.BufferAttribute(bytes(channel.tint), 4, true));
  g.setAttribute('traits', new THREE.BufferAttribute(bytes(channel.traits), 4, true));
  g.setAttribute('cavity', new THREE.BufferAttribute(bytes(channel.cavity), 1, true));
  if (!channel.root.length) g.setAttribute('grain', new THREE.BufferAttribute(grainOf(channel.position, channel.traits instanceof Uint8Array ? Float32Array.from(channel.traits, (v) => v / 255) : channel.traits, channel.index, channel.marks, GRAINED), 4, true));
  if (channel.root.length) g.setAttribute('root', new THREE.BufferAttribute(Float32Array.from(channel.root), 4));
  g.setIndex(channel.count > 65535 ? new THREE.BufferAttribute(Uint32Array.from(channel.index), 1) : new THREE.BufferAttribute(Uint16Array.from(channel.index), 1));
  g.computeBoundingSphere();
  return g;
}
