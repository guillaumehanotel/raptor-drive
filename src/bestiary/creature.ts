import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Breed } from '../breeds';
import { Poser, type Design, type LegSpec, type Mode, type Motion, type PartSpec } from '../chiendent/anatomy';
import type { Blueprint } from '../chiendent/blueprint';
import { look, type Look } from '../chiendent/paint';
import { MANNERS, type Character } from './characters';

const V = THREE.Vector3;
type Triple = [number, number, number];

/** What Bestiarium says of a creature (`src/fabrication/game.ts` there), in metres, seconds and kilograms. */
interface Sheet {
  version: number;
  id: string;
  bones: { name: string; parent: number; at: Triple }[];
  tall: number;
  wide: number;
  long: number;
  heart: Triple;
  mass: number;
  bounce: number;
  pieces: { name: string; bone: number; tip: Triple; radius: number; parent: number; share: number; role: 'core' | 'trunk' | 'arm' | 'leg'; side: number; hinge: boolean }[];
  legs: { bones: Triple; end: Triple; pole: Triple; beat: number }[];
  loose: { name: string; bone: number; at: Triple; axis: Triple; half: number; radius: number; hold: number }[];
  strides: { walk: number; run: number };
  turns: number;
  blow: number;
}

/** The movements of its file, by what the game calls them. */
const CLIPS: Record<Mode, string> = { idle: 'idle', walk: 'walk', chase: 'run', roar: 'roar', attack: 'bite' };

/** One movement: for each bone that takes part in it, its turns and its places at moments equally spaced. */
interface Track { bone: number; turns?: ArrayLike<number>; places?: ArrayLike<number> }
interface Movement { last: number; seconds: number; tracks: Track[] }

const A = new THREE.Quaternion(), P = new V(), TARGET = new V();

function movement(clip: THREE.AnimationClip, bones: ReadonlyMap<string, number>): Movement {
  const tracks = new Map<number, Track>();
  let last = 1;
  for (const { name, times, values } of clip.tracks) {
    const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(name), bone = bones.get(nodeName);
    if (bone === undefined) continue;
    const track = tracks.get(bone) ?? { bone };
    if (propertyName === 'quaternion') track.turns = values; else track.places = values;
    tracks.set(bone, track);
    last = times.length - 1;
  }
  return { last, seconds: clip.duration, tracks: [...tracks.values()] };
}

/** Puts the bones as they are at that share of a movement. */
function play(poser: Poser, { last, tracks }: Movement, phase: number): void {
  const at = Math.min(last, Math.max(0, phase * last)), i = Math.min(last - 1, Math.floor(at)), t = at - i;
  poser.rest();
  for (const { bone, turns, places } of tracks) {
    // The turns of two moments are close, and written on the same side: a straight line between them will do.
    if (turns) poser.q[bone].fromArray(turns, i * 4).slerp(A.fromArray(turns, i * 4 + 4), t);
    if (places) poser.p[bone].fromArray(places, i * 3).lerp(P.fromArray(places, i * 3 + 3), t);
  }
  poser.settle();
}

const RISES = new Float32Array(8), FEET = Array.from({ length: 8 }, () => new V()), BEARING = new THREE.Quaternion();

/** Seen from close, each foot stands where the ground is: the body comes down as far as the lowest one asks. */
function ground(poser: Poser, legs: LegSpec[], root: number, height: (x: number, z: number) => number): void {
  let lowest = 0;
  for (let k = 0; k < legs.length; k++) {
    const foot = FEET[k].copy(poser.wp[legs[k].foot]);
    RISES[k] = height(foot.x, foot.z);
    lowest = Math.min(lowest, RISES[k]);
  }
  let down = 0;
  for (let k = 0; k < legs.length; k++) {
    FEET[k].y += RISES[k];
    down = Math.max(down, poser.excess(legs[k], FEET[k], 0.995));
  }
  // Limbs that reach far ahead would ask for more than the slope does.
  down = Math.min(down, -lowest);
  if (down > 0) { poser.p[root].y -= down; poser.settle(); }
  for (let k = 0; k < legs.length; k++) {
    if (Math.abs(RISES[k]) < 0.004 && down <= 0) continue;
    const { foot, lower } = legs[k];
    BEARING.copy(poser.wq[foot]);
    poser.reach(legs[k], TARGET.copy(FEET[k]));
    // Its end keeps the bearing the movement gave it.
    poser.q[foot].copy(poser.wq[lower]).invert().multiply(BEARING);
  }
}

let white: Look | undefined;
/** Everything they wear is in their colours: the picture they share is a white dot. Worn down, their mouths show their inside. */
function matter(): Look {
  if (white) return white;
  const map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return (white = look('Bestiaire', map, THREE.DoubleSide));
}

function designOf(sheet: Sheet, movements: Record<Mode, Movement>): Design {
  const v = (at: Triple) => new V(...at);
  const parts = sheet.pieces.map((piece): PartSpec => ({
    name: piece.name, bone: piece.bone, tip: v(piece.tip), radius: piece.radius, parent: piece.parent, mass: sheet.mass * piece.share, role: piece.role, side: piece.side,
    ...(piece.parent < 0 ? null : piece.hinge
      ? { joint: { kind: 'hinge', most: 2.1 }, reflex: { bend: 0.7, wave: 0.5 } }
      : piece.role === 'trunk' ? { joint: { kind: 'ball', cone: 0.45, twist: 0.35 }, reflex: { wave: 0.3 } }
        : { joint: { kind: 'ball', cone: piece.role === 'arm' ? 1.3 : 0.9, twist: 0.6 }, reflex: { wave: 0.6 } }),
  }));
  return {
    plan: 'bestiary', bones: sheet.bones.map(({ name, parent, at }) => ({ name, parent, at: v(at) })), parts,
    legs: sheet.legs.map(({ bones: [upper, lower, foot], end, pole, beat }) => ({ upper, lower, foot, end: v(end), pole: v(pole), side: Math.sign(end[0]) || 1, beat })),
    tall: sheet.tall, wide: sheet.wide, long: sheet.long, heart: v(sheet.heart), mass: sheet.mass,
    at: Object.fromEntries(sheet.bones.map(({ name }, i) => [name, i])),
    loose: sheet.loose.map(({ name, bone, at, axis, half, radius, hold }) => ({ name, bone, at: v(at), axis: v(axis), half: Math.max(0.02, half), radius: Math.max(0.03, radius), mass: 1.2, hold })),
    stride: { walk: sheet.strides.walk, chase: sheet.strides.run },
    acts: { idle: movements.idle.seconds, roar: movements.roar.seconds, attack: movements.attack.seconds, blow: sheet.blow },
  };
}

/** A creature drawn elsewhere, as the game knows its own: the same meshes, bones and pieces, but its movements are read, not worked out. */
export function creature(model: GLTF, character: Character): Blueprint {
  const sheet = model.scene.userData.creature as Sheet | undefined;
  if (sheet?.version !== 1) throw new Error(`${character.id} : fiche illisible`);
  const bones = new Map(sheet.bones.map(({ name }, i) => [THREE.PropertyBinding.sanitizeNodeName(name), i]));
  const movements = Object.fromEntries(Object.entries(CLIPS).map(([mode, name]) => {
    const clip = THREE.AnimationClip.findByName(model.animations, name);
    if (!clip) throw new Error(`${character.id} : il manque ${name}`);
    return [mode, movement(clip, bones)];
  })) as Record<Mode, Movement>;
  const design = designOf(sheet, movements), poser = new Poser(design), root = design.bones.findIndex(({ parent }) => parent < 0);
  const mesh = (name: string): THREE.BufferGeometry => {
    const found = model.scene.getObjectByName(name);
    if (!(found instanceof THREE.SkinnedMesh)) throw new Error(`${character.id} : il manque ${name}`);
    const geometry = found.geometry as THREE.BufferGeometry;
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Uint8Array(geometry.attributes.position.count * 2), 2, true));
    return geometry;
  };
  const [near, mid, far] = [mesh('near'), mesh('mid'), mesh('far')];
  near.computeBoundingSphere();
  const sphere = new THREE.Sphere(near.boundingSphere!.center.clone(), near.boundingSphere!.radius * 1.4 + 0.15);
  for (const one of [near, mid, far]) one.boundingSphere = sphere.clone();
  return {
    design, near, mid, far, sphere, poser, look: matter(),
    // Several steps in one movement: a horde needs more moments of it.
    frames: sheet.turns > 2 ? 32 : 16,
    pace: { walk: design.stride.walk / movements.walk.seconds, chase: character.rush },
    inverses: design.bones.map(({ at }) => new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z)),
    pose: ({ mode, phase, ground: height }: Motion) => {
      play(poser, movements[mode], phase);
      if (height) ground(poser, design.legs, root, height);
    },
  };
}

const still = () => 1;
const clip = (name: string) => ({ name, rate: still });

/** What the rules of the game need to know about it. */
export function breedOf(blueprint: Blueprint, character: Character): Breed {
  const { design, pace } = blueprint, { band, rush, hits, sap } = character, manner = MANNERS[band], { heart, wide, long, tall } = design;
  return {
    ...manner,
    file: '', family: 'bestiary', blueprint, hits, sap, tall, wide, long,
    clips: { idle: clip('idle'), walk: clip('walk'), chase: clip('chase'), attack: clip('attack'), ...(manner.voices.roar ? { roar: clip('roar') } : null) },
    wander: [pace.walk * 0.85, pace.walk * 1.15],
    chase: [rush * 0.92, rush * 1.08],
    space: wide * 2 + 0.3,
    height: Math.max(tall, long * 2) * 0.75 + 0.5,
    torso: heart.y,
    girth: Math.max(0.94, wide + 0.4, long + 0.4),
    fierce: band !== 'common',
    blow: design.acts.blow,
    strike: long + 0.95,
  };
}
