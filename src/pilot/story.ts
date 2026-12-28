import { limitBoost } from '../adventure/boost';
import type { Objective } from '../adventure/objective';
import { Round } from '../adventure/rounds/round';
import type { Garage } from '../garage';
import type { Part } from '../labs/contract';
import type { Stage } from '../labs/stage';
import { onCue, type PersonId, type Place } from '../lore';
import type { Relay } from '../relay';
import type { Way } from './way';

/** Where one is: the call, the road, the relay, and what its water opens. */
export const STEPS = ['call', 'road', 'relay', 'after', 'round'] as const;
export type Step = (typeof STEPS)[number];
const KEY = 'jpl-pilot';
export const read = (): Step => { const kept = localStorage.getItem(KEY) as Step; return STEPS.includes(kept) ? kept : 'call'; };

const DELIVERED: ReadonlySet<string> = new Set(['first-delivery']);
/** Who rings or speaks once the bread is delivered: the slip of client number one first. */
const CALLERS: readonly (readonly [Place, PersonId])[] = [['phone', 'mireille'], ['radio', 'vera'], ['phone', 'dede']];
const FIRST_CALL = 20, BETWEEN = 75; // s at the wheel

/** The first delivery, from the telephone to the bread. */
export class Story implements Part {
  at: Step = 'call';
  round: Round | null = null;
  private readonly said = new Set<string>();
  private next = 0; // s before the next call, 0 = none
  private turn = 0;
  private clock = 0;
  private ring = 0;
  private wait = 0;

  constructor(private readonly stage: Stage, private readonly way: Way, private readonly garage: Garage, private readonly relay: Relay, private readonly objective: Objective) {
    const { phone } = garage.spots;
    stage.actions.add({ at: phone.at, reach: 1.9, weight: -2, label: 'Décrocher', ready: () => this.at === 'call', run: () => { stage.sound.play('latch', phone.at, 0.7, 12, 1.4); this.tell('garage_call'); this.tell('garage_parcel'); this.go('road'); } });
    limitBoost(stage);
    stage.add(this);
  }

  /** Takes it up again where it was left. */
  resume(step: Step): void {
    const { stage, garage, way } = this;
    this.round?.dispose();
    this.round = null;
    this.at = step;
    this.said.clear();
    this.relay.memory.teller.hush();
    this.next = this.turn = 0;
    this.clock = 0;
    if (step === 'call') { this.relay.memory.forget('phone'); this.relay.memory.forget('radio'); }
    if (step === 'call' || step === 'road') {
      stage.daylight.hour = 15.6;
      garage.park();
      if (step === 'call') { const { at, heading } = garage.spots.hatchIn; stage.setMode('walk'); stage.putPete(at.x, at.z, heading, at.y + 0.02); stage.hero.recenter(); } else { stage.setMode('drive'); }
    } else {
      const [x, z] = way.road[way.road.length - 6], [a, b] = way.road[way.road.length - 5];
      if (step !== 'relay') stage.daylight.hour = 19.1;
      stage.place(x, z, Math.atan2(a - x, b - z));
      stage.setMode('drive');
    }
    if (step === 'round') { this.at = 'after'; }
    this.show();
  }

  private go(step: Step): void { this.at = step; this.clock = 0; localStorage.setItem(KEY, step); this.show(); }
  /** A moment of this story, once: src/lore/relay.ts. */
  private tell(cue: string): void {
    if (this.said.has(cue)) return;
    this.said.add(cue);
    const word = onCue('phone', cue, { hour: this.stage.daylight.hour });
    if (word) this.relay.memory.teller.tell(word);
  }
  private show(): void {
    const { objective, garage, relay, at: step } = this;
    relay.guided = step === 'relay';
    if (step === 'call') objective.set('Décrocher le téléphone', garage.spots.phone.at);
    else if (step === 'road') objective.set('Livrer le bocal aux Trois-Gouttes', relay.center);
    else if (step === 'after') objective.set('Reprendre la route', this.stage.vehicle.body.position);
    else if (step === 'round') objective.set('');
  }

  update(dt: number): void {
    const { stage, garage, relay, way, at: step } = this, { focus, hero } = stage, to = Math.hypot(focus.x - relay.center.x, focus.z - relay.center.z);
    if (step === 'call') {
      if ((this.ring -= dt) < 0) { this.ring = 3.2; for (let k = 0; k < 14; k++) stage.sound.play('latch', garage.spots.phone.at, 0.32, 9, 2.6 + (k % 2) * 0.35, k * 0.055); }
      return;
    }
    if (step === 'road') {
      if (!hero.out) this.tell('garage_care');
      const from = Math.hypot(focus.x - way.garage.at.x, focus.z - way.garage.at.z);
      if (!hero.out && from > 55) { this.tell('road_directions'); this.clock += dt; }
      if (this.clock > 14) { this.tell('city_seen'); this.tell('city_later'); }
      if (this.clock > 34 && to > 700) this.tell('road_batteries');
      if (to < 110) this.go('relay');
      return;
    }
    if (step === 'relay') { if (relay.state === 3) { this.wait += dt; if (this.wait > 15) { this.wait = 0; this.go('after'); } } return; }
    if (step === 'after') {
      if (hero.out) return;
      this.tell('dede_after'); this.tell('dede_next');
      this.go('round');
      this.open();
      return;
    }
    if (step === 'round' && this.next > 0 && !hero.out && !relay.memory.teller.busy && (this.next -= dt) <= 0) this.call();
  }

  /** The telephone and the radio of the truck, one after the other, as long as somebody has something left to say. */
  private call(): void {
    const { memory } = this.relay, now = { hour: this.stage.daylight.hour, done: DELIVERED };
    for (let k = 0; k < CALLERS.length; k++) {
      const [place, who] = CALLERS[this.turn++ % CALLERS.length];
      if (memory.speak(place, who, now)) { this.next = BETWEEN; return; }
    }
    this.next = 0;
  }

  /** Fernand's bread to deliver, against the clock. */
  private open(): void {
    const { stage, way } = this, { road } = way, at = (k: number) => ({ x: road[k][0], z: road[k][1] }), last = road.length - 1, first = at(last - 5), next = at(last - 6);
    this.round = new Round(stage, {
      id: 'first-batch', name: 'La fournée de Fernand', par: Math.round(way.long / 21),
      start: { ...first, heading: Math.atan2(next.x - first.x, next.z - first.z) },
      stops: [{ ...at(Math.round(last * 0.62)), name: 'Les poteaux' }, { ...at(Math.round(last * 0.3)), name: 'Le virage' }, { ...at(1), name: 'Le garage' }],
    }, 'pilot');
    stage.add(this.round);
    this.round.onDone = () => { this.tell('dede_bread'); this.next = FIRST_CALL; };
  }
}
