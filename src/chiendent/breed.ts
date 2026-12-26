import type { Breed } from '../breeds';
import type { Blueprint } from './blueprint';

const still = () => 1;
const clip = (name: string) => ({ name, rate: still });

/** What the rules of the game need to know about the creatures grown from one genome. Their clips are only names: they move by themselves. */
export function breedOf(blueprint: Blueprint): Breed {
  const { design, genome } = blueprint, { behavior } = genome, { plan } = design;
  const pace = behavior.pace, rush = behavior.rush;
  const common = {
    file: '',
    blueprint,
    sight: behavior.sight,
    height: Math.max(design.tall, design.long * 2) * 0.75 + 0.5,
    tall: design.tall,
    wide: design.wide,
    long: design.long,
    torso: design.heart.y,
    girth: Math.max(0.94, design.long + 0.4, design.wide + 0.4),
    blow: design.acts.blow,
  };
  if (plan === 'beet') return {
    ...common,
    family: 'beet',
    clips: { idle: clip('idle'), walk: clip('walk'), chase: clip('chase'), roar: clip('roar'), attack: clip('attack') },
    wander: [pace * 0.85, pace * 1.1],
    chase: [rush * 0.94, rush * 1.04],
    grip: 14,
    space: design.wide * 2 + 0.5,
    hits: 3,
    fierce: true,
    pack: [2, 4],
    sturdy: 22 / 3.6,
    heavy: 0.8,
    // It charges straight: the heavier, the wider its turns.
    agile: 1.5 + 1.6 * (behavior.agility ?? 0.5),
    // The hot-tempered ones paw the ground and bellow nearly every time.
    roars: 0.2 + 0.75 * (behavior.temper ?? 0.5),
    strike: design.long + 0.95,
    sap: 2,
    voices: { growl: 'snort', roar: 'bellow', attack: 'snort', cry: 'squelch' },
  };
  if (plan === 'spider') return {
    ...common,
    family: 'spider',
    clips: { idle: clip('idle'), walk: clip('walk'), chase: clip('chase'), roar: clip('roar'), attack: clip('attack') },
    wander: [pace * 0.85, pace * 1.15],
    chase: [rush * 0.92, rush * 1.06],
    grip: 10,
    space: design.wide * 1.5 + 0.3,
    hits: 2,
    fierce: true,
    pack: [3, 6],
    sturdy: 9 / 3.6,
    heavy: 0.1,
    agile: 8,
    // It does not come straight: each one runs around its prey on its own side, and the band closes in from everywhere.
    flank: 0.25 + 0.75 * (behavior.strafe ?? 0.5),
    strike: design.wide + 0.9,
    sap: 3,
    voices: { growl: 'chitter', roar: 'hiss', attack: 'chitter', cry: 'snap' },
  };
  if (plan === 'thistle') return {
    ...common,
    family: 'thistle',
    clips: { idle: clip('idle'), walk: clip('walk'), chase: clip('chase'), roar: clip('roar'), attack: clip('attack') },
    wander: [pace * 0.85, pace * 1.15],
    chase: [rush * 0.92, rush * 1.08],
    grip: 16,
    space: design.wide * 2 + 0.2,
    hits: 1,
    fierce: true,
    pack: [5, 9],
    sturdy: 6 / 3.6,
    heavy: 0,
    // It turns where it rolls: wide at speed, like a wheel.
    agile: 3.2,
    // They roll together, as the wind would have it.
    flock: 0.3 + 0.6 * (behavior.pack ?? 0.5),
    roars: 0.25,
    // Down a slope it lets itself go, up one it labours.
    slope: 0.8 + 1.4 * (behavior.slope ?? 0.5),
    bounce: genome.physics.spring,
    strike: design.long + 0.85,
    sap: 4,
    voices: { growl: 'rustle', roar: 'rattle', attack: 'rustle', cry: 'crunch' },
  };
  return {
    ...common,
    family: 'wilted',
    clips: { idle: clip('idle'), walk: clip('walk'), chase: clip('chase'), attack: clip('attack') },
    wander: [pace * 0.8, pace * 1.15],
    chase: [rush * 0.9, rush * 1.1],
    grip: 4,
    space: design.wide * 2 + 0.25,
    hits: 1,
    fierce: false,
    pack: [3, 7],
    sturdy: 10 / 3.6,
    heavy: 0,
    agile: 4,
    flock: 0.15 + 0.7 * (behavior.pack ?? 0.5),
    strike: 1.45,
    sap: 1,
    voices: { growl: 'creak', attack: 'creak', cry: 'crack' },
  };
}
