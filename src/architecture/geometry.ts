import * as THREE from 'three';
import type { Drawn } from './clay/pack';
import { KIND } from './mesh';
import { grainOf } from './skins';

const GRAINED = [KIND.wood, KIND.straw];
/** What comes out of a file is in bytes already. */
const bytes = (list: ArrayLike<number>) => (list instanceof Uint8Array ? list : Uint8Array.from(list, (v) => Math.max(0, Math.min(255, Math.round(v * 255)))));
/** One channel of a builder, ready for the card. */
export function geometry(channel: Drawn): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(channel.position), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(channel.normal instanceof Int8Array ? channel.normal : Int8Array.from(channel.normal, (v) => Math.round(v * 127)), 3, true));
  g.setAttribute('tint', new THREE.BufferAttribute(bytes(channel.tint), 4, true));
  g.setAttribute('traits', new THREE.BufferAttribute(bytes(channel.traits), 4, true));
  g.setAttribute('cavity', new THREE.BufferAttribute(bytes(channel.cavity), 1, true));
  if (!channel.root.length) g.setAttribute('grain', new THREE.BufferAttribute(grainOf(channel.position, channel.traits instanceof Uint8Array ? Float32Array.from(channel.traits, (v) => v / 255) : channel.traits, channel.index, channel.marks, GRAINED), 4, true));
  if (channel.root.length) g.setAttribute('root', new THREE.BufferAttribute(Float32Array.from(channel.root), 4));
  g.setIndex(channel.count > 65535 ? new THREE.BufferAttribute(Uint32Array.from(channel.index), 1) : new THREE.BufferAttribute(Uint16Array.from(channel.index), 1));
  g.computeBoundingSphere();
  return g;
}
