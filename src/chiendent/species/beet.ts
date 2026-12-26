import * as THREE from 'three';
import type { BoneSpec, Design, LegSpec, LooseSpec, Motion, PartSpec, Poser, Species, Thing } from '../anatomy';
import { BAND, can, CAN_COLORS, carton, hardhat, HAT_COLORS, laid, limit, ROPE, seat, sheet, sign, SIGN_KINDS, thin, VEST_COLORS, wears, wrap, type Detail, type Habit, type Hem } from '../gear';
import type { Genome, Schema } from '../genome';
import type { Sculpt } from '../sculpt';
import { AHEAD, bind, Bulb, DUSTS, lerp, limb, mix, quality, rgb, shade, share, socket, SOILS, stream, TAU, tendril, UP, v3, type Rgb, type Skin } from './common';

/**
 * The War Beet: what the Chiendent grows when it copies something that ran on four legs. A heavy root lying on its side,
 * a crown of leaves for a mane, an underbite with stumps for tusks, a taproot for a tail. It charges straight ahead and
 * turns badly. It replaces the Uruk-hai.
 */
const SCHEMA: Schema = {
  anatomy: {
    leaves: { min: 4, max: 9, whole: true, about: 'Feuilles de la crinière' },
    tusks: { min: 0, max: 3, whole: true, about: 'Défenses : aucune, deux, une cassée, quatre petites' },
    knobs: { min: 0, max: 6, whole: true, about: 'Bosses sur l’échine' },
    hairs: { min: 0, max: 7, whole: true, about: 'Radicelles sous le ventre' },
    toes: { min: 2, max: 3, whole: true, about: 'Radicelles de chaque patte' },
  },
  morphology: {
    length: { min: 1.35, max: 2, about: 'Longueur du corps (m)' },
    girth: { min: 0.38, max: 0.56, about: 'Rayon du corps (m)' },
    belly: { min: 0.5, max: 0.72, about: 'Où le corps est le plus gros : au milieu ou aux épaules' },
    rear: { min: 1.15, max: 1.9, about: 'Arrière : en pointe ou rebondi' },
    front: { min: 1.9, max: 3, about: 'Avant : arrondi ou carré' },
    flat: { min: 0.88, max: 1.18, about: 'Plus large que haut' },
    legs: { min: 0.3, max: 0.5, about: 'Hauteur des épaules sur le rayon du corps' },
    thick: { min: 0.8, max: 1.35, about: 'Épaisseur des pattes' },
    fore: { min: 1, max: 1.35, about: 'Pattes avant plus fortes que les pattes arrière' },
    splay: { min: 0.03, max: 0.18, about: 'Écartement des pattes (m)' },
    hump: { min: -0.02, max: 0.13, about: 'Bosse des épaules' },
    nose: { min: -0.1, max: 0.08, about: 'Tête basse ou relevée' },
    jaw: { min: 0.7, max: 1.4, about: 'Mâchoire du bas' },
    tail: { min: 0.45, max: 1, about: 'Longueur de la queue' },
    mane: { min: 0.7, max: 1.4, about: 'Taille de la crinière' },
    lumps: { min: 0, max: 0.07, about: 'Bosses' },
  },
  gait: {
    stride: { min: 0.7, max: 1, about: 'Longueur des foulées' },
    lift: { min: 0.3, max: 0.7, about: 'Hauteur des pattes levées' },
    bounce: { min: 0.01, max: 0.04, about: 'Rebond au pas (m)' },
    roll: { min: 0.02, max: 0.09, about: 'Roulis au pas (rad)' },
    rock: { min: 0.08, max: 0.2, about: 'Tangage au galop (rad)' },
    leap: { min: 0.05, max: 0.15, about: 'Hauteur du bond au galop (m)' },
    whip: { min: 0.2, max: 0.9, about: 'Fouet de la queue' },
  },
  physics: {
    density: { min: 0.8, max: 1.3, about: 'Poids pour un même volume' },
    limber: { min: 0.6, max: 1.2, about: 'Souplesse des articulations' },
    spring: { min: 0.02, max: 0.15, about: 'Rebond contre le sol' },
    tone: { min: 0.5, max: 1.2, about: 'Force des réflexes après un choc' },
  },
  appearance: {
    palette: { min: 0, max: 5, whole: true, about: 'Rouge, dorée, chioggia, sucrière, noire, rose' },
    dry: { min: 0, max: 1, about: 'Desséchement' },
    mood: { min: 0.2, max: 1, about: 'Sourcils furieux' },
    brow: { min: 0.8, max: 1.5, about: 'Taille des sourcils' },
    eyes: { min: 0.7, max: 1.2, about: 'Taille des yeux' },
    wonky: { min: 0, max: 0.4, about: 'Un œil plus gros que l’autre' },
    face: { min: 0, max: 4, whole: true, optional: true, about: 'Tête : renfrognée, sourcil levé, yeux exorbités, paupières lourdes, toutes dents dehors' },
    rings: { min: 0, max: 1, about: 'Anneaux marqués' },
    dust: { min: 0, max: 5, whole: true, about: 'Poussière du désert où elle a poussé' },
  },
  behavior: {
    pace: { min: 0.9, max: 1.5, about: 'Vitesse d’errance (m/s)' },
    rush: { min: 5.4, max: 6.6, about: 'Vitesse de charge (m/s)' },
    sight: { min: 42, max: 55, about: 'Distance à laquelle elle remarque (m)' },
    agility: { min: 0.5, max: 1.1, about: 'Aisance à tourner en pleine charge' },
    temper: { min: 0, max: 1, about: 'Goût de gratter le sol avant de charger' },
  },
  gear: {
    head: { min: 0, max: 2, whole: true, optional: true, about: 'Sur la tête : rien, casque de chantier, armure de tôle' },
    back: { min: 0, max: 4, whole: true, optional: true, about: 'Sur le dos : rien, sac de farine, bidons, carton, panneau' },
    coat: { min: 0, max: 1, whole: true, optional: true, about: 'Sur le corps : rien, gilet de chantier' },
  },
};
/** What a newborn tends to have picked up: it carries, as the beasts it copies did. */
const HABITS: Record<string, Habit> = { head: { odds: 0.16 }, back: { odds: 0.24 }, coat: { odds: 0.1 } };
/** The same things by their names, in the order of the genes above. */
const THINGS: Record<string, Thing[]> = { head: ['hardhat', 'sheet'], back: ['sack', 'can', 'carton', 'sign'], coat: ['vest'] };
const SLOTS = ['back', 'head', 'coat'];

interface Palette { rear: Rgb; mid: Rgb; front: Rgb; root: Rgb; tip: Rgb; stem: Rgb; leaf: Rgb; dead: Rgb; brow: Rgb; tile: 'skin' | 'husk'; band?: Rgb; fade?: Rgb }
const palette = (rear: number, mid: number, front: number, root: number, tip: number, stem: number, leaf: number, dead: number, brow: number, tile: Palette['tile'] = 'skin'): Palette =>
  ({ rear: rgb(rear), mid: rgb(mid), front: rgb(front), root: rgb(root), tip: rgb(tip), stem: rgb(stem), leaf: rgb(leaf), dead: rgb(dead), brow: rgb(brow), tile });
const PALETTES: Palette[] = [
  palette(0x6a1f3c, 0x8c2a4a, 0x7a2440, 0x4d2030, 0xb98a80, 0xb02a5a, 0x3f6a34, 0x8a5a34, 0x2e1220), // red
  palette(0xc98a2c, 0xdca43a, 0xc7902e, 0x8a5a26, 0xe0c890, 0xd9a03a, 0x5a8038, 0xa8793c, 0x5a3516), // golden
  { ...palette(0xb3475f, 0xcf6f82, 0xc0586c, 0x7a3444, 0xe8c8c0, 0xc2456a, 0x4a7a3a, 0x94643a, 0x4a1f2c), band: rgb(0xf0dcd0) }, // chioggia
  palette(0xcbbf9a, 0xded3ae, 0xc9bc94, 0x8a7a58, 0xe8dfc4, 0xb8c078, 0x5f8a3c, 0xa88a48, 0x4f432e, 'husk'), // sugar beet
  // The black one dries to a dusty mauve: straw over it turns it into a brown barrel.
  { ...palette(0x34213c, 0x52305a, 0x43284c, 0x281a2c, 0x9a7f92, 0xa82a6e, 0x3f6a38, 0x70553a, 0x140b16), fade: rgb(0x6f5878) }, // black
  palette(0xc2567a, 0xe07a9a, 0xcc5f84, 0x8a3a54, 0xf0c8d0, 0xd8487a, 0x4f8040, 0x9a6a3a, 0x561c34), // pink
];
const STRAW = rgb(0xbfa56a), DARK = rgb(0x1a1012), GLINT = rgb(0xf0d8a0), IVORY = rgb(0xe6dcc0);

function tend(g: Genome): void {
  const m = g.morphology, heavy = share(m.girth, 0.38, 0.56);
  // A bigger body stands on thicker legs, runs a little slower and turns worse.
  m.thick = lerp(m.thick, 0.85 + 0.5 * heavy, 0.5);
  g.behavior.rush = lerp(g.behavior.rush, 6.5 - 1 * heavy, 0.5);
  g.behavior.agility = lerp(g.behavior.agility, 1.05 - 0.5 * heavy, 0.5);
  g.gait.leap = lerp(g.gait.leap, 0.14 - 0.07 * heavy, 0.4);
  thin(g, HABITS, SCHEMA.gear);
}

function correlate(g: Genome): void {
  const m = g.morphology;
  // Never so long that it looks like a sausage, never so short that the legs touch.
  m.length = Math.max(m.girth * 2.9, Math.min(m.length, m.girth * 3.9));
  if (g.gear) limit(g, SLOTS);
}

/** The body, the same for the bones and for the skin. */
function trunk(g: Genome) {
  const m = g.morphology, shoulder = m.legs * m.girth * 2.2, height = shoulder + m.girth * 0.55;
  const rear = v3(0, height + 0.02, -m.length / 2), front = v3(0, height + m.nose, m.length / 2);
  const bulb = new Bulb({ bottom: rear, top: front, bow: v3(0, m.hump, 0), radius: m.girth, belly: m.belly, low: m.rear, high: m.front, flat: m.flat }, UP);
  return { bulb, height };
}
const FORE = 0.69, HIND = 0.3;
/** Which bone carries the skin, along the body. */
const skinOf = (at: Record<string, number>) => (t: number): Skin =>
  t < 0.42 ? bind(at.body) : t < 0.58 ? { a: at.body, b: at.chest, w: (t - 0.42) / 0.16 } : t < 0.7 ? bind(at.chest) : t < 0.84 ? { a: at.chest, b: at.head, w: (t - 0.7) / 0.14 } : bind(at.head);
/** How much bigger than a man's its hard hat is. */
const HAT = 1.35;
/** The hard hat: on top of its head, behind the brow, small on a head that size and never straight. */
function helmet(g: Genome) {
  const { bulb } = trunk(g), rng = stream(g, 'hat'), out = bulb.normal(0.875, 0), yaw = rng.bell() * 0.6;
  return { at: bulb.surface(0.875, 0).addScaledVector(out, -0.035), up: out.clone().lerp(UP, 0.35).add(v3(rng.range(-0.12, 0.12), 0, rng.range(-0.04, 0.1))).normalize(), front: v3(Math.sin(yaw), 0, Math.cos(yaw)), tint: rng.int(0, 2) };
}
/** What stands on its back: a box that rides there, or a road sign stuck in it. */
function burden(g: Genome) {
  const { bulb } = trunk(g), rng = stream(g, 'load'), k = g.morphology.girth / 0.45, side = rng.sign();
  const up = bulb.normal(0.46, 0), half: [number, number, number] = [0.25 * k, 0.16 * k, 0.21 * k];
  const lean = v3(side * 0.22, 1, -0.3).normalize();
  return { box: { at: bulb.surface(0.46, 0).addScaledVector(up, half[1] * 0.78), up, half }, post: { at: bulb.surface(0.52, side * 0.3).addScaledVector(lean, -0.12), up: lean, length: 0.8 } };
}
/** How thick a leg is at its end, in times 0.1 m, and how high its ankle stands: the hoof under it is as tall as it is wide. */
const stump = (g: Genome, fore: boolean) => Math.min(2.1, g.morphology.thick * (fore ? g.morphology.fore : 1) * g.morphology.girth / 0.38);
const ankle = (g: Genome, fore: boolean) => Math.min(0.16, Math.max(0.06, 0.075 * stump(g, fore)));
/** Which leg comes down when, in one stride: front left, front right, hind left, hind right. */
const WALK = [0.25, 0.75, 0, 0.5], GALLOP = [0.5, 0.62, 0, 0.1];
/**
 * The share of a stride each foot spends on the ground. Its legs are short: at a gallop it bounds, a foot touches for a
 * fifth of the stride and all four are in the air twice, stretched after the hind legs push and gathered after the front ones.
 */
const DUTY = { walk: 0.66, chase: 0.22 };
/** How far its legs are stretched under it when it charges, of their length: it stands on bent legs and runs up on them. */
const UPRIGHT = 0.86;
/** How far a leg stretches, of its length: the rest keeps the knee bent. */
const STRETCH = 0.97;

function design(g: Genome): Design {
  const m = g.morphology, { bulb } = trunk(g), bones: BoneSpec[] = [], at: Record<string, number> = {};
  const bone = (name: string, parent: number, where: THREE.Vector3) => { at[name] = bones.length; bones.push({ name, parent, at: where }); return at[name]; };
  bone('root', -1, v3());
  bone('body', 0, bulb.center(0.36));
  bone('chest', 1, bulb.center(0.6));
  bone('head', 2, bulb.center(0.8));
  const [jawAt, jawAround] = bulb.cap(0, -0.5);
  bone('jaw', at.head, bulb.surface(jawAt - 0.06, jawAround, v3(), -0.35));
  const crest = bulb.surface(0.74, 0);
  bone('mane', at.chest, crest);
  bone('maneTip', at.mane, crest.clone().add(v3(0, 0.22, -0.16)));
  // The tail: up from the rump, then trailing.
  const rump = bulb.center(0.03), reach = m.tail * m.length * 0.62;
  const tail = [rump, rump.clone().add(v3(0, 0.1, -0.34).multiplyScalar(reach)), rump.clone().add(v3(0, 0.06, -0.7).multiplyScalar(reach)), rump.clone().add(v3(0, -0.06, -1).multiplyScalar(reach))];
  bone('tail1', at.body, tail[0]);
  bone('tail2', at.tail1, tail[1]);
  bone('tail3', at.tail2, tail[2]);
  bone('tailTip', at.tail3, tail[3]);

  const legs: LegSpec[] = [];
  for (const [name, along, parent, pole, k] of [['fore', FORE, at.chest, -1, 0], ['hind', HIND, at.body, 1, 2]] as const) for (const side of [1, -1]) {
    const tag = `${name}${side > 0 ? 'L' : 'R'}`, theta = -side * 2.25, hoof = ankle(g, name === 'fore');
    const socketAt = bulb.center(along).lerp(bulb.surface(along, theta), 0.72), drop = socketAt.y - hoof;
    const foot = v3(socketAt.x + side * m.splay, hoof, socketAt.z + (pole < 0 ? 0.04 : -0.04));
    // Crouched: a third longer than the height it holds, so that it can reach far when it runs.
    const knee = socketAt.clone().lerp(foot, 0.5).add(v3(side * 0.12 * drop, 0, pole * 0.42 * drop));
    const upper = bone(`${tag}Thigh`, parent, socketAt), lower = bone(`${tag}Shin`, upper, knee), end = bone(`${tag}Foot`, lower, foot);
    legs.push({ upper, lower, foot: end, end: foot, pole: v3(side * 0.3, 0, pole).normalize(), side, beat: WALK[k + (side > 0 ? 0 : 1)] });
  }

  // What a hard enough hit takes off it: its hat, the box or the sign on its back.
  const shed: LooseSpec[] = [];
  if (wears(g, 'head') === 1) {
    const hat = helmet(g);
    bone('hat', at.head, hat.at);
    shed.push({ name: 'hat', bone: at.hat, at: hat.at.clone().addScaledVector(hat.up, 0.07 * HAT), axis: hat.up, half: 0.07 * HAT, radius: 0.16 * HAT, mass: 0.5, hold: 4 });
  }
  if (wears(g, 'back') === 3) {
    const { box } = burden(g);
    bone('load', at.body, box.at);
    shed.push({ name: 'load', bone: at.load, at: box.at, axis: box.up, half: box.half[1], radius: box.half[0], mass: 3, hold: 6 });
  } else if (wears(g, 'back') === 4) {
    const { post } = burden(g);
    bone('load', at.body, post.at);
    shed.push({ name: 'load', bone: at.load, at: post.at.clone().addScaledVector(post.up, post.length * 0.55), axis: post.up, half: post.length * 0.55, radius: 0.05, mass: 3, hold: 5 });
  }
  const volume = (4 / 3) * Math.PI * m.girth * m.girth * m.flat * (m.length / 2) * 0.6, mass = 30 + 420 * volume * g.physics.density;
  const loose = g.physics.limber, parts: PartSpec[] = [];
  const part = (name: string, from: string, tip: THREE.Vector3, radius: number, parent: number, weight: number, role: PartSpec['role'], side: number, joint?: PartSpec['joint'], reflex?: PartSpec['reflex']) =>
    parts.push({ name, bone: at[from], tip, radius, parent, mass: mass * weight, role, side, joint, reflex }) - 1;
  // One solid root: it does not fold, it rolls.
  const core = part('body', 'body', bulb.center(0.84), m.girth * 0.84, -1, 0.8, 'core', 0);
  for (const leg of legs) {
    const name = bones[leg.upper].name.replace('Thigh', ''), front = name.startsWith('fore'), r = 0.085 * m.thick * (front ? m.fore : 1);
    const upper = part(`${name}Thigh`, `${name}Thigh`, bones[leg.lower].at, r, core, 0.03, 'leg', leg.side, { kind: 'ball', cone: 0.8 * loose, twist: 0.4 }, { want: v3(0.25, -1, front ? 0.5 : -0.5), wave: 0.6 });
    part(`${name}Shin`, `${name}Shin`, leg.end, r * 0.85, upper, 0.02, 'leg', leg.side, { kind: 'hinge', most: 1.9 }, { bend: 0.5, wave: 0.6 });
  }
  const first = part('tail1', 'tail1', tail[2], 0.05, core, 0.012, 'tail', 0, { kind: 'ball', cone: 1.1 * loose, twist: 0.5 }, { want: v3(0, 0.4, -1), wave: 0.8 });
  part('tail3', 'tail3', tail[3], 0.03, first, 0.008, 'tail', 0, { kind: 'ball', cone: 1.2 * loose, twist: 0.5 }, { wave: 0.8 });

  // How far a foot can stay on the ground while the body goes over it, if the body comes down by `give` of the height of
  // the hip at each end: the shortest of the four legs decides.
  // What is left to the pose: the body comes down by what its legs ask for, see `pose`.
  const cover = (give: number) => Math.min(...legs.map((leg) => {
    const hip = bones[leg.upper].at, most = STRETCH * (bones[leg.lower].at.distanceTo(hip) + leg.end.distanceTo(bones[leg.lower].at));
    const flat = Math.sqrt(Math.max(1e-4, most * most - ((hip.y - leg.end.y) * (1 - give)) ** 2));
    return 1.84 * (Math.sqrt(Math.max(1e-4, flat * flat - (leg.end.x - hip.x) ** 2)) - Math.abs(leg.end.z - hip.z));
  }));
  const walk = Math.min(g.gait.stride * m.length * 0.75, cover(0.04 + 2 * g.gait.bounce) / DUTY.walk);
  const rise = Math.max(0, Math.min(...legs.map((leg) => {
    const hip = bones[leg.upper].at, most = UPRIGHT * (bones[leg.lower].at.distanceTo(hip) + leg.end.distanceTo(bones[leg.lower].at));
    return Math.sqrt(Math.max(0, most * most - (leg.end.x - hip.x) ** 2 - (leg.end.z - hip.z) ** 2)) - (hip.y - leg.end.y);
  })));
  return {
    plan: 'beet', bones, legs, parts, at, mass, loose: shed,
    tall: bulb.center(0.7).y + m.girth + 0.25 * m.mane, wide: m.girth * m.flat + m.splay, long: m.length / 2,
    heart: bulb.center(0.55),
    // When it charges its legs go as fast as they are short: three to four strides a second, each as long as that leaves,
    // and no longer than its legs can hold the ground for.
    stride: { walk, chase: Math.min((g.behavior.rush * (0.5 + 0.6 * g.gait.stride)) / (3.4 * Math.sqrt(0.3 / (bones[legs[0].upper].at.y - legs[0].end.y))), cover(0.1) / DUTY.chase) },
    rise,
    acts: { idle: 4.5, roar: 1.7, attack: 0.9, blow: 0.42 },
  };
}

function* grow(g: Genome, d: Design, s: Sculpt, detail: number, thrift = 0): Generator<void, void, void> {
  const m = g.morphology, a = g.anatomy, look = g.appearance, q = quality(detail, thrift), { bulb } = trunk(g), at = d.at, R = m.girth;
  const pal = PALETTES[look.palette], dry = look.dry, rng = stream(g, 'skin');
  const pale = (c: Rgb) => mix(c, pal.fade ?? STRAW, 0.35 * dry);
  const rear = pale(pal.rear), mid = pale(pal.mid), front = pale(pal.front), leafColor = mix(pal.leaf, pal.dead, 0.2 + 0.7 * dry);

  // --- The body: one root, rings around it ----------------------------------------------------------------------------
  const skinAt = skinOf(at);
  const plain = (t: number): Rgb => t < 0.5 ? mix(mix(rear, pal.root, 0.35), mid, t / 0.5) : mix(mid, front, (t - 0.5) / 0.5);
  // The chioggia shows its rings on the outside too.
  const tone = (t: number): Rgb => pal.band ? mix(plain(t), pal.band, 0.75 * (0.5 + 0.5 * Math.sin(t * 46)) ** 2 * (0.4 + 0.6 * look.rings)) : plain(t);
  s.tube(bulb.stations(q.rings(pal.band ? 34 : 24), skinAt, tone, 0.02, 0.975), {
    sides: q.sides(22), tile: pal.tile, turned: true, around: 2, along: 2, up: UP, steady: true, bulge: 0.35,
    lumps: m.lumps, grain: 4.5, seed: g.seed,
  });
  yield;

  // --- The face, on the blunt end: small furious eyes under one heavy brow, a jaw that juts out ---------------------------
  const head = bind(at.head), jaw = bind(at.jaw);
  // Five ways of being in a bad mood: scowling, one brow up, eyes popping, heavy lids, all teeth out.
  const face = look.face ?? 0;
  if (q.mid) {
    for (const side of [1, -1]) {
      const raised = face === 1 && side > 0, wide = face === 2 ? 1.38 : face === 1 ? (raised ? 1.22 : 0.86) : 1;
      const size = 0.15 * R * look.eyes * (1 + side * look.wonky) * wide, [es, et] = bulb.cap(side * 0.4, face === 2 ? 0.23 : 0.2), p = bulb.surface(es, et), n = bulb.normal(es, et);
      socket(s, { at: p, out: n, size, skin: head, sides: q.sides(10), dark: DARK, light: GLINT, pupil: face === 2 ? 0.17 : 0.3, stray: face === 2 ? [-side * 0.1, 0.04] : face === 3 ? [-side * 0.2, -0.4] : [-side * 0.25, -0.1] });
      if (face === 3) {
        // The lid comes down over half of the eye.
        const across = v3().crossVectors(UP, n).normalize(), upward = v3().crossVectors(n, across);
        s.blob(p.clone().addScaledVector(upward, size * 0.52).addScaledVector(n, size * 0.02), across.multiplyScalar(size * 1.08), size * 0.66, shade(front, 0.86), head, { sides: q.sides(8), rings: 3, tile: 'plain', bulge: 0.4 });
      }
      // The brow comes down to the middle: it never looks anything but angry.
      const low = 0.2 + 0.17 * look.eyes - 0.14 * look.mood, thick = 0.075 * R * look.brow * (face === 2 ? 0.8 : face === 3 ? 1.15 : 1);
      const line = raised ? [[0.16, 0.5], [0.44, 0.7], [0.76, 0.52]]
        : face === 2 ? [[0.2, 0.58], [0.44, 0.7], [0.7, 0.64]]
        : face === 3 ? [[0.1, 0.43], [0.42, 0.5], [0.78, 0.4]]
        : [[0.1, low - (face === 4 ? 0.05 : face === 1 ? 0.03 : 0)], [0.42, 0.43 + 0.05 * look.brow + (face === 4 ? 0.04 : 0)], [0.76, 0.36 + 0.1 * look.mood + (face === 4 ? 0.08 : 0)]];
      const pts = line.map(([u, v]) => { const [bs, bt] = bulb.cap(side * u, v); return bulb.surface(bs, bt, v3(), 0.07); });
      limb(s, { joints: pts, bones: [at.head, at.head], radii: [thick * 1.25, thick * 1.1, thick * 0.55], colors: [pal.brow, pal.brow, shade(pal.brow, 1.35)], sides: q.sides(7), rings: q.rings(3), look: { start: 'point', rooted: 0, tile: 'bark', bulge: 0.9 } });
    }
  }
  // The mouth: a dark gash, and under it a lip that sticks out further than the rest of the face.
  const gash: THREE.Vector3[] = [], lip: THREE.Vector3[] = [], n = q.fine ? 8 : 5, width = 0.62, level = -0.3;
  // A sneer lifts one corner, a slack mouth lets the other hang, a mouth that shouts or shows its teeth gapes.
  const gape = face === 2 ? 1.75 : face === 4 ? 1.45 : 1;
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * 2 * width, sag = 0.1 * (1 - (u / width) ** 2) * (face === 3 ? 1.9 : 1);
    const skew = face === 1 ? 0.1 * (u / width) : face === 3 ? -0.07 * Math.max(0, -u / width) : 0, drop = face === 2 ? 0.07 : face === 4 ? 0.04 : 0;
    const [gs, gt] = bulb.cap(u, level + sag * 0.3 + skew), [ls, lt] = bulb.cap(u * 1.08, level - 0.17 * m.jaw + sag * 0.2 - 0.02 + skew - drop);
    gash.push(bulb.surface(gs, gt, v3(), 0.015));
    lip.push(bulb.surface(ls, lt, v3(), 0.02 + 0.2 * m.jaw * (1 - 0.5 * (u / width) ** 2)));
  }
  if (q.mid) s.tube(gash.map((p, i) => ({ at: p, r: (0.085 * R * Math.sin(Math.PI * (i + 0.6) / (n + 1.2)) + 0.006) * gape, flat: 0.45, skin: head, color: DARK })), { sides: q.sides(6), tile: 'hollow', bulge: 0.5, up: AHEAD, steady: true });
  s.tube(lip.map((p, i) => ({ at: p, r: 0.105 * R * m.jaw * (0.45 + 0.55 * Math.sin(Math.PI * (i + 0.5) / (n + 1))), skin: i === 0 || i === n ? { a: at.head, b: at.jaw, w: 0.5 } : jaw, color: mix(front, pal.root, 0.35) })), { sides: q.sides(7), tile: 'plain', bulge: 0.8, up: AHEAD, steady: true, lumps: 0.06, grain: 14, seed: g.seed });
  const stub = (u: number, length: number, r: number, flat: boolean, tilt = 0.5) => {
    const [ts, tt] = bulb.cap(u, level - 0.1 * m.jaw), base = bulb.surface(ts, tt, v3(), 0.16 * m.jaw);
    tendril(s, { base, dir: v3(u * tilt, 1, 0.35), droop: v3(0, 0.2, -1), bend: 0.5, length, r, tip: flat ? r * 0.72 : 0.006, skin: jaw, color: mix(IVORY, pal.tip, 0.4), end: IVORY, sides: q.sides(flat ? 5 : 6), rings: q.fine && !flat ? 3 : 2, look: { rooted: 0.3, tile: 'plain', end: flat ? 'flat' : 'point' } });
  };
  if (a.tusks && q.mid) {
    // Tusks like a boar's: out of the corners of its mouth, then up and back along its cheeks.
    const size = R / 0.38, scale = a.tusks === 3 ? 0.68 : 1;
    for (const side of [1, -1]) {
      const broken = a.tusks === 2 && side < 0, [ts, tt] = bulb.cap(side * 0.6, level - 0.07 * m.jaw + (face === 1 ? side * 0.09 : 0)), base = bulb.surface(ts, tt, v3(), 0.1 * m.jaw);
      tendril(s, {
        base, dir: v3(side * 0.8, 0.3, 0.55), droop: v3(-side * 0.3, 1, -0.3), bend: 1.3, length: (broken ? 0.11 : 0.3) * size * scale, r: 0.05 * size * scale, tip: broken ? 0.036 * size * scale : 0.006,
        skin: jaw, color: mix(IVORY, pal.tip, 0.5), end: IVORY, sides: q.sides(7), rings: q.fine ? 5 : 3, look: { rooted: 0.3, tile: 'plain', end: broken ? 'flat' : 'point', bulge: 0.6 },
      });
    }
    if (a.tusks === 3) for (const u of [-0.22, 0.22]) stub(u, 0.1 * size, 0.026 * size, false);
  }
  // All teeth out: a row of square ones standing on its lower lip, never two the same height.
  if (face === 4 && q.mid) {
    const teeth = q.fine ? 6 : 4, size = R / 0.38, bite = stream(g, 'teeth');
    for (let k = 0; k < teeth; k++) {
      const u = ((k + 0.5) / teeth - 0.5) * 0.8;
      if (a.tusks === 3 && Math.abs(Math.abs(u) - 0.22) < 0.06) { bite.range(0, 1); continue; }
      stub(u, bite.range(0.05, 0.085) * size, 0.027 * size, true, 0.15);
    }
  }
  yield;

  // --- The legs: stumps, the front ones heavier ------------------------------------------------------------------------
  for (const leg of d.legs) {
    const name = d.bones[leg.upper].name, isFore = name.startsWith('fore'), thick = stump(g, isFore);
    const hip = d.bones[leg.upper].at, knee = d.bones[leg.lower].at, foot = leg.end, anchor = bind(isFore ? at.chest : at.body);
    const inside = hip.clone().lerp(bulb.center(isFore ? FORE : HIND), 0.3);
    // A shoulder, a haunch: round on its flank, and it rolls under the skin when the leg goes.
    if (q.mid) {
      const along = isFore ? FORE : HIND, out = hip.clone().sub(bulb.center(along)).normalize(), down = knee.clone().sub(hip).normalize();
      const middle = hip.clone().lerp(knee, 0.2).addScaledVector(out, 0.035 * thick);
      // Never longer than the thigh it sits on, and never down to the ground on short legs.
      let half = Math.min(0.19 * thick, 0.62 * hip.distanceTo(knee)), round = Math.min(0.168 * thick, 1.6 * half);
      const reach = Math.hypot(half * down.y, round), most = middle.y - 0.06;
      if (reach > most) { half *= most / reach; round *= most / reach; }
      s.blob(middle, down.multiplyScalar(half), round, mix(tone(along), pal.root, 0.22),
        { a: isFore ? at.chest : at.body, b: leg.upper, w: 0.7 }, { sides: q.sides(9), rings: 3, tile: pal.tile, bulge: 0.5, tip: mix(tone(along), pal.root, 0.5) });
    }
    // Where it enters the hoof the leg is cut across, and the low side of that cut stays above the ground.
    const slant = Math.hypot(foot.x - knee.x, foot.z - knee.z) / foot.distanceTo(knee), cut = Math.min(0.1 * thick, (foot.y - 0.01) / Math.max(0.1, slant));
    limb(s, {
      joints: [inside, knee, foot], bones: [leg.upper, leg.lower], radii: [0.13 * thick, 0.09 * thick, cut], colors: [mix(tone(isFore ? FORE : HIND), pal.root, 0.35), pal.root, shade(pal.root, 0.85)],
      sides: q.sides(9), rings: q.rings(4), knuckle: 0.25, haunch: 0.6, wobble: 0.015, seed: g.seed + leg.upper, anchor,
      look: { end: 'flat', bulge: 0.6, lumps: 0.07, grain: 10, seed: g.seed + leg.upper },
    });
    // The hoof: a stump cut flat, that stays level on the ground whatever the leg does above it.
    const sole = v3(foot.x, 0.012, foot.z), r = 0.1 * thick, hard = bind(leg.foot), dark = shade(pal.root, 0.62);
    s.tube([
      { at: foot.clone().add(v3(0, 0.3 * r, 0)), r: 0.82 * r, skin: hard, color: shade(pal.root, 0.85) },
      ...(q.fine ? [{ at: foot.clone().lerp(sole, 0.45), r: 1.14 * r, skin: hard, color: shade(pal.root, 0.75) }] : []),
      { at: sole, r: 1.22 * r, skin: hard, color: dark },
    ], { sides: q.sides(8), tile: 'bark', start: 'point', end: 'flat', bulge: 0.5, rooted: 0, lumps: 0.05, grain: 12, seed: g.seed + leg.foot });
    if (q.mid) for (let k = 0; k < a.toes; k++) {
      const fan = (k / (a.toes - 1) - 0.5) * 1.7, size = 0.04 * thick;
      tendril(s, { base: v3(foot.x, 0.02 + size, foot.z), dir: v3(Math.sin(fan) + leg.side * 0.2, -0.1, Math.cos(fan)), droop: UP, bend: 0.4, length: 0.16 * thick, r: size, tip: 0.012, skin: hard, color: shade(pal.root, 0.9), end: pal.tip, sides: q.sides(5), rings: 2, look: { rooted: 0.2 } });
    }
  }
  yield;

  // --- The tail: the taproot, with the hairs it had in the ground --------------------------------------------------------
  {
    const names = ['tail1', 'tail2', 'tail3'], joints = [bulb.center(0.1), ...names.slice(1).map((name) => d.bones[at[name]].at), d.bones[at.tailTip].at];
    limb(s, {
      joints, bones: names.map((name) => at[name]), radii: [bulb.radius(0.1) * 0.9, 0.06 * R / 0.38, 0.036 * R / 0.38, 0.012], colors: [tone(0.06), mix(rear, pal.root, 0.6), pal.root, pal.tip],
      sides: q.sides(8), rings: q.rings(4), wobble: 0.02, seed: g.seed + 3, anchor: bind(at.body), blend: 0.4, look: { end: 'point', bulge: 2, rooted: 0 },
    });
    if (q.fine) for (let k = 0; k < 4; k++) {
      const t = 0.3 + 0.17 * k, base = d.bones[at.tail2].at.clone().lerp(d.bones[at.tail3].at, (t - 0.3) / 0.6);
      tendril(s, { base, dir: v3(rng.range(-1, 1), rng.range(-1, 0.4), -0.4), droop: v3(0, -1, 0), bend: 0.8, length: rng.range(0.07, 0.15), r: 0.009, skin: bind(at.tail2), color: pal.root, end: pal.tip, sides: 4, rings: 2 });
    }
  }
  yield;

  // --- The mane: beet leaves on long stems, thrown back over the shoulders ----------------------------------------------
  const count = q.fine ? a.leaves : q.mid ? Math.ceil(a.leaves * 0.6) : 3, size = m.mane * R / 0.38, sway = (t: number): Skin => t < 0.25 ? { a: at.chest, b: at.mane, w: t * 4 } : { a: at.mane, b: at.maneTip, w: Math.min(1, (t - 0.25) * 1.6) };
  for (let k = 0; k < count; k++) {
    const spread = count > 1 ? k / (count - 1) - 0.5 : 0, row = k % 2, along = 0.74 - 0.07 * row + rng.range(-0.02, 0.02), theta = spread * 1.5 + rng.range(-0.08, 0.08);
    const base = bulb.surface(along, theta, v3(), -0.05), out = bulb.normal(along, theta);
    s.leaf({
      base, dir: out.clone().add(v3(0, 0.25, -0.5 - 0.35 * row)), face: v3(0, 0.35, 1).addScaledVector(out, 0.3), length: (0.56 + 0.22 * row) * size * rng.range(0.8, 1.15), width: 0.43 * size * rng.range(0.85, 1.2),
      rows: q.fine ? 7 : q.mid ? 5 : 3, bend: 1.5 * rng.range(0.8, 1.25), curl: 1, fold: 0.42,
      // A beet leaf: broad, its edge waving, a red rib down the middle of it.
      ruffle: q.mid ? 0.2 : 0, waves: 2.3, vein: pal.stem,
      color: pal.stem, ramp: (t) => t < 0.3 ? pal.stem : mix(mix(pal.stem, leafColor, Math.min(1, (t - 0.3) / 0.12)), pal.dead, (0.2 + 0.6 * dry) * Math.max(0, (t - 0.6) / 0.4)), skin: sway,
      // A long stem, then the blade.
      shape: (t) => t < 0.26 ? 0.1 : 0.1 + 0.9 * Math.sin(Math.PI * ((t - 0.26) / 0.74) ** 0.72) ** 0.5,
    });
  }
  yield;

  // --- What it has picked up along the roads -------------------------------------------------------------------------------
  outfit(g, d, s, q);
  yield;

  // --- Knobs along the spine, rootlets under the belly: only from close ---------------------------------------------------
  if (q.fine) {
    for (let k = 0; k < a.knobs; k++) {
      const t = 0.18 + (0.44 * k) / Math.max(1, a.knobs - 1) + rng.range(-0.02, 0.02), theta = rng.range(-0.35, 0.35), p = bulb.surface(t, theta), n2 = bulb.normal(t, theta), r = rng.range(0.03, 0.055) * R / 0.38;
      s.blob(p, n2.clone().multiplyScalar(r * 0.7), r, shade(tone(t), 0.72), skinAt(t), { sides: 6, rings: 2, tile: pal.tile, bulge: 0.9 });
    }
    for (let k = 0; k < a.hairs; k++) {
      const t = rng.range(0.15, 0.6), theta = Math.PI + rng.range(-0.7, 0.7), p = bulb.surface(t, theta, v3(), -0.08);
      tendril(s, { base: p, dir: v3(rng.range(-0.3, 0.3), -1, rng.range(-0.5, 0.1)), droop: v3(0, -0.2, -1), bend: rng.range(0.3, 1), length: rng.range(0.08, 0.2), r: 0.012, skin: skinAt(t), color: pal.root, end: pal.tip, sides: 4, rings: 3, floor: 0 });
    }
  }
  s.weather({ soil: SOILS[look.dust], dust: DUSTS[look.dust], seed: g.seed, reach: 0.24, amount: 0.55 + 0.4 * dry });
}

/** Everything it wears and carries, into the same mesh as the rest of it. */
function outfit(g: Genome, d: Design, s: Sculpt, q: Detail): void {
  const at = d.at, { bulb } = trunk(g), R = g.morphology.girth, rng = stream(g, 'gear'), skinAt = skinOf(at), head = wears(g, 'head'), back = wears(g, 'back');
  if (wears(g, 'coat')) {
    // A work vest thrown over its back like a rug, open under the belly.
    const o = VEST_COLORS[rng.int(0, 1)], from = 0.34, span = 0.3, lift = 0.058, row = (share: number, color: Rgb, off = 0): Hem => ({ s: from + share * span, lift: lift + off, color });
    const rows: Hem[] = q.fine
      ? [{ s: from - 0.012, lift: 0.004, color: shade(o, 0.45), shut: -1 }, row(0, shade(o, 0.6)), row(0.05, o), row(0.2, o), row(0.2, BAND, 0.004), row(0.36, BAND, 0.004), row(0.36, o), row(0.64, o), row(0.64, BAND, 0.004), row(0.8, BAND, 0.004), row(0.8, o), row(0.95, o), row(1, shade(o, 0.6)), { s: from + span + 0.012, lift: 0.004, color: shade(o, 0.45), shut: 1 }]
      : q.mid ? [row(0, o), row(0.2, o), row(0.2, BAND), row(0.36, BAND), row(0.36, o), row(1, o)] : [row(0, o), row(0.28, BAND), row(1, o)];
    wrap(s, bulb, rows, { from: -2.1, to: 2.1, cols: q.fine ? 11 : q.mid ? 7 : 5, skin: skinAt });
  }
  if (head === 1) {
    const hat = helmet(g);
    // On a head that size a hat is lost: this one was made for a bigger skull than a man's.
    const f = seat(hat.at, hat.up, hat.front, bind(at.hat));
    for (const axis of [f.x, f.y, f.z]) axis.multiplyScalar(HAT);
    hardhat(s, f, q, HAT_COLORS[hat.tint]);
  } else if (head === 2) {
    // Sheets of metal bolted where the horned ones wore iron: on its brow, on its shoulders.
    const [fs, ft] = bulb.cap(0, 0.74);
    sheet(s, laid(bulb.surface(fs, ft, v3(), 0.045), bulb.normal(fs, ft), UP, bind(at.head)), 0.52 * R, 0.25 * R, undefined, 0.34, q.fine);
    if (q.mid) for (const side of [1, -1]) sheet(s, laid(bulb.surface(0.63, side * 0.95, v3(), 0.035), bulb.normal(0.63, side * 0.95), bulb.tangent(0.63), bind(at.chest)), 0.38 * R, 0.42 * R, rng.chance(0.5) ? rgb(0x7a4a34) : rgb(0x8c6648), 0.3, q.fine);
  }
  const rope = (along: number, from: number, to: number) => { if (q.mid) wrap(s, bulb, [{ s: along - 0.012, lift: 0.03, color: ROPE }, { s: along + 0.012, lift: 0.03, color: shade(ROPE, 1.15) }], { from, to, cols: q.fine ? 10 : 6, skin: skinAt, tile: 'bark' }); };
  if (back === 1) {
    // A sack of flour slung across its back, sagging on both sides.
    const along = 0.45, n = q.fine ? 7 : q.mid ? 5 : 3, cloth = rgb(0xc9b27e), line = rgb(0x34527a), k = R / 0.45;
    s.tube(Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1), theta = (u - 0.5) * 2.5, fat = Math.sin(Math.PI * (0.12 + 0.76 * u)) ** 0.5;
      return { at: bulb.surface(along, theta, v3(), 0.015).addScaledVector(bulb.normal(along, theta), 0.105 * k * fat), r: 0.26 * k * fat, flat: 0.5, skin: skinAt(along), color: n > 3 && (i === 1 || i === n - 2) ? line : cloth };
    }), { sides: q.fine ? 8 : q.mid ? 6 : 4, tile: 'husk', up: AHEAD, steady: true, start: 'point', end: 'point', bulge: 0.5, rooted: 0, around: 2, along: 3 });
  } else if (back === 2) {
    // Two jerrycans, one on each flank, on a rope over its back.
    const first = rng.int(0, 2);
    [1, -1].forEach((side, i) => {
      // Flat against its flank, hanging from the strap: not standing in the air beside it.
      const out = bulb.normal(0.46, side * 1.25);
      can(s, laid(bulb.surface(0.46, side * 1.25).addScaledVector(out, 0.088), out, UP, skinAt(0.46)), q, CAN_COLORS[(first + i) % 3]);
    });
    if (q.mid) wrap(s, bulb, [{ s: 0.46 - 0.028, lift: 0.028, color: shade(ROPE, 0.8) }, { s: 0.46, lift: 0.04, color: ROPE }, { s: 0.46 + 0.028, lift: 0.028, color: shade(ROPE, 1.1) }], { from: -1.5, to: 1.5, cols: q.fine ? 12 : 7, skin: skinAt, tile: 'bark' });
  } else if (back === 3) {
    const { box } = burden(g);
    carton(s, seat(box.at, box.up, AHEAD, bind(at.load)), q, box.half, [rng.next(), rng.next(), rng.next(), rng.next()], true);
    rope(0.46, 0.45, TAU - 0.45);
  } else if (back === 4) {
    const { post } = burden(g);
    sign(s, seat(post.at, post.up, AHEAD, bind(at.load)), q, rng.int(0, SIGN_KINDS - 1), post.length, g.seed);
  }
}

const E = new THREE.Euler(), FEET = [v3(), v3(), v3(), v3()], HOLD = [0, 0, 0, 0], NEED = new THREE.Vector2();
const turn = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(E.set(x, y, z));
const wave = (x: number) => Math.sin(x * TAU);
/** One bound of a stride: 1 at the phase `middle`, 0 from `half` of a stride away from it, and round at the top. */
const bound = (phase: number, middle: number, half: number) => Math.max(0, 1 - ((Math.abs(((phase - middle + 1.5) % 1) - 0.5)) / half) ** 2) ** 2;
const ease = (t: number) => t * t * (3 - 2 * t);
const window01 = (t: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))));

function pose(p: Poser, g: Genome, motion: Motion): void {
  const { design: d } = p, { at, legs } = d, gait = g.gait, { mode, phase } = motion;
  p.rest();
  const moving = mode === 'walk' || mode === 'chase', charging = mode === 'chase';
  const duty = charging ? DUTY.chase : DUTY.walk, stride = charging ? d.stride.chase : d.stride.walk, cover = moving ? stride * duty : 0;
  const act = mode === 'attack' ? phase * d.acts.attack : mode === 'roar' ? phase * d.acts.roar : -1;
  // The blow: it gathers itself, then throws its head up and forward.
  // It gathers itself as far down as its jaw has room above the ground.
  const room = Math.min(1, Math.max(0.6, (d.bones[at.jaw].at.y - 0.05) / 0.3));
  const gather = mode === 'attack' ? room * window01(act, 0, 0.3) * (1 - window01(act, 0.32, 0.44)) : 0;
  const thrust = mode === 'attack' ? window01(act, 0.32, 0.44) * (1 - window01(act, 0.55, 0.9)) : 0;
  // The threat: head down, one front leg scraping the ground twice.
  const threat = mode === 'roar' ? window01(act, 0, 0.25) * (1 - window01(act, 1.4, 1.7)) : 0, scrape = mode === 'roar' ? (act / 0.62) % 1 : 0;

  // --- The body ------------------------------------------------------------------------------------------------------
  const body = p.p[at.body], beat = wave(phase), twice = Math.cos(phase * 2 * TAU), height = d.bones[legs[0].upper].at.y - legs[0].end.y;
  let pitch = 0, yaw = 0, roll = 0;
  if (charging) {
    // Hind legs push at the start of the stride and it flies, stretched; front legs catch it in the middle and throw it
    // up again, lower, while the hind legs come back under it. It rocks: nose down to land, nose up before the next push.
    // It runs up on its legs, and comes down as far as they need to reach the ground ahead and behind, see below.
    const air = bound(phase, 0.3, 0.17) + 0.45 * bound(phase, 0.81, 0.15);
    body.y += (d.rise ?? 0) + gait.leap * 1.1 * air;
    pitch = 0.05 + gait.rock * Math.sin((phase - 0.12) * TAU);
    roll = 0.03 * beat;
  } else if (moving) {
    // No bounce of its own at a walk: it dips as its legs reach, see below.
    body.y -= 0.02 * height + gait.bounce * (0.5 + 0.5 * twice);
    roll = gait.roll * beat;
    yaw = 0.05 * wave(phase + 0.25);
  } else {
    // It sits back on its haunches, head down, before it throws itself: what is about to hit is seen coming.
    body.y += 0.008 * wave(phase) - 0.09 * gather - 0.03 * threat;
    body.z += -0.2 * gather + 0.34 * thrust - 0.05 * threat;
    pitch = 0.012 * wave(phase + 0.2) + 0.2 * gather - 0.24 * thrust + 0.16 * threat;
    roll = 0.035 * gather * Math.sin(act * 46);
    yaw = 0.02 * wave(phase);
  }
  turn(p.q[at.body], pitch, yaw, roll);
  turn(p.q[at.chest], charging ? -0.5 * gait.rock * Math.sin((phase - 0.12) * TAU) : 0.03 * twice * (moving ? 1 : 0), moving ? 0.07 * wave(phase + 0.1) : 0, moving && !charging ? -0.5 * roll : 0);
  // The head: low when it charges, nodding when it walks, looking about when it waits.
  const nod = charging ? 0.2 + 0.05 * twice : moving ? 0.05 + 0.06 * Math.cos(phase * 2 * TAU + 0.8) : 0.04 * wave(phase + 0.35);
  turn(p.q[at.head], nod + 0.42 * gather - 0.6 * thrust + 0.28 * threat + (threat ? 0.06 * wave(act * 5) : 0), moving ? 0.04 * wave(phase + 0.3) : 0.16 * wave(phase + 0.2) * (1 - threat), threat ? 0.1 * wave(act * 2.5) : 0.03 * beat);
  turn(p.q[at.jaw], 0.04 + (charging ? 0.2 + 0.08 * twice : 0) + 0.5 * thrust + 0.45 * threat * (0.6 + 0.4 * wave(act * 3)) + (moving || act >= 0 ? 0 : 0.05 * Math.max(0, wave(phase * 2))), 0, 0);
  p.settle(0);

  // --- The feet: on the ground they go back as fast as the body goes forward ------------------------------------------
  const sin = Math.sin(motion.drift), cos = Math.cos(motion.drift), beats = charging ? GALLOP : WALK;
  for (let k = 0; k < legs.length; k++) {
    const leg = legs[k], t = (phase + beats[k]) % 1, drop = d.bones[leg.upper].at.y, FOOT = FEET[k];
    let ahead = 0, up = 0;
    HOLD[k] = 1;
    if (moving) {
      if (t < duty) ahead = cover * (0.5 - t / duty);
      else {
        const u = (t - duty) / (1 - duty);
        ahead = cover * (ease(u) - 0.5); up = Math.sin(Math.PI * u) * (0.03 + gait.lift * drop * (charging ? 0.6 : 0.35));
        // In the air it pulls the body down less and less, then more and more as it comes to land.
        HOLD[k] = u < 0.2 ? (1 - u / 0.2) ** 2 : u > 0.7 ? ((u - 0.7) / 0.3) ** 2 : 0;
      }
    } else if (mode === 'roar' && k === 0) {
      // Out in front, down, dragged back.
      const reach = 0.5 * drop;
      if (scrape < 0.45) { const u = scrape / 0.45; ahead = reach * (ease(u) * 1.4 - 0.4); up = Math.sin(Math.PI * u) * 0.5 * drop; }
      else ahead = reach * (1 - 1.4 * ease((scrape - 0.45) / 0.55));
      ahead *= threat; up *= threat;
    } else if (mode === 'idle') up = Math.max(0, wave(phase + k * 0.31)) ** 10 * 0.03;
    FOOT.copy(leg.end);
    FOOT.x += sin * ahead;
    FOOT.z += cos * ahead + (k < 2 ? 0.1 * thrust - 0.05 * gather : 0);
    FOOT.y += up + (motion.ground ? motion.ground(FOOT.x, FOOT.z) : 0);
  }
  // The body is carried by its legs: shoulders and rump come down, each by what its own pair needs to have its feet where
  // they go, on the ground or in the air: a leg is never asked for more than its length. That is what rocks it at a gallop
  // and makes it dip at each step of a walk. And when it pitches so far that a foot is no longer under it, it shifts.
  // Again until it holds, most often once or twice: each move changes where the hips are.
  const lever = d.bones[legs[0].upper].at.z - d.bones[legs[2].upper].at.z, back = d.bones[legs[2].upper].at.z - d.bones[at.body].at.z;
  // It rocks about its hips, not about its middle: tilting must not carry the hips away from over the feet.
  const hang = d.bones[at.body].at.y - 0.5 * (d.bones[legs[0].upper].at.y + d.bones[legs[2].upper].at.y);
  if (charging) { body.z += pitch * hang; p.settle(0); }
  for (let pass = 0; pass < 6; pass++) {
    let fore = 0, hind = 0, ahead = 0, behind = 0;
    for (let k = 0; k < 4; k++) {
      const need = p.lack(legs[k], FEET[k], STRETCH, NEED).multiplyScalar(HOLD[k]);
      if (k < 2) { fore = Math.max(fore, need.y); if (Math.abs(need.x) > Math.abs(ahead)) ahead = need.x; }
      else { hind = Math.max(hind, need.y); if (Math.abs(need.x) > Math.abs(behind)) behind = need.x; }
    }
    if (fore + hind + Math.abs(ahead) + Math.abs(behind) < 1e-5) break;
    const tilt = (fore - hind) / lever;
    pitch += tilt;
    body.y += tilt * back - hind;
    body.z += tilt * hang + (ahead && behind ? (ahead + behind) / 2 : ahead + behind);
    turn(p.q[at.body], pitch, yaw, roll);
    p.settle(0);
  }
  for (let k = 0; k < legs.length; k++) p.reach(legs[k], HOLD[k] < 1 ? p.within(legs[k], FEET[k], STRETCH) : FEET[k]);

  // --- Tail and mane follow, late ---------------------------------------------------------------------------------------
  // The tail goes up when it charges or threatens, and whatever the body does it never drags in the ground.
  const whip = gait.whip * (charging ? 1 : moving ? 0.5 : 0.3), lifted = charging ? 0.35 : 0.5 * threat + 0.3 * thrust;
  const under = tail(p, phase, whip, lifted, 0);
  if (under > 0) tail(p, phase, whip, lifted, Math.min(1.2, 1.3 * under / Math.max(0.1, Math.hypot(p.wp[at.tailTip].x - p.wp[at.tail1].x, p.wp[at.tailTip].z - p.wp[at.tail1].z))));
  const flop = charging ? 0.5 : moving ? 0.12 : 0.05;
  turn(p.q[at.mane], (charging ? 0.5 : 0) + flop * 0.4 * Math.cos(phase * 2 * TAU + 1.2) - 0.5 * thrust + 0.35 * threat, 0, flop * 0.35 * wave(phase + 0.5));
  turn(p.q[at.maneTip], (charging ? 0.4 : 0) + flop * 0.5 * Math.cos(phase * 2 * TAU + 2.2) - 0.4 * thrust + (threat ? 0.15 * wave(act * 5) : 0), 0, flop * 0.5 * wave(phase + 0.7));
}

/** The tail, `lifted` rad, its root `raise` rad more; gives how far its tip is under 4 cm above the ground. */
function tail(p: Poser, phase: number, whip: number, lifted: number, raise: number): number {
  const { at } = p.design;
  turn(p.q[at.tail1], lifted + raise + 0.12 * whip * Math.cos(phase * 2 * TAU), 0.45 * whip * wave(phase + 0.1), 0);
  turn(p.q[at.tail2], 0.5 * lifted + 0.15 * whip * Math.cos(phase * 2 * TAU + 0.9), 0.55 * whip * wave(phase - 0.1), 0);
  turn(p.q[at.tail3], 0.2 * whip * Math.cos(phase * 2 * TAU + 1.8), 0.6 * whip * wave(phase - 0.3), 0);
  p.place(at.tail1); p.place(at.tail2); p.place(at.tail3); p.place(at.tailTip);
  return 0.04 - p.wp[at.tailTip].y;
}

function flaws(g: Genome, d: Design): string[] {
  const found: string[] = [], { bulb } = trunk(g);
  for (const leg of d.legs) {
    const length = d.bones[leg.lower].at.distanceTo(d.bones[leg.upper].at) + leg.end.distanceTo(d.bones[leg.lower].at);
    if (length < (d.bones[leg.upper].at.y - leg.end.y) * 1.04) found.push('patte trop courte pour toucher le sol');
  }
  if (bulb.center(0.5).y - g.morphology.girth < 0.05) found.push('ventre au sol');
  if (d.stride.walk < 0.3) found.push('foulées trop courtes pour marcher');
  if (d.stride.chase < d.stride.walk * 1.5) found.push('galop pas plus long que le pas');
  return found;
}

export const BEET: Species = { plan: 'beet', name: 'Betterave de combat', schema: SCHEMA, habits: HABITS, things: THINGS, tend, correlate, design, grow, pose, flaws };
