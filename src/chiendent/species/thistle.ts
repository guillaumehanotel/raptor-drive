import * as THREE from 'three';
import type { BoneSpec, Design, LooseSpec, Motion, PartSpec, Poser, RollSpec, Species, Thing } from '../anatomy';
import { BAND, BURLAP, carton, hardhat, HAT_COLORS, limit, pot, RUST, seat, sheet, thin, VEST_COLORS, wears, type Habit } from '../gear';
import type { Genome, Schema } from '../genome';
import { smooth, type Sculpt } from '../sculpt';
import { AHEAD, along, bind, Bulb, DUSTS, lerp, limb, mix, noise3, quality, rgb, shade, share, SOILS, stream, TAU, tendril, UP, v3, type Rgb, type Skin, type Station } from './common';

/**
 * The Rolling Thistle: what the Chiendent grows when it copies something that the wind pushed across the road. A cage of dry
 * thorny stems woven into a ball, thistle heads stuck out of its sides, and in the middle of it a dark bud with two big eyes
 * that hangs from the axle and stays upright while the cage turns around it. It has no legs to step with: it rolls.
 */
const SCHEMA: Schema = {
  anatomy: {
    ribs: { min: 4, max: 7, whole: true, about: 'Tiges de la cage, de chaque côté' },
    twigs: { min: 1, max: 3, whole: true, about: 'Rameaux par tige' },
    flowers: { min: 0, max: 4, whole: true, about: 'Fleurs de chardon' },
    leaves: { min: 0, max: 8, whole: true, about: 'Feuilles sèches' },
    crest: { min: 0, max: 3, whole: true, about: 'Sur la tête du cœur : rien, aigrette, épis secs, feuilles' },
  },
  morphology: {
    girth: { min: 0.26, max: 0.47, about: 'Rayon de la boule (m)' },
    weave: { min: 0, max: 1, about: 'Tiges droites ou tressées' },
    tangle: { min: 0, max: 1, about: 'Tiges régulières ou emmêlées' },
    stem: { min: 0.75, max: 1.35, about: 'Épaisseur des tiges' },
    thorns: { min: 0.45, max: 1.5, about: 'Longueur des épines' },
    bristle: { min: 0.4, max: 1.3, about: 'Nombre d’épines' },
    heart: { min: 0.34, max: 0.47, about: 'Taille du cœur, rapportée à la boule' },
    bloom: { min: 0.8, max: 1.3, about: 'Taille des fleurs' },
  },
  gait: {
    hop: { min: 0.03, max: 0.14, about: 'Hauteur des rebonds en poursuite (m)' },
    lean: { min: 0.08, max: 0.34, about: 'Le cœur se penche vers l’avant (rad)' },
    rock: { min: 0.05, max: 0.16, about: 'Balancement au repos (rad)' },
    paddle: { min: 0.3, max: 1, about: 'Pédalage des racines' },
    wobble: { min: 0, max: 0.07, about: 'Voile de la cage (rad)' },
  },
  physics: {
    density: { min: 0.75, max: 1.25, about: 'Poids pour un même volume' },
    limber: { min: 0.7, max: 1.3, about: 'Souplesse des racines du cœur' },
    spring: { min: 0.42, max: 0.62, about: 'Rebond contre le sol' },
  },
  appearance: {
    palette: { min: 0, max: 5, whole: true, about: 'Paille, cendre, rouille, armoise, ronce, brûlé' },
    dry: { min: 0, max: 1, about: 'Desséchement' },
    face: { min: 0, max: 5, whole: true, about: 'Visage : rond, renfrogné, yeux inégaux, paupières lourdes, borgne, ahuri' },
    eyes: { min: 0.85, max: 1.3, about: 'Taille des yeux' },
    dust: { min: 0, max: 5, whole: true, about: 'Poussière du désert où il a poussé' },
  },
  behavior: {
    pace: { min: 1.5, max: 2.6, about: 'Vitesse d’errance (m/s)' },
    rush: { min: 6.4, max: 8.4, about: 'Vitesse de poursuite (m/s)' },
    sight: { min: 40, max: 55, about: 'Distance à laquelle il remarque (m)' },
    pack: { min: 0, max: 1, about: 'Goût de rouler en bande' },
    slope: { min: 0, max: 1, about: 'Élan pris dans les descentes' },
  },
  gear: {
    caught: { min: 0, max: 6, whole: true, optional: true, about: 'Pris dans les épines : rien, toile de sac, gilet de chantier, carton, tôle, casque de chantier, pot de fleurs' },
  },
};
/** What a newborn tends to have picked up: whatever the wind left in its thorns. */
/** m of radius under which a ball is too small for the big things the wind leaves. */
const BURDEN = 0.36;
const HABITS: Record<string, Habit> = { caught: { odds: 0.3, rare: { 5: 0.6, 6: 0.6 } } };
const THINGS: Record<string, Thing[]> = { caught: ['sack', 'vest', 'carton', 'sheet', 'hardhat', 'pot'] };
const SLOTS = ['caught'];

interface Palette { stem: Rgb; knot: Rgb; thorn: Rgb; leaf: Rgb; heart: Rgb; scale: Rgb; root: Rgb; bloom: Rgb; tuft: Rgb }
const palette = (stem: number, knot: number, thorn: number, leaf: number, heart: number, scale: number, root: number, bloom: number, tuft: number): Palette =>
  ({ stem: rgb(stem), knot: rgb(knot), thorn: rgb(thorn), leaf: rgb(leaf), heart: rgb(heart), scale: rgb(scale), root: rgb(root), bloom: rgb(bloom), tuft: rgb(tuft) });
/** Stems that read on the sand of every desert, a dark heart, and one saturated colour: the flowers. */
// The flowers are what tells the family from afar: violet to magenta, whatever the stems.
const PALETTES: Palette[] = [
  palette(0x94611c, 0x5c3c12, 0xe9cf8e, 0x8a7a3a, 0x3b2a40, 0x66506a, 0x6a4a38, 0xc22f9a, 0xf07ad2), // straw
  palette(0x7c766e, 0x4a4640, 0xd6cfc0, 0x6e7666, 0x2b2d37, 0x4e5262, 0x54483e, 0x8444cc, 0xb992f0), // ash
  palette(0xa04c24, 0x5e2a14, 0xe6b282, 0x86562c, 0x33201c, 0x5e3628, 0x5a3020, 0xd6286c, 0xf5839f), // rust
  palette(0x637a3c, 0x3e4c28, 0xd3dc9e, 0x587a3e, 0x25301f, 0x46583c, 0x4c4a30, 0xae3cba, 0xdc86e6), // sagebrush
  palette(0x6e4658, 0x40283a, 0xd9b8c2, 0x7c6a52, 0x2a2030, 0x55405e, 0x4a3440, 0x6a48e0, 0xb0a0fa), // bramble
  palette(0x40342f, 0x241d1a, 0x8c7a68, 0x52423a, 0x1d1717, 0x3e2e2a, 0x2c2422, 0xea2f8e, 0xff8fc8), // burnt
];
const DARK = rgb(0x15100f), WHITE = rgb(0xf4ecd6), GLINT = rgb(0xffffff), STRAW = rgb(0xd8c79a);

function tend(g: Genome): void {
  const m = g.morphology, a = g.anatomy, rng = stream(g, 'build'), build = rng.int(0, 3);
  // Genes drawn each on its own give balls that are all average. Three builds, and those left as they fell: a tight
  // hedgehog of short thorns, a big airy one with few stems and long thorns, a tangle in bloom.
  const towards = (name: string, low: number, high: number) => { const gene = SCHEMA.morphology[name]; m[name] = lerp(m[name], lerp(gene.min, gene.max, rng.range(low, high)), 0.75); };
  const count = (name: string, low: number, high: number) => { const gene = SCHEMA.anatomy[name]; a[name] = Math.round(lerp(gene.min, gene.max, rng.range(low, high))); };
  if (build === 0) { count('ribs', 0.65, 1); towards('girth', 0, 0.4); towards('bristle', 0.6, 1); towards('thorns', 0, 0.45); towards('stem', 0.5, 1); }
  else if (build === 1) { count('ribs', 0, 0.35); towards('girth', 0.6, 1); towards('thorns', 0.6, 1); towards('bristle', 0, 0.45); towards('weave', 0, 0.4); }
  else if (build === 2) { towards('tangle', 0.65, 1); towards('weave', 0.6, 1); count('flowers', 0.55, 1); count('leaves', 0.5, 1); }
  const big = share(m.girth, SCHEMA.morphology.girth.min, SCHEMA.morphology.girth.max);
  // A bigger wheel rolls faster, and the bud in it does not grow as much as its cage.
  m.heart = lerp(m.heart, 0.45 - 0.09 * big, 0.5);
  g.behavior.rush = lerp(g.behavior.rush, 6.6 + 1.6 * big, 0.4);
  g.behavior.pace = lerp(g.behavior.pace, 1.7 + 0.8 * big, 0.3);
  thin(g, HABITS, SCHEMA.gear);
}

function correlate(g: Genome): void {
  // The one saturated colour of the family is always somewhere on it: without a flower in its thorns, the bud wears it.
  if (!g.anatomy.flowers) g.anatomy.crest = 1;
  if (g.gear) limit(g, SLOTS);
  // A small ball does not carry what is as big as itself: a hard hat or a pot becomes the rag that was under it.
  if (g.gear && g.gear.caught >= 5 && g.morphology.girth < BURDEN) g.gear.caught -= 4;
}

// ---------------------------------------------------------------------------------------------------------------------
// The cage: where every stem, thorn, leaf and flower is, around its middle. Its shape decides how it rolls.
// ---------------------------------------------------------------------------------------------------------------------

/** Points kept of each stem from close, slices of a whole turn in the rolling tables, pieces the cage swells in. */
const RINGS = 11, TABLE = 48, SECTORS = 6;
/** m a thorn goes into the sand under the ball, and what is softer than a thorn; share of a swelling that the middle of a stem follows; m the cage swells when it bristles. */
const SINK = 0.01, SOFT = 0.012, HOLD = 0.9, PUFF = 0.07;
/** m: what it has caught fits in a ball of that radius, that far out of the stem that holds it. */
const LOAD = { radius: 0.17, out: 0.07 };

interface Stem { points: THREE.Vector3[]; radii: number[]; hold: number[]; twig: boolean }
interface Spike { at: THREE.Vector3; dir: THREE.Vector3; length: number; r: number; hold: number }
interface Blade { at: THREE.Vector3; dir: THREE.Vector3; face: THREE.Vector3; length: number; hold: number }
interface Bloom { at: THREE.Vector3; dir: THREE.Vector3; stalk: number; head: number }
interface Load { at: THREE.Vector3; out: THREE.Vector3; along: THREE.Vector3 }
interface Cage { radius: number; hub: number; thorn: number; ribs: number; stems: Stem[]; spikes: Spike[]; blades: Blade[]; blooms: Bloom[]; load?: Load }

/** A flower, in sizes of its head: where its tuft starts and how long it is, how wide it ends, how far the points of the head reach. */
const BLOOM = { tuft: 1.25, long: 1.45, wide: 1.28, head: 1.5, tip: 3 };
/** How much of a flower's way is out of the ball, at most: the rest is along the axle. */
const LEAN = 1 / Math.hypot(1, 0.6);

function cageOf(g: Genome): Cage {
  const m = g.morphology, a = g.anatomy, rng = stream(g, 'cage'), R = m.girth, hub = R * 0.9, n = a.ribs * 2, big = 0.75 + 0.5 * (R / 0.39);
  const r0 = 0.026 * m.stem * Math.sqrt(R / 0.39), thorn = 0.074 * m.thorns * big;
  /** How far from the axle a stem is, from one hub (0) to the other (1), and where that is for a stem turned by `phi` around it. */
  const rho = (t: number) => R * (0.07 + 0.93 * Math.sin(Math.PI * t) ** 0.8);
  const spot = (t: number, phi: number, k = 1) => v3(hub * Math.cos(Math.PI * t), k * rho(t) * Math.cos(phi), k * rho(t) * Math.sin(phi));
  const hold = (t: number) => HOLD * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.7;
  const stems: Stem[] = [], spikes: Spike[] = [], ribs: { phi(t: number): number; lift(t: number): number; thick(t: number): number }[] = [];
  const spike = (at: THREE.Vector3, t: number, r: number) => {
    const dir = at.clone().normalize().add(v3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).multiplyScalar(0.5)).normalize();
    spikes.push({ at, dir, length: thorn * rng.range(0.6, 1.25), r, hold: hold(t) });
  };
  // The stems go from one hub to the other, every other one leaning the other way: woven, they cross.
  for (let k = 0; k < n; k++) {
    const way = k % 2 ? 1 : -1, phi0 = ((k + 0.45 * rng.range(-1, 1) * (0.25 + 0.75 * m.tangle)) / n) * TAU;
    const twist = way * m.weave * rng.range(1, 1.8), layer = 1 - (k % 3 === 1 ? 0.11 * rng.range(0.4, 1) : 0);
    const rib = {
      phi: (t: number) => phi0 + twist * (t - 0.5) + 0.4 * m.tangle * noise3(t * 2.6, k * 1.9, 0.3, g.seed),
      lift: (t: number) => layer * (1 + 0.11 * m.tangle * noise3(t * 3.3, k * 2.7, 4.1, g.seed)),
      thick: (t: number) => r0 * (1.3 - 0.55 * Math.sin(Math.PI * t)) * (1 + 0.18 * noise3(t * 5, k * 1.3, 7.7, g.seed)),
    };
    ribs.push(rib);
    const stem: Stem = { points: [], radii: [], hold: [], twig: false };
    for (let i = 0; i < RINGS; i++) {
      const t = 0.02 + (0.96 * i) / (RINGS - 1);
      stem.points.push(spot(t, rib.phi(t), rib.lift(t)));
      stem.radii.push(rib.thick(t));
      stem.hold.push(hold(t));
    }
    stems.push(stem);
    for (let i = 1; i < RINGS - 1; i++) {
      const count = Math.floor(m.bristle) + (rng.chance(m.bristle % 1) ? 1 : 0), t = 0.02 + (0.96 * i) / (RINGS - 1);
      for (let c = 0; c < count; c++) spike(stem.points[i].clone().lerp(stem.points[i + 1], rng.range(0, 0.8)), t, stem.radii[i] * 0.55);
    }
  }
  // Twigs leave them sideways along the ball, and end in a thorn.
  for (let k = 0; k < n; k++) for (let j = 0; j < a.twigs; j++) {
    const rib = ribs[k], from = 0.18 + (0.64 * (j + rng.range(0.2, 0.8))) / a.twigs, side = rng.sign(), length = R * rng.range(0.4, 0.8), drift = 0.07 * rng.range(-1, 1);
    // Most of them lie on the ball; some stand out of it, some dive into it.
    const stray = rng.chance(0.45) ? rng.range(0.06, 0.15) : rng.chance(0.3) ? -rng.range(0.08, 0.2) : 0.03;
    const stem: Stem = { points: [], radii: [], hold: [], twig: true }, sweep = (side * length) / rho(from);
    for (let i = 0; i < 4; i++) {
      const u = i / 3, t = from + drift * u;
      stem.points.push(spot(t, rib.phi(from) + sweep * u, rib.lift(from) * (1 + stray * u * u)));
      stem.radii.push(rib.thick(from) * (0.72 - 0.42 * u));
      stem.hold.push(hold(t));
    }
    stems.push(stem);
    for (let i = 1; i < 3; i++) if (rng.chance(Math.min(1, m.bristle))) spike(stem.points[i].clone(), from, stem.radii[i] * 0.6);
    const end = stem.points[3], onwards = end.clone().sub(stem.points[2]).normalize();
    spikes.push({ at: end.clone(), dir: onwards.addScaledVector(end.clone().normalize(), 0.6).normalize(), length: thorn * rng.range(0.7, 1.1), r: stem.radii[3] * 0.9, hold: hold(from) });
  }
  // Dry leaves lie along the stems.
  const blades: Blade[] = [];
  for (let k = 0; k < a.leaves; k++) {
    const rib = ribs[rng.int(0, n - 1)], t = rng.range(0.22, 0.78), at = spot(t, rib.phi(t), rib.lift(t)), out = at.clone().normalize();
    const onwards = spot(t + 0.02, rib.phi(t + 0.02), rib.lift(t + 0.02)).sub(at).normalize().multiplyScalar(rng.sign());
    // They lie along the ball, held by the thorns: nothing of them stands out further than a thorn does.
    blades.push({ at: at.addScaledVector(out, 0.012), dir: onwards.addScaledVector(out, 0.18).normalize(), face: out, length: R * rng.range(0.24, 0.36), hold: hold(t) });
  }
  // The flowers stand out of its sides, near the hubs: what is there never comes under the ball as it rolls.
  const blooms: Bloom[] = [];
  for (let f = 0; f < a.flowers; f++) {
    const side = f % 2 ? -1 : 1, rib = ribs[Math.floor(((f + rng.next()) / a.flowers) * n) % n], near = rng.range(0.1, 0.2), t = side > 0 ? near : 1 - near;
    const at = spot(t, rib.phi(t), rib.lift(t)), sway = v3(0, rng.range(-0.2, 0.2), rng.range(-0.2, 0.2)), stalk = R * rng.range(0.04, 0.1), head = 0.058 * m.bloom * big * rng.range(0.92, 1.08);
    // It leans out no further than the ball goes: on a small ball it points along the axle.
    const out = v3(0, at.y, at.z), lean = Math.min(LEAN, Math.max(0.2, (0.94 * R - out.length()) / (stalk + head * BLOOM.tip)));
    blooms.push({ at, dir: out.normalize().multiplyScalar(lean).add(v3(side * Math.sqrt(1 - lean * lean), 0, 0)).addScaledVector(sway, LEAN).normalize(), stalk, head });
  }
  // What the wind left in its thorns, on a side as well.
  let load: Load | undefined;
  if (wears(g, 'caught')) {
    // On one of its cheeks, by the hub: what is there shows from every side and hardly ever comes under the ball.
    // As near the hub as it takes for it to stay within the ball: on a small one it caps the hub.
    const room = Math.max(0.1 * R, 0.93 * R - LOAD.radius - 0.55 * LOAD.out), near = Math.min(0.15, Math.asin(Math.max(0, (room / R - 0.07) / 0.93) ** 1.25) / Math.PI);
    const side = rng.sign(), rib = ribs[rng.int(0, n - 1)], t = side > 0 ? near : 1 - near, at = spot(t, rib.phi(t), rib.lift(t) * 1.02);
    const out = v3(0, at.y, at.z).normalize().multiplyScalar(0.55).add(v3(side * 0.85, 0, 0)).normalize(), inwards = t + 0.02 * side, onwards = spot(inwards, rib.phi(inwards), rib.lift(inwards) * 1.02).sub(at);
    load = { at, out, along: onwards.addScaledVector(out, -onwards.dot(out)).normalize() };
  }
  return { radius: R, hub, thorn, ribs: n, stems, spikes, blades, blooms, load };
}

const TIP = v3();

/**
 * How the cage rolls. At each angle of a turn its centre stands as high as the lowest thing on it asks: a stem on the
 * ground, a thorn a little into it. Rolling without sliding, it moves by that height for each radian it turns, so the
 * distance of a turn and the angle at each share of that distance both come from the same table.
 */
function rolling(cage: Cage, bone: number): RollSpec {
  // What can touch the ground, as balls: where each is from the axle, how big it is, and how far it goes into the sand.
  const ys: number[] = [], zs: number[] = [], pads: number[] = [];
  const touch = (p: THREE.Vector3, radius: number, sink: number) => { ys.push(p.y); zs.push(p.z); pads.push(radius - sink); };
  for (const stem of cage.stems) stem.points.forEach((p, i) => touch(p, stem.radii[i] * 1.12, 0));
  for (const spike of cage.spikes) touch(TIP.copy(spike.at).addScaledVector(spike.dir, spike.length), 0, SINK);
  for (const blade of cage.blades) {
    touch(TIP.copy(blade.at).addScaledVector(blade.dir, blade.length), 0.01, SOFT);
    touch(TIP.copy(blade.at).addScaledVector(blade.dir, blade.length * 0.5), blade.length * 0.24, SOFT);
  }
  for (const bloom of cage.blooms) {
    touch(TIP.copy(bloom.at).addScaledVector(bloom.dir, bloom.stalk + bloom.head * 0.7), bloom.head * BLOOM.head, SOFT);
    touch(TIP.copy(bloom.at).addScaledVector(bloom.dir, bloom.stalk + bloom.head * (BLOOM.tuft + BLOOM.long)), bloom.head * BLOOM.wide, SOFT);
    touch(TIP.copy(bloom.at).addScaledVector(bloom.dir, bloom.stalk + bloom.head * BLOOM.tip), 0, SOFT);
  }
  if (cage.load) touch(TIP.copy(cage.load.at).addScaledVector(cage.load.out, LOAD.out), LOAD.radius, SINK);
  const raw: number[] = [], lift: number[] = [], far = [0], turn = [0];
  for (let i = 0; i < TABLE; i++) {
    const theta = (i / TABLE) * TAU, cos = Math.cos(theta), sin = Math.sin(theta);
    let high = 0;
    for (let k = 0; k < ys.length; k++) high = Math.max(high, pads[k] - ys[k] * cos + zs[k] * sin);
    raw.push(high);
  }
  // One long thorn does not make it jump: the bumps are smoothed, as long as nothing goes further into the ground for it.
  for (let i = 0; i < TABLE; i++) {
    let sum = 0;
    for (let k = -2; k <= 2; k++) sum += raw[(i + k + TABLE) % TABLE];
    lift.push(Math.max(sum / 5, raw[i] - 0.004));
  }
  for (let i = 0; i < TABLE; i++) far.push(far[i] + ((lift[i] + lift[(i + 1) % TABLE]) / 2) * (TAU / TABLE));
  const whole = far[TABLE];
  for (let j = 1, i = 0; j <= TABLE; j++) {
    const want = (j / TABLE) * whole;
    while (i < TABLE - 1 && far[i + 1] < want) i++;
    turn.push(((i + (want - far[i]) / (far[i + 1] - far[i])) / TABLE) * TAU);
  }
  return { bone, radius: whole / TAU, lift, far, turn };
}

/** How high the centre stands once turned by `theta`. */
function liftAt(roll: RollSpec, theta: number): number {
  const f = (((theta / TAU) % 1) + 1) % 1 * TABLE, i = Math.floor(f) % TABLE;
  return lerp(roll.lift[i], roll.lift[(i + 1) % TABLE], f - Math.floor(f));
}
/** m rolled once turned by `theta`, backwards as well. */
function rolled(roll: RollSpec, theta: number): number {
  const turns = Math.floor(theta / TAU), f = (theta / TAU - turns) * TABLE, i = Math.min(TABLE - 1, Math.floor(f));
  return turns * roll.far[TABLE] + lerp(roll.far[i], roll.far[i + 1], f - i);
}
/** rad turned once rolled by `distance`: the other way around. */
function turned(roll: RollSpec, distance: number): number {
  const whole = roll.far[TABLE], turns = Math.floor(distance / whole), f = (distance / whole - turns) * TABLE, i = Math.min(TABLE - 1, Math.floor(f));
  return turns * TAU + lerp(roll.turn[i], roll.turn[i + 1], f - i);
}

/** The bud in the middle: it hangs from the axle, most of it under it, so that it stays upright by its own weight. */
function heartOf(g: Genome, C: THREE.Vector3) {
  const m = g.morphology, look = g.appearance, R = m.girth, rh = m.heart * R;
  const bulb = new Bulb({ bottom: v3(0, C.y - 1.5 * rh, 0), top: v3(0, C.y + 0.8 * rh, 0), bow: v3(0, 0, -0.04 * rh), radius: rh, belly: 0.42, low: 2.2, high: 1.7, flat: 1.08 }, AHEAD);
  const eye = 0.36 * rh * look.eyes, es = 0.6, et = 0.5;
  // Its roots hang under it as far as the cage leaves them room.
  const length = Math.min(0.3, Math.max(0.06, R * 0.86 - 1.5 * rh - 0.04) * 0.85);
  const leg = (side: number) => {
    const hip = bulb.center(0.1).add(v3(side * 0.42 * rh, 0, 0.05 * rh)), knee = hip.clone().add(v3(side * 0.12 * rh, -0.5 * length, 0.15 * length));
    return { hip, knee, foot: knee.clone().add(v3(0, -0.5 * length, -0.1 * length)) };
  };
  return { bulb, rh, eye, es, et, length, leg, gaze: bulb.surface(es, 0, v3(), 0.3), brow: bulb.surface(es + 0.16, 0, v3(), 0.15), top: bulb.center(0.97) };
}

function design(g: Genome): Design {
  const cage = cageOf(g), R = cage.radius, bones: BoneSpec[] = [], at: Record<string, number> = {};
  const bone = (name: string, parent: number, where: THREE.Vector3) => { at[name] = bones.length; bones.push({ name, parent, at: where }); return at[name]; };
  bone('root', -1, v3());
  // It rests as its shape asks, unturned.
  const roll = rolling(cage, 2), C = v3(0, roll.lift[0], 0), h = heartOf(g, C);
  bone('body', 0, C.clone());
  roll.bone = bone('cage', at.body, C.clone());
  for (let k = 0; k < SECTORS; k++) bone(`sector${k}`, at.cage, C.clone());
  bone('heart', at.body, C.clone());
  bone('gaze', at.heart, h.gaze);
  bone('brow', at.heart, h.brow);
  bone('crest', at.heart, h.top);
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R', leg = h.leg(side);
    bone(`thigh${tag}`, at.heart, leg.hip);
    bone(`shin${tag}`, at[`thigh${tag}`], leg.knee);
  }
  // What a hard enough hit takes off it: its flowers, and what it had caught.
  const shed: LooseSpec[] = [];
  cage.blooms.forEach((bloom, f) => {
    const base = bloom.at.clone().add(C), reach = bloom.stalk + bloom.head * BLOOM.tip;
    bone(`flower${f}`, at.cage, base);
    shed.push({ name: `flower${f}`, bone: at[`flower${f}`], at: base.clone().addScaledVector(bloom.dir, reach * 0.62), axis: bloom.dir.clone(), half: reach * 0.36, radius: bloom.head, mass: 0.12, hold: 5 });
  });
  if (cage.load) {
    const base = cage.load.at.clone().add(C);
    bone('load', at.cage, base);
    shed.push({ name: 'load', bone: at.load, at: base.clone().addScaledVector(cage.load.out, LOAD.out), axis: cage.load.out.clone(), half: 0.07, radius: 0.13, mass: 0.5, hold: 6 });
  }

  const mass = (20.8 * R - 0.4) * g.physics.density, limber = g.physics.limber, parts: PartSpec[] = [];
  const part = (name: string, from: string, tip: THREE.Vector3, radius: number, parent: number, weight: number, role: PartSpec['role'], side: number, joint?: PartSpec['joint'], reflex?: PartSpec['reflex']) =>
    parts.push({ name, bone: at[from], tip, radius, parent, mass: mass * weight, role, side, joint, reflex }) - 1;
  // The cage is a ball, as wide as it rolls. Its axle is its only direction: nothing in it stands up.
  const core = part('ball', 'body', C.clone().add(v3(0.04, 0, 0)), roll.radius, -1, 0.4, 'core', 0);
  parts[core].rolls = true;
  // The bud hangs in it by a joint that stops nowhere: the cage turns around it.
  const heart = part('heart', 'heart', h.bulb.center(0.2), h.rh * 0.8, core, 0.42, 'trunk', 0, { kind: 'ball', cone: Math.PI, twist: Math.PI });
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R', leg = h.leg(side);
    const thigh = part(`thigh${tag}`, `thigh${tag}`, leg.knee, h.rh * 0.16, heart, 0.03, 'leg', side, { kind: 'ball', cone: 1.1 * limber, twist: 0.5 }, { want: v3(0.2, -1, 0.3), wave: 0.8 });
    part(`shin${tag}`, `shin${tag}`, leg.foot, h.rh * 0.12, thigh, 0.02, 'leg', side, { kind: 'hinge', most: 2.2 }, { bend: 0.9, wave: 0.8 });
  }
  part('crest', 'crest', h.top.clone().add(v3(0, 0.5 * h.rh, 0)), h.rh * 0.3, heart, 0.08, 'tail', 0, { kind: 'ball', cone: 0.8 * limber, twist: 0.4 }, { want: v3(0, 1, -0.3), wave: 0.5 });

  const out = R + cage.thorn, whole = roll.far[TABLE];
  // What stands out of its cheeks makes it wider than its cage.
  let wide = out;
  for (const bloom of cage.blooms) wide = Math.max(wide, Math.abs(bloom.at.x + bloom.dir.x * (bloom.stalk + bloom.head * BLOOM.tip)) + bloom.head * 0.5);
  if (cage.load) wide = Math.max(wide, Math.abs(cage.load.at.x + cage.load.out.x * LOAD.out) + LOAD.radius * 0.8);
  return {
    plan: 'thistle', bones, legs: [], parts, at, mass, loose: shed, roll,
    tall: C.y + out, wide, long: out,
    heart: C.clone(),
    // One stride is one whole turn, walking or rushing: it only turns faster.
    stride: { walk: whole, chase: whole },
    acts: { idle: 3.4, roar: 1.4, attack: 0.8, blow: 0.42 },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The mesh
// ---------------------------------------------------------------------------------------------------------------------

const A = v3(), B = v3(), N = v3(), P = v3();

/** A thorn: three faces to a point. Its end may follow another bone than its foot: that is how they bristle. */
function thorn(s: Sculpt, base: THREE.Vector3, dir: THREE.Vector3, length: number, r: number, color: Rgb, tip: Rgb, skin: Skin, end: Skin): void {
  const side = A.crossVectors(dir, Math.abs(dir.y) < 0.9 ? UP : AHEAD).normalize(), other = B.crossVectors(dir, side), first = s.vertices;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU;
    N.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
    s.vertex(P.copy(base).addScaledVector(N, r), N, color, k / 3, 0, 'plain', skin);
  }
  s.vertex(P.copy(base).addScaledVector(dir, length), dir, tip, 0.5, 1, 'plain', end);
  for (let k = 0; k < 3; k++) s.index.push(first + k, first + ((k + 1) % 3), first + 3);
}

/** A brush of filaments: the flower of a thistle, and the crest of the bud. It widens out of what holds it. */
function tuft(s: Sculpt, base: THREE.Vector3, dir: THREE.Vector3, size: number, from: Rgb, to: Rgb, skin: Skin, sides: number, fine: boolean, short = false): void {
  const at = (k: number) => base.clone().addScaledVector(dir, k * size);
  // Narrow where the head holds it, wide at its end: a shaving brush, not a bulb.
  if (short || !fine) {
    const stations: Station[] = short
      ? [{ at: at(0), r: size * 0.6, skin, color: from }, { at: at(BLOOM.long), r: size * BLOOM.wide, skin, color: mix(from, to, 0.7) }]
      : [{ at: at(0), r: size * 0.5, skin, color: shade(from, 0.75) }, { at: at(0.5), r: size * 0.66, skin, color: from }, { at: at(1.05), r: size * 1.0, skin, color: mix(from, to, 0.55) }, { at: at(BLOOM.long), r: size * BLOOM.wide, skin, color: to }];
    s.tube(stations, { sides, tile: 'leaf', start: 'open', end: 'point', bulge: 0.22, rooted: 0.25 });
    return;
  }
  // Seen from near, its end is ragged: the filaments stand out of it, each its own way.
  const rim = BLOOM.long - 0.3, wide = BLOOM.wide * 0.9, pale = shade(to, 1.12);
  s.tube([{ at: at(0), r: size * 0.5, skin, color: shade(from, 0.75) }, { at: at(0.5), r: size * 0.68, skin, color: from }, { at: at(rim - 0.2), r: size * 0.98, skin, color: mix(from, to, 0.5) }, { at: at(rim), r: size * wide, skin, color: mix(from, to, 0.8) }],
    { sides, tile: 'leaf', ridges: sides, depth: 0.34, groove: 0.5, start: 'open', end: 'point', bulge: 0.3, rooted: 0.25 });
  const side = A.crossVectors(dir, Math.abs(dir.y) < 0.9 ? UP : AHEAD).normalize().clone(), other = B.crossVectors(dir, side).clone(), root = v3(), way = v3();
  for (let k = 0; k <= sides; k++) {
    // One in the middle, the others around it, leaning out a little: none goes further than the brush did when it was cut flat.
    const middle = k === sides, a = ((k + 0.5) / sides) * TAU, out = middle ? 0 : 0.7 + 0.2 * Math.sin(k * 2.4);
    way.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
    root.copy(at(rim - (middle ? 0 : 0.12))).addScaledVector(way, out * wide * size);
    way.multiplyScalar(middle ? 0 : 0.3 + 0.12 * Math.cos(k * 1.7)).add(dir).normalize();
    thorn(s, root, way, size * (middle ? 0.52 : 0.4 + 0.1 * Math.sin(k * 3.1)), size * (middle ? 0.3 : 0.24), mix(from, to, 0.8), pale, skin, skin);
  }
}

/** A dry thistle leaf: lobes that end in points. */
const lobed = (t: number) => (0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * 3.5))) * Math.sin(Math.PI * t ** 0.8) ** 0.6;

/** What the desert does to dry stems: uneven tones, and its dust all over, since no side of a ball stays up. */
function powder(s: Sculpt, from: number, dust: Rgb, seed: number): void {
  const { position, color } = s;
  for (let i = from * 3; i < position.length; i += 3) {
    const blotch = 0.5 + 0.5 * noise3(position[i] * 5.1, position[i + 1] * 5.1, position[i + 2] * 5.1, seed), tone = 1 + 0.26 * (blotch - 0.5), dusty = 0.13 * blotch;
    for (let k = 0; k < 3; k++) { const c = color[i + k] * tone; color[i + k] = c + (dust[k] - c) * dusty; }
  }
}

function* grow(g: Genome, d: Design, s: Sculpt, detail: number, thrift = 0): Generator<void, void, void> {
  const a = g.anatomy, look = g.appearance, q = quality(detail, thrift), at = d.at, C = d.bones[at.cage].at, cage = cageOf(g), h = heartOf(g, C), rh = h.rh;
  const pal = PALETTES[look.palette], dry = look.dry, near = detail >= 1, mid = detail >= 0.5;
  const bleach = (c: Rgb, k = 0.2) => mix(c, STRAW, k * dry);
  const save = (n: number) => Math.max(3, Math.round(n * (1 - thrift)));
  const ragged = near;
  const heart = bind(at.heart), dark = pal.heart, belly = mix(pal.heart, pal.scale, 0.6);

  // --- The bud: dark, scaled like the head of a thistle before it opens -------------------------------------------------
  s.tube(h.bulb.stations(q.rings(9), () => heart, (t) => mix(belly, dark, smooth(0.08, 0.6, t)), 0.03, 0.97), {
    sides: q.sides(11), tile: 'husk', around: 2, along: 2, up: AHEAD, steady: true, bulge: 0.5, ridges: q.fine ? 8 : 0, depth: 0.05, groove: 0.3, lumps: 0.04, grain: 7, seed: g.seed,
  });
  if (q.mid) {
    // Its scales, in rows towards the top: none over its eyes.
    for (const [high, count, size] of q.fine ? [[0.74, 8, 0.5], [0.87, 6, 0.42]] : [[0.82, 5, 0.5]]) for (let k = 0; k < count; k++) {
      const theta = ((k + (high > 0.8 ? 0.5 : 0)) / count) * TAU;
      if (high < 0.8 && Math.cos(theta) > 0.45) continue;
      const base = h.bulb.surface(high, theta, v3(), -0.06), n = h.bulb.normal(high, theta);
      s.leaf({ base, dir: v3(0, 1, 0).addScaledVector(n, 0.7).normalize(), face: n, length: rh * size, width: rh * size * 0.85, rows: q.fine ? 2 : 1, bend: -0.45, fold: 0.5, color: pal.scale, tip: mix(pal.scale, pal.thorn, 0.55), skin: () => heart });
    }
    // Two roots hold it to the hubs: their ends stay on the axle whatever the bud does.
    for (const side of [1, -1]) {
      const shoulder = h.bulb.surface(0.68, (side * Math.PI) / 2, v3(), -0.12), hand = v3(side * (cage.hub - 0.015), C.y, 0), elbow = shoulder.clone().lerp(hand, 0.55).add(v3(0, -0.16 * rh, 0.1 * rh));
      limb(s, { joints: [shoulder, elbow, hand], bones: [at.heart, at.body], radii: [rh * 0.12, rh * 0.075, rh * 0.085], colors: [mix(dark, pal.root, 0.5), pal.root, shade(pal.root, 1.2)], sides: q.sides(5), rings: q.rings(3), knuckle: 0.25, blend: 0.45, seed: g.seed + side, look: { start: 'point', rooted: 0.3 } });
      if (q.fine) s.blob(hand, v3(side * rh * 0.1, 0, 0), rh * 0.2, pal.root, bind(at.body), { sides: 6, rings: 2, tile: 'bark', lumps: 0.2, seed: g.seed });
    }
    // And two more hang under it and pedal.
    for (const side of [1, -1]) {
      const tag = side > 0 ? 'L' : 'R', leg = h.leg(side), shin = bind(at[`shin${tag}`]);
      limb(s, { joints: [leg.hip, leg.knee, leg.foot], bones: [at[`thigh${tag}`], at[`shin${tag}`]], radii: [rh * 0.17, rh * 0.12, rh * 0.085], colors: [dark, pal.root, shade(pal.root, 1.25)], sides: q.sides(5), rings: q.rings(3), knuckle: 0.3, anchor: heart, seed: g.seed + 5 + side, look: { start: 'point' } });
      if (q.fine) for (const toe of [-1, 0, 1]) tendril(s, { base: leg.foot, dir: v3(0.5 * toe, -0.5, 0.8), droop: v3(0, -1, 0), bend: 0.7, length: rh * 0.3, r: rh * 0.05, skin: shin, color: shade(pal.root, 1.25), end: pal.thorn, sides: 3, rings: 2 });
    }
  }
  // What it wears on its head.
  const crest = bind(at.crest);
  if (a.crest === 1) tuft(s, h.top.clone().add(v3(0, -0.12 * rh, 0)), v3(0, 1, -0.12).normalize(), rh * 0.5, pal.bloom, pal.tuft, crest, near ? save(9) : mid ? 6 : 4, ragged, !mid);
  else if (a.crest === 2 && q.mid) for (let k = 0; k < (q.fine ? 4 : 3); k++) {
    const turn = (k / 4) * TAU + 0.5, dir = v3(0.45 * Math.cos(turn), 1, 0.45 * Math.sin(turn) - 0.15), end = tendril(s, { base: h.top.clone().add(v3(0, -0.08 * rh, 0)), dir, droop: v3(0, -1, 0), bend: 0.5, length: rh * (0.75 + 0.2 * (k % 2)), r: rh * 0.05, tip: rh * 0.035, skin: crest, color: bleach(pal.stem), end: pal.thorn, sides: 3, rings: q.fine ? 3 : 2 });
    s.blob(end, dir.normalize().multiplyScalar(rh * 0.11), rh * 0.075, pal.thorn, crest, { sides: q.fine ? 5 : 4, rings: 2, tile: 'husk' });
  } else if (a.crest === 3 && q.mid) for (let k = 0; k < (q.fine ? 5 : 3); k++) {
    const turn = (k / (q.fine ? 5 : 3)) * TAU + 0.9, out = v3(Math.cos(turn), 0, Math.sin(turn));
    s.leaf({ base: h.top.clone().add(v3(0, -0.1 * rh, 0)), dir: v3(0, 1, 0).addScaledVector(out, 0.75).normalize(), face: out.clone().negate().setY(0.6), length: rh * 0.95, width: rh * 0.5, rows: q.fine ? 6 : 3, bend: 0.8, fold: 0.45, shape: lobed, color: bleach(pal.leaf, 0.5), tip: bleach(pal.thorn, 0.2), skin: () => crest });
  }
  yield;
  s.weather({ soil: SOILS[look.dust], dust: DUSTS[look.dust], seed: g.seed, reach: 0.05, amount: 0.8 });

  // --- Its face: two big pale eyes in the dark, which the game moves by their pupils --------------------------------------
  const face = look.face, gaze = bind(at.gaze), frown = bind(at.brow);
  for (const side of [1, -1]) {
    const big = face === 2 ? (side > 0 ? 1.28 : 0.74) : face === 4 ? (side > 0 ? 1.22 : 0) : face === 5 ? 1.1 : 1, size = h.eye * (big || 1);
    const theta = side * (face === 5 ? h.et * 1.2 : h.et), p = h.bulb.surface(h.es, theta), n = h.bulb.normal(h.es, theta).lerp(AHEAD, 0.45).normalize();
    const across = v3().crossVectors(UP, n).normalize(), upward = v3().crossVectors(n, across);
    if (big) {
      s.blob(p.clone().addScaledVector(n, -0.2 * size), n.clone().multiplyScalar(size * 0.62), size, WHITE, heart, { sides: q.sides(near ? 14 : 10), rings: q.fine ? 4 : q.mid ? 3 : 2, bulge: 0.5 });
      // The pupil: small when it is startled or cross, looking a little inwards.
      const pupil = size * (face === 5 ? 0.36 : face === 1 ? 0.5 : 0.6), pp = p.clone().addScaledVector(n, 0.37 * size).addScaledVector(across, -side * 0.1 * size).addScaledVector(upward, (face === 3 ? -0.2 : -0.04) * size);
      s.blob(pp, n.clone().multiplyScalar(size * 0.1), pupil, DARK, gaze, { sides: q.sides(near ? 12 : 8), rings: q.mid ? 2 : 1, bulge: 0.35 });
      if (q.fine) s.blob(pp.clone().addScaledVector(n, 0.09 * size).addScaledVector(across, 0.3 * pupil).addScaledVector(upward, 0.34 * pupil), n.clone().multiplyScalar(size * 0.03), pupil * 0.3, GLINT, gaze, { sides: 5, rings: 1, bulge: 0.3 });
      // Heavy lids come down over half of them.
      if (face === 3 && q.mid) s.blob(p.clone().addScaledVector(n, -0.14 * size).addScaledVector(upward, 0.46 * size), n.clone().multiplyScalar(size * 0.66), size * 1.05, mix(dark, pal.scale, 0.5), heart, { sides: q.sides(9), rings: 3, bulge: 0.5, tile: 'skin' });
    } else if (q.mid) {
      // The eye it lost: a seam, and what holds it shut.
      s.blob(p.clone().addScaledVector(n, 0.03 * size), across.clone().multiplyScalar(size * 0.75), size * 0.16, DARK, heart, { sides: 5, rings: 3, tile: 'hollow', bulge: 0.3 });
      if (q.fine) for (const k of [-1, 0, 1]) s.blob(p.clone().addScaledVector(n, 0.07 * size).addScaledVector(across, k * 0.36 * size), upward.clone().multiplyScalar(size * 0.2), size * 0.035, pal.thorn, heart, { sides: 4, rings: 1 });
    }
    if (!q.mid) continue;
    // Its brows say the rest: level, down in the middle, one up, low, up.
    const inner = face === 1 ? 0.62 : face === 3 ? 0.84 : face === 5 ? 1.42 : face === 2 ? (side > 0 ? 1.3 : 0.8) : face === 4 ? (side > 0 ? 1.28 : 0.5) : 1.02;
    const outer = face === 1 ? 1.18 : face === 3 ? 0.7 : face === 5 ? 1.36 : face === 2 ? (side > 0 ? 1.36 : 0.7) : face === 4 ? (side > 0 ? 1.2 : 0.52) : 0.9;
    const thick = h.eye * 0.2, lift = (x: number, up: number, off: number) => p.clone().addScaledVector(across, side * x * size).addScaledVector(upward, up * size).addScaledVector(n, off * size);
    limb(s, { joints: [lift(-0.72, inner, 0.34), lift(0, (inner + outer) / 2 + 0.12, 0.42), lift(0.86, outer, 0.16)], bones: [at.brow, at.brow], radii: [thick * 1.2, thick * 1.1, thick * 0.5], colors: [pal.root, pal.root, shade(pal.root, 1.3)], sides: q.sides(6), rings: q.rings(3), look: { start: 'point', rooted: 0, tile: 'bark', bulge: 0.9 } });
  }
  if (q.mid) {
    // Its mouth: a line, up at the corners or down, or round with surprise.
    const where = (x: number, y: number) => h.bulb.surface(h.es - 0.25 + y, x * 0.42, v3(), 0.02), curve = face === 1 || face === 3 ? -0.035 : face === 5 ? 0 : 0.04;
    if (face === 5) s.blob(where(0, -0.02), AHEAD.clone().multiplyScalar(rh * 0.04), rh * 0.12, DARK, heart, { sides: q.sides(7), rings: 2, tile: 'hollow', bulge: 0.2 });
    else limb(s, { joints: [where(-1, curve), where(0, -curve * 0.5), where(1, curve)], bones: [at.heart, at.heart], radii: [rh * 0.03, rh * 0.05, rh * 0.03], colors: [DARK, DARK, DARK], sides: q.sides(5), rings: q.rings(3), look: { start: 'point', end: 'point', rooted: 0, tile: 'hollow' } });
  }
  yield;

  // --- The cage: stems from hub to hub, twigs, thorns ------------------------------------------------------------------------
  const start = s.vertices, stemColor = bleach(pal.stem), knot = bleach(pal.knot, 0.2), thornColor = bleach(pal.thorn, 0.15);
  // Further away the thorns are not drawn: the stems thicken and swell out to where their ends were, so that the ball keeps its size.
  const fat = near ? 1 : mid ? 1.3 : 1.9, swell = (near ? 0 : mid ? 0.3 : 0.75) * cage.thorn;
  const sector = (p: THREE.Vector3) => at.sector0 + (Math.floor(((((Math.atan2(p.z, p.y) / TAU) % 1) + 1) % 1) * SECTORS) % SECTORS);
  const skinOf = (p: THREE.Vector3, hold: number, more = 0): Skin => ({ a: at.cage, b: sector(p), w: Math.min(1, hold + more) });
  const place = (p: THREE.Vector3, hold: number) => p.clone().addScaledVector(N.copy(p).normalize(), (swell * hold) / HOLD).add(C);
  for (const side of [1, -1]) s.blob(v3(side * cage.hub, C.y, 0), v3(side * cage.radius * 0.07, 0, 0), cage.radius * 0.085 * fat ** 0.5, knot, bind(at.cage), { sides: save(near ? 7 : mid ? 5 : 4), rings: near ? 3 : 2, tile: 'bark', lumps: near ? 0.2 : 0, grain: 9, seed: g.seed });
  // In a horde a stem is a few straight pieces: as many as its budget lets it have, so that a ball of few stems stays round.
  const far = thrift > 0 ? 5 : cage.ribs <= 8 ? 8 : cage.ribs <= 10 ? 7 : 6;
  let k = 0;
  for (const stem of cage.stems) {
    const index = k++;
    // The twigs are what a crowded cage gives up first: some of them from close when nothing else was enough, more of them further away.
    if (stem.twig && (near ? thrift > 0.3 && index % 3 === 0 : mid ? thrift > 0.3 || index % (thrift > 0.2 ? 3 : 2) : cage.ribs > 10 || thrift > 0 || index % 2)) continue;
    const last = stem.points.length - 1, rings = stem.twig ? (near ? 4 : mid ? 3 : 2) : near ? RINGS : mid ? (thrift > 0.2 ? 6 : 7) : far, stations: Station[] = [];
    for (let i = 0; i < rings; i++) {
      const f = i / (rings - 1), p = rings === stem.points.length ? stem.points[i] : along(stem.points, f, v3()), j = Math.min(last - 1, Math.floor(f * last)), u = f * last - j;
      const hold = lerp(stem.hold[j], stem.hold[j + 1], u), tone = 0.5 + 0.5 * noise3(p.x * 6, p.y * 6, p.z * 6, g.seed + 3);
      const base = stem.twig ? mix(stemColor, thornColor, 0.5 * f) : mix(knot, stemColor, smooth(0, 0.3, Math.sin(Math.PI * f)));
      stations.push({ at: place(p, hold), r: lerp(stem.radii[j], stem.radii[j + 1], u) * fat, skin: skinOf(p, hold), color: mix(base, thornColor, 0.16 * tone) });
    }
    s.tube(stations, { sides: stem.twig ? 3 : save(near ? (cage.ribs <= 10 ? 5 : 4) : 3), tile: 'bark', along: stem.twig ? 1 : 3, start: 'point', end: 'point', bulge: 0.8, rooted: 0, lumps: near ? 0.12 : 0, grain: 14, seed: g.seed + index });
    if (index % 4 === 3) yield;
  }
  // Fewer of them at mid distance, and those a little bigger.
  const shown = (near ? 1 : mid ? 0.4 : 0) * (1 - thrift);
  cage.spikes.forEach((spike, i) => {
    if ((i * 0.61803) % 1 >= shown) return;
    thorn(s, place(spike.at, spike.hold), spike.dir, spike.length * (near ? 1 : 0.8), spike.r * (near ? 1 : 1.6), mix(stemColor, thornColor, 0.4), thornColor, skinOf(spike.at, spike.hold), skinOf(spike.at, spike.hold, 0.3));
  });
  yield;
  const leaf = bleach(pal.leaf, 0.55);
  cage.blades.forEach((blade, i) => {
    if (!mid || (!near && i % 2)) return;
    s.leaf({ base: place(blade.at, blade.hold), dir: blade.dir, face: blade.face, length: blade.length, width: blade.length * 0.44, rows: near ? 7 : 3, bend: 0.45, fold: 0.4, shape: near ? lobed : undefined, color: leaf, tip: mix(leaf, thornColor, 0.6), skin: () => skinOf(blade.at, blade.hold), vein: shade(leaf, 0.7) });
  });
  powder(s, start, DUSTS[look.dust], g.seed);
  yield;

  // --- Its flowers: the one colour that carries far ---------------------------------------------------------------------------
  const calyx = mix(pal.leaf, pal.knot, 0.45);
  cage.blooms.forEach((bloom, f) => {
    const skin = bind(at[`flower${f}`]), base = bloom.at.clone().add(C), neck = base.clone().addScaledVector(bloom.dir, bloom.stalk), size = bloom.head;
    if (mid) tendril(s, { base, dir: bloom.dir, length: bloom.stalk, r: 0.012 + size * 0.14, tip: 0.01 + size * 0.12, skin, color: stemColor, end: calyx, sides: 3, rings: near ? 2 : 1 });
    if (mid) {
      s.blob(neck.clone().addScaledVector(bloom.dir, size * 0.7), bloom.dir.clone().multiplyScalar(size * 0.85), size, calyx, skin, { sides: save(near ? 8 : 5), rings: near ? 3 : 2, tile: 'husk', bulge: 0.4, tip: shade(calyx, 0.75) });
      // The head of a thistle is all points: two rows of them, turned up towards the tuft.
      if (near) for (let j = 0; j < 10; j++) {
        const row = j % 2, turn = (j / 10) * TAU + f, out = A.crossVectors(bloom.dir, UP).normalize().clone().applyAxisAngle(bloom.dir, turn);
        thorn(s, neck.clone().addScaledVector(bloom.dir, size * (0.45 + 0.6 * row)).addScaledVector(out, size * (0.9 - 0.1 * row)), out.clone().addScaledVector(bloom.dir, 0.35 + 0.6 * row).normalize(), size * 0.62, size * 0.2, calyx, thornColor, skin, skin);
      }
      tuft(s, neck.clone().addScaledVector(bloom.dir, size * BLOOM.tuft), bloom.dir, size, pal.bloom, pal.tuft, skin, near ? save(9) : 5, ragged);
    } else {
      // From afar, one piece from the cage to the end of the tuft: a flower held by its stem, not a gem that floats beside it.
      const along = (k: number) => neck.clone().addScaledVector(bloom.dir, size * k);
      s.tube([
        { at: base, r: 0.012 + size * 0.14, skin, color: stemColor },
        { at: along(0.7), r: size * 0.8, skin, color: calyx },
        { at: along(BLOOM.tuft + 0.2), r: size * 0.62, skin, color: pal.bloom },
        { at: along(BLOOM.tuft + BLOOM.long), r: size * BLOOM.wide, skin, color: mix(pal.bloom, pal.tuft, 0.7) },
      ], { sides: 4, tile: 'leaf', start: 'open', end: 'point', bulge: 0.22 });
    }
  });

  // --- What the wind left in its thorns ---------------------------------------------------------------------------------------
  const caught = wears(g, 'caught');
  if (cage.load && caught) {
    const { out, along: onwards } = cage.load, skin = bind(at.load), base = cage.load.at.clone().add(C), tint = stream(g, 'gear');
    if (caught <= 2) {
      // Cloth: a rag of sacking, or what is left of a road worker's vest, wrapped around the stems.
      const color = caught === 1 ? BURLAP : VEST_COLORS[tint.int(0, VEST_COLORS.length - 1)];
      for (const way of mid ? [1, -1] : [1]) s.leaf({
        base: base.clone().addScaledVector(out, 0.04), dir: onwards.clone().multiplyScalar(way).addScaledVector(out, 0.3).normalize(), face: out, length: caught === 1 ? 0.21 : 0.19, width: 0.22, rows: near ? 5 : mid ? 3 : 2,
        bend: 0.9, fold: 0.2, ruffle: 0.25, waves: 2, shape: (t) => 0.78 + 0.22 * Math.sin(t * 9 + way), color, ramp: caught === 2 ? (t) => (t > 0.36 && t < 0.56 ? BAND : color) : undefined, skin: () => skin, tile: caught === 1 ? 'husk' : 'plain',
      });
    } else if (caught === 3) carton(s, seat(base.clone().addScaledVector(out, LOAD.out), out, onwards, skin), q, [0.095, 0.065, 0.08], [tint.next(), tint.next(), tint.next(), tint.next()], true);
    else if (caught === 4) sheet(s, seat(base.clone().addScaledVector(out, 0.04), onwards, out, skin), 0.14, 0.1, RUST, 0.55, near);
    else if (caught === 5) hardhat(s, seat(base.clone().addScaledVector(out, 0.01), out, onwards, skin), q, HAT_COLORS[tint.int(0, HAT_COLORS.length - 1)]);
    else pot(s, seat(base.clone().addScaledVector(out, -0.02), out, onwards, skin), q, g.seed);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// How it moves
// ---------------------------------------------------------------------------------------------------------------------

const E = new THREE.Euler();
const turn = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(E.set(x, y, z));
const wave = (x: number) => Math.sin(x * TAU);
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
const window01 = (t: number, from: number, to: number) => ease(clamp((t - from) / (to - from), 0, 1));
/** rad it rolls back before it leaps, s when it leaves the ground and when it comes down. */
const WIND = 0.6, LEAP = 0.26, LAND = 0.46;

function pose(p: Poser, g: Genome, motion: Motion): void {
  const { design: d } = p, { at } = d, roll = d.roll!, gait = g.gait, { mode, phase } = motion;
  p.rest();
  const moving = mode === 'walk' || mode === 'chase', running = mode === 'chase';
  const act = mode === 'attack' ? phase * d.acts.attack : mode === 'roar' ? phase * d.acts.roar : -1;
  // How far the cage has turned and rolled, how high it is off the ground, how much it bristles; what the bud does meanwhile.
  let theta = 0, ahead = 0, up = 0, puff = 0, lean = 0, yaw = 0, bank = 0, glare = 0, shake = 0, look = 0, down = 0, kick = 0, tuck = 0;
  if (moving) {
    // One stride is one turn, and the angle at each share of it is the one that keeps the ground still under the cage.
    const f = phase * TABLE, i = Math.min(TABLE - 1, Math.floor(f));
    theta = lerp(roll.turn[i], roll.turn[i + 1], f - i);
    // After something it bounces along: once or twice a turn, whatever its size.
    if (running) up = gait.hop * Math.abs(Math.sin(Math.PI * phase * Math.max(1, Math.round(roll.far[TABLE] / 1.8))));
    lean = gait.lean * (running ? 1 : 0.35) + 0.04 * wave(phase * 2);
    // It rolls where it goes, not where it faced: the axle turns with it, and it leans into the bend.
    yaw = clamp(motion.drift, -1.3, 1.3);
    bank = -0.3 * clamp(motion.drift, -1, 1) * (running ? 1 : 0.5);
    puff = 0.004 * wave(phase * 3) + (running ? 0.006 : 0);
    glare = running ? 0.7 : 0.1;
    look = clamp(motion.drift, -1, 1) * 0.9;
    down = running ? -0.1 : 0;
    kick = 1;
  } else if (mode === 'idle') {
    // At rest it rocks on the spot, and looks around.
    theta = gait.rock * wave(phase);
    ahead = rolled(roll, theta);
    puff = 0.008 * wave(phase * 2 + 0.3);
    lean = -0.7 * theta;
    look = 0.7 * wave(phase + 0.15) * window01(Math.abs(wave(phase * 0.5 + 0.1)), 0.2, 0.6);
    down = 0.1 * wave(phase * 2);
  } else if (mode === 'roar') {
    // The threat: it rolls back, every thorn out, and shakes.
    const back = window01(act, 0, 0.28) * (1 - window01(act, 1.05, 1.4)), out = window01(act, 0.18, 0.42) * (1 - window01(act, 1, 1.3));
    shake = wave(act * 11) * out;
    theta = -0.45 * back + 0.035 * shake;
    ahead = rolled(roll, theta);
    puff = PUFF * out + 0.01 * shake;
    glare = out;
    lean = 0.28 * out;
    tuck = -0.5 * out;
  } else {
    // The blow: it winds back, leaves the ground spinning like a saw, lands on what is in front of it, and rolls home.
    const reach = d.long * 0.75 + 0.2, wind = window01(act, 0, LEAP - 0.02), fly = clamp((act - LEAP) / (LAND - LEAP), 0, 1), home = window01(act, LAND + 0.04, d.acts.attack);
    if (act < LEAP) { theta = -WIND * wind; ahead = rolled(roll, theta); puff = -0.02 * wind; }
    else if (act < LAND) {
      ahead = lerp(rolled(roll, -WIND), reach, ease(fly));
      up = 0.24 * Math.sin(Math.PI * fly);
      theta = lerp(-WIND, TAU + turned(roll, reach), fly * fly);
      puff = lerp(-0.02, PUFF * 0.9, fly);
    } else { ahead = reach * (1 - home); theta = TAU + turned(roll, ahead); puff = PUFF * 0.9 * (1 - window01(act, LAND, LAND + 0.25)); }
    glare = 1 - home;
    lean = 0.35 * wind * (1 - fly) + 0.2 * fly * (1 - home);
    tuck = fly * (1 - home);
    down = -0.25 * fly * (1 - home);
  }

  // On a slope it stands as a wheel does: its axle follows the ground from side to side, and what bears is the part of
  // the cage that faces the slope, not the one under its middle. In a dip it rests on the rims.
  const body = p.p[at.body];
  let high = liftAt(roll, theta), tilt = 0;
  if (motion.ground) {
    const reach = 0.35 * high, front = motion.ground(0, ahead + reach), rear = motion.ground(0, ahead - reach), left = motion.ground(reach, ahead), right = motion.ground(-reach, ahead);
    const along = (front - rear) / (2 * reach), across = (left - right) / (2 * reach), facing = liftAt(roll, theta + Math.atan(along));
    tilt = Math.atan(across);
    high = Math.max(ahead ? motion.ground(0, ahead) : 0, (front + rear + left + right) / 4 - (facing - Math.sqrt(facing * facing - reach * reach))) + facing * Math.sqrt(1 + along * along + across * across);
  }
  body.y = high + up;
  body.z = ahead;
  turn(p.q[at.body], 0, yaw, bank + tilt);
  turn(p.q[at.cage], theta, 0, gait.wobble * (moving ? wave(phase) : 0.4 * wave(phase)) + 0.02 * shake);
  for (let k = 0; k < SECTORS; k++) {
    const phi = ((k + 0.5) / SECTORS) * TAU, more = puff * (1 + 0.25 * shake * (k % 2 ? 1 : -1));
    p.p[at.sector0 + k].set(0, more * Math.cos(phi), more * Math.sin(phi));
  }

  // --- The bud hangs from the axle: it swings, it never turns with the cage ---------------------------------------------------
  turn(p.q[at.heart], lean + 0.05 * shake, (moving ? 0.04 : 0.12) * wave(phase + 0.1) * (1 - glare), 0.05 * wave(phase + 0.35) - 0.5 * bank - tilt);
  p.p[at.heart].y -= 0.2 * up - 0.006 * wave(phase * 2);
  const eye = 0.36 * g.morphology.heart * g.morphology.girth * g.appearance.eyes;
  p.p[at.gaze].x += look * 0.24 * eye;
  p.p[at.gaze].y += down * eye;
  p.p[at.brow].y -= glare * 0.24 * eye;
  turn(p.q[at.crest], -0.3 * (running ? 1 : moving ? 0.3 : 0) + 0.1 * wave(phase * 2 + 0.2) + 0.25 * shake - 0.5 * tuck, 0, 0.12 * wave(phase + 0.3));
  // Its roots run in the air, as if that were what turned the wheel.
  for (let s = 0; s < 2; s++) {
    const beat = phase * (running ? 3 : 2) + (s ? 0.5 : 0);
    const swing = kick ? gait.paddle * 0.9 * wave(beat) : 0.14 * wave(phase + s * 0.3) + 0.3 * shake * (s ? 1 : -1);
    const bend = kick ? gait.paddle * (0.7 + 0.6 * wave(beat + 0.25)) : 0.25 + 0.1 * wave(phase * 2 + s * 0.4);
    turn(p.q[s ? at.thighR : at.thighL], swing * (1 - Math.abs(tuck)) - 1.1 * tuck, 0, (s ? 1 : -1) * 0.25 * Math.max(0, -tuck));
    turn(p.q[s ? at.shinR : at.shinL], bend * (1 - Math.abs(tuck)) + 1.5 * Math.max(0, tuck), 0, 0);
  }
}

function flaws(_g: Genome, d: Design): string[] {
  const found: string[] = [], roll = d.roll;
  if (!roll) return ['rien pour rouler'];
  const low = Math.min(...roll.lift), high = Math.max(...roll.lift);
  if (high - low > 0.22 * roll.radius) found.push('cage trop bosselée pour rouler');
  if (d.stride.walk < 1.5) found.push('boule trop petite pour rouler');
  if (d.bones.some((bone) => bone.at.y < 0)) found.push('os sous le sol');
  return found;
}

export const THISTLE: Species = { plan: 'thistle', name: 'Chardon roulant', schema: SCHEMA, habits: HABITS, things: THINGS, tend, correlate, design, grow, pose, flaws };
