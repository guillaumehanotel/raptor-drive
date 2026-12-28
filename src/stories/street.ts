import * as THREE from 'three';
import type { Kit } from '../canton/sites';
import type { Person } from '../folk/crowd';
import { PEOPLE, type PersonId } from '../lore';
import { ADDRESS, LETTER_IDS, letters } from './letters';
import { deeds, memoryOf } from './tale';

/** m: from here one is told who is waiting for the letter; then how close one stands to hand it over. */
const TOLD = 130, HAND = 2.6, OVER = 2.1;

/** The street of the Clock takes its letters of the sunken post office. `seated`: who lives in each house, `Quarter.seated`. */
export function street({ stage, gear }: Kit, seated: ReadonlyMap<string, readonly Person[]>, origin: THREE.Vector3): { live(): void; leave(): void; dispose(): void } {
  const talk = gear?.talk, objective = gear?.objective, at = new THREE.Vector3(), undo: (() => void)[] = [], waiting: { who: PersonId; name: string; one: Person }[] = [];
  let said = '';
  const leave = (): void => { if (said && objective?.said === said) objective.set(''); said = ''; };
  if (talk) for (const id of LETTER_IDS) {
    const { place, who } = ADDRESS[id], seat = who && PEOPLE[who].seat, one = seat && seated.get(seat[0])?.[seat[1]];
    if (place !== 'corolle' || !who || !one) continue;
    const memory = memoryOf(talk, stage), action = {
      at: one.at.clone().add(origin), reach: HAND, weight: 0.5, hold: 0.4, label: 'Donner la lettre', ready: () => letters.for(who) === id && !memory.teller.busy,
      run: () => { const { hour } = stage.daylight; memory.speak('clock-street', who, { hour, done: deeds(), cue: 'gives-letter' }); letters.give(id); stage.sound.play('cloth', one.at, 0.7, 14, 1.4); leave(); },
    };
    waiting.push({ who, name: PEOPLE[who].name, one });
    stage.actions.add(action); undo.push(() => stage.actions.remove(action));
  }
  return {
    /** Nobody else has anything to ask: the one who is the closest is shown. */
    live() {
      if (!objective || stage.mode === 'orbit' || (objective.said && objective.said !== said)) { said = ''; return; }
      let best: (typeof waiting)[number] | null = null, near = TOLD;
      for (const one of waiting) { if (!letters.for(one.who)) continue; const far = at.copy(one.one.at).add(origin).distanceTo(stage.focus); if (far < near) { near = far; best = one; } }
      if (!best) return leave();
      at.copy(best.one.at).add(origin).y += OVER;
      objective.set(said = `Une lettre pour ${best.name}`, at);
    },
    leave,
    dispose() { leave(); for (const one of undo.splice(0)) one(); },
  };
}
