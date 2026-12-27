import * as THREE from 'three';
import { Poser, type Design, type Motion, type Species } from './anatomy';
import { conceive, problems, type Genome, type Plan } from './genome';
import type { Look } from './paint';
import { Sculpt } from './sculpt';
import { BEET } from './species/beet';
import { SPIDER } from './species/spider';
import { THISTLE } from './species/thistle';
import { WILTED } from './species/wilted';

export const SPECIES: Record<Plan, Species> = { wilted: WILTED, beet: BEET, spider: SPIDER, thistle: THISTLE };

/** A new creature of that family, from a number. */
export function born(plan: Plan, seed: number, kin?: Genome, spread?: number): Genome {
  const species = SPECIES[plan];
  return conceive(plan, seed, species, kin, spread);
}

/** Why a genome cannot be grown, in plain words; nothing when it can. */
export function unfit(genome: Genome): string[] {
  const species = SPECIES[genome.plan];
  if (!species) return [`plan inconnu : ${genome.plan}`];
  const found = problems(genome, species.schema);
  return found.length ? found : species.flaws(genome, species.design(genome));
}

/** Everything shared by the creatures of one kind: their three meshes, their bones at rest, their sizes, how they move. */
export interface Blueprint {
  design: Design;
  /** m/s at which it usually wanders and chases. */
  pace: { walk: number; chase: number };
  /** What it does at that moment, into `poser`. */
  pose(motion: Motion): void;
  /** Its own matter, when it is not the painted sheet of the Chiendent. */
  look?: Look;
  /** Moments of each movement kept for the hordes, 16 unless told. */
  frames?: number;
  /** From close, at mid distance, in a horde. */
  near: THREE.BufferGeometry;
  mid: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
  /** What brings a vertex back into the frame of each bone at rest. */
  inverses: THREE.Matrix4[];
  /** One pose being computed at a time: it is copied onto the bones of a creature right away. */
  poser: Poser;
  /** Around the creature whatever it does. */
  sphere: THREE.Sphere;
}

/** One of the Chiendent: it comes from a genome. */
export interface Grown extends Blueprint {
  genome: Genome;
  species: Species;
}

/** The most triangles a creature may have: from close, at mid distance, in a horde. */
export const BUDGET = [4500, 1800, 700];
/** What a creature too heavy for its budget saves on its round shapes, step after step: a body full of leaves that also wears three things. */
const THRIFT = [0, 0.12, 0.24, 0.36];

/** Grows a genome, pausing between its pieces so that nothing holds an image for long. */
export function* draft(genome: Genome): Generator<void, Grown, void> {
  const species = SPECIES[genome.plan], design = species.design(genome), meshes: THREE.BufferGeometry[] = [];
  for (const [level, detail] of [1, 0.5, 0.25].entries()) {
    let sculpt = new Sculpt();
    for (const thrift of THRIFT) {
      sculpt = new Sculpt();
      yield* species.grow(genome, design, sculpt, detail, thrift);
      if (sculpt.triangles <= BUDGET[level]) break;
    }
    meshes.push(sculpt.geometry());
    yield;
  }
  const [near, mid, far] = meshes;
  near.computeBoundingSphere();
  const poser = new Poser(design);
  // Arms thrown forward, a tail raised, a leap: wider than at rest.
  const sphere = new THREE.Sphere(near.boundingSphere!.center.clone(), near.boundingSphere!.radius * 1.4 + 0.15);
  for (const mesh of meshes) mesh.boundingSphere = sphere.clone();
  return {
    genome, species, design, near, mid, far, sphere,
    inverses: design.bones.map((bone) => new THREE.Matrix4().makeTranslation(-bone.at.x, -bone.at.y, -bone.at.z)),
    poser,
    pace: { walk: genome.behavior.pace, chase: genome.behavior.rush },
    pose: (motion) => species.pose(poser, genome, motion),
  };
}

/** The same, in one go: for tools and tests. */
export function grow(genome: Genome): Grown {
  const steps = draft(genome);
  for (;;) { const step = steps.next(); if (step.done) return step.value; }
}

export function discard(blueprint: Blueprint): void {
  blueprint.near.dispose();
  blueprint.mid.dispose();
  blueprint.far.dispose();
}

/** The bones of one creature, at rest. The first one is the root of the others. */
export function skeleton(blueprint: Blueprint): THREE.Skeleton {
  const { bones } = blueprint.design, list = bones.map((spec) => { const bone = new THREE.Bone(); bone.name = spec.name; return bone; });
  bones.forEach((spec, i) => {
    if (spec.parent < 0) list[i].position.copy(spec.at);
    else { list[i].position.subVectors(spec.at, bones[spec.parent].at); list[spec.parent].add(list[i]); }
  });
  return new THREE.Skeleton(list, blueprint.inverses.map((m) => m.clone()));
}
