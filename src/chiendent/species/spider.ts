import * as THREE from 'three';
import type { BoneSpec, Design, LegSpec, LooseSpec, Motion, PartSpec, Poser, Species, Thing } from '../anatomy';
import { BAND, boot, BOOT_COLORS, carton, drum, hardhat, HAT_COLORS, laid, lens, limit, pot, seat, sheet, thin, tire, TIRE, VEST_COLORS, wears, wrap, type Detail, type Habit, type Hem } from '../gear';
import type { Genome, Schema } from '../genome';
import type { Sculpt } from '../sculpt';
import { bind, Bulb, DUSTS, lerp, limb, mix, quality, rgb, share, socket, SOILS, stream, sweep, TAU, tendril, UP, v3, type Rgb, type Skin } from './common';

/**
 * The Root Tarantula: what the Chiendent grows when it copies something that ran on too many legs. A seed pod hung low
 * between six arched roots, a handful of eyes that do not match, two stumps for fangs. It comes sideways, stops, comes again.
 */
const SCHEMA: Schema = {
  anatomy: {
    eyes: { min: 2, max: 8, whole: true, about: 'Yeux' },
    thorns: { min: 0, max: 9, whole: true, about: 'Épines sur le dos' },
    tuft: { min: 0, max: 2, whole: true, about: 'Au bout de l’abdomen : rien, pousses sèches, aigrettes' },
    hairs: { min: 0, max: 3, whole: true, about: 'Radicelles sur chaque patte' },
    crown: { min: 0, max: 4, whole: true, optional: true, about: 'Au collet : rien, fanes, rosette, pousse, fleur sèche' },
  },
  morphology: {
    girth: { min: 0.25, max: 0.46, about: 'Rayon de l’abdomen (m)' },
    length: { min: 0.55, max: 0.9, about: 'Longueur de l’abdomen (m)' },
    point: { min: 1.3, max: 2.6, about: 'Abdomen : en pointe ou en boule' },
    flat: { min: 0.9, max: 1.3, about: 'Plus large que haut' },
    head: { min: 0.68, max: 1.2, about: 'Taille de l’avant-corps, rapportée à l’abdomen' },
    height: { min: 0.36, max: 0.8, about: 'Hauteur du corps au-dessus du sol (m)' },
    reach: { min: 0.72, max: 1.3, about: 'Distance des pieds au corps (m)' },
    arch: { min: 0.16, max: 0.8, about: 'Hauteur des genoux au-dessus du corps (m)' },
    thick: { min: 0.7, max: 1.3, about: 'Épaisseur des pattes' },
    spread: { min: 0.8, max: 1.15, about: 'Éventail des pattes' },
    tarsus: { min: 0.08, max: 0.18, about: 'Longueur du dernier segment (m)' },
    knee: { min: 0.35, max: 0.9, about: 'Grosseur des genoux' },
    skew: { min: 0, max: 0.26, about: 'Pattes inégales' },
    fangs: { min: 0.7, max: 1.4, about: 'Taille des crocs' },
    tilt: { min: -0.1, max: 0.65, about: 'Abdomen relevé' },
    chin: { min: 0, max: 0.3, optional: true, about: 'Tête relevée' },
    crook: { min: 0, max: 1, optional: true, about: 'Racines tordues' },
  },
  gait: {
    stride: { min: 0.7, max: 1, about: 'Longueur des foulées' },
    lift: { min: 0.25, max: 0.7, about: 'Hauteur des pattes levées' },
    bob: { min: 0.008, max: 0.04, about: 'Rebond (m)' },
    sway: { min: 0.01, max: 0.07, about: 'Roulis (rad)' },
    jitter: { min: 0, max: 0.09, about: 'Pattes pas tout à fait ensemble' },
    hang: { min: 0, max: 0.08, about: 'Le corps s’affaisse entre deux pas (m)' },
  },
  physics: {
    density: { min: 0.7, max: 1.2, about: 'Poids pour un même volume' },
    limber: { min: 0.7, max: 1.3, about: 'Souplesse des articulations' },
    spring: { min: 0.02, max: 0.2, about: 'Rebond contre le sol' },
    curl: { min: 0.6, max: 1.3, about: 'Pattes qui se replient une fois morte' },
  },
  appearance: {
    palette: { min: 0, max: 5, whole: true, about: 'Châtaigne, radis noir, courge verte, rouille, aubergine, navet' },
    dry: { min: 0, max: 1, about: 'Desséchement' },
    mark: { min: 0, max: 3, whole: true, about: 'Dessin sur le dos : aucun, bandes, taches, sablier' },
    eyes: { min: 0.75, max: 1.3, about: 'Taille des yeux' },
    bands: { min: 0, max: 1, about: 'Genoux sombres' },
    dust: { min: 0, max: 5, whole: true, about: 'Poussière du désert où elle a poussé' },
  },
  behavior: {
    pace: { min: 1.1, max: 1.9, about: 'Vitesse d’errance (m/s)' },
    rush: { min: 4.2, max: 5.6, about: 'Vitesse de poursuite (m/s)' },
    sight: { min: 38, max: 50, about: 'Distance à laquelle elle remarque (m)' },
    strafe: { min: 0, max: 1, about: 'Goût d’approcher de biais' },
    halt: { min: 0, max: 1, about: 'Goût de s’arrêter net avant de repartir' },
  },
  gear: {
    shell: { min: 0, max: 6, whole: true, optional: true, about: 'Sur l’abdomen : rien, carton, fût, pot de fleurs, pneu, plaques de tôle, gilet de chantier' },
    head: { min: 0, max: 2, whole: true, optional: true, about: 'Sur l’avant-corps : rien, casque de chantier, lunettes de soudeur' },
    feet: { min: 0, max: 3, whole: true, optional: true, about: 'Aux pattes : rien, une botte, deux bottes, trois bottes' },
  },
};
/** What a newborn tends to have picked up: it hides its abdomen in what it finds. A drum and a pot that size are finds. */
const HABITS: Record<string, Habit> = { shell: { odds: 0.24, rare: { 2: 0.6, 3: 0.6 } }, head: { odds: 0.14 }, feet: { odds: 0.14 } };
/** The same things by their names, in the order of the genes above. */
const THINGS: Record<string, Thing[]> = { shell: ['carton', 'drum', 'pot', 'tire', 'sheet', 'vest'], head: ['hardhat', 'goggles'], feet: ['boot', 'boot', 'boot'] };
const SLOTS = ['shell', 'head', 'feet'];

interface Palette { back: Rgb; belly: Rgb; head: Rgb; leg: Rgb; tip: Rgb; knee: Rgb; mark: Rgb; thorn: Rgb; tile: 'skin' | 'husk' | 'bark' }
const palette = (back: number, belly: number, head: number, leg: number, tip: number, knee: number, mark: number, thorn: number, tile: Palette['tile'] = 'husk'): Palette =>
  ({ back: rgb(back), belly: rgb(belly), head: rgb(head), leg: rgb(leg), tip: rgb(tip), knee: rgb(knee), mark: rgb(mark), thorn: rgb(thorn), tile });
const PALETTES: Palette[] = [
  palette(0x6e3f24, 0xa8773f, 0x58321e, 0x5a3a26, 0xb89468, 0x3a2216, 0xd9a85a, 0xe0c890, 'skin'), // chestnut
  palette(0x3c3638, 0x7a6e66, 0x2e2a2c, 0x4a403a, 0xa89880, 0x1c1818, 0xd8d0b8, 0xe6dcc0, 'bark'), // black radish
  palette(0x6f8a34, 0xc2b866, 0x8a9440, 0x6a5a2e, 0xc8b47a, 0x3e4a1c, 0xe0c860, 0xf0e0b0), // green gourd
  palette(0x9a4a26, 0xc88a4c, 0x7c3a1e, 0x70402a, 0xc49a70, 0x44200f, 0xe8b860, 0xe6c898, 'skin'), // rust
  palette(0x45203f, 0x7c466a, 0x351830, 0x3a2430, 0x9a7a80, 0x1c0e1a, 0xd23a2a, 0xc8a8b0, 'skin'), // aubergine
  palette(0x93497f, 0xece2cc, 0xe2d6bc, 0x8f6c86, 0xd9c6c8, 0x5e3c56, 0xf0e6d0, 0xf4eedc, 'skin'), // turnip: a purple pod, pale where it was in the ground
];
const DARK = rgb(0x140f0e), GLINT = rgb(0xf2e2a0), STRAW = rgb(0xc4ac72), LEAF = rgb(0x6d8f2e), SHOOT = rgb(0x9db04a), PETAL = rgb(0xd9772e);

function tend(g: Genome): void {
  const m = g.morphology, rng = stream(g, 'build'), build = rng.int(0, 3);
  // Genes drawn each on its own give creatures that are all average. Three builds, and those left as they fell: squat on
  // thick roots, perched on long thin ones, its pod raised over uneven legs.
  const towards = (name: string, low: number, high: number) => { const gene = SCHEMA.morphology[name]; m[name] = lerp(m[name], lerp(gene.min, gene.max, rng.range(low, high)), 0.75); };
  if (build === 0) { towards('height', 0, 0.25); towards('reach', 0, 0.3); towards('arch', 0, 0.25); towards('thick', 0.7, 1); towards('girth', 0.55, 1); towards('point', 0, 0.35); towards('head', 0.5, 1); }
  else if (build === 1) { towards('height', 0.7, 1); towards('reach', 0.65, 1); towards('arch', 0.6, 1); towards('thick', 0, 0.35); towards('girth', 0, 0.45); towards('point', 0.5, 1); }
  else if (build === 2) { towards('tilt', 0.65, 1); towards('skew', 0.5, 1); towards('spread', 0, 0.4); towards('length', 0.5, 1); towards('chin', 0.5, 1); towards('crook', 0.5, 1); }
  // Something green grows where its two halves meet, nearly always.
  if (!g.anatomy.crown && rng.chance(0.6)) g.anatomy.crown = rng.int(1, 4);
  const big = share(m.girth, 0.25, 0.46);
  // A heavier pod hangs from thicker, wider-set legs and runs a little slower.
  m.thick = lerp(m.thick, 0.75 + 0.5 * big, 0.25);
  m.reach = lerp(m.reach, 0.85 + 0.35 * big, 0.15);
  g.behavior.rush = lerp(g.behavior.rush, 5.5 - 1.1 * big, 0.4);
  thin(g, HABITS, SCHEMA.gear);
}

function correlate(g: Genome): void {
  const m = g.morphology;
  // The pod never drags: it clears the ground by more than half its own radius.
  m.height = Math.max(m.height, m.girth * 1.25);
  m.length = Math.max(m.length, m.girth * 1.7);
  // Its forebody is carried, not dragged, and its fangs stop above the ground.
  m.head = Math.min(m.head, (0.62 * m.height) / (0.86 * m.girth));
  const front = m.girth * m.head * 0.86;
  m.fangs = Math.min(m.fangs, (m.height - 0.35 * front - 0.05) / (0.9 * front));
  if (g.gear) limit(g, SLOTS);
}

/** Legs, from front to back: where they leave the body, and which way they go (rad from straight ahead). */
const LEGS = [{ name: 'front', along: 0.74, turn: 0.72, group: 0 }, { name: 'mid', along: 0.48, turn: 1.55, group: 1 }, { name: 'hind', along: 0.24, turn: 2.4, group: 0 }];

/** The two lobes of the body, the same for the bones and for the skin. */
function trunk(g: Genome) {
  const m = g.morphology, y = m.height, chin = m.chin ?? 0, headLength = m.length * (0.45 + 0.35 * m.head), headRadius = m.girth * m.head * 0.86;
  const abdomen = new Bulb({ bottom: v3(0, y + m.tilt * m.length, -m.length), top: v3(0, y, 0.06), bow: v3(0, 0.05, 0), radius: m.girth, belly: 0.42, low: m.point, high: 2.2, flat: m.flat }, UP);
  // Its face looks up at what it runs after: whoever sits in a pick-up sees its eyes.
  const head = new Bulb({ bottom: v3(0, y, -0.1), top: v3(0, y - 0.02 + chin * headLength, headLength * (1 - 0.25 * chin)), bow: v3(0, 0.02, 0), radius: headRadius, belly: 0.5, low: 2, high: 2.3, flat: 1.12 }, UP);
  return { abdomen, head, headLength, headRadius };
}

/** The hard hat: on top of its forebody, behind its eyes. */
function helmet(g: Genome) {
  const { head } = trunk(g), rng = stream(g, 'hat'), out = head.normal(0.42, 0), yaw = rng.bell() * 0.6;
  return { at: head.surface(0.42, 0).addScaledVector(out, -0.04), up: out.clone().add(v3(rng.range(-0.14, 0.14), 0, rng.range(-0.1, 0.1))).normalize(), front: v3(Math.sin(yaw), 0, Math.cos(yaw)), tint: rng.int(0, 2) };
}
/** The tyre lying on its abdomen. */
function saddle(g: Genome) {
  const { abdomen } = trunk(g), up = abdomen.normal(0.45, 0), scale = 1.12;
  return { at: abdomen.surface(0.45, 0).addScaledVector(up, TIRE.half * scale - 0.04), up, scale };
}
/** Which of its legs end in a boot. */
function shod(g: Genome): number[] {
  const rng = stream(g, 'boots'), legs = [0, 1, 2, 3, 4, 5];
  for (let k = legs.length - 1; k > 0; k--) { const other = rng.int(0, k); [legs[k], legs[other]] = [legs[other], legs[k]]; }
  return legs.slice(0, wears(g, 'feet'));
}

function design(g: Genome): Design {
  const m = g.morphology, { abdomen, head, headLength, headRadius } = trunk(g), bones: BoneSpec[] = [], at: Record<string, number> = {}, rng = stream(g, 'legs');
  const bone = (name: string, parent: number, where: THREE.Vector3) => { at[name] = bones.length; bones.push({ name, parent, at: where }); return at[name]; };
  bone('root', -1, v3());
  bone('body', 0, v3(0, m.height, 0));
  bone('abdomen', 1, abdomen.center(0.6));
  bone('head', 1, head.center(0.45));
  for (const side of [1, -1]) {
    const [fs, ft] = head.cap(side * 0.3, -0.42);
    bone(`fang${side > 0 ? 'L' : 'R'}`, at.head, head.surface(fs, ft, v3(), -0.2));
  }

  const legs: LegSpec[] = [];
  for (const spec of LEGS) for (const side of [1, -1]) {
    const tag = `${spec.name}${side > 0 ? 'L' : 'R'}`, turn = spec.turn * (spec.name === 'mid' ? 1 : m.spread > 1 ? 1 / (2 - m.spread) : m.spread) + (spec.name === 'hind' ? (1 - m.spread) * 0.5 : 0);
    const out = v3(side * Math.sin(turn), 0, Math.cos(turn)), length = m.reach * (1 + m.skew * rng.range(-1, 1)) * (spec.name === 'mid' ? 0.92 : 1);
    const hip = head.center(spec.along).lerp(head.surface(spec.along, -side * 1.42), 0.78);
    const ankle = v3(hip.x, 0, hip.z).addScaledVector(out, length).setY(m.tarsus * 0.8);
    // Perched high, its knees go further out: a root too long below the knee cannot fold enough to lift its foot.
    const knee = v3(hip.x, 0, hip.z).addScaledVector(out, length * (0.44 + 0.24 * share(m.height, 0.5, 0.8))).setY(m.height + headRadius * 0.4 + m.arch * (spec.name === 'mid' ? 1.08 : 1));
    const upper = bone(`${tag}Upper`, at.body, hip), lower = bone(`${tag}Lower`, upper, knee), end = bone(`${tag}Tip`, lower, ankle);
    legs.push({ upper, lower, foot: end, end: ankle, pole: v3(out.x * 0.25, 1, out.z * 0.25).normalize(), side, beat: (spec.group + (side > 0 ? 0 : 1)) % 2 ? 0.5 : 0 });
  }

  // What a hard enough hit takes off it: its hat, the tyre on its back.
  const shed: LooseSpec[] = [];
  if (wears(g, 'head') === 1) {
    const hat = helmet(g);
    bone('hat', at.head, hat.at);
    shed.push({ name: 'hat', bone: at.hat, at: hat.at.clone().addScaledVector(hat.up, 0.07), axis: hat.up, half: 0.07, radius: 0.16, mass: 0.4, hold: 4 });
  }
  if (wears(g, 'shell') === 4) {
    const ring = saddle(g);
    bone('load', at.abdomen, ring.at);
    shed.push({ name: 'load', bone: at.load, at: ring.at, axis: ring.up, half: TIRE.half * ring.scale, radius: TIRE.outer * ring.scale, mass: 9, hold: 7 });
  }
  const volume = (4 / 3) * Math.PI * m.girth * m.girth * m.flat * (m.length / 2) * 0.7 + (4 / 3) * Math.PI * headRadius ** 2 * headLength * 0.4, mass = 10 + 260 * volume * g.physics.density;
  const loose = g.physics.limber, curl = g.physics.curl, parts: PartSpec[] = [];
  const part = (name: string, from: string, tip: THREE.Vector3, radius: number, parent: number, weight: number, role: PartSpec['role'], side: number, joint?: PartSpec['joint'], reflex?: PartSpec['reflex']) =>
    parts.push({ name, bone: at[from], tip, radius, parent, mass: mass * weight, role, side, joint, reflex }) - 1;
  const core = part('body', 'body', head.center(0.8), headRadius * 0.9, -1, 0.3, 'core', 0);
  part('abdomen', 'abdomen', abdomen.center(0.12), m.girth * 0.86, core, 0.4, 'trunk', 0, { kind: 'ball', cone: 0.35 * loose, twist: 0.3 }, { want: v3(0, 0.1, -1), wave: 0.3 });
  for (const leg of legs) {
    const name = bones[leg.upper].name.replace('Upper', ''), r = 0.055 * m.thick;
    // Dead, a spider folds its legs under itself.
    const upper = part(`${name}Upper`, `${name}Upper`, bones[leg.lower].at, r, core, 0.03, 'leg', leg.side, { kind: 'ball', cone: 1.25 * loose, twist: 0.5 }, { want: v3(0.75, 0.55 - 0.5 * curl, leg.pole.z > 0 ? 0.35 : leg.pole.z < 0 ? -0.35 : 0), wave: 0.7 });
    part(`${name}Lower`, `${name}Lower`, leg.end, r * 0.7, upper, 0.02, 'leg', leg.side, { kind: 'hinge', most: 2.6 }, { bend: 1.5 * curl, wave: 0.7 });
  }

  // The stride every leg can follow.
  const half = Math.min(...legs.map((leg) => sweep(bones[leg.upper].at, bones[leg.lower].at, leg.end))), cover = 2 * half * 0.9;
  const walk = Math.min(g.gait.stride * m.reach * 0.95, cover / 0.62);
  return {
    plan: 'spider', bones, legs, parts, at, mass, loose: shed,
    tall: m.height + headRadius * 0.4 + m.arch * 1.08 + 0.06, wide: m.reach * 0.8, long: m.reach * 0.8,
    heart: v3(0, m.height, -0.05),
    stride: { walk, chase: Math.min(walk * 1.8, cover / 0.5) },
    acts: { idle: 3.6, roar: 1.5, attack: 0.8, blow: 0.38 },
  };
}

function* grow(g: Genome, d: Design, s: Sculpt, detail: number, thrift = 0): Generator<void, void, void> {
  const m = g.morphology, a = g.anatomy, look = g.appearance, q = quality(detail, thrift), { abdomen, head, headRadius } = trunk(g), at = d.at;
  const pal = PALETTES[look.palette], dry = look.dry, rng = stream(g, 'skin');
  const pale = (c: Rgb) => mix(c, STRAW, 0.3 * dry);
  const back = pale(pal.back), belly = pale(pal.belly), front = pale(pal.head);

  // --- The abdomen: a pod, with whatever the Chiendent has drawn on its back ------------------------------------------
  const marked = (t: number): Rgb => {
    const base = mix(mix(belly, pal.knee, 0.15), back, Math.min(1, Math.max(0, (t - 0.04) / 0.42)) ** 0.8);
    if (look.mark === 1) return mix(base, pal.mark, 0.8 * (0.5 + 0.5 * Math.sin(t * 30)) ** 3);
    if (look.mark === 3) return mix(base, pal.mark, 0.85 * Math.exp(-(((t - 0.48) / 0.07) ** 2)));
    return base;
  };
  s.tube(abdomen.stations(q.rings(15), () => bind(at.abdomen), marked, 0.02, 0.96), {
    sides: q.sides(16), tile: pal.tile, turned: look.mark === 1, around: 2, along: 2, up: UP, steady: true, bulge: 0.4,
    ridges: pal.tile === 'husk' ? (q.fine ? 9 : 0) : 0, depth: 0.05, groove: 0.3, lumps: 0.05, grain: 6, seed: g.seed,
  });
  if (look.mark === 2 && q.mid) for (let k = 0; k < 5; k++) {
    const t = 0.25 + 0.12 * k, theta = (k % 2 ? 1 : -1) * 0.45 + rng.range(-0.1, 0.1), r = m.girth * rng.range(0.13, 0.2);
    s.blob(abdomen.surface(t, theta, v3(), -0.03), abdomen.normal(t, theta).multiplyScalar(r * 0.25), r, pal.mark, bind(at.abdomen), { sides: q.sides(8), rings: 2, bulge: 0.2, tile: 'plain' });
  }
  yield;

  // --- The front of the body, where the legs and the eyes are -----------------------------------------------------------
  s.tube(head.stations(q.rings(11), (t) => t < 0.25 ? { a: at.abdomen, b: at.head, w: t * 4 } : bind(at.head), (t) => mix(mix(back, front, 0.5), front, t), 0.03, 0.97), {
    sides: q.sides(14), tile: pal.tile === 'husk' ? 'skin' : pal.tile, around: 2, up: UP, steady: true, bulge: 0.45, lumps: 0.05, grain: 8, seed: g.seed + 1,
  });
  if (q.mid) {
    // Two eyes that lead, and the others where there was room.
    const places: [number, number, number][] = [[0.34, 0.2, 1], [-0.34, 0.2, 1], [0.72, 0.36, 0.55], [-0.72, 0.36, 0.55], [0.14, 0.6, 0.45], [-0.14, 0.6, 0.45], [0.46, 0.68, 0.4], [-0.46, 0.68, 0.4]];
    for (let k = 0; k < a.eyes; k++) {
      const [u, v, scale] = places[k], size = (k < 2 ? 0.34 : 0.27) * headRadius * look.eyes * scale * (1 + rng.range(-0.18, 0.18)), [es, et] = head.cap(u + rng.range(-0.04, 0.04), v);
      socket(s, { at: head.surface(es, et), out: head.normal(es, et), size, skin: bind(at.head), sides: q.sides(scale > 0.9 ? 10 : 7), dark: DARK, light: q.fine || scale > 0.9 ? GLINT : undefined, pupil: 0.3, stray: [rng.range(-0.25, 0.25), rng.range(-0.2, 0.1)] });
    }
  }
  if (q.mid) {
    // A ridge of bark over each leading eye, low in the middle: it has seen how the beets frown.
    const mood = stream(g, 'face'), slant = mood.range(0.02, 0.16), thick = 0.2 * headRadius * mood.range(0.85, 1.2), tone = mix(pal.knee, DARK, 0.35);
    for (const side of [1, -1]) {
      const pts = [[side * 0.1, 0.3 - slant * 0.4], [side * 0.36, 0.36 + slant * 0.5], [side * 0.6, 0.33 + slant]].map(([u, v]) => { const [bs, bt] = head.cap(u, v); return head.surface(bs, bt, v3(), 0.035 * headRadius / 0.2); });
      limb(s, { joints: pts, bones: [at.head, at.head], radii: [thick * 0.5, thick * 0.42, thick * 0.2], colors: [tone, tone, mix(tone, pal.leg, 0.5)], sides: q.sides(6), rings: q.rings(2), look: { start: 'point', end: 'point', rooted: 0, tile: 'bark', bulge: 0.8 } });
    }
  }
  for (const side of [1, -1]) {
    // The fangs: two stumps of root, bent inwards.
    const bone = at[`fang${side > 0 ? 'L' : 'R'}`], base = d.bones[bone].at, size = m.fangs * headRadius / 0.2;
    tendril(s, { base, dir: v3(side * 0.25, -0.75, 0.6), droop: v3(-side * 0.6, -1, -0.5), bend: 1.3, length: 0.2 * size, r: 0.042 * size, tip: 0.008, skin: (t) => t < 0.2 ? { a: at.head, b: bone, w: t * 5 } : bind(bone), color: mix(front, pal.knee, 0.5), end: pal.thorn, sides: q.sides(6), rings: q.rings(4), look: { rooted: 0.3, tile: 'bark' } });
  }
  yield;

  // --- The legs: roots. Round, knotted where they bend, never straight, thick at the body and thin at the ground ------------
  const boots = shod(g), hidden = wears(g, 'shell') >= 1 && wears(g, 'shell') <= 3, twigs = stream(g, 'legs'), crook = m.crook ?? 0;
  for (const leg of d.legs) {
    const hip = d.bones[leg.upper].at, knee = d.bones[leg.lower].at, ankle = leg.end, out = v3(ankle.x - hip.x, 0, ankle.z - hip.z).normalize(), thick = m.thick * (0.9 + 0.3 * m.girth / 0.3);
    const dark = mix(pal.leg, pal.knee, 0.35 + 0.65 * look.bands), inside = hip.clone().lerp(head.center(0.5), 0.3), aside = v3(-out.z, 0, out.x);
    const sway = twigs.range(-1, 1), kink = twigs.range(-1, 1), radii = [0.105, 0.08, 0.076, 0.052, 0.03].map((r) => r * thick);
    const colors = [mix(front, pal.leg, 0.5), mix(pal.leg, dark, 0.5), dark, mix(pal.leg, pal.tip, 0.2), mix(pal.leg, pal.tip, 0.45)];
    const rind = { end: 'point' as const, bulge: 0.3, lumps: 0.07, grain: 9, seed: g.seed + leg.upper, rooted: 0.2, turned: true, around: 2, along: 3 };
    if (q.mid) {
      // Each stretch bows its own way: up and out before the knee, back in after it.
      const rise = hip.distanceTo(knee), fall = knee.distanceTo(ankle);
      const before = inside.clone().lerp(knee, 0.52).addScaledVector(UP, rise * (0.05 + 0.05 * crook)).addScaledVector(out, rise * 0.06).addScaledVector(aside, rise * 0.14 * crook * sway);
      const after = knee.clone().lerp(ankle, 0.5).addScaledVector(out, fall * (0.04 + 0.07 * crook)).addScaledVector(aside, fall * 0.16 * crook * kink);
      // The knee is a knot the root turns around, not a fold: it bends in two places, on either side of the joint.
      const up = knee.clone().sub(before).normalize(), down = after.clone().sub(knee).normalize(), round = up.clone().sub(down).normalize().multiplyScalar(0.02 * thick);
      const near = knee.clone().addScaledVector(up, -0.17 * rise).add(round), far = knee.clone().addScaledVector(down, 0.15 * fall).add(round), swollen = 0.3 + 0.5 * m.knee;
      limb(s, {
        joints: [inside, before, near, far, after, ankle], bones: [leg.upper, leg.upper, leg.upper, leg.lower, leg.lower], sides: q.sides(q.fine ? 9 : 8), rings: q.rings(3),
        radii: [radii[0], radii[1], radii[2] * 1.04, radii[2], radii[3], radii[4]], colors: [colors[0], colors[1], colors[2], colors[2], colors[3], colors[4]],
        knuckle: [0, 0.25 + 0.25 * crook, swollen, swollen, 0.2 + 0.3 * crook, 0], collar: 0.55, wobble: 0.025 + 0.03 * crook, seed: g.seed + leg.upper, anchor: bind(at.body), blend: 0.3, look: rind,
      });
    } else limb(s, { joints: [inside, knee, ankle], bones: [leg.upper, leg.lower], radii: [radii[0], radii[2], radii[4]], colors: [colors[0], colors[2], colors[4]], sides: q.sides(9), rings: q.rings(5), knuckle: m.knee, collar: 0.5, anchor: bind(at.body), blend: 0.22, look: rind });
    // The last segment: it stays as the body is, whatever the leg does.
    const toe = v3(ankle.x, 0.012, ankle.z).addScaledVector(out, m.tarsus * 0.75), booted = boots.includes(d.legs.indexOf(leg));
    if (!booted) tendril(s, { base: ankle.clone().add(v3(0, 0.01, 0)), dir: toe.clone().sub(ankle), length: toe.distanceTo(ankle), r: 0.045 * thick, tip: 0.008, skin: (t) => t < 0.15 ? { a: leg.lower, b: leg.foot, w: 0.5 + t * 3.3 } : bind(leg.foot), color: mix(pal.leg, pal.tip, 0.4), end: pal.tip, sides: q.sides(5), rings: 2, look: { rooted: 0 } });
    // The tip forks, as a root does where it met a stone.
    if (q.fine && !booted) tendril(s, { base: ankle.clone().add(v3(0, 0.012, 0)), dir: v3(-out.z * leg.side * 0.75 + out.x * 0.45, -0.12, out.x * leg.side * 0.75 + out.z * 0.45), droop: v3(0, -1, 0), bend: 0.5, length: m.tarsus * 0.8, r: 0.03 * thick, tip: 0.006, skin: bind(leg.foot), color: mix(pal.leg, pal.tip, 0.4), end: pal.tip, sides: q.sides(4), rings: 2, floor: 0.004, look: { rooted: 0 } });
    if (q.fine) for (let k = 0; k < Math.min(2, a.hairs); k++) {
      // Rootlets, where it knots.
      const t = k ? rng.range(0.2, 0.9) : 0.5, base = knee.clone().lerp(ankle, t);
      tendril(s, { base, dir: v3(rng.range(-1, 1), rng.range(-0.2, 1), rng.range(-1, 1)), droop: v3(0, -1, 0), bend: 1.1, length: rng.range(0.08, 0.18), r: 0.011, skin: bind(leg.lower), color: pal.leg, end: pal.tip, sides: 3, rings: 2 });
    }
  }
  yield;

  // --- Thorns on its back, and what is left of a plant at the end of it ----------------------------------------------------
  // Inside a box, a drum or a pot, nothing of that shows.
  if (q.mid && wears(g, 'shell') !== 2) for (let k = 0; k < (q.fine ? a.thorns : Math.ceil(a.thorns / 2)); k++) {
    const t = rng.range(0.14, 0.72), theta = rng.range(-0.9, 0.9), p = abdomen.surface(t, theta, v3(), -0.04), n = abdomen.normal(t, theta), size = rng.range(0.07, 0.14) * m.girth / 0.3;
    tendril(s, { base: p, dir: n.clone().add(v3(0, 0.3, -0.5)), droop: v3(0, 0, -1), bend: 0.4, length: size, r: size * 0.26, tip: 0.004, skin: bind(at.abdomen), color: mix(back, pal.thorn, 0.4), end: pal.thorn, sides: q.sides(5), rings: 2, look: { rooted: 0.5, tile: 'plain' } });
  }
  if (a.tuft && q.mid && !hidden) {
    const tip = abdomen.center(0.03), count = q.fine ? 6 : 3;
    for (let k = 0; k < count; k++) {
      const turn = (k / count) * TAU, dir = v3(Math.sin(turn) * 0.6, 0.5 + Math.cos(turn) * 0.5, -1);
      if (a.tuft === 1) s.leaf({ base: tip, dir, face: v3(0, 1, 0.3), length: rng.range(0.16, 0.3) * m.girth / 0.3, width: 0.06, rows: 3, bend: rng.range(0.4, 1.2), fold: 0.5, color: mix(pal.thorn, STRAW, 0.5), tip: STRAW, skin: () => bind(at.abdomen) });
      else { const end = tendril(s, { base: tip, dir, droop: v3(0, -1, 0), bend: 0.6, length: rng.range(0.14, 0.26), r: 0.008, skin: bind(at.abdomen), color: STRAW, sides: 4, rings: 3 }); s.blob(end, v3(0, 0.012, 0), 0.03, rgb(0xf0ead8), bind(at.abdomen), { sides: 5, rings: 2 }); }
    }
  }
  yield;

  // --- What is still green on it: at the collar, between its two halves, as on anything pulled out of the ground ---------
  if (a.crown && q.mid) {
    const sprout = stream(g, 'crown'), size = 1.55 * m.girth / 0.34, base = abdomen.surface(0.88, 0, v3(), -0.03), skin = () => bind(at.abdomen);
    const green = mix(LEAF, STRAW, 0.55 * dry), pale = mix(SHOOT, STRAW, 0.6 * dry), up = abdomen.normal(0.88, 0).add(v3(0, 0.6, -0.2)).normalize();
    if (a.crown === 1) {
      // Tops, as on a carrot: long, thin, falling back.
      const count = q.fine ? 6 : 3;
      for (let k = 0; k < count; k++) {
        const turn = (k / count) * TAU + sprout.range(-0.3, 0.3), dir = up.clone().add(v3(Math.sin(turn) * 0.55, 0, Math.cos(turn) * 0.45 - 0.25));
        s.leaf({ base, dir, face: v3(Math.sin(turn), 0.2, Math.cos(turn)), length: sprout.range(0.4, 0.62) * size, width: sprout.range(0.1, 0.14) * size, rows: q.fine ? 4 : 3, bend: sprout.range(0.5, 1.2), fold: 0.45, color: green, tip: pale, skin });
      }
    } else if (a.crown === 2) {
      // A rosette, flat on its back.
      const count = q.fine ? 7 : 4;
      for (let k = 0; k < count; k++) {
        const turn = (k / count) * TAU + sprout.range(-0.2, 0.2), dir = v3(Math.sin(turn), 0.42, Math.cos(turn));
        s.leaf({ base, dir, face: UP, length: sprout.range(0.24, 0.36) * size, width: sprout.range(0.15, 0.2) * size, rows: 3, bend: sprout.range(0.5, 0.9), fold: 0.3, color: green, tip: mix(green, STRAW, 0.5), skin });
      }
    } else {
      // A shoot, with its first two leaves, or with what is left of a flower.
      const top = tendril(s, { base, dir: up.clone().add(v3(sprout.range(-0.2, 0.2), 0, sprout.range(-0.3, 0.1))), droop: v3(0, 0, -1), bend: 0.5, length: sprout.range(0.26, 0.42) * size, r: 0.022 * size, tip: 0.012 * size, skin: bind(at.abdomen), color: pale, end: green, sides: q.sides(5), rings: q.rings(3), look: { rooted: 0.3, tile: 'plain' } });
      if (a.crown === 3) for (const side of [1, -1]) s.leaf({ base: top, dir: v3(side, 0.45, sprout.range(-0.2, 0.2)), face: UP, length: sprout.range(0.16, 0.24) * size, width: 0.11 * size, rows: 3, bend: 0.5, fold: 0.35, color: green, tip: pale, skin });
      else {
        s.blob(top, v3(0, 0.02 * size, 0), 0.05 * size, mix(PETAL, STRAW, 0.4 * dry), bind(at.abdomen), { sides: q.sides(6), rings: 2, tile: 'plain' });
        const count = q.fine ? 6 : 4;
        for (let k = 0; k < count; k++) { const turn = (k / count) * TAU; s.leaf({ base: top, dir: v3(Math.sin(turn), 0.25, Math.cos(turn)), face: UP, length: 0.11 * size, width: 0.07 * size, rows: 2, bend: 0.7, fold: 0.25, color: mix(PETAL, STRAW, 0.3 + 0.4 * dry), tip: STRAW, skin }); }
      }
    }
  }

  // --- What it has picked up along the roads -------------------------------------------------------------------------------
  outfit(g, d, s, q, boots);
  // Underneath, paler: what was in the ground.
  s.weather({ soil: SOILS[look.dust], dust: DUSTS[look.dust], seed: g.seed, reach: 0.16, amount: 0.5 + 0.4 * dry });
}

/** Everything it wears and hides in, into the same mesh as the rest of it. */
function outfit(g: Genome, d: Design, s: Sculpt, q: Detail, boots: number[]): void {
  const m = g.morphology, look = g.appearance, at = d.at, { abdomen, head, headRadius } = trunk(g), rng = stream(g, 'gear'), shell = wears(g, 'shell'), belly = bind(at.abdomen), p = v3();
  /** How wide the abdomen is between two places along it, seen from a seat on its axis. */
  const girth = (f: ReturnType<typeof seat>, from: number, to: number): [number, number, number] => {
    const half: [number, number, number] = [0, 0, 0];
    for (let i = 0; i <= 6; i++) for (let j = 0; j < 8; j++) {
      abdomen.surface(from + ((to - from) * i) / 6, (j / 8) * TAU, p).sub(f.at);
      half[0] = Math.max(half[0], Math.abs(p.dot(f.x))); half[1] = Math.max(half[1], Math.abs(p.dot(f.y))); half[2] = Math.max(half[2], Math.abs(p.dot(f.z)));
    }
    return half;
  };
  const before = s.vertices;
  if (shell === 1) {
    // Its abdomen in a cardboard box, like a crab in a shell: open towards its legs.
    const f = seat(abdomen.center(0.42), abdomen.tangent(0.42), UP, belly), half = girth(f, 0.02, 0.82);
    carton(s, f, q, [half[0] + 0.02, half[1] + 0.01, half[2] + 0.02], [rng.next(), rng.next(), rng.next(), rng.next()], true);
  } else if (shell === 2) {
    // In a drum, or what is left of a water tank.
    const front = abdomen.center(0.84), f = seat(front, abdomen.tangent(0.5).negate(), UP, belly), half = girth(f, 0.02, 0.84);
    drum(s, f, q, Math.max(half[0], half[2]) + 0.02, front.distanceTo(abdomen.center(0.02)) + 0.07, [0x3f5f78, 0x8a3a2a, 0xb08a2c].map(rgb)[rng.int(0, 2)]);
  } else if (shell === 3) {
    // The end of it in a garden pot far too big for a flower, a piece of the rim gone.
    const along = 0.36, f0 = seat(abdomen.center(along), abdomen.tangent(along), UP, belly), half = girth(f0, 0.02, along), scale = (Math.max(half[0], half[2]) * 1.06) / 0.117;
    pot(s, seat(abdomen.center(along).addScaledVector(f0.y, -0.19 * scale * 0.96), f0.y, UP, belly), q, g.seed, scale);
  }
  // What it hides in rests on the ground at most: it is not buried.
  if (shell >= 1 && shell <= 3) s.settle(before);
  if (shell === 4) {
    const ring = saddle(g);
    tire(s, seat(ring.at, ring.up, UP, bind(at.load)), q, ring.scale);
  } else if (shell === 5) {
    // Sheets of metal over its back, one on the other like scales.
    const places: [number, number][] = q.mid ? [[0.3, 0], [0.52, -0.78], [0.52, 0.78], [0.74, 0]] : [[0.5, 0]];
    for (const [along, theta] of places) sheet(s, laid(abdomen.surface(along, theta, v3(), 0.05), abdomen.normal(along, theta), abdomen.tangent(along), belly), (q.mid ? 0.5 : 0.8) * m.girth, (q.mid ? 0.22 : 0.4) * m.length, rng.chance(0.5) ? rgb(0x7a4a34) : rgb(0x8c6648), 0.32, q.fine);
  } else if (shell === 6) {
    // A work vest laid over it.
    const o = VEST_COLORS[rng.int(0, 1)], from = 0.24, span = 0.56, lift = 0.05, row = (share: number, color: Rgb, off = 0): Hem => ({ s: from + share * span, lift: lift + off, color });
    const rows: Hem[] = q.fine
      ? [{ s: from - 0.015, lift: 0.004, color: o, shut: -1 }, row(0, o), row(0.2, o), row(0.2, BAND, 0.004), row(0.34, BAND, 0.004), row(0.34, o), row(0.62, o), row(0.62, BAND, 0.004), row(0.76, BAND, 0.004), row(0.76, o), row(1, o), { s: from + span + 0.015, lift: 0.004, color: o, shut: 1 }]
      : q.mid ? [row(0, o), row(0.2, o), row(0.2, BAND), row(0.34, BAND), row(0.34, o), row(1, o)] : [row(0, o), row(0.27, BAND), row(1, o)];
    wrap(s, abdomen, rows, { from: -2.05, to: 2.05, cols: q.fine ? 11 : q.mid ? 7 : 5, skin: () => belly });
  }

  const front = bind(at.head);
  if (wears(g, 'head') === 1) {
    const hat = helmet(g);
    hardhat(s, seat(hat.at, hat.up, hat.front, bind(at.hat)), q, HAT_COLORS[hat.tint]);
  } else if (wears(g, 'head') === 2 && q.mid) {
    // Goggles over the two eyes that lead, on a strap around its snout.
    const size = 0.27 * headRadius * look.eyes * 1.22, frame = rgb(0x2b241e), glass = rgb(0x24362b);
    let around = 0.9;
    for (const side of [1, -1]) {
      const [es, et] = head.cap(side * 0.34, 0.14);
      around = es;
      lens(s, seat(head.surface(es, et, v3(), 0.07), head.normal(es, et), UP, front), q, size, 0.045, frame, glass);
    }
    wrap(s, head, [{ s: around - 0.035, lift: 0.045, color: rgb(0x3a2c20) }, { s: around + 0.015, lift: 0.045, color: rgb(0x3a2c20) }], { cols: q.fine ? 9 : 6, skin: () => front, around: 2 });
  }

  // --- Boots, on whichever legs --------------------------------------------------------------------------------------------
  if (q.mid) boots.forEach((index, k) => {
    const leg = d.legs[index], knee = d.bones[leg.lower].at, thick = 0.04 * m.thick * (0.9 + 0.3 * m.girth / 0.3), shin = knee.clone().sub(leg.end), tint = (rng.int(0, BOOT_COLORS.length - 1) + k) % BOOT_COLORS.length;
    boot(s, q, {
      ankle: leg.end, toe: v3(leg.end.x - d.bones[leg.upper].at.x, 0, leg.end.z - d.bones[leg.upper].at.z), shin: shin.clone().normalize(), k: Math.max(0.9, (thick * 1.12) / 0.066), shaft: Math.min(0.2, shin.length() * 0.35),
      color: BOOT_COLORS[tint], cowboy: tint === 4, foot: bind(leg.foot), top: bind(leg.lower),
    });
  });
}

const E = new THREE.Euler(), FOOT = v3();
const turn = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(E.set(x, y, z));
const wave = (x: number) => Math.sin(x * TAU);
const ease = (t: number) => t * t * (3 - 2 * t);
const window01 = (t: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))));

function pose(p: Poser, g: Genome, motion: Motion): void {
  const { design: d } = p, { at, legs } = d, gait = g.gait, m = g.morphology, { mode, phase } = motion;
  p.rest();
  const moving = mode === 'walk' || mode === 'chase', running = mode === 'chase';
  const duty = running ? 0.5 : 0.62, stride = running ? d.stride.chase : d.stride.walk, cover = moving ? stride * duty : 0;
  const act = mode === 'attack' ? phase * d.acts.attack : mode === 'roar' ? phase * d.acts.roar : -1;
  // The threat: it rears, front legs and fangs in the air, and shakes.
  const rear = mode === 'roar' ? window01(act, 0, 0.3) * (1 - window01(act, 1.15, 1.5)) : 0;
  // The blow: back and up, then down on what is in front of it.
  const coil = mode === 'attack' ? window01(act, 0, 0.26) * (1 - window01(act, 0.3, 0.4)) : 0;
  const stab = mode === 'attack' ? window01(act, 0.3, 0.4) * (1 - window01(act, 0.5, 0.8)) : 0;

  // --- The body hangs between the legs ----------------------------------------------------------------------------------
  const body = p.p[at.body], twice = Math.cos(phase * 2 * TAU), shake = rear ? wave(act * 9) : 0;
  let pitch = 0, yaw = 0, roll = 0;
  if (moving) {
    body.y += -gait.bob * twice - gait.hang * (0.5 + 0.5 * twice) - (running ? 0.04 : 0);
    roll = gait.sway * wave(phase);
    yaw = 0.05 * wave(phase + 0.25);
    pitch = running ? 0.1 : 0.02 * twice;
  } else {
    body.y += 0.02 * wave(phase) * (1 - rear) + 0.16 * rear + 0.1 * coil - 0.12 * stab + 0.006 * shake;
    body.z += -0.1 * rear - 0.14 * coil + 0.3 * stab;
    pitch = -0.6 * rear - 0.35 * coil + 0.4 * stab + 0.03 * wave(phase + 0.3);
    roll = 0.02 * wave(phase) + 0.03 * shake;
    yaw = 0.03 * wave(phase + 0.2);
  }
  turn(p.q[at.body], pitch, yaw, roll);
  turn(p.q[at.abdomen], (moving ? 0.07 * Math.cos(phase * 2 * TAU + 1) : 0.04 * wave(phase + 0.5)) + 0.25 * rear - 0.2 * stab, moving ? -0.08 * wave(phase + 0.2) : 0.03 * wave(phase), 0);
  turn(p.q[at.head], 0.05 * stab, moving ? 0.03 * wave(phase + 0.1) : 0.1 * wave(phase + 0.1) * (1 - rear), 0);
  for (let s = 0; s < 2; s++) {
    const side = s ? -1 : 1, twitch = Math.max(0, wave(phase * (moving ? 2 : 3) + (side > 0 ? 0 : 0.4))) ** 4;
    turn(p.q[s ? at.fangR : at.fangL], -0.25 * twitch - 0.7 * rear + 0.5 * stab - 0.5 * coil, 0, side * (0.15 * twitch + 0.45 * rear + 0.3 * coil));
  }
  p.settle(0);
  // Head down for the blow, but never into the ground: its fangs stop above it by most of their own length.
  const low = 0.03 + 0.12 * m.fangs * m.girth * m.head / 0.2 - Math.min(p.wp[at.fangL].y, p.wp[at.fangR].y);
  if (low > 0) { body.y += low; p.settle(0); }

  // --- The feet: three on the ground while the three others move ----------------------------------------------------------
  const sin = Math.sin(motion.drift), cos = Math.cos(motion.drift);
  for (let k = 0; k < legs.length; k++) {
    const leg = legs[k], late = gait.jitter * Math.sin(k * 2.4 + 1), t = (phase + leg.beat + late + 1) % 1, front = k < 2;
    let ahead = 0, up = 0, out = 0;
    if (moving) {
      if (t < duty) ahead = cover * (0.5 - t / duty);
      else { const u = (t - duty) / (1 - duty); ahead = cover * (ease(u) - 0.5); up = Math.sin(Math.PI * u) * (0.05 + gait.lift * m.height * (running ? 0.75 : 0.55)); }
    } else if (mode === 'idle') up = Math.max(0, wave(phase * 2 + k * 0.29)) ** 12 * 0.09; // a leg taps now and then
    FOOT.copy(leg.end);
    if (front && (rear || coil || stab)) {
      // Front legs up and apart, then down ahead.
      up += (0.75 * rear + 0.6 * coil) * (m.height + m.arch) + 0.05 * rear * shake;
      out = 0.12 * rear + 0.1 * coil - 0.1 * stab;
      ahead += 0.12 * rear + 0.05 * coil + 0.32 * stab;
    }
    FOOT.x += sin * ahead + leg.side * out;
    FOOT.z += cos * ahead;
    FOOT.y += up + (motion.ground ? motion.ground(FOOT.x, FOOT.z) : 0);
    p.reach(leg, FOOT);
  }
}

function flaws(g: Genome, d: Design): string[] {
  const found: string[] = [], m = g.morphology;
  if (m.height - m.girth * 0.95 < 0.03) found.push('abdomen au sol');
  if (d.stride.walk < 0.3) found.push('foulées trop courtes pour marcher');
  for (const leg of d.legs) if (d.bones[leg.lower].at.y < m.height + 0.05) found.push('genou sous le corps');
  return found;
}

export const SPIDER: Species = { plan: 'spider', name: 'Mygale racinaire', schema: SCHEMA, habits: HABITS, things: THINGS, tend, correlate, design, grow, pose, flaws };
