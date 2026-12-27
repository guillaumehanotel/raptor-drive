import { perlin, random, smoothstep } from './noise';

/**
 * Ridges, from generation 5 on: what a plain lacked between a breakaway of ten metres and a mesa of two hundred. Beds
 * of hard rock, all tilted the same way, come out of the ground in long lines 40 to 130 m high, side by side for
 * kilometres: they drop to a pass, start again further, and from anywhere in their country two or three of them show,
 * one behind the other. A road that crosses them goes through a gate. Three kinds, that a desert mixes as it likes:
 * - hogbacks: on one side a wall standing on its rubble, on the other a ramp of bare slabs cut by gullies into
 *   flatirons, that one drives up to the edge;
 * - hills: where the rock is soft, the same lines rounded;
 * - domes: where it weathers into beehives, strings of steep round heads with a slot between two of them.
 */
export interface Ridge { rise: number; rock: number; scree: number }

const BETWEEN = 620; // m from a crest to the next
const WALL = 5; // m of ground for the wall of hard rock
/** Slopes, as rise over run: rubble at rest, the back of a hogback, the back of a hill. */
const RUBBLE = 0.62, SLAB = 0.22, HILL = 0.4;
const BEAD = 250; // m from a dome to the next

/** Wide lands have them, wide lands have none: 0..1, in the coordinates of the relief. */
export const ridgeLand = (seed: number, x: number, z: number): number => smoothstep(-0.3, -0.04, perlin(x / 2300, z / 2300, seed * 1000 + 780));

/**
 * What the ridges do to a place of a land that has them (`land`, see above). Null where there is none.
 * `sharp`: 1 = hogbacks, 0 = hills. `tall`: how high the land makes them (1 = 40 to 130 m). `beads`: 1 = domes.
 */
export function ridgeAt(seed: number, x: number, z: number, land: number, sharp: number, tall: number, beads: number, into: Ridge): Ridge | null {
  const s = seed * 1000 + 780;
  // The beds strike one way over the whole world, and their crests wander about it.
  const strike = random(seed, 7, 781) * Math.PI, cos = Math.cos(strike), sin = Math.sin(strike);
  const across = x * cos + z * sin + 170 * perlin(x / 760, z / 760, s + 1) + 38 * perlin(x / 180, z / 180, s + 2) + 11 * perlin(x / 47, z / 47, s + 11);
  const along = z * cos - x * sin;
  const phase = across / BETWEEN, line = Math.floor(phase), d = (phase - line) * BETWEEN;
  // One line out of seven is missing, and those that are there drop to the ground here and there: passes.
  if (random(line, 3, s + 3) > 0.86) return null;
  const up = smoothstep(-0.42, -0.2, perlin(along / 600, line * 3.1, s + 4));
  if (up === 0) return null;
  // Along its crest a line rises and sinks.
  const full = (45 + 65 * random(line, 5, s + 5)) * Math.min(1.25, Math.max(0.55, 0.9 + 0.5 * perlin(along / 700, line * 1.7, s + 6))) * up * land * tall;
  if (full < 1.5) return null;
  const high = smoothstep(1.5, 6, full);
  let rise = 0, rock = 0, scree = 0;

  if (beads < 1) {
    // A hard ridge is notched like a saw, and each notch runs down its back as a gully: flatirons.
    const turn = along / 190 + 0.35 * perlin(along / 400, line * 4.1, s + 9) + random(line, 6, s + 9);
    const saw = Math.abs(turn - Math.floor(turn) - 0.5) * 2; // 0 in a gully, 1 in the middle of a slab
    const H = full * (1 - 0.24 * sharp * (1 - smoothstep(0, 0.35, saw)));
    // Its face: rubble at rest, then the wall. Its back: down to the plain again, before the next line begins.
    const share = 0.55 * sharp, foot = (1 - share) * H / (RUBBLE - 0.2 * (1 - sharp)), face = foot + WALL;
    const back = Math.min(H / (SLAB + (HILL - SLAB) * (1 - sharp)), BETWEEN - face - 30);
    if (back >= 10 && d < face + back) {
      const front = d < foot ? (1 - share) * H * (d / foot) ** 1.15 : (1 - share) * H + share * H * smoothstep(foot, face, d);
      const u = Math.max(0, (d - face) / back), cut = sharp * (1 - smoothstep(0, 0.1 + 0.45 * u, saw)) * smoothstep(0, 0.25, u);
      let behind = d < face ? H * (1 + (face - d) / back) : H * (1 - u) ** 1.2 * (1 - 0.55 * cut), edge = 0, tread = 0;
      // The back of a hogback is bed upon bed, not one plane: each ends in a little edge of bare rock, and sand lies
      // on the tread behind it.
      if (d > face && sharp > 0.3 && behind > 4) {
        const beds = 9 + 6 * random(line, 8, s + 16); // m of height from an edge to the next
        const lap = (behind + 3 * perlin(x / 70, z / 70, s + 17)) / beds, part = lap - Math.floor(lap), riser = smoothstep(0.6, 0.92, part);
        const stepped = smoothstep(0.3, 0.7, sharp) * smoothstep(4, 4 + beds, behind) * smoothstep(0, 9, d - face) // (none on the crest itself: it would break there)
          * (1 - 0.6 * cut), band = smoothstep(0.58, 0.68, part) * (1 - smoothstep(0.88, 0.98, part));
        behind += 0.7 * stepped * beds * (riser - part);
        edge = stepped * band;
        tread = stepped * (1 - band);
      }
      // (A rounded crest where the rock is soft, an edge where it is hard.)
      const round = (1.2 + 9 * (1 - sharp)) * Math.min(1, H / 30);
      rise = Math.max(0, -round * Math.log(Math.exp(-front / round) + Math.exp(-behind / round)));
      const wall = share > 0 ? smoothstep(foot - 2, foot + 1, d) * (1 - smoothstep(face + 1, face + 5, d)) * smoothstep(3, 9, share * H) : 0;
      // Bare slabs on the back of a hogback, sand drifted up its lower end and into its gullies: or boulders and
      // bedrock over the upper half of a hill.
      const bare = d > face ? smoothstep(-0.3, 0.15, perlin(x / 64, z / 64, s + 7) + 1.1 * (1 - u) - 0.5) * (1 - 0.8 * cut) : 0;
      const mantle = smoothstep(0.2, 0.6, rise / H) * smoothstep(-0.25, 0.15, perlin(x / 38, z / 38, s + 8));
      rock = Math.max(wall, edge, (0.35 + 0.6 * sharp) * bare * (1 - 0.5 * tread * smoothstep(0.25, 0.6, u)), (0.7 - 0.5 * sharp) * mantle);
      scree = 0.9 * smoothstep(0, 5, d) * smoothstep(foot + 3, foot - 3, d) * (1 - wall);
    }
  }

  if (beads > 0) {
    // Domes: steep all round, one after the other along the line, each of its own height.
    // (Most of the ground between two lines is clear of them: it is told so before anything costly.)
    const wide = Math.min(BETWEEN - 80, Math.max(70, 2.3 * full)), off = Math.abs(d - 36 - wide / 2) / (wide / 2), near = off < 1.25 + 28 / wide;
    const turn = near ? (along + 70 * perlin(along / 310, line * 2.3, s + 10)) / BEAD + line * 0.38 : 0, bead = 0.5 + 0.5 * Math.cos(turn * Math.PI * 2);
    const ragged = near ? perlin(x / 41, z / 41, s + 12) : 0;
    // (Nothing on the line where the next one takes over.)
    const stands = near ? smoothstep(0.07, 0.3, bead + 0.06 * ragged) * smoothstep(0, 14, d) * smoothstep(BETWEEN, BETWEEN - 14, d) : 0;
    if (stands > 0) {
      const H = full * (0.65 + 0.6 * random(Math.round(turn), line, s + 13));
      const t = off + 0.1 * ragged;
      // (No two heads alike: one is a loaf, the next a knob with a lump on its shoulder. Soft rock and granite weather
      // into heaps of knobs, hard beds into smooth heads.)
      const knobby = (1 - sharp) ** 2;
      const lumps = 1 + (0.14 + 0.2 * knobby) * perlin(x / 68, z / 68, s + 14) + (0.04 + 0.16 * knobby) * perlin(x / 27, z / 27, s + 15) + 0.07 * ragged;
      // (And a heap of knobs comes to a point where a smooth head is a loaf.)
      // Its foot is an apron of what fell from it, wide around a heap of knobs, narrow around a smooth head: a rock
      // that came straight down to the plain would end in teeth, the ground being drawn point by point.
      const apron = 0.06 + 0.2 * knobby, brow = 1 - apron, end = 1 + 0.5 * apron, bulge = 2.3 - 0.9 * knobby, fall = 0.55 + 0.3 * knobby;
      const profile = t <= 0 ? 1 : t < brow ? (1 - t ** bulge) ** fall : t < end ? (1 - brow ** bulge) ** fall * (end - t) / (end - brow) : 0;
      const dome = H * lumps * Math.sqrt(stands) * (1 - 0.5 * knobby * (1 - bead)) * profile;
      const ring = smoothstep(end + 28 / wide, brow, t) * smoothstep(0, 0.4, stands);
      const bare = smoothstep(0.5, 2.5, dome) * (1 - smoothstep(brow - 0.02, brow + 0.05, t));
      rise = rise * (1 - beads) + dome * beads;
      rock = Math.max(rock * (1 - beads), Math.min(1, 2 * beads) * bare);
      scree = Math.max(scree * (1 - beads), Math.min(1, 2 * beads) * 0.85 * ring * (1 - bare));
    } else {
      rise *= 1 - beads;
      rock *= 1 - beads;
      scree *= 1 - beads;
    }
  }

  if (rise < 0.05 && scree === 0) return null;
  into.rise = rise;
  into.rock = rock * high;
  into.scree = scree * high;
  return into;
}
