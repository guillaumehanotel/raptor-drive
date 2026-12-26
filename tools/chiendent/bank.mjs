#!/usr/bin/env node
/**
 * The bank of the Chiendent: a reproducible set of checked genomes, far apart from each other, for every family.
 *
 *   node tools/chiendent/bank.mjs                    builds src/chiendent/bank.json (about two minutes)
 *   node tools/chiendent/bank.mjs --check            reads the bank again and checks every genome; exit code 1 if one fails
 *
 *   --seeds 3000        how many seeds are born per family to start with
 *   --iterations 4000   how many children are then tried per family
 *   --count 24          how many genomes are kept per family (with --check: the fewest a family may hold)
 *   --bins 6            how many boxes along each axis of the grid
 *   --keep 0.75         the share of the boxes of each palette, the best noted, the bank is chosen among (1: every box)
 *   --seed 1            the seed of the search itself
 *   --from 1            the first seed born
 *   --allow beet:rest   a control that marks down instead of refusing, for one family or for all (`--allow rest`), while the
 *                       generator is being fixed; it is written in the bank (`command`) and `--check` is strict without it
 *   --out <file>        another file than src/chiendent/bank.json
 *   --report <file>     another file than tools/chiendent/bank.report.json for what is known of every genome kept
 *   --selection <file>  another file than tools/chiendent/selection.json for the genomes set aside by hand
 *   --quiet             only the summary
 *
 * Method: MAP-Elites (Mouret & Clune, arXiv 1504.04909), written here, no dependency.
 *   1. `born(plan, seed)` for every seed; whatever fails a control below is thrown away.
 *   2. A grid: two or three axes of shape per family (`AXES`, read on the `design`) and the palette. A box keeps its best one.
 *   3. Children: one or two parents drawn among the boxes, `mutate` (7 in 10) or `cross` (3 in 10), checked, placed.
 *   4. The bank: the one furthest from those already chosen, in the space of the genes brought to 0..1 by the schema
 *      (genes one cannot see count less: `WEIGHTS`), one palette after the other. The first genomes of a family are
 *      therefore already far apart and of different palettes. The worst noted quarter of the boxes of each palette is
 *      left out (`--keep`): the furthest are the most extreme, and the most extreme are where a generator does worst.
 *      The summary prints the spread of shapes kept next to that of the whole grid, to see what this costs.
 *   5. The looks that must all be seen (`LOOKS`: the face of a beet, what grows at the collar of a spider). The search
 *      spreads bodies, not faces: those kept are dealt each look as often as the others, and checked again; one that no
 *      longer passes keeps the look it had.
 *      Then what they wear (section `gear`). The search knows nothing of it: every genome goes through it bare, and those kept
 *      are dressed afterwards, each slot as often as newborns fill it (`habits` of the species) and every thing at least
 *      once, two things at most on one creature. A creature that no longer passes the controls with what it was given
 *      gives it back. So the bodies of the bank do not depend on what there is to wear.
 *   6. The choice made by eye (`selection.json`: { "rejected": { "spider": [seed, …] } }, filled from the laboratory, button
 *      « Écarter de la banque »). One set aside keeps its turn in step 4, so that every other choice stays what it was, and
 *      the next ones chosen take the places left: the bodies of the others do not move, what they wear may.
 *   7. The report (`bank.report.json`): for every genome kept, its seed, where it comes from (a seed, a mutation, a cross,
 *      of which parents, after how many generations), its note and what it is made of, its box, what it costs, how its
 *      feet hold a slope. `tools/chiendent/trials.mjs` adds what the physics does of it when a vehicle hits it.
 * Everything is drawn from `Rng`: the same options give the same genomes (only `made` changes).
 *
 * What is simulated and what is not. A creature of the Chiendent does not learn to walk: its gait is written (a cycle of
 * poses, the feet placed by inverse kinematics where the ground is) and the game moves it forward at the speed of its
 * genes. Everything measured here about locomotion is therefore the geometry of that cycle, not a physical simulation:
 * `kinematic` in the report. Only what happens once it is hit is simulated (rigid bodies and joints, Rapier): `simulated`
 * in the report, measured by `trials.mjs` in the laboratory itself.
 *
 * The controls. Nothing is rendered and nothing is judged by eye: every one is a measure anyone can repeat.
 *   unfit    `unfit(genome)` finds nothing
 *   build    the creature grows without an exception
 *   mesh     near, mid and far: position, normal, color, uv and skinWeight are finite, the indices point at vertices
 *   skin     the weights of a vertex add up to 1, its bones exist
 *   bones    32 bones at most
 *   budget   triangles: near ≤ 4500, mid ≤ 1800, far ≤ 700
 *   lod      near > mid > far, in triangles
 *   rest     at rest, the lowest point of the near mesh is between -0.03 and 0.06 m: it stands on the ground
 *   pose     16 phases of idle, walk, chase, roar and attack: every bone is finite, every quaternion of length 1
 *   limb     walking and running, the two segments of a leg keep their length (1 mm)
 *   stride   `design.stride`: positive, running not shorter than walking, and every leg is on the ground at some point
 *   ground   walking and running, 16 phases: a foot on the ground stays at the height it rests at (± 2 cm)
 *   slip     …and between two neighbouring phases it goes back by stride / 16 (± 15 %): it does not slide
 *   reach    …and its end is where the pose asked for it (1 mm). Measured, never refusing here: it is `reach` in the note.
 *   terrain  on the genomes kept and with --check: walking and running up, down and across a slope of 14° and over bumps
 *            (`GROUNDS`), every pose is sound and a foot that bears is within 4 cm of the ground under it
 * What rolls has no foot (`design.roll`: the Rolling Thistle). The same controls then read its cage, on the near mesh moved
 * by its bones as the game moves it, 16 phases of a turn:
 *   stride   one stride is one whole turn of the cage, always the same way
 *   ground   walking, its lowest point stays between -3 and 6 cm: it neither sinks nor floats. Running it bounces: never
 *            under -3 cm, down to the ground at least once a turn, never higher than 25 cm
 *   slip     between two neighbouring phases, where it touches goes back by what it turned times the height of its axle,
 *            and forward by stride / 16: the two cancel (± 15 %). It turns as far as it goes
 *   terrain  on a slope of 14° and over bumps, its lowest point is within 4 cm of the ground under it (walking: never
 *            more than 10 cm above it either)
 * A foot is "on the ground" at a phase when the pose asks for it at the height it rests at: that place is caught as the
 * species calls `poser.reach`. For a leg posed without `reach`, it is on the ground while its end goes backwards (the
 * longest such stretch of the stride, found on 64 phases, its two ends left out).
 *
 * The note, 0..1, is what a box of the grid compares. It is the weighted mean of nine margins, each 0..1:
 *   0.25  reach     how much of its length a leg has left when it is most stretched, walking and running: 1 from 15 % left,
 *                   0 when it is straight (a straight leg is a pose that asked for more than the leg has)
 *   0.10  ground    1 - (worst height of a foot on the ground) / 2 cm
 *   0.10  slip      1 - (worst slide) / 15 %
 *   0.15  cadence   strides per second, speed over stride: 1 up to 1.6 walking and 3 running, 0 from twice that (legs that
 *                   spin). Left out, and the other weights scaled up, when the genes of speed (`GENES`) are gone
 *   0.10  feet      the closest the ends of two legs come to each other, walking and running, less the radius of their
 *                   last physical piece (`design.parts`): 1 from 10 cm clear, 0 when they touch (a stride so long that
 *                   legs go through each other)
 *   0.10  floor     the lowest any bone goes in the 16 phases of the five modes: 1 when none goes under the ground, 0 from
 *                   5 cm under
 *   0.10  rest      1 - |lowest point of the near mesh| / 20 cm
 *   0.05  budget    the level of detail closest to its budget: 1 with 15 % to spare, 0 at the budget
 *   0.05  shape     the genes of `SHAPE` that are not counts: 1 when none is in the last tenth of its range, 0 when all are
 *                   at a bound (proportions pushed to the limit, where mutations pile up)
 * The note sorts creatures that all pass, it does not say that one is beautiful. It spreads widely on seeds as they are
 * born (0.34 to 1 over the three families when this was written), and a box keeps the best of the thirty or so tried in it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const BANK = resolve(ROOT, 'src/chiendent/bank.json');
export const REPORT = resolve(ROOT, 'tools/chiendent/bank.report.json');
export const SELECTION = resolve(ROOT, 'tools/chiendent/selection.json');

export const MODES = ['idle', 'walk', 'chase', 'roar', 'attack'];
export const GAITS = ['walk', 'chase'];
export const LEVELS = ['near', 'mid', 'far'];
/** Phases looked at in every mode, and how many finer steps between two of them to find when a foot is down. */
export const PHASES = 16, FINE = 4;
export const BUDGET = { near: 4500, mid: 1800, far: 700 };
export const LIMITS = { bones: 32, low: -0.03, high: 0.06, ground: 0.02, slip: 0.15, limb: 0.001, reach: 0.001, weight: 1e-4, unit: 1e-4, terrain: 0.04 };
/** A slope of 14°, as a rise per meter. */
const STEEP = 0.25;
const rise = (value) => Math.max(-0.3, Math.min(0.3, value));
/**
 * The grounds a gait is tried on besides the flat one: how much higher the ground is at a point of the creature's own frame
 * (+x to its left, +z ahead), as the game tells those seen from close, never more than 30 cm either way.
 */
export const GROUNDS = {
  montée: (x, z) => rise(z * STEEP),
  descente: (x, z) => rise(-z * STEEP),
  'dévers à gauche': (x) => rise(x * STEEP),
  'dévers à droite': (x) => rise(-x * STEEP),
  bosses: (x, z) => 0.08 * (Math.sin(x * 4.1 + 1) * Math.cos(z * 3.3) - Math.sin(1)),
};
/** What refuses a genome. `reach` only marks down. */
export const BLOCKING = ['unfit', 'build', 'mesh', 'skin', 'bones', 'budget', 'lod', 'rest', 'pose', 'limb', 'stride', 'ground', 'slip', 'terrain'];
/** What `--allow` may turn into a mark down. */
const ALLOWABLE = ['budget', 'lod', 'rest', 'stride', 'ground', 'slip'];
const WEIGHT = { reach: 0.25, ground: 0.1, slip: 0.1, cadence: 0.15, feet: 0.1, floor: 0.1, rest: 0.1, budget: 0.05, shape: 0.05 };
const CADENCE = { walk: { full: 1.6, none: 3.2 }, chase: { full: 3, none: 6 } };
/** For what rolls: m its lowest point may be from the ground walking (as at rest), and m it may leave the ground running. */
const ROLLING = { low: LIMITS.low, high: LIMITS.high, hop: 0.25 };

// ---------------------------------------------------------------------------------------------------------------------
// The only place where genes and sections are named. One that no longer exists switches off what reads it, nothing else.
// ---------------------------------------------------------------------------------------------------------------------
const GENES = { palette: 'appearance.palette', pace: { walk: 'behavior.pace', chase: 'behavior.rush' } };
/** The section of what a creature wears: the search leaves it empty, the bank is dressed at the end (`dress`). */
const WORN = 'gear';
/** The section whose genes are proportions. */
const SHAPE = 'morphology';
/** How much a section counts in the distance between two genomes: what cannot be seen counts less. A new section counts 1. */
const WEIGHTS = { gait: 0.5, physics: 0.25, behavior: 0.25, [WORN]: 0 };
/** Axes of the grid. `gene(path)` gives nothing when the gene is gone, and an axis that gives nothing is left out. */
const AXES = {
  wilted: [
    { name: 'hauteur', unit: 'm', of: ({ design }) => design.tall },
    { name: 'corpulence', unit: 'largeur / hauteur', of: ({ design }) => (2 * design.wide) / design.tall },
  ],
  beet: [
    { name: 'allongement', unit: 'longueur / rayon', of: ({ design, gene }) => (2 * design.long) / (gene('morphology.girth') ?? design.wide) },
    { name: 'hauteur de pattes', unit: 'm', of: ({ design }) => drop(design) },
  ],
  spider: [
    { name: 'envergure', unit: 'm', of: ({ design }) => span(design) },
    { name: 'taille du corps', unit: 'm', of: ({ design, gene }) => gene('morphology.girth') ?? design.mass ** (1 / 3) / 10 },
    { name: 'hauteur du corps', unit: 'm', of: ({ design }) => design.heart.y },
  ],
  thistle: [
    { name: 'diamètre', unit: 'm', of: ({ design }) => 2 * design.roll.radius },
    { name: 'brins de la cage', unit: 'tiges, un rameau comptant pour un tiers', of: ({ gene }) => 2 * gene('anatomy.ribs') * (1 + gene('anatomy.twigs') / 3) },
    { name: 'épines', unit: 'm', of: ({ design, gene }) => design.long - gene('morphology.girth') },
  ],
};
/** A family this file has never heard of still gets a grid. */
const ANY = [
  { name: 'hauteur', unit: 'm', of: ({ design }) => design.tall },
  { name: 'corpulence', unit: 'largeur / hauteur', of: ({ design }) => (2 * design.wide) / design.tall },
];
/** m: how high the legs hold the body. */
function drop(design) {
  return design.legs.reduce((sum, leg) => sum + design.bones[leg.upper].at.y - leg.end.y, 0) / Math.max(1, design.legs.length);
}
/** m: from the foot furthest to its left to the one furthest to its right. */
function span(design) {
  const across = design.legs.map((leg) => leg.end.x);
  return across.length ? Math.max(...across) - Math.min(...across) : 2 * design.wide;
}
// ---------------------------------------------------------------------------------------------------------------------

const gene = (genome, path) => { const [section, name] = path.split('.'), value = genome[section]?.[name]; return Number.isFinite(value) ? value : undefined; };
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const cm = (m) => `${(m * 100).toFixed(1)} cm`;
const fixed = (x, digits = 2) => (Number.isFinite(x) ? x.toFixed(digits) : String(x));
/** A path as one would type it from the root of the project. */
const shown = (path) => { const short = relative(ROOT, path); return short.startsWith('..') ? path : short; };

/** The game's own code, loaded as test-revolver.mjs does: no port, no watcher, nothing shared with a Vite that is running. */
export async function open() {
  const { createServer } = await import('vite');
  const server = await createServer({ root: ROOT, configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const blueprint = await server.ssrLoadModule('/src/chiendent/blueprint.ts');
    const genome = await server.ssrLoadModule('/src/chiendent/genome.ts');
    const rng = await server.ssrLoadModule('/src/chiendent/rng.ts');
    const anatomy = await server.ssrLoadModule('/src/chiendent/anatomy.ts');
    const habitats = await server.ssrLoadModule('/src/chiendent/habitats.ts');
    return { ...blueprint, ...genome, Rng: rng.Rng, hash: rng.hash, Poser: anatomy.Poser, homes: habitats.homes, load: (path) => server.ssrLoadModule(path), close: () => server.close() };
  } catch (error) {
    await server.close();
    throw error;
  }
}

/** What moves, without any triangle: enough to pose a genome. A blueprint is one too. */
export function subject(lab, genome) {
  const species = lab.SPECIES[genome.plan], design = species.design(genome);
  return { genome, species, design, poser: new lab.Poser(design) };
}

export function motion(genome, mode, phase, drift = 0) {
  const pace = mode === 'walk' ? gene(genome, GENES.pace.walk) ?? 1 : mode === 'chase' ? gene(genome, GENES.pace.chase) ?? 3 : 0;
  return { mode, phase, pace, drift };
}

/** What is wrong with the pose the poser holds, once settled; nothing when it is sound. */
export function unsound(body) {
  const { poser, design } = body;
  for (let i = 0; i < design.bones.length; i++) {
    const q = poser.q[i], p = poser.p[i], wq = poser.wq[i], wp = poser.wp[i], name = design.bones[i].name;
    if (![q.x, q.y, q.z, q.w, p.x, p.y, p.z, wq.x, wq.y, wq.z, wq.w, wp.x, wp.y, wp.z].every(Number.isFinite)) return `os ${name} : valeur non finie`;
    for (const turn of [q, wq]) {
      const length = Math.hypot(turn.x, turn.y, turn.z, turn.w);
      if (Math.abs(length - 1) > LIMITS.unit) return `os ${name} : quaternion de norme ${fixed(length, 4)}`;
    }
  }
  return '';
}

/** Every mode, 16 phases: finite bones, quaternions of length 1. Also gives how low a bone goes (`floor`, m) and which. */
export function poses(body) {
  const found = [], { species, genome, design, poser } = body;
  let floor = Infinity, under = '';
  for (const mode of MODES) for (let k = 0; k < PHASES; k++) {
    species.pose(poser, genome, motion(genome, mode, k / PHASES));
    poser.settle();
    const bad = unsound(body);
    if (bad) { found.push({ control: 'pose', text: `${mode}, phase ${k}/${PHASES} : ${bad}` }); break; }
    // The first bone is the root, on the ground by definition.
    for (let i = 1; i < design.bones.length; i++) if (poser.wp[i].y < floor) { floor = poser.wp[i].y; under = `os ${design.bones[i].name} à ${cm(floor)} du sol en ${mode}, phase ${k}/${PHASES}`; }
  }
  return { found, floor, under };
}

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** `v` turned by the quaternion `q`. */
function turned(q, v) {
  const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x);
  return { x: v.x + q.w * tx + q.y * tz - q.z * ty, y: v.y + q.w * ty + q.z * tx - q.x * tz, z: v.z + q.w * tz + q.x * ty - q.y * tx };
}

/** Where the longest stretch of `true` starts and how long it is, the list being a loop. */
function stretch(flags) {
  const n = flags.length;
  if (flags.every(Boolean)) return [0, n];
  let at = 0, best = 0;
  for (let j = 0; j < n; j++) {
    if (!flags[j] || flags[(j + n - 1) % n]) continue;
    let length = 1;
    while (flags[(j + length) % n]) length++;
    if (length > best) { best = length; at = j; }
  }
  return [at, best];
}

/**
 * One stride, walking or running, leg by leg: is the foot on the ground where it should be, does it slide, does the leg
 * get where the pose sends it. `found` lists what is beyond `LIMITS`; the numbers are the worst of all legs. `blind`: as
 * if the species never said where it wants the feet, to judge on the legs alone.
 */
export function gait(body, mode, { drift = 0, phases = PHASES, fine = FINE, blind = false, ground } = {}) {
  if (body.design.roll) return spin(body, mode, { drift, phases, ground });
  const { species, genome, design, poser } = body, steps = phases * fine, stride = design.stride?.[mode], found = [];
  const ahead = { x: Math.sin(drift), z: Math.cos(drift) };
  const legs = design.legs.map((leg) => {
    const hip = design.bones[leg.upper].at, knee = design.bones[leg.lower].at;
    return {
      leg, name: design.bones[leg.upper].name, first: apart(hip, knee), second: apart(knee, leg.end), last: leg.foot >= 0 ? apart(knee, design.bones[leg.foot].at) : 0,
      offset: { x: leg.end.x - knee.x, y: leg.end.y - knee.y, z: leg.end.z - knee.z }, tips: [], aims: [], aimed: true, steps: 0,
      ground: 0, slip: 0, miss: 0, extension: 0, limb: 0, duty: 0, down: 0,
      // What the end of the leg is made of, for the room two feet leave each other.
      radius: design.parts?.find((part) => part.bone === leg.lower)?.radius ?? 0,
    };
  });
  let clear = Infinity;
  // Where the pose wants each foot: caught as the species asks for it.
  const asked = new Map(), reach = poser.reach;
  const caught = typeof reach === 'function' && !blind;
  if (caught) poser.reach = function (leg, target) { asked.set(leg, { x: target.x, y: target.y, z: target.z }); return reach.call(this, leg, target); };
  let bad = '';
  try {
    for (let j = 0; j < steps; j++) {
      asked.clear();
      const moved = motion(genome, mode, j / steps, drift);
      if (ground) moved.ground = ground; // how much higher the ground is around it, as the game tells those seen from close
      species.pose(poser, genome, moved);
      poser.settle();
      if (j % fine === 0 && !bad) { bad = unsound(body); if (bad) bad = `${mode}, phase ${j / fine}/${phases} : ${bad}`; }
      for (const one of legs) {
        const { leg } = one, hip = poser.wp[leg.upper], knee = poser.wp[leg.lower], tip = turned(poser.wq[leg.lower], one.offset);
        tip.x += knee.x; tip.y += knee.y; tip.z += knee.z;
        const target = asked.get(leg);
        one.tips.push(tip);
        one.aims.push(target);
        if (target) one.miss = Math.max(one.miss, apart(tip, target)); else one.aimed = false;
        one.extension = Math.max(one.extension, apart(hip, tip) / (one.first + one.second));
        if (j % fine === 0) one.limb = Math.max(one.limb, Math.abs(apart(hip, knee) - one.first), leg.foot >= 0 ? Math.abs(apart(knee, poser.wp[leg.foot]) - one.last) : 0);
      }
      for (let a = 0; a < legs.length; a++) for (let b = a + 1; b < legs.length; b++) clear = Math.min(clear, apart(legs[a].tips[j], legs[b].tips[j]) - legs[a].radius - legs[b].radius);
    }
  } finally {
    if (caught) delete poser.reach;
  }
  if (bad) found.push({ control: 'pose', text: bad });
  const sound = Number.isFinite(stride) && stride > 0, want = sound ? stride / phases : 1;
  if (!sound) found.push({ control: 'stride', text: `foulée de ${mode} invalide : ${stride}` });
  for (const one of legs) {
    let down;
    if (one.aimed) down = (j) => Math.abs(one.aims[j].y - one.leg.end.y) <= 1e-6;
    else {
      const along = one.tips.map((p) => p.x * ahead.x + p.z * ahead.z), back = along.map((a, j) => along[(j + 1) % steps] - a < -1e-9), [start, length] = stretch(back);
      down = (j) => { const o = (j - start + steps) % steps; return length >= steps || (o >= 1 && o <= length - 1); };
    }
    one.stance = Array.from({ length: steps }, (_, j) => down(j));
    for (let j = 0; j < steps; j++) if (down(j)) one.steps++;
    one.duty = one.steps / steps;
    for (let k = 0; k < phases; k++) {
      const j = k * fine, next = ((k + 1) % phases) * fine;
      if (!down(j)) continue;
      one.down++;
      const tip = one.tips[j], to = one.tips[next];
      one.ground = Math.max(one.ground, Math.abs(tip.y - one.leg.end.y));
      if (down(next)) one.slip = Math.max(one.slip, Math.hypot(to.x - tip.x + ahead.x * want, to.z - tip.z + ahead.z * want) / want);
    }
    if (one.down < 2) found.push({ control: 'stride', text: `${one.name} : jamais en appui pendant une foulée de ${mode}` });
    if (one.limb > LIMITS.limb) found.push({ control: 'limb', text: `${one.name} : un segment change de longueur de ${cm(one.limb)} en ${mode}` });
    if (one.ground > LIMITS.ground) found.push({ control: 'ground', text: `${one.name} : pied en appui à ${cm(one.ground)} de sa hauteur de repos en ${mode}` });
    if (sound && one.slip > LIMITS.slip) found.push({ control: 'slip', text: `${one.name} : le pied en appui glisse de ${(one.slip * 100).toFixed(0)} % d’un pas de phase en ${mode}` });
    if (one.aimed && one.miss > LIMITS.reach) found.push({ control: 'reach', text: `${one.name} : le bout de la patte reste à ${cm(one.miss)} de sa cible en ${mode}` });
  }
  const worst = (key) => Math.max(0, ...legs.map((one) => one[key]));
  return {
    mode, stride, found, legs, aimed: legs.length > 0 && legs.every((one) => one.aimed), clear,
    ground: worst('ground'), slip: worst('slip'), miss: worst('miss'), extension: worst('extension'), limb: worst('limb'),
    duty: legs.reduce((sum, one) => sum + one.duty, 0) / Math.max(1, legs.length),
  };
}

/** rad the bone that rolls has turned about its axle, as the bone that carries it sees it. */
const spun = (q) => 2 * Math.atan2(q.x, q.w);
const wrapped = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

/**
 * One stride of what rolls, on its bones alone: the pose is sound, and the stride is one whole turn of the cage, always the
 * same way. Whether it stays on the ground and whether it slides is read on its mesh (`rolls`), which fills `ground` and
 * `slip` here; a leg has nothing to say (`legs` is empty, `extension` is not a number).
 */
function spin(body, mode, { drift = 0, phases = PHASES, ground } = {}) {
  const { species, genome, design, poser } = body, { roll } = design, stride = design.stride?.[mode], found = [], angles = [];
  let bad = '';
  for (let k = 0; k < phases; k++) {
    const moved = motion(genome, mode, k / phases, drift);
    if (ground) moved.ground = ground;
    species.pose(poser, genome, moved);
    poser.settle();
    if (!bad) { bad = unsound(body); if (bad) bad = `${mode}, phase ${k}/${phases} : ${bad}`; }
    angles.push(spun(poser.q[roll.bone]));
  }
  if (bad) found.push({ control: 'pose', text: bad });
  if (!(Number.isFinite(stride) && stride > 0)) found.push({ control: 'stride', text: `foulée de ${mode} invalide : ${stride}` });
  let whole = 0, back = 0;
  for (let k = 0; k < phases; k++) { const step = wrapped(angles[(k + 1) % phases] - angles[k]); whole += step; if (step <= 0) back++; }
  if (back) found.push({ control: 'stride', text: `la cage recule ou s’arrête ${back} fois pendant un tour de ${mode}` });
  if (Math.abs(whole - 2 * Math.PI) > 0.01) found.push({ control: 'stride', text: `une foulée de ${mode} fait ${fixed(whole / (2 * Math.PI), 3)} tour de cage, 1 attendu` });
  return { mode, stride, found, legs: [], aimed: false, clear: Infinity, ground: 0, slip: 0, miss: 0, extension: NaN, limb: 0, duty: 1, rolls: true, tolerance: -ROLLING.low };
}

/**
 * What rolls, on its near mesh moved by its bones as the game moves it (two bones a vertex, bones bound where the design
 * puts them): 16 phases of a turn, walking and running. Its lowest point says whether it sinks, floats or leaves the
 * ground; the height of its axle and how far the cage turned say whether it slides. `hills`: on every ground of `GROUNDS`
 * as well. Gives, per gait, `ground` (m, the furthest its lowest point is from the ground while it should be on it),
 * `slip` (share of stride / 16), `air` (m, the highest it leaves the ground), and `off` (m) on the hills.
 */
export function rolls(blueprint, body, { hills = false } = {}) {
  const { species, genome, design, poser } = body, { roll } = design, found = [], out = { found, off: 0 };
  const { position, skinIndex, skinWeight } = blueprint.near.attributes, P = position.array, J = skinIndex.array, W = skinWeight.array, size = skinWeight.itemSize, bones = design.bones;
  /** The lowest the mesh goes in the pose held, above the ground under it when there is one. */
  const lowest = (ground) => {
    let low = Infinity;
    for (let v = 0; v < position.count; v++) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < size; k++) {
        const w = W[v * size + k];
        if (!w) continue;
        const b = J[v * size + k], at = bones[b].at, q = poser.wq[b], p = poser.wp[b], vx = P[3 * v] - at.x, vy = P[3 * v + 1] - at.y, vz = P[3 * v + 2] - at.z;
        const tx = 2 * (q.y * vz - q.z * vy), ty = 2 * (q.z * vx - q.x * vz), tz = 2 * (q.x * vy - q.y * vx);
        x += w * (p.x + vx + q.w * tx + q.y * tz - q.z * ty);
        y += w * (p.y + vy + q.w * ty + q.z * tx - q.x * tz);
        z += w * (p.z + vz + q.w * tz + q.x * ty - q.y * tx);
      }
      const gap = ground ? y - ground(x, z) : y;
      if (gap < low) low = gap;
    }
    return low;
  };
  /** The lowest point of the mesh at each of 16 phases of a turn. */
  const turn = (mode, ground) => {
    const lows = [];
    for (let k = 0; k < PHASES; k++) {
      const moved = motion(genome, mode, k / PHASES);
      if (ground) moved.ground = ground;
      species.pose(poser, genome, moved);
      poser.settle();
      lows.push(lowest(ground));
    }
    return lows;
  };
  /** The bones alone, four times finer: how far the cage has turned, how high its axle is, how far ahead of its root. */
  const steps = PHASES * FINE;
  const ride = (mode) => Array.from({ length: steps }, (_, j) => {
    species.pose(poser, genome, motion(genome, mode, j / steps));
    poser.settle();
    return { angle: spun(poser.q[roll.bone]), axle: poser.wp[roll.bone].y, ahead: poser.wp[roll.bone].z };
  });
  // The height of its axle while it walks, on the ground, is its radius at that angle: what a turn must cover.
  const walked = ride('walk').map((one) => ({ ...one, angle: ((one.angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) })).sort((a, b) => a.angle - b.angle);
  const radius = (angle) => {
    const at = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    let i = walked.findIndex((one) => one.angle > at);
    if (i < 0) i = 0;
    const b = walked[i], a = walked[(i + walked.length - 1) % walked.length], span = ((b.angle - a.angle + 2 * Math.PI) % (2 * Math.PI)) || 1, share = ((at - a.angle + 2 * Math.PI) % (2 * Math.PI)) / span;
    return a.axle + (b.axle - a.axle) * share;
  };
  for (const mode of GAITS) {
    const stride = design.stride?.[mode], want = stride / PHASES, lows = turn(mode), moved = ride(mode), running = mode === 'chase';
    const least = Math.min(...lows), most = Math.max(...lows);
    let slip = 0, ground;
    if (running) {
      // It bounces: what matters is that it never goes under the ground, comes down to it, and does not fly.
      ground = Math.max(0, -least, least - ROLLING.high);
      if (least < ROLLING.low) found.push({ control: 'ground', text: `la cage s’enfonce de ${cm(-least)} en ${mode}` });
      if (least > ROLLING.high) found.push({ control: 'ground', text: `la cage ne redescend jamais sous ${cm(least)} du sol en ${mode}` });
      if (most > ROLLING.hop) found.push({ control: 'ground', text: `la cage décolle de ${cm(most)} en ${mode}` });
    } else {
      ground = Math.max(Math.abs(least), Math.abs(most));
      if (least < ROLLING.low || most > ROLLING.high) found.push({ control: 'ground', text: `en ${mode}, le point le plus bas de la cage va de ${cm(least)} à ${cm(most)} du sol (attendu entre ${cm(ROLLING.low)} et ${cm(ROLLING.high)})` });
    }
    for (let k = 0; k < PHASES; k++) {
      // What the cage unrolls between two phases: each small turn, times its radius there. A bounce does not change that.
      let unrolled = 0;
      for (let j = k * FINE; j < (k + 1) * FINE; j++) { const a = moved[j], b = moved[(j + 1) % steps]; unrolled += wrapped(b.angle - a.angle) * (radius(a.angle) + radius(b.angle)) / 2; }
      slip = Math.max(slip, Math.abs(want + moved[((k + 1) * FINE) % steps].ahead - moved[k * FINE].ahead - unrolled) / want);
    }
    if (slip > LIMITS.slip) found.push({ control: 'slip', text: `la cage glisse de ${(slip * 100).toFixed(0)} % d’un pas de phase en ${mode} : elle ne tourne pas autant qu’elle avance` });
    out[mode] = { ground, slip, air: most, low: least };
    if (!hills) continue;
    for (const [name, slope] of Object.entries(GROUNDS)) {
      const gaps = turn(mode, slope), under = Math.min(...gaps), over = Math.max(...gaps);
      out.off = Math.max(out.off, -under, running ? 0 : over);
      if (under < -LIMITS.terrain) found.push({ control: 'terrain', text: `${name}, ${mode} : la cage s’enfonce de ${cm(-under)} dans le sol` });
      if (!running && over > ROLLING.high + LIMITS.terrain) found.push({ control: 'terrain', text: `${name}, ${mode} : la cage flotte à ${cm(over)} du sol` });
    }
  }
  return out;
}

/**
 * The walk and the run on every ground of `GROUNDS`. What is measured: where the end of a leg is, at the phases it bears
 * on flat ground, against where the ground is under it. Nothing is simulated: the body goes forward because the game moves
 * it, and the legs are placed so that they hold the ground. `flat`: the two gaits on flat ground, when already measured.
 */
export function terrain(body, flat = {}) {
  // What rolls is read on its mesh (`rolls`): here, only that it can be posed on every ground.
  if (body.design.roll) {
    const found = [];
    for (const mode of GAITS) for (const [name, ground] of Object.entries(GROUNDS)) for (const one of gait(body, mode, { ground }).found) found.push({ control: 'terrain', text: `${name} : ${one.text}` });
    return { found, off: 0, extension: NaN };
  }
  const found = [];
  let off = 0, extension = 0;
  for (const mode of GAITS) {
    const level = flat[mode] ?? gait(body, mode);
    for (const [name, ground] of Object.entries(GROUNDS)) {
      const walked = gait(body, mode, { ground });
      extension = Math.max(extension, walked.extension);
      for (const one of walked.found) if (one.control === 'pose' || one.control === 'limb') found.push({ control: 'terrain', text: `${name} : ${one.text}` });
      let worst = 0, who = '';
      walked.legs.forEach((one, k) => one.tips.forEach((tip, j) => {
        if (!level.legs[k].stance[j]) return;
        const gap = Math.abs(tip.y - one.leg.end.y - ground(tip.x, tip.z));
        if (gap > worst) { worst = gap; who = one.name; }
      }));
      off = Math.max(off, worst);
      if (worst > LIMITS.terrain) found.push({ control: 'terrain', text: `${name}, ${mode} : ${who} en appui à ${cm(worst)} du sol` });
    }
  }
  return { found, off, extension };
}

const finite = (array) => { for (let i = 0; i < array.length; i++) if (!Number.isFinite(array[i])) return false; return true; };

/** The three meshes of a blueprint: sound numbers, sound skin, budgets, levels of detail, feet on the ground at rest. */
export function mesh(blueprint) {
  const found = [], add = (control, text) => found.push({ control, text }), triangles = {}, bones = blueprint.design.bones.length;
  let low = NaN;
  for (const level of LEVELS) {
    const geometry = blueprint[level], attributes = geometry?.attributes ?? {}, index = geometry?.index, position = attributes.position;
    triangles[level] = index ? index.count / 3 : NaN;
    for (const name of ['position', 'normal', 'color', 'uv', 'skinIndex', 'skinWeight']) if (!attributes[name]) add('mesh', `${level} : attribut ${name} absent`);
    if (!index) add('mesh', `${level} : pas d’index`);
    if (!position || !index) continue;
    const vertices = position.count;
    for (const name of ['position', 'normal', 'color', 'uv']) {
      const attribute = attributes[name];
      if (!attribute) continue;
      if (!finite(attribute.array)) add('mesh', `${level} : ${name} contient une valeur non finie`);
      if (attribute.count !== vertices) add('mesh', `${level} : ${name} compte ${attribute.count} sommets, position ${vertices}`);
    }
    if (index.count % 3) add('mesh', `${level} : ${index.count} indices, pas un multiple de 3`);
    for (let i = 0; i < index.count; i++) if (!(index.array[i] < vertices)) { add('mesh', `${level} : l’indice ${index.array[i]} dépasse les ${vertices} sommets`); break; }
    const weights = attributes.skinWeight, joints = attributes.skinIndex;
    if (weights && joints) {
      if (weights.count !== vertices || joints.count !== vertices) add('skin', `${level} : la peau ne compte pas autant de sommets que position`);
      if (!finite(weights.array)) add('mesh', `${level} : skinWeight contient une valeur non finie`);
      const size = weights.itemSize;
      let sum = 0, bone = 0, negative = 0;
      for (let v = 0; v < weights.count; v++) {
        let total = 0;
        for (let k = 0; k < size; k++) {
          const w = weights.array[v * size + k];
          total += w;
          if (w < -LIMITS.weight || w > 1 + LIMITS.weight) negative++;
          if (!(joints.array[v * size + k] < bones)) bone++;
        }
        if (!(Math.abs(total - 1) <= LIMITS.weight)) sum++;
      }
      if (sum) add('skin', `${level} : ${sum} sommets dont les poids de peau ne font pas 1`);
      if (negative) add('skin', `${level} : ${negative} poids de peau hors de 0..1`);
      if (bone) add('skin', `${level} : ${bone} index d’os au-delà des ${bones} os`);
    }
    if (!(triangles[level] <= BUDGET[level])) add('budget', `${level} : ${triangles[level]} triangles, budget ${BUDGET[level]}`);
    if (level === 'near') { low = Infinity; for (let i = 1; i < position.array.length; i += 3) if (position.array[i] < low) low = position.array[i]; }
  }
  if (!(triangles.near > triangles.mid && triangles.mid > triangles.far)) add('lod', `niveaux de détail non décroissants : ${triangles.near} > ${triangles.mid} > ${triangles.far} attendu`);
  if (!(low >= LIMITS.low && low <= LIMITS.high)) add('rest', `au repos, le point le plus bas du maillage est à ${cm(low)} du sol (attendu entre ${cm(LIMITS.low)} et ${cm(LIMITS.high)})`);
  if (bones > LIMITS.bones) add('bones', `${bones} os, ${LIMITS.bones} au plus`);
  return { found, triangles, low, bones };
}

/** The note and what it is made of. A margin that cannot be measured is left out and the others weigh more. */
export function grade(body, stand, walk, chase, shape) {
  const { genome, species } = body, parts = {};
  parts.reach = clamp01((1 - Math.max(walk.extension, chase.extension)) / 0.15);
  parts.ground = clamp01(1 - Math.max(walk.ground, chase.ground) / (walk.tolerance ?? LIMITS.ground));
  parts.slip = clamp01(1 - Math.max(walk.slip, chase.slip) / LIMITS.slip);
  const beats = [];
  for (const one of [walk, chase]) {
    const speed = gene(genome, GENES.pace[one.mode]), { full, none } = CADENCE[one.mode];
    if (speed !== undefined && one.stride > 0) beats.push(clamp01((none - speed / one.stride) / (none - full)));
  }
  if (beats.length) parts.cadence = beats.reduce((a, b) => a + b, 0) / beats.length;
  const clear = Math.min(walk.clear, chase.clear);
  if (Number.isFinite(clear)) parts.feet = clamp01(clear / 0.1);
  parts.floor = clamp01(1 + stand.floor / 0.05);
  parts.rest = clamp01(1 - Math.abs(shape.low) / 0.2);
  parts.budget = Math.min(...LEVELS.map((level) => clamp01((1 - shape.triangles[level] / BUDGET[level]) / 0.15)));
  const genes = Object.entries(species.schema[SHAPE] ?? {}).filter(([, about]) => !about.whole && about.max > about.min);
  if (genes.length) parts.shape = 1 - genes.reduce((sum, [name, about]) => sum + clamp01((Math.abs((genome[SHAPE][name] - about.min) / (about.max - about.min) - 0.5) - 0.4) / 0.1), 0) / genes.length;
  let total = 0, weight = 0;
  for (const [name, value] of Object.entries(parts)) if (Number.isFinite(value)) { total += WEIGHT[name] * value; weight += WEIGHT[name]; }
  return { quality: weight ? total / weight : 0, parts };
}

/** Where a creature sits along the axes of its family. */
export function describe(body) {
  const { genome, design } = body, read = (path) => gene(genome, path);
  return (AXES[genome.plan] ?? ANY).map((axis) => {
    let value;
    try { value = axis.of({ genome, design, gene: read }); } catch { value = undefined; }
    return { name: axis.name, unit: axis.unit, value: Number.isFinite(value) ? value : undefined };
  });
}
export const paletteOf = (genome) => gene(genome, GENES.palette) ?? 0;

/**
 * Every control on one genome. `ok` when nothing that refuses was found (`allow`: controls that only mark down). `thorough`
 * goes on to the meshes even when the poses already refuse it, to list everything.
 */
export function inspect(lab, genome, { allow = [], thorough = false } = {}) {
  const found = [], add = (control, text) => found.push({ control, text });
  const refuses = (one) => BLOCKING.includes(one.control) && !allow.includes(one.control);
  const out = (extra = {}) => ({ ok: !found.some(refuses), found, refused: found.filter(refuses), quality: 0, parts: {}, ...extra });
  let flaws;
  try { flaws = lab.unfit(genome); } catch (error) { flaws = [`unfit lève une exception : ${error.message}`]; }
  for (const text of flaws) add('unfit', text);
  if (found.length) return out();
  let body, stand, walk, chase;
  try {
    body = subject(lab, genome);
    stand = poses(body);
    found.push(...stand.found);
    walk = gait(body, 'walk');
    chase = gait(body, 'chase');
  } catch (error) {
    add('build', `pose impossible : ${error.message}`);
    return out();
  }
  found.push(...walk.found, ...chase.found);
  if (walk.stride > 0 && chase.stride > 0 && chase.stride < walk.stride) add('stride', `foulée de course (${fixed(chase.stride)} m) plus courte que la foulée de marche (${fixed(walk.stride)} m)`);
  const measures = { stand, walk, chase, descriptors: describe(body), palette: paletteOf(genome) };
  if (!thorough && found.some(refuses)) return out(measures);
  if (thorough) {
    try { measures.hills = terrain(body, { walk, chase }); found.push(...measures.hills.found); } catch (error) { add('terrain', `pose impossible sur une pente : ${error.message}`); }
    measures.cost = { bones: body.design.bones.length, pieces: body.design.parts.length, legs: body.design.legs.length };
  }
  let blueprint, shape;
  try {
    blueprint = lab.grow(genome);
    shape = mesh(blueprint);
    if (body.design.roll && blueprint.near?.attributes?.skinWeight) {
      // What the bones alone could not say of what rolls: read on the mesh, and written where a leg would have said it.
      const rolled = rolls(blueprint, body, { hills: thorough });
      found.push(...rolled.found);
      Object.assign(walk, { ground: rolled.walk.ground, slip: rolled.walk.slip, air: rolled.walk.air });
      Object.assign(chase, { ground: rolled.chase.ground, slip: rolled.chase.slip, air: rolled.chase.air });
      if (measures.hills) measures.hills.off = rolled.off;
    }
  } catch (error) {
    add('build', `construction impossible : ${error.message}`);
    return out(measures);
  } finally {
    if (blueprint) lab.discard(blueprint);
  }
  found.push(...shape.found);
  return out({ ...measures, shape, ...grade(body, stand, walk, chase, shape) });
}

// ---------------------------------------------------------------------------------------------------------------------
// The search
// ---------------------------------------------------------------------------------------------------------------------

/** A genome as a point: every gene at 0..1 between its bounds, stretched by what its section counts. */
function point(lab, genome, schema) {
  const at = [];
  for (const section of lab.SECTIONS) {
    const weight = Math.sqrt(WEIGHTS[section] ?? 1);
    for (const [name, about] of Object.entries(schema[section] ?? {})) at.push(about.max > about.min ? (weight * (genome[section][name] - about.min)) / (about.max - about.min) : 0);
  }
  return at;
}
const between = (a, b) => { let sum = 0; for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2; return Math.sqrt(sum); };

function palettesOf(schema) {
  const [section, name] = GENES.palette.split('.'), about = schema[section]?.[name];
  if (!about || !about.whole) return [0];
  return Array.from({ length: about.max - about.min + 1 }, (_, i) => about.min + i);
}

/** The furthest from those already chosen, one palette after the other, among the best noted `keep` of each palette. */
export function choose(elites, count, palettes, keep = 1, rejected = () => false) {
  const groups = new Map(palettes.map((palette) => [palette, []])), quota = Math.ceil(count / Math.max(1, palettes.length));
  for (const one of elites) { if (!groups.has(one.palette)) groups.set(one.palette, []); groups.get(one.palette).push(one); }
  for (const list of groups.values()) {
    list.sort((a, b) => b.quality - a.quality || a.order - b.order);
    list.length = Math.min(list.length, Math.max(quota, Math.ceil(list.length * keep)));
    for (const one of list) { one.nearest = Infinity; one.chosen = false; }
  }
  const chosen = [], taken = new Map([...groups.keys()].map((palette) => [palette, 0])), free = (palette) => groups.get(palette).some((one) => !one.chosen);
  let good = 0;
  while (good < count) {
    const open = [...groups.keys()].filter(free);
    if (!open.length) break;
    const palette = open.reduce((best, other) => (taken.get(other) < taken.get(best) ? other : best));
    let pick = null;
    // The first of all is the best of its palette; then distance decides, and the note between two equally far.
    for (const one of groups.get(palette)) if (!one.chosen && (!pick || (chosen.length && one.nearest > pick.nearest + 1e-12))) pick = one;
    pick.chosen = true;
    chosen.push(pick);
    if (!rejected(pick)) good++;
    taken.set(palette, taken.get(palette) + 1);
    for (const list of groups.values()) for (const one of list) if (!one.chosen) one.nearest = Math.min(one.nearest, between(one.at, pick.at));
  }
  // One set aside by hand kept its turn, so that every other choice is what it would have been; those chosen past the
  // count take the places left, in the order they came.
  const late = chosen.splice(count).filter((one) => !rejected(one));
  return chosen.map((one) => (rejected(one) ? late.shift() : one)).filter(Boolean);
}

/** How many times each thing of a slot is given out, `count` in all: once each, then the rest by how often it is found. */
function shares(habit, most, count) {
  const given = Array.from({ length: most }, () => 1), weight = (k) => habit.rare?.[k + 1] ?? 1;
  let total = 0;
  for (let k = 0; k < most; k++) total += weight(k);
  for (let left = count - most; left > 0; left--) {
    let best = 0;
    for (let k = 1; k < most; k++) if ((weight(k) * count) / total - given[k] > (weight(best) * count) / total - given[best] + 1e-9) best = k;
    given[best]++;
  }
  return given;
}

/**
 * Dresses the genomes kept, in place: each slot of `gear` as often as the species says newborns fill it, every thing at
 * least once, never more than two things on one. A thing goes to one whose colour is at home where that thing is found
 * (`homes`), if there is one left: a cone on a creature of the Mojave. Gives what the family ends up wearing:
 * { slot: [how many wear nothing, the first thing, the second…] }.
 */
export function dress(lab, plan, kept, rng, judge) {
  const species = lab.SPECIES[plan], genes = species.schema[WORN] ?? {}, habits = species.habits ?? {}, worn = kept.map(() => []);
  for (const [slot, habit] of Object.entries(habits)) {
    const most = genes[slot]?.max ?? 0;
    if (!most || !kept.length) continue;
    const count = Math.min(kept.length, Math.max(most, Math.round(habit.odds * kept.length)));
    const things = shares(habit, most, count).flatMap((times, k) => Array(times).fill(k + 1));
    for (let k = things.length - 1; k > 0; k--) { const other = rng.int(0, k); [things[k], things[other]] = [things[other], things[k]]; }
    // In an order of its own for each slot: as among newborns, about half of a family ends up bare.
    const order = kept.map((_, i) => ({ i, draw: rng.next() })).sort((a, b) => a.draw - b.draw).filter(({ i }) => worn[i].length < 2);
    for (const thing of things) {
      if (!order.length) break;
      const name = species.things?.[slot]?.[thing - 1];
      // The first in that order whose desert has such things; else one of a desert where its colour is also seen; else the first.
      let pick = -1;
      for (let rank = 0; rank < 2 && pick < 0 && name; rank++) pick = order.findIndex(({ i }) => lab.homes(plan, kept[i].genome.appearance.palette)[rank].includes(name));
      worn[order.splice(Math.max(0, pick), 1)[0].i].push([slot, thing]);
    }
  }
  kept.forEach((one, i) => {
    // With everything it was given, or with less if that no longer passes: the last thing given goes first.
    for (let most = worn[i].length; most > 0; most--) {
      const genome = lab.copy(one.genome);
      for (const [slot, thing] of worn[i].slice(0, most)) genome[WORN][slot] = thing;
      species.correlate(genome);
      // Only what it wears may have changed: its body stays, to the last digit, the one the search kept.
      for (const section of lab.SECTIONS) if (section !== WORN) genome[section] = { ...one.genome[section] };
      const judged = judge(genome);
      if (!judged) continue;
      Object.assign(one, { genome, parts: judged.parts });
      break;
    }
  });
  const counts = {};
  for (const [slot, gene] of Object.entries(genes)) {
    counts[slot] = Array.from({ length: gene.max + 1 }, () => 0);
    for (const one of kept) counts[slot][one.genome[WORN]?.[slot] ?? 0]++;
  }
  return counts;
}

/** Looks that a family must show in all their variety: a face, what grows on its back. */
const LOOKS = { beet: ['appearance.face'], spider: ['anatomy.crown'], thistle: ['appearance.face'] };

/**
 * Deals those looks out evenly among the genomes kept, as what they wear is: the search spreads bodies, and would leave
 * thirty of them the same face. One that no longer passes with the look it is given keeps the one it had.
 */
export function deal(lab, plan, kept, rng, judge) {
  const species = lab.SPECIES[plan], counts = {};
  for (const path of LOOKS[plan] ?? []) {
    const [section, name] = path.split('.'), gene = species.schema[section]?.[name];
    if (!gene || !kept.length) continue;
    const kinds = gene.max - gene.min + 1, values = kept.map((_, i) => gene.min + (i % kinds));
    for (let k = values.length - 1; k > 0; k--) { const other = rng.int(0, k); [values[k], values[other]] = [values[other], values[k]]; }
    kept.forEach((one, i) => {
      if (one.genome[section]?.[name] === values[i]) return;
      const genome = lab.copy(one.genome);
      (genome[section] ??= {})[name] = values[i];
      const judged = judge(genome, one.origin);
      if (judged) Object.assign(one, { genome, parts: judged.parts, quality: judged.quality, low: judged.low, triangles: judged.triangles });
    });
    counts[path] = Array.from({ length: kinds }, (_, k) => kept.filter((one) => (one.genome[section]?.[name] ?? gene.min) === gene.min + k).length);
  }
  return counts;
}

/** MAP-Elites for one family. Gives the genomes kept, and what happened on the way. */
export function search(lab, plan, options, say) {
  const species = lab.SPECIES[plan], { schema, correlate } = species, rng = new lab.Rng(lab.hash(options.seed, `bank/${plan}`));
  const allow = options.allow.filter((one) => !one.plan || one.plan === plan).map((one) => one.control);
  const refusals = {}, allowed = {};
  let order = 0;
  const judge = (genome, origin = { how: 'graine', parents: [], generation: 0 }) => {
    const result = inspect(lab, genome, { allow });
    for (const one of result.found) if (allow.includes(one.control)) allowed[one.control] = (allowed[one.control] ?? 0) + 1;
    if (!result.ok) { const { control, text } = result.refused[0]; (refusals[control] ??= { count: 0, text }).count++; return null; }
    return { genome, origin, quality: result.quality, parts: result.parts, palette: result.palette, descriptors: result.descriptors, low: result.shape.low, triangles: result.shape.triangles, order: order++ };
  };

  // 1. The first population. Bare: what they were born wearing is left out of the search.
  const started = performance.now(), first = [], shapes = lab.SECTIONS.filter((section) => section !== WORN);
  const bare = (genome) => { for (const name of Object.keys(schema[WORN] ?? {})) (genome[WORN] ??= {})[name] = schema[WORN][name].min; return genome; };
  for (let i = 0; i < options.seeds; i++) { const one = judge(bare(lab.born(plan, options.from + i))); if (one) first.push(one); }
  say(`  ${first.length} valides sur ${options.seeds} graines`);
  const report = { plan, name: species.name, born: first.length, refusals, allowed, kept: [], cells: 0, filled: 0, tried: 0, valid: 0 };
  if (!first.length) return report;

  // 2. The grid: axes that can be read, cut between the smallest and the largest of the first population.
  const axes = first[0].descriptors.map((axis, i) => ({ ...axis, i })).filter((axis) => first.every((one) => one.descriptors[axis.i].value !== undefined));
  for (const axis of axes) {
    const values = first.map((one) => one.descriptors[axis.i].value);
    axis.min = Math.min(...values);
    axis.max = Math.max(...values);
  }
  const palettes = palettesOf(schema), archive = new Map(), cells = [];
  const box = (one) => `${axes.map((axis) => (axis.max > axis.min ? Math.min(options.bins - 1, Math.max(0, Math.floor(((one.descriptors[axis.i].value - axis.min) / (axis.max - axis.min)) * options.bins))) : 0)).join('.')}/${one.palette}`;
  let better = 0;
  const place = (one) => {
    const key = box(one), holder = archive.get(key);
    if (!holder) { archive.set(key, one); cells.push(key); return true; }
    if (one.quality <= holder.quality) return false;
    archive.set(key, one);
    better++;
    return true;
  };
  for (const one of first) place(one);
  const filledAtStart = cells.length;
  better = 0;

  // 3. Children.
  let tried = 0, valid = 0, placed = 0;
  for (let i = 0; i < options.iterations; i++) {
    const mother = archive.get(rng.pick(cells)), a = mother.genome, parents = [mother];
    let child, how = 'mutation';
    if (cells.length > 1 && rng.chance(0.3)) {
      let father = archive.get(rng.pick(cells));
      for (let again = 0; again < 4 && father === mother; again++) father = archive.get(rng.pick(cells));
      parents.push(father);
      how = 'croisement';
      child = lab.cross(a, father.genome, schema, correlate, rng, shapes);
      if (rng.chance(0.5)) { child = lab.mutate(child, schema, correlate, rng, 0.1, 0.1, shapes); how = 'croisement puis mutation'; }
    } else child = lab.mutate(a, schema, correlate, rng, 0.25, rng.pick([0.1, 0.2, 0.4]), shapes);
    tried++;
    const one = judge(child, { how, parents: parents.map((parent) => parent.genome.seed), generation: 1 + Math.max(...parents.map((parent) => parent.origin.generation)) });
    if (!one) continue;
    valid++;
    if (place(one)) placed++;
  }
  report.tried = tried;
  report.valid = valid;
  report.cells = options.bins ** axes.length * palettes.length;
  report.filled = cells.length;
  say(`  grille : ${filledAtStart} cases sur ${report.cells} après les graines, ${cells.length} après ${tried} enfants (${valid} valides, ${placed} placés dont ${better} meilleurs que l’occupant)`);

  // 4. The bank.
  const elites = cells.map((key) => archive.get(key));
  for (const one of elites) one.at = point(lab, one.genome, schema);
  const aside = new Set(options.rejected?.[plan] ?? []);
  report.kept = choose(elites, options.count, palettes, options.keep, (one) => aside.has(one.genome.seed));
  report.aside = elites.filter((one) => one.chosen && aside.has(one.genome.seed)).length;
  report.box = (one) => box(one);
  // 5. The looks that must all be seen, then what they wear.
  report.looks = deal(lab, plan, report.kept, new lab.Rng(lab.hash(options.seed, `bank/${plan}/looks`)), judge);
  report.worn = dress(lab, plan, report.kept, new lab.Rng(lab.hash(options.seed, `bank/${plan}/gear`)), judge);
  report.axes = axes;
  report.palettes = palettes;
  report.archive = elites;
  say(`  ${report.kept.length} gardés parmi ${elites.length} cases, en ${((performance.now() - started) / 1000).toFixed(0)} s`);
  return report;
}

// ---------------------------------------------------------------------------------------------------------------------
// Reading, writing, telling
// ---------------------------------------------------------------------------------------------------------------------

function range(values, digits = 2) {
  const list = values.filter(Number.isFinite);
  return list.length ? `${fixed(Math.min(...list), digits)} à ${fixed(Math.max(...list), digits)}` : 'aucune valeur';
}

/** One family of the bank, in a few lines. `list`: { genome, quality, palette, descriptors, at }. */
function summary(lab, plan, list, palettes) {
  const name = lab.SPECIES[plan]?.name ?? plan, lines = [`${name} (${plan}) : ${list.length} génomes`];
  if (!list.length) return lines;
  const counts = new Map(palettes.map((palette) => [palette, 0]));
  for (const one of list) counts.set(one.palette, (counts.get(one.palette) ?? 0) + 1);
  const missing = palettes.filter((palette) => !counts.get(palette));
  lines.push(`  palettes couvertes : ${palettes.length - missing.length} sur ${palettes.length} (${[...counts].map(([palette, count]) => `${palette} × ${count}`).join(', ')})${missing.length ? ` — manquent ${missing.join(', ')}` : ''}`);
  list[0].descriptors.forEach((axis, i) => lines.push(`  ${axis.name} : ${range(list.map((one) => one.descriptors[i].value))} ${axis.unit ?? ''}`.trimEnd()));
  const qualities = list.map((one) => one.quality).filter(Number.isFinite);
  if (qualities.length) lines.push(`  note : ${range(qualities, 3)} (moyenne ${fixed(qualities.reduce((a, b) => a + b, 0) / qualities.length, 3)})`);
  let closest = Infinity;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) closest = Math.min(closest, between(list[i].at, list[j].at));
  if (list.length > 1) lines.push(`  plus petit écart entre deux génomes : ${fixed(closest)} (gènes ramenés à 0..1)`);
  return lines;
}

function write(lab, path, command, banks) {
  const plans = Object.keys(banks), lines = ['{', `  "version": ${lab.VERSION},`, `  "made": ${JSON.stringify(new Date().toISOString())},`, `  "command": ${JSON.stringify(command)},`, '  "genomes": {'];
  plans.forEach((plan, p) => {
    lines.push(`    ${JSON.stringify(plan)}: [`);
    banks[plan].forEach((genome, i) => lines.push(`      ${lab.encode(genome)}${i < banks[plan].length - 1 ? ',' : ''}`));
    lines.push(`    ]${p < plans.length - 1 ? ',' : ''}`);
  });
  lines.push('  }', '}', '');
  writeFileSync(path, lines.join('\n'));
}

const round = (value, digits = 3) => (Number.isFinite(value) ? Number(value.toFixed(digits)) : null);

/** What is known of one genome kept, for the report: nothing here depends on the day nor on the machine. */
function account(lab, one, index, full, box) {
  const worn = Object.fromEntries(Object.entries(one.genome[WORN] ?? {}).filter(([, thing]) => thing));
  return {
    index: index + 1, seed: one.genome.seed, origin: one.origin.how, generation: one.origin.generation, parents: one.origin.parents,
    note: round(one.quality), margins: Object.fromEntries(Object.entries(one.parts).map(([name, value]) => [name, round(value)])),
    box, palette: one.palette, shape: Object.fromEntries(one.descriptors.map((axis) => [axis.name, round(axis.value)])), worn,
    cost: { ...full.cost, triangles: LEVELS.map((level) => full.shape?.triangles[level] ?? null) },
    kinematic: {
      stride: [round(full.walk.stride), round(full.chase.stride)], slip: round(Math.max(full.walk.slip, full.chase.slip)), ground: round(Math.max(full.walk.ground, full.chase.ground), 4),
      ...(full.walk.rolls ? { rolls: true, air: round(full.chase.air) } : {}),
      reach: round(Math.max(full.walk.extension, full.chase.extension)), slopes: full.hills ? { off: round(full.hills.off, 4), reach: round(full.hills.extension) } : null,
    },
  };
}

function tell(path, command, selection, families) {
  const lines = ['{', `  "bank": ${JSON.stringify(shown(BANK))},`, `  "command": ${JSON.stringify(command)},`, `  "selection": ${JSON.stringify(selection)},`,
    '  "kinematic": "géométrie du cycle de marche écrit : foulée en m (marche, course), glissement d’un pied en appui (part d’un pas), écart au sol en m, extension d’une patte (1 = tendue), et sur les pentes de 14° et les bosses : écart au sol en m d’un pied en appui. Pour ce qui roule (rolls) : foulée = un tour de cage, glissement = écart entre ce que la cage tourne et ce qu’elle avance (part d’un pas), écart au sol = celui du point le plus bas du maillage, air = hauteur des rebonds en course (m)",',
    '  "simulated": "ce que fait le corps articulé (Rapier) quand un véhicule le percute : rempli par tools/chiendent/trials.mjs",', '  "families": {'];
  const plans = Object.keys(families);
  plans.forEach((plan, p) => {
    const { genomes, ...facts } = families[plan];
    lines.push(`    ${JSON.stringify(plan)}: {`, ...Object.entries(facts).map(([name, value]) => `      ${JSON.stringify(name)}: ${JSON.stringify(value)},`), '      "genomes": [');
    genomes.forEach((one, i) => lines.push(`        ${JSON.stringify(one)}${i < genomes.length - 1 ? ',' : ''}`));
    lines.push('      ]', `    }${p < plans.length - 1 ? ',' : ''}`);
  });
  lines.push('  }', '}', '');
  writeFileSync(path, lines.join('\n'));
}

/** The seeds set aside by hand, per family: { plan: number[] }. No file: none. */
export function selection(path = SELECTION) {
  if (!existsSync(path)) return {};
  const data = JSON.parse(readFileSync(path, 'utf8')), rejected = data?.rejected ?? {};
  for (const [plan, seeds] of Object.entries(rejected)) if (!Array.isArray(seeds) || seeds.some((seed) => !Number.isInteger(seed))) throw new Error(`${shown(path)} : « rejected.${plan} » doit être une liste de graines`);
  return rejected;
}

/** The genomes of a bank file, checked for form only: { plan: Genome[] }. Throws on what is not a bank. */
export function read(lab, path = BANK) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!data || typeof data !== 'object' || !data.genomes || typeof data.genomes !== 'object') throw new Error('ce fichier n’est pas une banque');
  const genomes = {};
  for (const [plan, list] of Object.entries(data.genomes)) {
    if (!Array.isArray(list)) throw new Error(`famille ${plan} : une liste de génomes est attendue`);
    genomes[plan] = list.map((entry) => lab.decode(JSON.stringify(entry)));
  }
  return { version: data.version, made: data.made, command: data.command, genomes };
}

function options(argv) {
  const o = { seeds: 3000, iterations: 4000, count: 24, bins: 6, keep: 0.75, seed: 1, from: 1, allow: [], out: BANK, report: REPORT, selection: SELECTION, quiet: false, check: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i], value = () => { if (i + 1 >= argv.length) throw new Error(`${flag} attend une valeur`); return argv[++i]; };
    const whole = (least) => { const n = Number(value()); if (!Number.isInteger(n) || n < least) throw new Error(`${flag} attend un entier ≥ ${least}`); return n; };
    if (flag === '--seeds') o.seeds = whole(1);
    else if (flag === '--iterations') o.iterations = whole(0);
    else if (flag === '--count') o.count = whole(1);
    else if (flag === '--bins') o.bins = whole(1);
    else if (flag === '--keep') { o.keep = Number(value()); if (!(o.keep > 0 && o.keep <= 1)) throw new Error('--keep attend une part entre 0 (exclu) et 1'); }
    else if (flag === '--seed') o.seed = whole(0);
    else if (flag === '--from') o.from = whole(0);
    else if (flag === '--out') o.out = resolve(value());
    else if (flag === '--report') o.report = resolve(value());
    else if (flag === '--selection') o.selection = resolve(value());
    else if (flag === '--allow') for (const item of value().split(',')) {
      const [a, b] = item.split(':'), control = b ?? a, plan = b ? a : '';
      if (!ALLOWABLE.includes(control)) throw new Error(`--allow ${item} : contrôle inconnu ou qui ne se tolère pas (possibles : ${ALLOWABLE.join(', ')})`);
      o.allow.push({ plan, control });
    }
    else if (flag === '--check') o.check = true;
    else if (flag === '--quiet') o.quiet = true;
    else if (flag === '--help' || flag === '-h') o.help = true;
    else throw new Error(`option inconnue : ${flag}`);
  }
  return o;
}

const allowing = (o) => (o.allow.length ? ` --allow ${o.allow.map((one) => (one.plan ? `${one.plan}:${one.control}` : one.control)).join(',')}` : '');
const HELP = `Banque de génomes du Chiendent.

  node tools/chiendent/bank.mjs            construit src/chiendent/bank.json
  node tools/chiendent/bank.mjs --check    relit la banque et vérifie chaque génome (code de sortie 1 si l’un échoue)

  --seeds 3000       graines tirées par famille au départ
  --iterations 4000  enfants essayés ensuite par famille
  --count 24         génomes gardés par famille (avec --check : le minimum exigé)
  --bins 6           cases par axe de la grille
  --keep 0.75        part des cases de chaque palette, les mieux notées, où la banque est choisie (1 : toutes)
  --seed 1           graine de la recherche
  --from 1           première graine tirée
  --allow beet:rest  contrôle qui ne fait que baisser la note, pour une famille ou pour toutes (${ALLOWABLE.join(', ')})
  --out <fichier>    autre fichier que src/chiendent/bank.json
  --report <fichier>     un autre fichier que tools/chiendent/bank.report.json (lignée, note, coût de chaque génome gardé)
  --selection <fichier>  un autre fichier que tools/chiendent/selection.json (génomes écartés à la main, depuis le labo)
  --quiet            seulement le résumé
`;

async function build(lab, o) {
  const say = o.quiet ? () => {} : (line) => console.log(line), banks = {}, short = [];
  const command = `node tools/chiendent/bank.mjs --seeds ${o.seeds} --iterations ${o.iterations} --count ${o.count} --bins ${o.bins} --keep ${o.keep} --seed ${o.seed}${o.from !== 1 ? ` --from ${o.from}` : ''}${allowing(o)}`;
  const text = [], families = {};
  o.rejected = selection(o.selection);
  for (const plan of lab.PLANS) {
    say(`${lab.SPECIES[plan].name} (${plan})`);
    const report = search(lab, plan, o, say);
    // Those kept go through everything once more, slopes included, and tell what they are.
    const allow = o.allow.filter((one) => !one.plan || one.plan === plan).map((one) => one.control);
    families[plan] = { born: report.born, seeds: o.seeds, children: report.tried, valid: report.valid, boxes: report.cells, filled: report.filled, aside: report.aside ?? 0, axes: (report.axes ?? []).map((axis) => axis.name), genomes: [] };
    report.kept.forEach((one, i) => {
      const full = inspect(lab, one.genome, { allow, thorough: true });
      for (const wrong of full.refused) short.push(`${report.name} n° ${i + 1} (graine ${one.genome.seed}) : [${wrong.control}] ${wrong.text}`);
      if (full.walk && full.chase) families[plan].genomes.push(account(lab, one, i, full, report.box(one)));
    });
    const refused = Object.entries(report.refusals).sort((a, b) => b[1].count - a[1].count);
    if (refused.length) say(`  écartés : ${refused.map(([control, { count }]) => `${control} × ${count}`).join(', ')}`);
    for (const [control, { text: example }] of refused) say(`    ${control}, par exemple : ${example}`);
    const tolerated = Object.entries(report.allowed);
    if (tolerated.length) say(`  tolérés (--allow) : ${tolerated.map(([control, count]) => `${control} × ${count}`).join(', ')}`);
    banks[plan] = report.kept.map((one) => one.genome);
    if (report.kept.length < o.count) {
      const worst = refused[0];
      short.push(`${report.name} : ${report.kept.length} génomes valides et assez différents, ${o.count} demandés.${worst ? ` Premier motif d’écart : ${worst[0]} × ${worst[1].count} (« ${worst[1].text} »).` : ''}${worst && ALLOWABLE.includes(worst[0]) ? ` Corriger le générateur, ou tolérer ce contrôle en attendant : --allow ${plan}:${worst[0]}` : ''}`);
    }
    const lines = summary(lab, plan, report.kept, report.palettes ?? [0]);
    if (report.axes) for (const axis of report.axes) lines.push(`  ${axis.name}, dans toute la grille : ${range(report.archive.map((one) => one.descriptors[axis.i].value))}`);
    for (const [path, counts] of Object.entries(report.looks ?? {})) lines.push(`  ${path} : ${counts.join(' / ')}`);
    if (report.worn) {
      const bare = report.kept.filter((one) => Object.values(one.genome[WORN] ?? {}).every((thing) => !thing)).length, absent = [];
      for (const [slot, counts] of Object.entries(report.worn)) counts.forEach((count, thing) => { if (thing && !count) absent.push(`${slot} ${thing}`); });
      lines.push(`  portent quelque chose : ${report.kept.length - bare} sur ${report.kept.length} (${Object.entries(report.worn).map(([slot, counts]) => `${slot} ${counts.slice(1).join('/')}`).join(', ')})${absent.length ? ` — absents : ${absent.join(', ')}` : ''}`);
    }
    if (report.aside) lines.push(`  écartés à la main : ${report.aside}, remplacés par les suivants du choix`);
    const made = families[plan].genomes, by = (how) => made.filter((one) => one.origin === how).length;
    if (made.length) lines.push(`  d’où ils viennent : ${by('graine')} graines, ${by('mutation')} mutations, ${made.length - by('graine') - by('mutation')} croisements · jusqu’à ${Math.max(...made.map((one) => one.generation))} générations`,
      `  sur les pentes de 14° et les bosses : ${made.some((one) => one.kinematic.rolls) ? 'point le plus bas de la cage' : 'pied en appui'} à ${cm(Math.max(...made.map((one) => one.kinematic.slopes?.off ?? 0)))} du sol au pire`);
    if (made.some((one) => one.kinematic.rolls)) lines.push(`  roulement : glisse de ${(Math.max(...made.map((one) => one.kinematic.slip)) * 100).toFixed(1)} % d’un pas de phase au pire, rebonds de course jusqu’à ${cm(Math.max(...made.map((one) => one.kinematic.air ?? 0)))}`);
    if (report.kept.some((one) => one.low < LIMITS.low || one.low > LIMITS.high)) lines.push(`  ⚠ point le plus bas au repos : ${range(report.kept.map((one) => one.low))} m, hors de ${LIMITS.low} à ${LIMITS.high} m (toléré par --allow)`);
    text.push(...lines);
  }
  console.log(`\n${text.join('\n')}`);
  if (short.length) {
    console.error(`\nBanque non écrite :\n${short.map((line) => `  ${line}`).join('\n')}`);
    return 1;
  }
  write(lab, o.out, command, banks);
  tell(o.report, command, Object.fromEntries(Object.entries(o.rejected).map(([plan, seeds]) => [plan, seeds.length])), families);
  console.log(`\n${shown(o.out)} et ${shown(o.report)} écrits · ${command}`);
  return 0;
}

async function check(lab, o) {
  if (!existsSync(o.out)) { console.error(`${shown(o.out)} n’existe pas : node tools/chiendent/bank.mjs`); return 1; }
  let bank;
  try { bank = read(lab, o.out); } catch (error) { console.error(`${shown(o.out)} illisible : ${error.message}`); return 1; }
  const failures = [], text = [];
  if (bank.version !== lab.VERSION) failures.push(`banque en version ${bank.version}, le générateur est en version ${lab.VERSION}`);
  for (const plan of Object.keys(bank.genomes)) if (!lab.PLANS.includes(plan)) failures.push(`famille inconnue dans la banque : ${plan}`);
  for (const plan of lab.PLANS) {
    const list = bank.genomes[plan] ?? [], species = lab.SPECIES[plan], allow = o.allow.filter((one) => !one.plan || one.plan === plan).map((one) => one.control), seen = new Set(), listed = [];
    if (list.length < o.count) failures.push(`${species.name} : ${list.length} génomes, ${o.count} attendus au moins`);
    list.forEach((genome, i) => {
      const where = `${plan} n° ${i + 1} (graine ${genome.seed})`, key = lab.encode(genome);
      if (genome.plan !== plan) failures.push(`${where} : rangé dans ${plan} mais de plan ${genome.plan}`);
      if (seen.has(key)) failures.push(`${where} : en double`);
      seen.add(key);
      const result = inspect(lab, genome, { allow, thorough: true });
      for (const one of result.refused) failures.push(`${where} : [${one.control}] ${one.text}`);
      if (result.descriptors) listed.push({ genome, quality: result.quality, palette: result.palette, descriptors: result.descriptors, at: point(lab, genome, species.schema) });
    });
    text.push(...summary(lab, plan, listed, palettesOf(species.schema)));
    const missing = palettesOf(species.schema).filter((palette) => !listed.some((one) => one.palette === palette));
    if (missing.length && list.length) failures.push(`${species.name} : palettes absentes de la banque : ${missing.join(', ')}`);
  }
  if (existsSync(o.report)) {
    const told = JSON.parse(readFileSync(o.report, 'utf8')).families ?? {};
    for (const plan of lab.PLANS) {
      const seeds = (told[plan]?.genomes ?? []).map((one) => one.seed), here = (bank.genomes[plan] ?? []).map((genome) => genome.seed);
      if (seeds.length !== here.length || seeds.some((seed, i) => seed !== here[i])) failures.push(`${lab.SPECIES[plan].name} : ${shown(o.report)} ne décrit pas cette banque (à refaire : node tools/chiendent/bank.mjs)`);
    }
  } else failures.push(`${shown(o.report)} absent : node tools/chiendent/bank.mjs`);
  console.log(`${shown(o.out)} · version ${bank.version} · ${bank.made} · ${bank.command}\n\n${text.join('\n')}`);
  if (!failures.length) { console.log('\nBanque saine : chaque génome passe tous les contrôles.'); return 0; }
  const first = failures.slice(0, 40), built = /--allow (\S+)/.exec(bank.command ?? '');
  console.error(`\n${failures.length} échec${failures.length > 1 ? 's' : ''} :\n${first.map((line) => `  ${line}`).join('\n')}${failures.length > first.length ? `\n  … et ${failures.length - first.length} autres` : ''}`);
  if (built && !o.allow.length) console.error(`\nCette banque a été construite avec --allow ${built[1]} : ces contrôles-là y sont en échec par construction. Pour ne voir que le reste : node tools/chiendent/bank.mjs --check --allow ${built[1]}`);
  return 1;
}

async function main() {
  let o;
  try { o = options(process.argv.slice(2)); } catch (error) { console.error(`${error.message}\n\n${HELP}`); return 2; }
  if (o.help) { console.log(HELP); return 0; }
  const lab = await open();
  try { return await (o.check ? check(lab, o) : build(lab, o)); } finally { await lab.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exitCode = await main();
