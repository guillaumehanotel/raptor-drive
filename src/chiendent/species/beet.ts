import * as THREE from 'three';
import type { BoneSpec, Design, LegSpec, Motion, PartSpec, Poser, Species } from '../anatomy';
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
};

interface Palette { rear: Rgb; mid: Rgb; front: Rgb; root: Rgb; tip: Rgb; stem: Rgb; leaf: Rgb; dead: Rgb; brow: Rgb; tile: 'skin' | 'husk'; band?: Rgb }
const palette = (rear: number, mid: number, front: number, root: number, tip: number, stem: number, leaf: number, dead: number, brow: number, tile: Palette['tile'] = 'skin'): Palette =>
  ({ rear: rgb(rear), mid: rgb(mid), front: rgb(front), root: rgb(root), tip: rgb(tip), stem: rgb(stem), leaf: rgb(leaf), dead: rgb(dead), brow: rgb(brow), tile });
const PALETTES: Palette[] = [
  palette(0x6a1f3c, 0x8c2a4a, 0x7a2440, 0x4d2030, 0xb98a80, 0xb02a5a, 0x3f6a34, 0x8a5a34, 0x2e1220), // red
  palette(0xc98a2c, 0xdca43a, 0xc7902e, 0x8a5a26, 0xe0c890, 0xd9a03a, 0x5a8038, 0xa8793c, 0x5a3516), // golden
  { ...palette(0xb3475f, 0xcf6f82, 0xc0586c, 0x7a3444, 0xe8c8c0, 0xc2456a, 0x4a7a3a, 0x94643a, 0x4a1f2c), band: rgb(0xf0dcd0) }, // chioggia
  palette(0xcbbf9a, 0xded3ae, 0xc9bc94, 0x8a7a58, 0xe8dfc4, 0xb8c078, 0x5f8a3c, 0xa88a48, 0x4f432e, 'husk'), // sugar beet
  palette(0x2f2630, 0x443646, 0x372c3a, 0x241c24, 0x8f7a80, 0x6a2a52, 0x38562e, 0x6e5030, 0x120c12), // black
  palette(0xc2567a, 0xe07a9a, 0xcc5f84, 0x8a3a54, 0xf0c8d0, 0xd8487a, 0x4f8040, 0x9a6a3a, 0x561c34), // pink
];
const STRAW = rgb(0xbfa56a), DARK = rgb(0x1a1012), GLINT = rgb(0xf0d8a0), IVORY = rgb(0xe6dcc0);

function correlate(g: Genome): void {
  const m = g.morphology, heavy = share(m.girth, 0.38, 0.56);
  // A bigger body stands on thicker legs, runs a little slower and turns worse.
  m.thick = lerp(m.thick, 0.85 + 0.5 * heavy, 0.5);
  g.behavior.rush = lerp(g.behavior.rush, 6.5 - 1 * heavy, 0.5);
  g.behavior.agility = lerp(g.behavior.agility, 1.05 - 0.5 * heavy, 0.5);
  g.gait.leap = lerp(g.gait.leap, 0.14 - 0.07 * heavy, 0.4);
  // Never so long that it looks like a sausage, never so short that the legs touch.
  m.length = Math.max(m.girth * 2.9, Math.min(m.length, m.girth * 3.9));
}

/** The body, the same for the bones and for the skin. */
function trunk(g: Genome) {
  const m = g.morphology, shoulder = m.legs * m.girth * 2.2, height = shoulder + m.girth * 0.55;
  const rear = v3(0, height + 0.02, -m.length / 2), front = v3(0, height + m.nose, m.length / 2);
  const bulb = new Bulb({ bottom: rear, top: front, bow: v3(0, m.hump, 0), radius: m.girth, belly: m.belly, low: m.rear, high: m.front, flat: m.flat }, UP);
  return { bulb, height };
}
const FORE = 0.69, HIND = 0.3;
/** Which leg comes down when, in one stride: front left, front right, hind left, hind right. */
const WALK = [0.25, 0.75, 0, 0.5], GALLOP = [0.48, 0.6, 0, 0.1];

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

  const legs: LegSpec[] = [], hoof = 0.05;
  for (const [name, along, parent, pole, k] of [['fore', FORE, at.chest, -1, 0], ['hind', HIND, at.body, 1, 2]] as const) for (const side of [1, -1]) {
    const tag = `${name}${side > 0 ? 'L' : 'R'}`, theta = -side * 2.25;
    const socketAt = bulb.center(along).lerp(bulb.surface(along, theta), 0.72), drop = socketAt.y - hoof;
    const foot = v3(socketAt.x + side * m.splay, hoof, socketAt.z + (pole < 0 ? 0.04 : -0.04));
    // Crouched: a third longer than the height it holds, so that it can reach far when it runs.
    const knee = socketAt.clone().lerp(foot, 0.5).add(v3(side * 0.12 * drop, 0, pole * 0.42 * drop));
    const upper = bone(`${tag}Thigh`, parent, socketAt), lower = bone(`${tag}Shin`, upper, knee), end = bone(`${tag}Foot`, lower, foot);
    legs.push({ upper, lower, foot: end, end: foot, pole: v3(side * 0.3, 0, pole).normalize(), side, beat: WALK[k + (side > 0 ? 0 : 1)] });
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

  const fore = legs[0], drop = bones[fore.upper].at.y - hoof, span = bones[fore.lower].at.distanceTo(bones[fore.upper].at) + fore.end.distanceTo(bones[fore.lower].at);
  const cover = 2 * Math.sqrt(Math.max(0.0001, (0.96 * span) ** 2 - drop ** 2));
  const walk = Math.min(g.gait.stride * m.length * 0.75, cover / 0.66);
  return {
    plan: 'beet', bones, legs, parts, at, mass,
    tall: bulb.center(0.7).y + m.girth + 0.25 * m.mane, wide: m.girth * m.flat + m.splay, long: m.length / 2,
    heart: bulb.center(0.55),
    stride: { walk, chase: Math.min(g.gait.stride * m.length * 2.3, cover / 0.34) },
    acts: { idle: 4.5, roar: 1.7, attack: 0.9, blow: 0.42 },
  };
}

function* grow(g: Genome, d: Design, s: Sculpt, detail: number): Generator<void, void, void> {
  const m = g.morphology, a = g.anatomy, look = g.appearance, q = quality(detail), { bulb } = trunk(g), at = d.at, R = m.girth;
  const pal = PALETTES[look.palette], dry = look.dry, rng = stream(g, 'skin');
  const pale = (c: Rgb) => mix(c, STRAW, 0.35 * dry);
  const rear = pale(pal.rear), mid = pale(pal.mid), front = pale(pal.front), leafColor = mix(pal.leaf, pal.dead, 0.2 + 0.7 * dry);

  // --- The body: one root, rings around it ----------------------------------------------------------------------------
  const skinAt = (t: number): Skin => t < 0.42 ? bind(at.body) : t < 0.58 ? { a: at.body, b: at.chest, w: (t - 0.42) / 0.16 } : t < 0.7 ? bind(at.chest) : t < 0.84 ? { a: at.chest, b: at.head, w: (t - 0.7) / 0.14 } : bind(at.head);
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
  if (q.mid) {
    for (const side of [1, -1]) {
      const size = 0.15 * R * look.eyes * (1 + side * look.wonky), [es, et] = bulb.cap(side * 0.4, 0.2), p = bulb.surface(es, et), n = bulb.normal(es, et);
      socket(s, { at: p, out: n, size, skin: head, sides: q.sides(10), dark: DARK, light: GLINT, pupil: 0.3, stray: [-side * 0.25, -0.1] });
      // The brow comes down to the middle: it never looks anything but angry.
      const low = 0.2 + 0.17 * look.eyes - 0.14 * look.mood, thick = 0.075 * R * look.brow;
      const pts = [[side * 0.1, low], [side * 0.42, 0.43 + 0.05 * look.brow], [side * 0.76, 0.36 + 0.1 * look.mood]].map(([u, v]) => { const [bs, bt] = bulb.cap(u, v); return bulb.surface(bs, bt, v3(), 0.07); });
      limb(s, { joints: pts, bones: [at.head, at.head], radii: [thick * 1.25, thick * 1.1, thick * 0.55], colors: [pal.brow, pal.brow, shade(pal.brow, 1.35)], sides: q.sides(7), rings: q.rings(3), look: { start: 'point', rooted: 0, tile: 'bark', bulge: 0.9 } });
    }
  }
  // The mouth: a dark gash, and under it a lip that sticks out further than the rest of the face.
  const gash: THREE.Vector3[] = [], lip: THREE.Vector3[] = [], n = q.fine ? 8 : 5, width = 0.62, level = -0.3;
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * 2 * width, sag = 0.1 * (1 - (u / width) ** 2);
    const [gs, gt] = bulb.cap(u, level + sag * 0.3), [ls, lt] = bulb.cap(u * 1.08, level - 0.17 * m.jaw + sag * 0.2 - 0.02);
    gash.push(bulb.surface(gs, gt, v3(), 0.015));
    lip.push(bulb.surface(ls, lt, v3(), 0.02 + 0.2 * m.jaw * (1 - 0.5 * (u / width) ** 2)));
  }
  if (q.mid) s.tube(gash.map((p, i) => ({ at: p, r: 0.085 * R * Math.sin(Math.PI * (i + 0.6) / (n + 1.2)) + 0.006, flat: 0.45, skin: head, color: DARK })), { sides: q.sides(6), tile: 'hollow', bulge: 0.5, up: AHEAD, steady: true });
  s.tube(lip.map((p, i) => ({ at: p, r: 0.105 * R * m.jaw * (0.45 + 0.55 * Math.sin(Math.PI * (i + 0.5) / (n + 1))), skin: i === 0 || i === n ? { a: at.head, b: at.jaw, w: 0.5 } : jaw, color: mix(front, pal.root, 0.35) })), { sides: q.sides(7), tile: 'plain', bulge: 0.8, up: AHEAD, steady: true, lumps: 0.06, grain: 14, seed: g.seed });
  if (a.tusks && q.mid) {
    const places = a.tusks === 3 ? [-0.46, -0.2, 0.2, 0.46] : [-0.36, 0.36];
    places.forEach((u, k) => {
      const [ts, tt] = bulb.cap(u, level - 0.1 * m.jaw), base = bulb.surface(ts, tt, v3(), 0.16 * m.jaw), broken = a.tusks === 2 && k === 0, size = (a.tusks === 3 ? 0.6 : 1) * R / 0.38;
      tendril(s, { base, dir: v3(u * 0.5, 1, 0.35), droop: v3(0, 0.2, -1), bend: 0.5, length: (broken ? 0.07 : 0.17) * size, r: 0.034 * size, tip: broken ? 0.024 * size : 0.006, skin: jaw, color: mix(IVORY, pal.tip, 0.4), end: IVORY, sides: q.sides(6), rings: q.fine ? 3 : 2, look: { rooted: 0.3, tile: 'plain', end: broken ? 'flat' : 'point' } });
    });
  }
  yield;

  // --- The legs: stumps, the front ones heavier ------------------------------------------------------------------------
  for (const leg of d.legs) {
    const name = d.bones[leg.upper].name, isFore = name.startsWith('fore'), thick = m.thick * (isFore ? m.fore : 1) * R / 0.38;
    const hip = d.bones[leg.upper].at, knee = d.bones[leg.lower].at, foot = leg.end, anchor = bind(isFore ? at.chest : at.body);
    const inside = hip.clone().lerp(bulb.center(isFore ? FORE : HIND), 0.3);
    limb(s, {
      joints: [inside, knee, foot.clone().add(v3(0, -0.03, 0))], bones: [leg.upper, leg.lower], radii: [0.13 * thick, 0.09 * thick, 0.1 * thick], colors: [mix(tone(isFore ? FORE : HIND), pal.root, 0.35), pal.root, shade(pal.root, 0.85)],
      sides: q.sides(9), rings: q.rings(4), knuckle: 0.25, collar: 0.6, wobble: 0.015, seed: g.seed + leg.upper, anchor,
      look: { end: 'flat', lumps: 0.07, grain: 10, seed: g.seed + leg.upper },
    });
    if (q.mid) for (let k = 0; k < a.toes; k++) {
      const fan = (k / (a.toes - 1) - 0.5) * 1.7;
      tendril(s, { base: foot.clone().add(v3(0, -0.02, 0)), dir: v3(Math.sin(fan) + leg.side * 0.2, -0.1, Math.cos(fan)), droop: UP, bend: 0.4, length: 0.12 * thick, r: 0.04 * thick, tip: 0.012, skin: bind(leg.foot), color: shade(pal.root, 0.9), end: pal.tip, sides: q.sides(5), rings: 2, look: { rooted: 0.2 } });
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
      base, dir: out.clone().add(v3(0, 0.25, -0.5 - 0.35 * row)), face: v3(0, 0.35, 1).addScaledVector(out, 0.3), length: (0.56 + 0.22 * row) * size * rng.range(0.8, 1.15), width: 0.3 * size * rng.range(0.85, 1.2),
      rows: q.fine ? 6 : q.mid ? 4 : 3, bend: 1.5 * rng.range(0.8, 1.25), curl: 1, fold: 0.5,
      color: pal.stem, ramp: (t) => t < 0.3 ? pal.stem : mix(mix(pal.stem, leafColor, Math.min(1, (t - 0.3) / 0.12)), pal.dead, (0.2 + 0.6 * dry) * Math.max(0, (t - 0.6) / 0.4)), skin: sway,
      // A long stem, then the blade.
      shape: (t) => t < 0.3 ? 0.14 : 0.14 + 0.86 * Math.sin(Math.PI * ((t - 0.3) / 0.7) ** 0.8) ** 0.7,
    });
  }
  yield;

  // --- Knobs along the spine, rootlets under the belly: only from close ---------------------------------------------------
  if (q.fine) {
    for (let k = 0; k < a.knobs; k++) {
      const t = 0.18 + (0.44 * k) / Math.max(1, a.knobs - 1) + rng.range(-0.02, 0.02), theta = rng.range(-0.35, 0.35), p = bulb.surface(t, theta), n2 = bulb.normal(t, theta), r = rng.range(0.03, 0.055) * R / 0.38;
      s.blob(p, n2.clone().multiplyScalar(r * 0.7), r, shade(tone(t), 0.72), skinAt(t), { sides: 6, rings: 2, tile: pal.tile, bulge: 0.9 });
    }
    for (let k = 0; k < a.hairs; k++) {
      const t = rng.range(0.15, 0.6), theta = Math.PI + rng.range(-0.7, 0.7), p = bulb.surface(t, theta, v3(), -0.08);
      tendril(s, { base: p, dir: v3(rng.range(-0.3, 0.3), -1, rng.range(-0.5, 0.1)), droop: v3(0, -0.2, -1), bend: rng.range(0.3, 1), length: rng.range(0.08, 0.2), r: 0.012, skin: skinAt(t), color: pal.root, end: pal.tip, sides: 4, rings: 3 });
    }
  }
  s.weather({ soil: SOILS[look.dust], dust: DUSTS[look.dust], seed: g.seed, reach: 0.24, amount: 0.55 + 0.4 * dry });
}

const E = new THREE.Euler(), FOOT = v3();
const turn = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(E.set(x, y, z));
const wave = (x: number) => Math.sin(x * TAU);
const ease = (t: number) => t * t * (3 - 2 * t);
const window01 = (t: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))));

function pose(p: Poser, g: Genome, motion: Motion): void {
  const { design: d } = p, { at, legs } = d, gait = g.gait, { mode, phase } = motion;
  p.rest();
  const moving = mode === 'walk' || mode === 'chase', charging = mode === 'chase';
  const duty = charging ? 0.34 : 0.66, stride = charging ? d.stride.chase : d.stride.walk, cover = moving ? stride * duty : 0;
  const act = mode === 'attack' ? phase * d.acts.attack : mode === 'roar' ? phase * d.acts.roar : -1;
  // The blow: it gathers itself, then throws its head up and forward.
  const gather = mode === 'attack' ? window01(act, 0, 0.3) * (1 - window01(act, 0.32, 0.44)) : 0;
  const thrust = mode === 'attack' ? window01(act, 0.32, 0.44) * (1 - window01(act, 0.55, 0.9)) : 0;
  // The threat: head down, one front leg scraping the ground twice.
  const threat = mode === 'roar' ? window01(act, 0, 0.25) * (1 - window01(act, 1.4, 1.7)) : 0, scrape = mode === 'roar' ? (act / 0.62) % 1 : 0;

  // --- The body ------------------------------------------------------------------------------------------------------
  const body = p.p[at.body], beat = wave(phase), twice = Math.cos(phase * 2 * TAU);
  let pitch = 0, yaw = 0, roll = 0;
  if (charging) {
    // Hind legs push at the start of the stride, front legs catch it in the middle, then it flies.
    const air = Math.max(0, Math.sin((phase - 0.62) * TAU * 1.3)) * (phase > 0.62 ? 1 : 0);
    body.y += gait.leap * (air - 0.35) - 0.03;
    pitch = 0.1 + gait.rock * Math.sin((phase - 0.12) * TAU);
    roll = 0.03 * beat;
  } else if (moving) {
    body.y += -gait.bounce * twice - 0.01;
    roll = gait.roll * beat;
    yaw = 0.05 * wave(phase + 0.25);
    pitch = 0.02 * twice;
  } else {
    body.y += 0.008 * wave(phase) - 0.06 * gather - 0.03 * threat;
    body.z += -0.12 * gather + 0.3 * thrust - 0.05 * threat;
    pitch = 0.012 * wave(phase + 0.2) + 0.14 * gather - 0.2 * thrust + 0.16 * threat;
    yaw = 0.02 * wave(phase * 0.5);
  }
  turn(p.q[at.body], pitch, yaw, roll);
  turn(p.q[at.chest], charging ? -0.5 * gait.rock * Math.sin((phase - 0.12) * TAU) : 0.03 * twice * (moving ? 1 : 0), moving ? 0.07 * wave(phase + 0.1) : 0, moving && !charging ? -0.5 * roll : 0);
  // The head: low when it charges, nodding when it walks, looking about when it waits.
  const nod = charging ? 0.2 + 0.05 * twice : moving ? 0.05 + 0.06 * Math.cos(phase * 2 * TAU + 0.8) : 0.04 * wave(phase + 0.35);
  turn(p.q[at.head], nod + 0.3 * gather - 0.55 * thrust + 0.28 * threat + (threat ? 0.06 * wave(act * 5) : 0), moving ? 0.04 * wave(phase + 0.3) : 0.16 * wave(phase * 0.5 + 0.2) * (1 - threat), threat ? 0.1 * wave(act * 2.5) : 0.03 * beat);
  turn(p.q[at.jaw], 0.04 + (charging ? 0.2 + 0.08 * twice : 0) + 0.5 * thrust + 0.45 * threat * (0.6 + 0.4 * wave(act * 3)) + (moving || act >= 0 ? 0 : 0.05 * Math.max(0, wave(phase * 2))), 0, 0);
  p.settle(0);

  // --- The feet: on the ground they go back as fast as the body goes forward ------------------------------------------
  const sin = Math.sin(motion.drift), cos = Math.cos(motion.drift), beats = charging ? GALLOP : WALK;
  legs.forEach((leg, k) => {
    const t = (phase + beats[k]) % 1, drop = d.bones[leg.upper].at.y;
    let ahead = 0, up = 0;
    if (moving) {
      if (t < duty) ahead = cover * (0.5 - t / duty);
      else { const u = (t - duty) / (1 - duty); ahead = cover * (ease(u) - 0.5); up = Math.sin(Math.PI * u) * (0.03 + gait.lift * drop * (charging ? 0.6 : 0.35)); }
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
    p.reach(leg, FOOT);
  });

  // --- Tail and mane follow, late ---------------------------------------------------------------------------------------
  const whip = gait.whip * (charging ? 1 : moving ? 0.5 : 0.3), lifted = charging ? -0.35 : threat ? -0.5 * threat : 0;
  turn(p.q[at.tail1], lifted + 0.12 * whip * Math.cos(phase * 2 * TAU), 0.45 * whip * wave(phase + 0.1), 0);
  turn(p.q[at.tail2], 0.5 * lifted + 0.15 * whip * Math.cos(phase * 2 * TAU + 0.9), 0.55 * whip * wave(phase - 0.1), 0);
  turn(p.q[at.tail3], 0.2 * whip * Math.cos(phase * 2 * TAU + 1.8), 0.6 * whip * wave(phase - 0.3), 0);
  const flop = charging ? 0.5 : moving ? 0.12 : 0.05;
  turn(p.q[at.mane], (charging ? 0.5 : 0) + flop * 0.4 * Math.cos(phase * 2 * TAU + 1.2) - 0.5 * thrust + 0.35 * threat, 0, flop * 0.35 * wave(phase + 0.5));
  turn(p.q[at.maneTip], (charging ? 0.4 : 0) + flop * 0.5 * Math.cos(phase * 2 * TAU + 2.2) - 0.4 * thrust + (threat ? 0.15 * wave(act * 5) : 0), 0, flop * 0.5 * wave(phase + 0.7));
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

export const BEET: Species = { plan: 'beet', name: 'Betterave de combat', schema: SCHEMA, correlate, design, grow, pose, flaws };
