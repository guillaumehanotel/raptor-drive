import * as THREE from 'three';
import type { BoneSpec, Design, LegSpec, LooseSpec, Motion, PartSpec, Poser, Species, Thing } from '../anatomy';
import {
  BAND, boot, BOOT_COLORS, bucket, BUCKET, BUCKET_COLORS, can, CAN_COLORS, carton, cone, CONE, fits, hardhat, HARDHAT, HAT_COLORS, lens, limit, pot, POT, rod, ROPE,
  seat, sheet, sign, SIGN_KINDS, spot, thin, tire, TIRE, VEST_COLORS, wears, wrap, type Detail, type Habit, type Hem,
} from '../gear';
import type { Genome, Schema } from '../genome';
import type { Sculpt } from '../sculpt';
import { AHEAD, bind, Bulb, DUSTS, lerp, limb, mix, quality, rgb, shade, share, SOILS, stream, TAU, tendril, UP, v3, wilt, type Rgb, type Skin } from './common';

/**
 * The Wilted: what the Chiendent grows when it copies someone who walked by. A swollen, sagging bulb on two short legs, root
 * arms that hang to the ground, a tuft of dead leaves. It replaces the common zombie.
 */
const SCHEMA: Schema = {
  anatomy: {
    fingers: { min: 2, max: 4, whole: true, about: 'Radicelles au bout de chaque bras' },
    toes: { min: 2, max: 3, whole: true, about: 'Radicelles de chaque pied' },
    leaves: { min: 3, max: 8, whole: true, about: 'Feuilles de la touffe' },
    cape: { min: 0, max: 9, whole: true, about: 'Feuilles mortes sur les épaules, comme un poncho' },
    sprout: { min: 0, max: 3, whole: true, about: 'Sommet : touffe sèche, hampe à graines, chicots, fleur fanée' },
    knots: { min: 0, max: 5, whole: true, about: 'Nœuds et germes sur le corps' },
    hairs: { min: 0, max: 6, whole: true, about: 'Radicelles qui pendent' },
  },
  morphology: {
    height: { min: 0.95, max: 1.6, about: 'Hauteur du corps (m)' },
    girth: { min: 0.27, max: 0.46, about: 'Rayon du corps au plus large (m)' },
    belly: { min: 0.26, max: 0.74, about: 'Hauteur du ventre : bas comme un oignon, haut comme un navet' },
    low: { min: 1.5, max: 2.6, about: 'Arrondi du bas' },
    high: { min: 1.05, max: 2.4, about: 'Arrondi du haut : pointu ou bombé' },
    flat: { min: 0.78, max: 1, about: 'Aplatissement d’avant en arrière' },
    hunch: { min: 0.05, max: 0.6, about: 'Dos voûté (rad)' },
    lean: { min: -0.12, max: 0.12, about: 'Penche d’un côté' },
    legs: { min: 0.15, max: 0.27, about: 'Part de la hauteur prise par les jambes' },
    arms: { min: 0.75, max: 1.3, about: 'Longueur des bras, rapportée au corps' },
    thick: { min: 0.75, max: 1.4, about: 'Épaisseur des membres' },
    club: { min: 0, max: 1, about: 'Avant-bras en massue' },
    lumps: { min: 0, max: 0.1, about: 'Bosses' },
    ribs: { min: 0, max: 1, about: 'Côtes marquées' },
    skew: { min: -0.35, max: 0.35, about: 'Un bras plus long que l’autre' },
    foot: { min: 0.8, max: 1.4, about: 'Taille des pieds' },
    waist: { min: 0, max: 0.42, about: 'Étranglement du corps : une gourde à deux lobes' },
    tuft: { min: 0.7, max: 1.4, about: 'Taille de ce qui pousse sur la tête' },
  },
  gait: {
    stride: { min: 0.6, max: 1, about: 'Longueur des pas' },
    lift: { min: 0.25, max: 0.7, about: 'Hauteur du pied levé' },
    sway: { min: 0.02, max: 0.09, about: 'Balancement d’un pied sur l’autre (m)' },
    bounce: { min: 0.01, max: 0.05, about: 'Rebond à chaque pas (m)' },
    swing: { min: 0.2, max: 0.9, about: 'Balancement des bras (rad)' },
    limp: { min: 0, max: 0.4, about: 'Boiterie' },
    twitch: { min: 0, max: 1, about: 'Tics de la tête' },
  },
  physics: {
    density: { min: 0.7, max: 1.3, about: 'Poids pour un même volume' },
    limber: { min: 0.6, max: 1.4, about: 'Souplesse des articulations' },
    spring: { min: 0.02, max: 0.2, about: 'Rebond contre le sol' },
    tone: { min: 0.5, max: 1.2, about: 'Force des réflexes après un choc' },
  },
  appearance: {
    palette: { min: 0, max: 5, whole: true, about: 'Navet, oignon, vitelotte, radis noir, rutabaga, chou-rave' },
    dry: { min: 0, max: 1, about: 'Desséchement' },
    mood: { min: -1, max: 1, about: 'Sourcils : abattus ou furieux' },
    brow: { min: 0.7, max: 1.5, about: 'Taille des sourcils' },
    eyes: { min: 0.75, max: 1.3, about: 'Taille des yeux' },
    gaze: { min: -1, max: 1, about: 'Strabisme' },
    wonky: { min: 0, max: 0.5, about: 'Un œil plus gros que l’autre' },
    mouth: { min: 0, max: 2, whole: true, about: 'Bouche : aucune, fente, béante' },
    dust: { min: 0, max: 5, whole: true, about: 'Poussière du désert où il a poussé' },
  },
  behavior: {
    pace: { min: 0.45, max: 0.9, about: 'Vitesse d’errance (m/s)' },
    rush: { min: 1.2, max: 2.6, about: 'Vitesse de poursuite (m/s)' },
    sight: { min: 28, max: 42, about: 'Distance à laquelle il remarque (m)' },
    pack: { min: 0, max: 1, about: 'Goût du groupe' },
  },
  gear: {
    head: { min: 0, max: 5, whole: true, optional: true, about: 'Sur la tête : rien, casque de chantier, seau, pot de fleurs, pneu, cône de chantier' },
    face: { min: 0, max: 2, whole: true, optional: true, about: 'Sur les yeux : rien, lunettes rondes, lunettes de soudeur' },
    body: { min: 0, max: 3, whole: true, optional: true, about: 'Sur le corps : rien, gilet de chantier, sac de farine, carton' },
    carry: { min: 0, max: 3, whole: true, optional: true, about: 'Ce qu’il porte : rien, panneau, bidon, plaque de tôle' },
    feet: { min: 0, max: 2, whole: true, optional: true, about: 'Aux pieds : rien, une botte, deux bottes' },
  },
};
/** What a newborn tends to have picked up. A tyre and a cone are finds, not habits. */
const HABITS: Record<string, Habit> = { head: { odds: 0.22, rare: { 4: 0.45, 5: 0.6 } }, face: { odds: 0.07 }, body: { odds: 0.13 }, carry: { odds: 0.13 }, feet: { odds: 0.08 } };
/** When it has too much on, what it keeps: its hat first, its boots last. */
/** The same things by their names, in the order of the genes above. */
const THINGS: Record<string, Thing[]> = { head: ['hardhat', 'bucket', 'pot', 'tire', 'cone'], face: ['glasses', 'goggles'], body: ['vest', 'sack', 'carton'], carry: ['sign', 'can', 'sheet'], feet: ['boot', 'boot'] };
const SLOTS = ['head', 'body', 'carry', 'face', 'feet'];

interface Palette { low: Rgb; mid: Rgb; top: Rgb; root: Rgb; tip: Rgb; leaf: Rgb; dead: Rgb; brow: Rgb; tile: 'skin' | 'husk' }
const palette = (low: number, mid: number, top: number, root: number, tip: number, leaf: number, dead: number, brow: number, tile: 'skin' | 'husk' = 'skin'): Palette =>
  ({ low: rgb(low), mid: rgb(mid), top: rgb(top), root: rgb(root), tip: rgb(tip), leaf: rgb(leaf), dead: rgb(dead), brow: rgb(brow), tile });
const PALETTES: Palette[] = [
  palette(0xe2d6b4, 0xd9c7a2, 0x8a4f7a, 0x6a4a36, 0xc2a57a, 0x7f9a4a, 0xa8793c, 0x4a2f3e), // turnip
  palette(0xdcb777, 0xc08a44, 0x9a6a34, 0x70502f, 0xcaa56a, 0x8d9a52, 0xb48a46, 0x5a3a22, 'husk'), // onion
  // Neither beige nor grey: on sand of any desert those two were lost. A violet potato and a green kohlrabi are not.
  palette(0x4f3a68, 0x654a82, 0x826a9c, 0x3a2c44, 0xa894b0, 0x86a83e, 0x9a7340, 0x2a1e36), // vitelotte
  palette(0x3f342f, 0x54443c, 0x6a5648, 0x33271f, 0x9a8468, 0x6f8446, 0x8a6a3a, 0x241a15), // black radish
  palette(0xd6b25c, 0xc99a4a, 0x7a5a6e, 0x6b4c30, 0xbfa070, 0x86994a, 0xa67a3a, 0x4d3340), // swede
  palette(0xb4cc78, 0x98b85a, 0x74a046, 0x5a6a38, 0xc4d49a, 0x6f9a3a, 0x9c7c44, 0x3c4a26), // kohlrabi
];
const STRAW = rgb(0xbfa56a), DARK = rgb(0x1c1512), PUPIL = rgb(0xe9e2b0), PINK = rgb(0xdf8f7c), YOLK = rgb(0xe0b64e);

function tend(g: Genome): void {
  const m = g.morphology, heavy = share(m.girth, 0.27, 0.46), tall = share(m.height, 0.95, 1.6);
  // A wider body stands on thicker legs and runs less; a tall thin one stoops.
  m.thick = lerp(m.thick, 0.8 + 0.6 * heavy, 0.45);
  m.hunch = lerp(m.hunch, 0.1 + 0.45 * tall * (1 - 0.5 * heavy), 0.3);
  g.behavior.rush = lerp(g.behavior.rush, 2.5 - 1.2 * heavy, 0.4);
  g.gait.bounce = lerp(g.gait.bounce, 0.015 + 0.03 * heavy, 0.4);
  g.gait.stride = lerp(g.gait.stride, 0.65 + 0.3 * share(m.legs, 0.15, 0.27), 0.4);
  thin(g, HABITS, SCHEMA.gear);
}

function correlate(g: Genome): void {
  const m = g.morphology;
  // A body never much wider than it is tall, and a pinch only where there is room for two lobes.
  m.girth = Math.min(m.girth, m.height * 0.36);
  if (m.waist < 0.12) m.waist = 0;
  if (!g.gear) return;
  // A box leaves no room for a can on the back.
  if (g.gear.body === 3 && g.gear.carry === 2) g.gear.carry = 0;
  limit(g, SLOTS);
}

/** The body, the same for the bones and for the skin. */
function trunk(g: Genome) {
  const m = g.morphology, hip = m.legs * m.height, length = m.height - hip + 0.05, tilt = m.hunch * 0.8;
  const bottom = v3(0, hip - 0.05, 0), top = v3(m.lean * length, hip - 0.05 + length * Math.cos(tilt), length * Math.sin(tilt));
  // Pinched, it is a gourd: a belly, and a head above it.
  const waistAt = Math.min(0.66, m.belly + 0.27), swellAt = waistAt + 0.17;
  const bulb = new Bulb({ bottom, top, bow: v3(0, 0, -0.22 * m.hunch * length), radius: m.girth, belly: m.belly, low: m.low, high: m.high, flat: m.flat, waist: m.waist, waistAt, swell: m.waist * 1.1, swellAt });
  const face = m.waist ? swellAt - 0.01 : Math.min(0.68, Math.max(0.5, 0.42 + 0.3 * m.belly));
  return { hip, length, bulb, face, shoulder: m.waist ? waistAt - 0.05 : face - 0.07 };
}

/** Which bone carries the skin, along the body. */
const skinOf = (at: Record<string, number>) => (t: number): Skin =>
  t < 0.3 ? bind(at.hips) : t < 0.52 ? { a: at.hips, b: at.spine, w: (t - 0.3) / 0.22 } : t < 0.66 ? bind(at.spine) : t < 0.86 ? { a: at.spine, b: at.head, w: (t - 0.66) / 0.2 } : bind(at.head);

/**
 * What it wears on its head, and where that rests: as far down as the thing is wide, never over its brows, never so far
 * down that the head would come through the top of it.
 */
function headwear(g: Genome) {
  const kind = wears(g, 'head');
  if (!kind) return null;
  const { bulb, face, length } = trunk(g), look = g.appearance, rng = stream(g, 'hat');
  const [radius, room, half] = kind === 1 ? [HARDHAT.radius, HARDHAT.room, 0] : kind === 2 ? [BUCKET.radius, BUCKET.room, 0] : kind === 3 ? [POT.radius, POT.room, 0] : kind === 4 ? [TIRE.hole, 9, TIRE.half] : [CONE.radius, CONE.room, 0];
  // The top of its brows, as the face draws them: the larger eye, its brow lifted and as thick and as slanted as it gets.
  const eye = 0.25 * bulb.radius(face) * look.eyes * (1 + look.wonky), brow = face + (eye / bulb.shape.radius) * 0.34 + 0.012 + (eye * (0.2 * look.brow + 0.35) + 0.025) / length;
  const least = Math.min(0.93, brow + half / length), along = Math.min(0.985, Math.max(fits(bulb, radius, least), 1 - room / length));
  // It sits on the top of the head, so it points where that top is, pushed back a little: its front never comes down on
  // the brows. Never quite straight. The peak of a hard hat is wherever it was when it was put on.
  const at = bulb.center(along), up = bulb.center(1).sub(at).normalize().lerp(bulb.tangent(along), 0.5).add(v3(rng.range(-0.07, 0.07), 0, rng.range(-0.2, -0.08))).normalize(), yaw = rng.bell() * 0.7;
  return { kind, at, up, front: v3(Math.sin(yaw), 0, Math.cos(yaw)), radius: bulb.radius(along), tint: rng.int(0, 2) };
}
/** The hand that holds something, and how. */
function holding(g: Genome, d: { bones: BoneSpec[]; at: Record<string, number> }) {
  const side = stream(g, 'hold').sign(), tag = side > 0 ? 'L' : 'R', wrist = d.bones[d.at[`hand${tag}`]].at, elbow = d.bones[d.at[`fore${tag}`]].at;
  // What it holds leans away from it: a post that stood straight went through its body at every stride.
  return { side, tag, wrist, elbow, up: v3(side * 0.5, 1, 0.2).normalize(), length: Math.min(1.25, Math.max(0.75, g.morphology.height * 1.02 - wrist.y)) };
}
/** Whether that leg ends in a boot: one boot goes on either foot. */
const shod = (g: Genome, leg: number) => wears(g, 'feet') === 2 || (wears(g, 'feet') === 1 && leg === (g.seed & 1));

function design(g: Genome): Design {
  const m = g.morphology, { hip, length, bulb, shoulder: SHOULDER } = trunk(g), bones: BoneSpec[] = [], at: Record<string, number> = {};
  const bone = (name: string, parent: number, where: THREE.Vector3) => { at[name] = bones.length; bones.push({ name, parent, at: where }); return at[name]; };
  bone('root', -1, v3());
  bone('hips', 0, v3(0, hip, 0));
  bone('spine', 1, bulb.center(0.42));
  bone('head', 2, bulb.center(0.74));
  const crown = bulb.center(1), rise = bulb.tangent(0.97);
  bone('sprout', 3, crown);
  bone('sproutTip', 4, crown.clone().addScaledVector(rise, 0.2));
  const legs: LegSpec[] = [], reach = m.arms * length * 0.72;
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R', arm = Math.min(reach * (1 + side * m.skew * 0.5), (bulb.center(SHOULDER).y - 0.16) / 0.93);
    const shoulder = bulb.center(SHOULDER).lerp(bulb.surface(SHOULDER, side * 1.75), 0.78);
    const elbow = shoulder.clone().addScaledVector(v3(side * 0.44, -1, 0.08).normalize(), arm * 0.46);
    const wrist = elbow.clone().addScaledVector(v3(side * 0.1, -1, 0.36).normalize(), arm * 0.54);
    bone(`arm${tag}`, at.spine, shoulder);
    bone(`fore${tag}`, at[`arm${tag}`], elbow);
    bone(`hand${tag}`, at[`fore${tag}`], wrist);
  }
  const ankle = 0.055 * m.foot, spread = Math.max(0.09, bulb.radius(0.1) * 0.55);
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R';
    // Bow-legged and bent: a leg longer than the height it holds, so that it can step out.
    const socket = v3(side * spread, hip, 0), foot = v3(side * spread * 1.25, ankle, -0.01), drop = hip - ankle;
    const knee = v3(side * (spread * 1.25 + 0.3 * drop), ankle + drop * 0.52, 0.42 * drop);
    const upper = bone(`thigh${tag}`, at.hips, socket), lower = bone(`shin${tag}`, upper, knee), end = bone(`foot${tag}`, lower, foot);
    legs.push({ upper, lower, foot: end, end: foot, pole: v3(side * 0.55, 0, 1).normalize(), side, beat: side > 0 ? 0 : 0.5 });
  }
  // What a hard enough hit takes off it: its hat, what it holds.
  const shed: LooseSpec[] = [], hat = headwear(g);
  if (hat) {
    bone('hat', at.head, hat.at);
    const [half, radius, heavy] = hat.kind === 1 ? [0.06, 0.14, 0.4] : hat.kind === 2 ? [0.125, 0.14, 0.9] : hat.kind === 3 ? [0.095, 0.125, 2] : hat.kind === 4 ? [TIRE.half, TIRE.outer, 9] : [0.26, 0.15, 1.5];
    shed.push({ name: 'hat', bone: at.hat, at: hat.at.clone().addScaledVector(hat.up, hat.kind === 4 ? 0 : half), axis: hat.up, half, radius, mass: heavy, hold: hat.kind === 4 ? 9 : 3.5 });
  }
  if (wears(g, 'carry') === 1) {
    const hold = holding(g, { bones, at });
    bone('held', at[`hand${hold.tag}`], hold.wrist);
    shed.push({ name: 'held', bone: at.held, at: hold.wrist.clone().addScaledVector(hold.up, hold.length * 0.55), axis: hold.up, half: hold.length * 0.55, radius: 0.05, mass: 3, hold: 5 });
  }
  const volume = (4 / 3) * Math.PI * m.girth * m.girth * m.flat * (length / 2) * 0.62, mass = 14 + 85 * volume * g.physics.density;
  const loose = g.physics.limber, parts: PartSpec[] = [];
  const part = (name: string, from: string, tip: THREE.Vector3, radius: number, parent: number, weight: number, role: PartSpec['role'], side: number, joint?: PartSpec['joint'], reflex?: PartSpec['reflex']) =>
    parts.push({ name, bone: at[from], tip, radius, parent, mass: mass * weight, role, side, joint, reflex }) - 1;
  const pelvis = part('hips', 'hips', bones[at.spine].at, bulb.radius(0.22) * 0.86, -1, 0.34, 'core', 0);
  const chest = part('chest', 'spine', bulb.center(0.93), bulb.radius(0.66) * 0.9, pelvis, 0.38, 'trunk', 0, { kind: 'ball', cone: 0.5 * loose, twist: 0.4 * loose }, { want: v3(0, 1, 0.35), wave: 0.2 });
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R', r = 0.05 * m.thick;
    const upper = part(`arm${tag}`, `arm${tag}`, bones[at[`fore${tag}`]].at, r, chest, 0.035, 'arm', side, { kind: 'ball', cone: 1.5 * loose, twist: 1.1 }, { want: v3(0.6, -0.5, 0.6), wave: 0.5 });
    part(`fore${tag}`, `fore${tag}`, bones[at[`hand${tag}`]].at.clone().add(v3(0, -0.1, 0.04)), r * 0.8, upper, 0.03, 'arm', side, { kind: 'hinge', most: 2.5 }, { bend: 0.6, wave: 0.5 });
  }
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R', r = 0.062 * m.thick;
    const upper = part(`thigh${tag}`, `thigh${tag}`, bones[at[`shin${tag}`]].at, r, pelvis, 0.06, 'leg', side, { kind: 'ball', cone: 0.95 * loose, twist: 0.5 }, { want: v3(0.2, -1, 0.5), wave: 0.45 });
    part(`shin${tag}`, `shin${tag}`, bones[at[`foot${tag}`]].at, r * 0.85, upper, 0.05, 'leg', side, { kind: 'hinge', most: 2.2 }, { bend: 0.8, wave: 0.5 });
  }
  // What a leg can cover without leaving the ground, from how much longer it is than the height it holds.
  const drop = hip - ankle, thigh = bones[legs[0].lower].at.distanceTo(bones[legs[0].upper].at), shin = legs[0].end.distanceTo(bones[legs[0].lower].at);
  const cover = 2 * Math.sqrt(Math.max(0.0001, (0.97 * (thigh + shin)) ** 2 - drop ** 2)), pace = g.gait.stride * hip;
  // Walking, it rocks aside, rolls and turns its hips: the foot it leaves must still follow, so a step is what that leaves of the reach of a leg.
  const joint = bones[legs[0].upper].at, low = Math.max(0, bones[at.hips].at.y - joint.y), flat = 0.9 * (thigh + shin);
  const aside = Math.abs(legs[0].end.x - joint.x) + rocking(g, thigh + shin) + 0.2 * low;
  const room = 2 * (Math.sqrt(Math.max(0.0001, flat * flat - aside * aside)) - 0.24 * Math.abs(joint.x) - 0.17 * low);
  const walk = Math.max(0.05, Math.min(pace * 3.4, cover / 0.62, room / 0.62));
  return {
    plan: 'wilted', bones, legs, parts, at, mass, loose: shed,
    tall: m.height + 0.12, wide: m.girth, long: m.girth * m.flat,
    heart: bulb.center(0.5),
    stride: { walk, chase: Math.min(pace * 3.9, cover / 0.42) },
    acts: { idle: 4, roar: 1.2, attack: 1, blow: 0.45 },
  };
}

function* grow(g: Genome, d: Design, s: Sculpt, detail: number, thrift = 0): Generator<void, void, void> {
  const m = g.morphology, a = g.anatomy, look = g.appearance, q = quality(detail, thrift), { bulb, face: FACE, shoulder: SHOULDER } = trunk(g), at = d.at;
  const pal = PALETTES[look.palette], dry = look.dry, rng = stream(g, 'skin');
  const pale = (c: Rgb) => mix(c, STRAW, 0.45 * dry);
  const low = pale(pal.low), mid = pale(pal.mid), top = pale(pal.top), leafColor = wilt(pal.leaf, pal.dead, 0.35 + 0.65 * dry);

  // --- The body --------------------------------------------------------------------------------------------------
  const skinAt = skinOf(at);
  const tone = (t: number): Rgb => t < m.belly ? mix(shade(low, 0.82), mid, t / m.belly) : mix(mid, top, ((t - m.belly) / (1 - m.belly)) ** 1.4);
  const ribs = m.ribs > 0.35 ? (q.fine ? 8 : 6) : 0;
  s.tube(bulb.stations(q.rings(24), skinAt, tone), {
    sides: ribs ? ribs * (q.fine ? 3 : 2) : q.sides(22), tile: pal.tile, around: 2, along: 1, up: AHEAD, steady: true, bulge: 0.5,
    ridges: ribs, depth: 0.05 + 0.07 * m.ribs, groove: 0.3, twist: 0.5 * m.lean * 6,
    lumps: m.lumps, grain: 5.5, seed: g.seed,
  });
  yield;

  // --- The face: two hollow eyes that do not match, heavy brows, a crack for a mouth --------------------------------
  if (q.mid) {
    const mood = look.mood, around = bulb.radius(FACE), wide = 0.46 + 0.1 * (1 - m.flat), head = bind(at.head);
    for (const side of [1, -1]) {
      const size = 0.25 * around * look.eyes * (1 + side * look.wonky), theta = side * wide, height = FACE + side * 0.025 * look.wonky;
      const n = bulb.normal(height, theta), p = bulb.surface(height, theta), across = v3().crossVectors(UP, n).normalize(), upward = v3().crossVectors(n, across);
      // A hole: flat against the skin, darker in its middle.
      s.blob(p.clone().addScaledVector(n, -size * 0.16), n.clone().multiplyScalar(size * 0.24), size, DARK, head, { tile: 'hollow', sides: q.sides(12), rings: 3, bulge: 0.2 });
      // A small pale light at the bottom of it, never looking quite where the other does.
      const stray = look.gaze * side * 0.3, cover = Math.min(0.53, 0.26 + 0.22 * dry + 0.1 * side * look.wonky);
      s.blob(p.clone().addScaledVector(n, size * 0.12).addScaledVector(across, size * (stray - side * 0.12)).addScaledVector(upward, -size * (0.12 + 0.25 * cover)), n.clone().multiplyScalar(size * 0.1), size * (0.26 - 0.07 * side * look.wonky), PUPIL, head, { sides: q.sides(10), rings: 3, bulge: 0.3 });
      // What is wilted droops: a roll of skin over the hole, lower inside when angry and outside when dejected, and a bag under it.
      const skin = tone(height), roll = cover * size, tilt = 0.25 * mood * side * size;
      const corner = (toward: number, up: number, out: number) => p.clone().addScaledVector(across, toward * side * size).addScaledVector(upward, up).addScaledVector(n, out * size);
      limb(s, {
        joints: [corner(-1.02, 0.3 * size - tilt, -0.02), corner(0, (1.01 - cover) * size, 0.16), corner(1.02, 0.3 * size + tilt, -0.02)], bones: [at.head, at.head],
        radii: [roll * 0.55, roll, roll * 0.5], colors: [shade(skin, 0.84), shade(skin, 0.92), shade(skin, 0.84)], sides: q.sides(8), rings: q.rings(4), look: { start: 'point', end: 'point', rooted: 0, tile: pal.tile, bulge: 0.7 },
      });
      if (q.fine) limb(s, {
        joints: [corner(-0.8, -0.45 * size, 0), corner(0, -1.02 * size, 0.1), corner(0.8, -0.45 * size, 0)], bones: [at.head, at.head],
        radii: [0.08 * size, 0.17 * size, 0.07 * size], colors: [shade(skin, 0.74), shade(skin, 0.8), shade(skin, 0.74)], sides: 6, rings: 3, look: { start: 'point', end: 'point', rooted: 0, tile: pal.tile, bulge: 0.7 },
      });
      // The brow: a thick root above the eye, low inside when angry, low outside when dejected.
      const span = (size / around) * 1.15, lift = (size / bulb.shape.radius) * 0.34 + 0.012, thick = size * 0.4 * look.brow;
      const inner = bulb.surface(height + lift * (1 - 0.55 * mood), theta - side * span * 0.95, v3(), 0.05), outer = bulb.surface(height + lift * (1 + 0.5 * mood), theta + side * span * 1.25, v3(), 0.03);
      const arch = bulb.surface(height + lift * 1.3, theta + side * span * 0.15, v3(), 0.1);
      limb(s, { joints: [inner, arch, outer], bones: [at.head, at.head], radii: [thick * 0.85, thick * 1.1, thick * 0.5], colors: [pal.brow, pal.brow, shade(pal.brow, 1.3)], sides: q.sides(7), rings: q.rings(3), look: { start: 'point', rooted: 0, tile: 'bark', bulge: 0.9 } });
    }
    if (look.mouth) {
      const gape = look.mouth === 2, points: THREE.Vector3[] = [], n = 6, drop = (0.25 * around / bulb.shape.radius) * 0.62 + 0.03;
      for (let i = 0; i <= n; i++) {
        const u = i / n - 0.5, zig = (i % 2 ? 1 : -1) * (gape ? 0.006 : 0.016);
        points.push(bulb.surface(FACE - drop + zig - 0.05 * mood * (1 - 4 * u * u), u * 1.15, v3(), 0.02));
      }
      s.tube(points.map((p, i) => ({ at: p, r: (gape ? 0.2 : 0.085) * around * Math.sin(Math.PI * (i + 0.5) / (n + 1)) + 0.004, flat: 0.5, skin: bind(at.head), color: DARK })), { sides: q.sides(6), tile: 'hollow', bulge: 0.6, up: AHEAD, steady: true });
      if (gape && q.fine) for (const u of [-0.22, 0.05, 0.26]) {
        // Stumps of roots for teeth.
        const base = bulb.surface(FACE - drop + 0.03, u * 1.1, v3(), 0.03);
        tendril(s, { base, dir: v3(u * 0.3, -1, 0.25), length: 0.085 * around / 0.3, r: 0.02 * around / 0.3, tip: 0.008, skin: bind(at.head), color: pal.tip, end: shade(pal.tip, 1.2), sides: 4, rings: 2, look: { rooted: 0 } });
      }
    }
  }
  yield;

  // --- The arms: roots that hang, split into rootlets ------------------------------------------------------------
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R', bones = [at[`arm${tag}`], at[`fore${tag}`]], thick = m.thick * (1 + side * m.skew * 0.4);
    const shoulder = d.bones[bones[0]].at, elbow = d.bones[bones[1]].at, wrist = d.bones[at[`hand${tag}`]].at;
    const inside = shoulder.clone().lerp(bulb.center(SHOULDER), 0.35);
    limb(s, {
      joints: [inside, elbow, wrist], bones, radii: [0.08 * thick, lerp(0.066, 0.05, m.club) * thick, lerp(0.05, 0.088, m.club) * thick], colors: [mix(mid, pal.root, 0.55), pal.root, mix(pal.root, pal.tip, 0.4)],
      sides: q.sides(10), rings: q.rings(6), knuckle: 0.55 * (1 - 0.5 * m.club), collar: 0.8, wobble: 0.045, seed: g.seed + side, anchor: bind(at.spine),
      look: { end: 'point', bulge: 0.7, lumps: 0.1, grain: 9, seed: g.seed + side },
    });
    if (q.mid) {
      // Knots where it bends: a burr around the elbow, a stump where the arm leaves the body.
      const fore = v3().subVectors(wrist, elbow).normalize(), girth = lerp(0.066, 0.05, m.club) * thick, upper = v3().subVectors(elbow, shoulder).normalize();
      s.blob(elbow.clone().addScaledVector(fore, -girth * 0.15), fore.clone().multiplyScalar(girth * 1.05), girth * 1.38, shade(pal.root, 0.74), bind(bones[1]), { sides: q.sides(8), rings: 3, tile: 'bark', bulge: 0.6, lumps: 0.1, seed: g.seed + side });
      s.blob(shoulder.clone().addScaledVector(upper, 0.02 * thick), upper.clone().multiplyScalar(0.15 * thick), 0.118 * thick, mix(mid, pal.root, 0.5), bind(at.spine), { sides: q.sides(9), rings: 3, tile: 'bark', bulge: 0.6, lumps: 0.08, seed: g.seed + 3 * side });
      const fingers = q.fine ? a.fingers : 2, hang = v3().subVectors(wrist, elbow).normalize();
      for (let k = 0; k < fingers; k++) {
        const fan = (k - (fingers - 1) / 2) / Math.max(1, fingers - 1), dir = hang.clone().add(v3(side * 0.25 + fan * 0.7, 0, 0.25 - Math.abs(fan) * 0.3)).normalize();
        tendril(s, { base: wrist.clone().addScaledVector(hang, -0.02), dir, droop: v3(0, -0.3, 1), bend: 0.5 + rng.range(0, 0.7), length: (0.15 + rng.range(0, 0.1)) * (0.8 + 0.3 * thick), r: 0.027 * thick, tip: 0.008, skin: bind(at[`hand${tag}`]), color: mix(pal.root, pal.tip, 0.4), end: pal.tip, sides: q.sides(5), rings: q.fine ? 3 : 2, floor: 0 });
      }
    }
  }
  yield;

  // --- The legs: short, knotty, on splayed toes --------------------------------------------------------------------
  for (const leg of d.legs) {
    const side = leg.side, hip = d.bones[leg.upper].at, knee = d.bones[leg.lower].at, ankle = leg.end, thick = m.thick * (1 - side * m.skew * 0.25);
    limb(s, {
      joints: [hip.clone().add(v3(0, 0.07, 0)), knee, ankle], bones: [leg.upper, leg.lower], radii: [0.09 * thick, 0.072 * thick, 0.058 * thick], colors: [mix(low, pal.root, 0.5), pal.root, shade(pal.root, 0.9)],
      sides: q.sides(9), rings: q.rings(4), knuckle: 0.4, collar: 0.5, wobble: 0.02, seed: g.seed + 9 + side, anchor: bind(at.hips), look: { end: 'point', bulge: 0.4, lumps: 0.08, grain: 9, seed: g.seed + side },
    });
    // A foot in a boot shows no toes.
    const booted = shod(g, d.legs.indexOf(leg)), toes = booted ? 0 : q.mid ? a.toes : 1, size = m.foot * (0.9 + 0.2 * thick);
    for (let k = 0; k < toes; k++) {
      const fan = toes > 1 ? (k / (toes - 1) - 0.5) * 1.5 : 0, dir = v3(Math.sin(fan) + side * 0.3, -0.12, Math.cos(fan)).normalize();
      tendril(s, { base: ankle.clone().add(v3(0, -0.012, -0.02)), dir, droop: UP, bend: 0.5, length: (0.15 + 0.03 * (1 - Math.abs(fan))) * size, r: 0.042 * size, tip: 0.014 * size, skin: bind(leg.foot), color: shade(pal.root, 0.92), end: pal.tip, sides: q.sides(5), rings: q.fine ? 3 : 2, look: { rooted: 0.2 } });
    }
    if (q.mid && !booted) tendril(s, { base: ankle.clone(), dir: v3(-side * 0.2, -0.2, -1).normalize(), length: 0.07 * size, r: 0.034 * size, skin: bind(leg.foot), color: shade(pal.root, 0.9), sides: q.sides(5), rings: 2 });
  }
  yield;

  // --- What grows on its head -----------------------------------------------------------------------------------
  const crown = d.bones[at.sprout].at, rise = bulb.tangent(0.97), sway = (t: number): Skin => ({ a: at.sprout, b: at.sproutTip, w: Math.min(1, t * 1.3) });
  // Under a hat, a bucket or a cone, what grows there comes out all around the rim, flattened like hair under a cap.
  const hat = headwear(g), lid = hat && hat.kind !== 3 && hat.kind !== 4 ? hat : null;
  const rim = (out: THREE.Vector3) => lid!.at.clone().addScaledVector(out.clone().addScaledVector(lid!.up, -out.dot(lid!.up)).normalize(), lid!.radius * 0.9);
  const stem = () => { const out = v3(-0.7, 0, -0.7); return lid ? { base: rim(out), dir: out.add(rise).normalize() } : { base: crown.clone().addScaledVector(rise, -0.03), dir: rise }; };
  const tuft = (count: number, length: number, width: number, droop: number, color: Rgb, tip: Rgb) => {
    for (let k = 0; k < count; k++) {
      const turn = (k / count) * TAU + rng.range(-0.4, 0.4), out = v3(Math.sin(turn), 0, Math.cos(turn));
      s.leaf({
        base: lid ? rim(out) : crown.clone().addScaledVector(out, 0.015), dir: lid ? out.clone().addScaledVector(rise, 0.25) : rise.clone().multiplyScalar(0.9).addScaledVector(out, 0.5), face: lid ? rise : out.clone().multiplyScalar(-1).add(rise),
        length: length * rng.range(0.7, 1.15) * (lid ? 0.62 : 1), width: width * rng.range(0.8, 1.2), rows: q.fine ? 5 : q.mid ? 3 : 2, bend: droop * rng.range(0.75, 1.2) * (lid ? 0.6 : -1), fold: 0.45, curl: 0.6,
        color, tip, skin: sway,
      });
    }
  };
  const leaves = q.mid ? a.leaves : Math.min(3, a.leaves), scale = (m.height / 1.25) * m.tuft * 1.25;
  if (a.sprout === 0) tuft(leaves, 0.46 * scale, 0.15 * scale, 2.3, leafColor, mix(leafColor, pal.dead, 0.7));
  else if (a.sprout === 1) {
    // A stalk gone to seed, nodding forward.
    const end = tendril(s, { ...stem(), droop: AHEAD, bend: 1.1, length: 0.5 * scale, r: 0.024, tip: 0.013, skin: sway, color: mix(top, STRAW, 0.5), end: STRAW, sides: q.sides(5), rings: q.rings(5), look: { tile: 'husk' } });
    s.blob(end, v3(0, -0.035, 0.03), 0.062 * scale, mix(STRAW, pal.dead, 0.5), bind(at.sproutTip), { tile: 'husk', sides: q.sides(7), ridges: q.fine ? 7 : 0, depth: 0.18, groove: 0.35 });
    tuft(Math.min(3, leaves), 0.24 * scale, 0.09 * scale, 2.4, leafColor, pal.dead);
  } else if (a.sprout === 2) {
    // Cut down to stumps, and one leaf that grew back.
    for (let k = 0; k < 3 && !lid; k++) {
      const turn = k * 2.2 + 0.4, out = v3(Math.sin(turn) * 0.05, 0, Math.cos(turn) * 0.05), base = crown.clone().add(out).addScaledVector(rise, -0.04), h = rng.range(0.07, 0.16);
      s.tube([{ at: base, r: 0.04, skin: bind(at.sprout), color: mix(top, STRAW, 0.3) }, { at: base.clone().addScaledVector(rise, h).add(out.multiplyScalar(0.6)), r: 0.03, skin: bind(at.sprout), color: STRAW }], { sides: q.sides(6), tile: 'husk', start: 'open', end: 'flat' });
    }
    tuft(1, 0.3 * scale, 0.1 * scale, 1.3, pal.leaf, leafColor);
  } else {
    // A flower past its day: the Chiendent has seen one on a hat.
    const end = tendril(s, { ...stem(), droop: v3(0.4, 0, 1), bend: 0.9, length: 0.26 * scale, r: 0.02, tip: 0.014, skin: sway, color: mix(top, pal.leaf, 0.6), end: pal.leaf, sides: q.sides(5), rings: q.rings(4) });
    const petals = q.mid ? 6 : 4, tint = g.seed % 3 ? PINK : YOLK, wilted = mix(tint, pal.dead, 0.3 + 0.5 * dry), heart = v3(0, 0.3, 1).normalize();
    for (let k = 0; k < petals; k++) {
      const turn = (k / petals) * TAU, out = v3(Math.cos(turn), Math.sin(turn), 0);
      s.leaf({ base: end.clone(), dir: out.clone().addScaledVector(heart, 0.45), face: heart.clone().addScaledVector(out, -0.5), length: 0.12 * scale * rng.range(0.8, 1.15), width: 0.085 * scale, rows: q.fine ? 3 : 2, bend: -0.9 * rng.range(0.4, 1.5), fold: 0.25, color: wilted, tip: mix(wilted, tint, 0.5), rim: shade(wilted, 1.15), skin: () => bind(at.sproutTip), shape: (t) => Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.5 });
    }
    s.blob(end.clone().addScaledVector(heart, 0.012), heart.clone().multiplyScalar(0.02), 0.034 * scale, rgb(0x6a4a2a), bind(at.sproutTip), { sides: q.sides(6), rings: 2 });
    tuft(Math.min(3, leaves), 0.26 * scale, 0.1 * scale, 2.3, leafColor, pal.dead);
  }
  yield;

  // --- Dead leaves over its shoulders: it has seen a poncho ----------------------------------------------------------
  if (a.cape && q.mid) {
    const count = q.fine ? a.cape : Math.ceil(a.cape / 2), at0 = SHOULDER + 0.06, husk = mix(pal.dead, STRAW, 0.3 * dry);
    for (let k = 0; k < count; k++) {
      // All around but the face.
      const theta = Math.PI + ((k + 0.5) / count - 0.5) * 4.4 + rng.range(-0.12, 0.12), t = at0 + rng.range(-0.03, 0.03);
      const p = bulb.surface(t, theta, v3(), 0.02), n = bulb.normal(t, theta), down = bulb.tangent(t).multiplyScalar(-1);
      s.leaf({
        base: p, dir: down.clone().addScaledVector(n, 0.55), face: n, length: rng.range(0.34, 0.5) * bulb.shape.radius / 0.34, width: rng.range(0.2, 0.3) * bulb.shape.radius / 0.34,
        rows: q.fine ? 4 : 2, bend: rng.range(0.5, 0.9), fold: 0.25, color: mix(husk, leafColor, rng.range(0, 0.5)), tip: shade(pal.dead, rng.range(0.6, 0.95)), skin: () => skinAt(t),
        shape: (u) => Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.78)) ** 0.6,
      });
    }
  }
  yield;

  // --- Its back: bud scars down the middle, and skin that peels off in strips ---------------------------------------------
  if (q.mid) {
    const back = stream(g, 'back'), scars = q.fine ? 4 + (g.seed & 1) : 3, scale = bulb.shape.radius / 0.34;
    for (let k = 0; k < scars; k++) {
      const t = 0.66 - (0.44 * (k + 0.5)) / scars, theta = Math.PI + 0.12 * Math.sin(k * 2.1 + g.seed), p = bulb.surface(t, theta), n = bulb.normal(t, theta), r = (0.036 - 0.004 * k) * scale;
      s.blob(p, n.clone().multiplyScalar(r * 0.55), r, shade(tone(t), 0.66), skinAt(t), { sides: 6, rings: 2, tile: pal.tile });
    }
    const peels = q.fine ? 3 : 2;
    for (let k = 0; k < peels; k++) {
      const theta = Math.PI + (k - (peels - 1) / 2) * 0.85 + back.range(-0.2, 0.2), t = back.range(0.42, 0.62);
      const p = bulb.surface(t, theta, v3(), 0.01), n = bulb.normal(t, theta), down = bulb.tangent(t).multiplyScalar(-1);
      s.leaf({
        base: p, dir: down.clone().addScaledVector(n, 0.35), face: n, length: back.range(0.26, 0.4) * scale, width: back.range(0.08, 0.13) * scale,
        rows: q.fine ? 5 : 2, bend: back.range(1.2, 1.9), fold: 0.4, curl: 0.5, color: mix(tone(t), STRAW, 0.16), tip: mix(tone(t), STRAW, 0.42), skin: () => skinAt(t), tile: 'husk',
        ruffle: 0.22, waves: 2, shape: (u) => (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.15 + u))) * (1 - 0.75 * u * u),
      });
    }
  }
  yield;

  // --- What it has picked up along the roads -------------------------------------------------------------------------
  outfit(g, d, s, q, hat);
  yield;

  // --- Knots, shoots and hanging rootlets: only from close ----------------------------------------------------------
  if (q.fine) {
    for (let k = 0; k < a.knots; k++) {
      const t = rng.range(0.14, 0.56), theta = rng.range(-Math.PI, Math.PI), p = bulb.surface(t, theta), n = bulb.normal(t, theta), r = rng.range(0.022, 0.042);
      s.blob(p, n.clone().multiplyScalar(r * 0.5), r, shade(tone(t), 0.72), skinAt(t), { sides: 5, rings: 2, tile: pal.tile });
      if (rng.chance(0.6)) tendril(s, { base: p, dir: n.clone().add(v3(0, 0.6, 0)), droop: UP, bend: 0.9, length: rng.range(0.05, 0.12), r: 0.011, skin: skinAt(t), color: rgb(0xcbb9c4), end: rgb(0x9a6f96), sides: 4, rings: 3 });
    }
    for (let k = 0; k < a.hairs; k++) {
      const theta = rng.range(-Math.PI, Math.PI), t = rng.range(0.04, 0.16), p = bulb.surface(t, theta, v3(), -0.1);
      tendril(s, { base: p, dir: v3(Math.sin(theta) * 0.4, -1, Math.cos(theta) * 0.4), droop: v3(rng.range(-1, 1), -0.2, rng.range(-1, 1)), bend: rng.range(0.3, 1.2), length: rng.range(0.1, 0.22), r: 0.012, skin: bind(at.hips), color: pal.root, end: pal.tip, sides: 4, rings: 3, floor: 0 });
    }
  }
  s.weather({ soil: SOILS[look.dust], dust: DUSTS[look.dust], seed: g.seed, reach: 0.3, amount: 0.6 + 0.4 * dry });
}

/** Everything it wears and carries, into the same mesh as the rest of it. */
function outfit(g: Genome, d: Design, s: Sculpt, q: Detail, hat: ReturnType<typeof headwear>): void {
  const m = g.morphology, look = g.appearance, at = d.at, { bulb, face: FACE, shoulder: SHOULDER, length } = trunk(g), rng = stream(g, 'gear'), skinAt = skinOf(at);
  if (hat) {
    const f = seat(hat.at, hat.up, hat.front, bind(at.hat));
    if (hat.kind === 1) hardhat(s, f, q, HAT_COLORS[hat.tint]);
    else if (hat.kind === 2) bucket(s, f, q, BUCKET_COLORS[hat.tint]);
    else if (hat.kind === 3) pot(s, f, q, g.seed);
    else if (hat.kind === 4) tire(s, f, q);
    else cone(s, f, q);
  }

  // --- Glasses: the same glass for two eyes that are not the same ---------------------------------------------------
  const glasses = wears(g, 'face');
  if (glasses && q.mid) {
    const wide = 0.46 + 0.1 * (1 - m.flat), size = 0.25 * bulb.radius(FACE) * look.eyes * (1 + look.wonky) * (glasses === 2 ? 1.1 : 1.16), head = bind(at.head);
    // Round ones are wire and nothing else: the eyes show through. Goggles hide them.
    const frame = glasses === 2 ? rgb(0x2b241e) : rgb(0x2a2420), glass = glasses === 2 ? rgb(0x24362b) : undefined, deep = glasses === 2 ? 0.045 : 0.014;
    const seats = [1, -1].map((side) => { const height = FACE + side * 0.025 * look.wonky; return seat(bulb.surface(height, side * wide, v3(), 0.07), bulb.normal(height, side * wide), UP, head); });
    for (const f of seats) lens(s, f, q, size, deep, frame, glass);
    rod(s, [spot(seats[0], size * 0.95, deep * 0.6, 0), bulb.surface(FACE, 0, v3(), 0.11).addScaledVector(AHEAD, deep * 0.5), spot(seats[1], -size * 0.95, deep * 0.6, 0)], glasses === 2 ? 0.012 : 0.007, frame, head, 3);
    if (glasses === 2) {
      // The strap of the goggles, around the back of the head.
      const half = 0.02 / length, strap = rgb(0x3a2c20);
      wrap(s, bulb, [{ s: FACE - half, lift: 0.03, color: strap }, { s: FACE + half, lift: 0.03, color: strap }], { from: wide + 0.34, to: TAU - wide - 0.34, cols: q.fine ? 8 : 5, skin: () => head, around: 2 });
    } else if (q.fine) [1, -1].forEach((side, k) => rod(s, [spot(seats[k], -side * size * 0.95, deep * 0.6, 0), bulb.surface(FACE, side * (wide + 0.95), v3(), 0.04)], 0.006, frame, head, 3));
  }

  // --- On its body ----------------------------------------------------------------------------------------------------
  const body = wears(g, 'body');
  if (body === 1) {
    // A work vest, open in front, its two grey bands still on it.
    const o = VEST_COLORS[rng.int(0, 1)], from = Math.max(0.14, SHOULDER - 0.34), span = SHOULDER + 0.03 - from, lift = 0.06, row = (share: number, color: Rgb, off = 0): Hem => ({ s: from + share * span, lift: lift + off, color });
    const rows: Hem[] = q.fine
      ? [{ s: from + 0.006, lift: 0.004, color: shade(o, 0.5), shut: -1 }, row(0, o), row(0.2, o), row(0.2, BAND, 0.004), row(0.34, BAND, 0.004), row(0.34, o), row(0.58, o), row(0.58, BAND, 0.004), row(0.72, BAND, 0.004), row(0.72, o), row(1, o, -0.015), { s: from + span + 0.025, lift: 0.004, color: shade(o, 0.8), shut: 1 }]
      : q.mid ? [row(0, o), row(0.2, o), row(0.2, BAND), row(0.34, BAND), row(0.34, o), row(1, o, -0.02)] : [row(0, o), row(0.27, BAND), row(1, o, -0.02)];
    wrap(s, bulb, rows, { from: 0.2, to: TAU - 0.2, cols: q.fine ? 12 : q.mid ? 8 : 6, skin: skinAt });
  } else if (body === 2) {
    // A flour sack pulled up to its arms: what was printed on it is still there, the hem is not.
    const from = 0.1, span = SHOULDER + 0.06 - from, lift = 0.07, line = rgb(0x34527a), mark = rgb(0x2c4468), jag = rng.range(0, 6);
    const row = (share: number, color: Rgb, off = 0): Hem => ({ s: from + share * span, lift: lift + off, color });
    const cloth = rgb(0xc9b27e), rows: Hem[] = q.fine
      ? [{ s: from + 0.008, lift: 0.004, color: shade(cloth, 0.5), shut: -1 }, row(0, shade(cloth, 0.85)), row(0.14, cloth), row(0.14, line), row(0.2, line), row(0.2, cloth), row(0.5, cloth), row(0.78, cloth), row(0.78, line), row(0.84, line), row(0.84, cloth), row(1, cloth, -0.03), { s: from + span + 0.02, lift: 0.004, color: shade(cloth, 0.8), shut: 1 }]
      : q.mid ? [row(0, shade(cloth, 0.85)), row(0.14, cloth), row(0.14, line), row(0.2, line), row(0.2, cloth), row(0.5, cloth), row(1, cloth, -0.03)] : [row(0, cloth), row(0.5, cloth), row(1, cloth, -0.03)];
    const middle = rows.findIndex((hem) => hem.s === from + 0.5 * span && hem.color === cloth);
    wrap(s, bulb, rows, {
      cols: q.fine ? 13 : q.mid ? 8 : 6, skin: skinAt, tile: 'husk', ragged: (theta) => 0.018 * Math.sin(theta * 5 + jag) + 0.012 * Math.sin(theta * 11 + jag * 2),
      // The mark of the mill, in front.
      paint: (theta, k) => (k === middle && Math.min(theta, TAU - theta) < 0.62 ? mark : undefined),
    });
    // A rope for a belt.
    if (q.mid) wrap(s, bulb, [{ s: from + 0.93 * span - 0.012, lift: lift + 0.012, color: ROPE }, { s: from + 0.93 * span + 0.012, lift: lift + 0.012, color: shade(ROPE, 1.15) }], { cols: q.fine ? 12 : 7, skin: skinAt, tile: 'bark' });
  } else if (body === 3) {
    // A cardboard box, the body through it: as big as what is inside.
    const from = 0.14, to = Math.max(from + 0.2, SHOULDER - 0.07), f = seat(bulb.center((from + to) / 2), bulb.tangent((from + to) / 2), AHEAD, bind(at.hips)), half: [number, number, number] = [0, 0, 0], p = v3();
    for (let i = 0; i <= 6; i++) for (let j = 0; j < 8; j++) {
      bulb.surface(from + ((to - from) * i) / 6, (j / 8) * TAU, p).sub(f.at);
      half[0] = Math.max(half[0], Math.abs(p.dot(f.x))); half[1] = Math.max(half[1], Math.abs(p.dot(f.y))); half[2] = Math.max(half[2], Math.abs(p.dot(f.z)));
    }
    carton(s, f, q, [half[0] + 0.02, half[1], half[2] + 0.02], [rng.next(), rng.next(), rng.next(), rng.next()]);
  }

  // --- What it carries ------------------------------------------------------------------------------------------------
  const carry = wears(g, 'carry');
  if (carry === 1) {
    // A road sign, held like a club.
    const hold = holding(g, d);
    sign(s, seat(hold.wrist.clone().addScaledVector(hold.up, -0.1), hold.up, AHEAD, bind(at.held)), q, rng.int(0, SIGN_KINDS - 1), hold.length, g.seed);
  } else if (carry === 2) {
    // A jerrycan tied on its back.
    const along = SHOULDER - 0.1, out = bulb.normal(along, Math.PI), f = seat(bulb.surface(along, Math.PI, v3(), body ? 0.09 : 0.03).addScaledVector(out, 0.075), bulb.tangent(along), out, skinAt(along));
    can(s, f, q, CAN_COLORS[rng.int(0, 2)]);
    if (q.mid) wrap(s, bulb, [{ s: along + 0.03, lift: body ? 0.1 : 0.035, color: ROPE }, { s: along + 0.06, lift: body ? 0.1 : 0.035, color: shade(ROPE, 1.15) }], { cols: q.fine ? 12 : 7, skin: skinAt, tile: 'bark' });
  } else if (carry === 3) {
    // A sheet of metal strapped to its forearm: it has seen a shield.
    const hold = holding(g, d), out = v3(hold.side, 0, 0.25).normalize(), middle = hold.elbow.clone().lerp(hold.wrist, 0.35).addScaledVector(out, 0.06 + 0.05 * m.thick);
    sheet(s, seat(middle, hold.elbow.clone().sub(hold.wrist), out, bind(at[`fore${hold.tag}`])), 0.2, 0.27, undefined, 0.36, q.fine);
  }

  // --- Boots, never a pair --------------------------------------------------------------------------------------------
  if (wears(g, 'feet') && q.mid) {
    const first = rng.int(0, BOOT_COLORS.length - 1), other = (first + 1 + rng.int(0, BOOT_COLORS.length - 2)) % BOOT_COLORS.length;
    d.legs.forEach((leg, k) => {
      if (!shod(g, k)) return;
      const tint = k ? other : first, knee = d.bones[leg.lower].at, thick = 0.058 * m.thick * (1 - leg.side * m.skew * 0.25), shin = knee.clone().sub(leg.end);
      boot(s, q, {
        ankle: leg.end, toe: v3(leg.side * 0.3, 0, 1), shin: shin.clone().normalize(), k: Math.max(0.9, (thick * 1.12) / 0.066), shaft: Math.min(0.2, shin.length() * 0.6),
        color: BOOT_COLORS[tint], cowboy: tint === 4, foot: bind(leg.foot), top: bind(leg.lower),
      });
    });
  }
}

const E = new THREE.Euler(), FEET = [v3(), v3()];
/** The arm it reaches with when it walks: the free one if it holds something, else the longer one. Kept: drawing lots allocates. */
const REACH = new WeakMap<Genome, number>();
function reaching(g: Genome): number {
  let side = REACH.get(g);
  if (side === undefined) REACH.set(g, side = wears(g, 'carry') ? -stream(g, 'hold').sign() : g.morphology.skew >= 0 ? 1 : -1);
  return side;
}
const turn = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(E.set(x, y, z));
const wave = (x: number) => Math.sin(x * TAU);
/** How far aside the hips go when it walks, m: its own sway, but never more than its legs can follow. */
const rocking = (g: Genome, leg: number) => Math.min(g.gait.sway * 1.5, 0.3 * leg);
const ease = (t: number) => t * t * (3 - 2 * t);

function pose(p: Poser, g: Genome, motion: Motion): void {
  const { design: d } = p, { at, legs } = d, gait = g.gait, { mode, phase } = motion;
  p.rest();
  const hip = d.bones[at.hips].at.y;
  const moving = mode === 'walk' || mode === 'chase', running = mode === 'chase';
  const duty = running ? 0.42 : 0.62, stride = running ? d.stride.chase : d.stride.walk, cover = moving ? stride * duty : 0;
  const strike = mode === 'attack' ? phase * d.acts.attack : -1;
  // The blow: arms up and back, then thrown forward at `blow`.
  const windup = strike >= 0 ? ease(Math.min(1, strike / 0.3)) * (1 - ease(Math.min(1, Math.max(0, (strike - 0.33) / 0.12)))) : 0;
  const thrown = strike >= 0 ? ease(Math.min(1, Math.max(0, (strike - 0.33) / 0.12))) * (1 - ease(Math.min(1, Math.max(0, (strike - 0.6) / 0.4)))) : 0;

  // --- The hips carry everything -----------------------------------------------------------------------------------
  const step = wave(phase), twice = Math.cos(phase * 2 * TAU), limp = gait.limp * Math.max(0, step);
  const walking = moving && !running, rock = walking ? 1 : 0;
  const lean = (running ? 0.26 : walking ? 0.12 : 0.07) + 0.5 * thrown - 0.25 * windup, breath = wave(phase) * 0.012;
  const hips = p.p[at.hips];
  if (moving) {
    // Walking, it rocks from one foot to the other like something too wide for its legs.
    hips.x += step * (running ? gait.sway * 0.7 : rocking(g, d.bones[legs[0].lower].at.distanceTo(d.bones[legs[0].upper].at) + legs[0].end.distanceTo(d.bones[legs[0].lower].at)));
    hips.y += -gait.bounce * (running ? 2 : 1.6) * twice - (running ? 0.035 : 0.012) * hip / 0.3 - 0.03 * limp;
    turn(p.q[at.hips], lean + 0.05 * rock * twice, (running ? 0.14 : 0.24) * step, -(running ? 0.09 : 0.2) * step - 0.12 * limp);
  } else {
    hips.x += 0.012 * wave(phase + 0.1);
    hips.y += breath - 0.05 * thrown;
    turn(p.q[at.hips], lean + 0.02 * wave(phase + 0.2), 0.04 * wave(phase), 0.025 * wave(phase + 0.1));
  }
  p.place(at.hips);

  // --- The feet: on the ground they go back as fast as the body goes forward, so they never slide -------------------
  const sin = Math.sin(motion.drift), cos = Math.cos(motion.drift);
  for (let k = 0; k < legs.length; k++) {
    const leg = legs[k], beat = (phase + leg.beat) % 1, FOOT = FEET[k];
    let ahead = 0, up = 0, shuffle = 0;
    if (moving) {
      if (beat < duty) ahead = cover * (0.5 - beat / duty);
      else { const u = (beat - duty) / (1 - duty); ahead = cover * (ease(u) - 0.5); up = Math.sin(Math.PI * u) * (0.04 + gait.lift * hip * (running ? 0.5 : 0.45)); }
    } else if (mode === 'idle') shuffle = Math.max(0, wave(phase + leg.beat)) ** 6 * 0.02; // a foot comes off the ground now and then
    FOOT.copy(leg.end);
    FOOT.x += sin * ahead;
    FOOT.z += cos * ahead + (strike >= 0 ? 0.05 * thrown * leg.side : 0);
    FOOT.y += up + shuffle + (motion.ground ? motion.ground(FOOT.x, FOOT.z) : 0);
  }
  // The hips come down by what the legs need to have their feet where they go: a leg is never asked for more than its length.
  let need = 0;
  for (let k = 0; k < legs.length; k++) need = Math.max(need, p.excess(legs[k], FEET[k]));
  if (need > 0) { hips.y -= need; p.place(at.hips); }
  for (let k = 0; k < legs.length; k++) p.reach(legs[k], FEET[k]);

  // --- Back, head and what grows on it -----------------------------------------------------------------------------
  const tic = gait.twitch * Math.max(0, wave(phase * 3 + 0.3)) ** 8;
  turn(p.q[at.spine], 0.05 * twice * (moving ? 1 : 0) + 0.22 * thrown - 0.2 * windup, -0.2 * step * (moving ? 1 : 0.2), (0.05 + 0.06 * rock) * step);
  turn(p.q[at.head], (running ? -0.1 : 0.06) + 0.05 * Math.cos(phase * 2 * TAU + 0.9) + 0.2 * thrown, 0.1 * wave(phase + 0.3) + 0.22 * tic, 0.07 * wave(phase + 0.45) + 0.25 * tic + 0.07 * rock * wave(phase + 0.08));
  const flop = moving ? (running ? 0.45 : 0.18) : 0.07;
  turn(p.q[at.sprout], -flop * (0.6 + 0.4 * Math.cos(phase * 2 * TAU + 1.6)) - 0.6 * thrown + 0.3 * windup, 0, flop * 0.5 * wave(phase + 0.6));
  turn(p.q[at.sproutTip], -flop * (0.5 + 0.5 * Math.cos(phase * 2 * TAU + 2.5)) - 0.5 * thrown, 0, flop * 0.6 * wave(phase + 0.8));

  // --- The arms: they hang and swing late when it walks, reach out when it comes for someone ------------------------
  const boxed = wears(g, 'body') === 3, reach = reaching(g);
  for (let s = 0; s < 2; s++) {
    const side = s ? -1 : 1, swing = gait.swing * wave(phase + (side > 0 ? 0.5 : 0) + 0.12);
    let pitch: number, out: number, elbow: number, wrist = 0.15 * wave(phase * 2 + side * 0.2);
    if (running) {
      // Both arms ahead, clawing, never quite together.
      pitch = -1.25 + 0.22 * wave(phase + (side > 0 ? 0.15 : 0.6)); out = 0.12; elbow = -0.35 + 0.25 * wave(phase * 2 + side * 0.3); wrist = 0.5 * wave(phase * 2 + side * 0.35);
    } else if (moving) {
      // One arm reaches for what it follows, the other drags behind and swings late.
      if (side === reach) { pitch = -0.85 + 0.12 * wave(phase * 2 + 0.2) - swing * 0.15; out = 0.1; elbow = -0.55 + 0.15 * wave(phase + 0.3); wrist = 0.55 + 0.2 * wave(phase * 2 + 0.6); }
      else { pitch = -0.12 - swing * 0.75; out = 0.07; elbow = -0.2 - 0.35 * Math.max(0, -swing); wrist = 0.25 * wave(phase + 0.3); }
    }
    else { pitch = -0.04 + 0.05 * wave(phase + side * 0.2); out = 0.03 + 0.02 * wave(phase); elbow = -0.1; }
    if (strike >= 0) { pitch = lerp(pitch, 2.3, windup); pitch = lerp(pitch, -1.5, thrown); out += 0.3 * windup; elbow = lerp(elbow, -1.1, windup); elbow = lerp(elbow, -0.15, thrown); }
    // In a cardboard box its arms stay clear of it, like someone in a barrel.
    if (boxed) out += 0.46;
    // They hang from a body that rocks: plumb, not carried along with it.
    turn(p.q[s ? at.armR : at.armL], pitch, 0, side * out + 0.1 * rock * step);
    turn(p.q[s ? at.foreR : at.foreL], elbow, 0, 0);
    turn(p.q[s ? at.handR : at.handL], wrist, 0, side * 0.1);
  }
}

function flaws(g: Genome, d: Design): string[] {
  const found: string[] = [], hip = d.bones[d.at.hips].at.y;
  for (const leg of d.legs) {
    const length = d.bones[leg.lower].at.distanceTo(d.bones[leg.upper].at) + leg.end.distanceTo(d.bones[leg.lower].at);
    if (length < (hip - leg.end.y) * 1.04) found.push('jambe trop courte pour toucher le sol');
  }
  for (const tag of ['L', 'R']) if (d.bones[d.at[`hand${tag}`]].at.y < 0.08) found.push('main sous le sol');
  if (d.stride.walk < 0.25) found.push('pas trop courts pour marcher');
  if (g.morphology.girth * 2 > g.morphology.height * 0.75) found.push('plus large que haut');
  return found;
}

export const WILTED: Species = { plan: 'wilted', name: 'Flétri', schema: SCHEMA, habits: HABITS, things: THINGS, tend, correlate, design, grow, pose, flaws };
