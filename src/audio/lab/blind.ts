import { NAMES } from '../../cars';
import type { Voice } from '../engine';
import type { Motor } from '../motors';
import { button, el, radios } from './dom';

export type Made = Exclude<Voice, 'auto'>;
export const VOICES: Record<Made, string> = { simulated: 'Simulé', raw: 'Ancien' };
const SAME = 'Pareil';

const shuffled = <T>(list: readonly T[]): T[] => list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** Each vehicle in both voices, called 1 and 2 without saying which is which. The names come with the results. */
export class Blind {
  private rounds: { motor: Motor; sides: Made[] }[] = [];
  private verdicts: [Motor, string][] = [];

  /** `listen` plays a vehicle, `speak` changes its voice, `leave` gives the page back. */
  constructor(private readonly motors: () => Motor[], private readonly listen: (motor: Motor, voice: Made) => void, private readonly speak: (voice: Made) => void, private readonly leave: () => void) {
    radios('sides', 'side', [['0', '1'], ['1', '2']], (side) => this.speak(this.rounds[0].sides[Number(side)]));
    el('votes').append(...[0, 1].map((side) => button(`Je préfère ${side + 1}`, () => this.vote(VOICES[this.rounds[0].sides[side]]))), button(SAME, () => this.vote(SAME)));
    el('blind-start').addEventListener('click', () => (this.running ? this.end() : this.begin()));
    el('blind-copy').addEventListener('click', () => void navigator.clipboard.writeText([this.total, ...this.lines].join('\n')));
  }

  get running(): boolean { return this.rounds.length > 0; }

  private get lines(): string[] { return this.verdicts.map(([motor, verdict]) => `${NAMES[motor].full}\t${verdict}`); }
  private get total(): string { return [...Object.values(VOICES), SAME].map((name) => `${name} ${this.verdicts.filter(([, verdict]) => verdict === name).length}`).join(' · '); }

  private begin(): void {
    this.verdicts = [];
    this.rounds = shuffled(this.motors()).map((motor) => ({ motor, sides: shuffled(Object.keys(VOICES) as Made[]) }));
    this.show();
  }

  private vote(verdict: string): void {
    this.verdicts.push([this.rounds.shift()!.motor, verdict]);
    if (this.running) this.show();
    else this.end();
  }

  private end(): void {
    this.rounds = [];
    this.leave();
    this.show();
  }

  private show(): void {
    const { running, verdicts } = this, done = !running && verdicts.length > 0;
    el('round').hidden = !running;
    el('verdicts').hidden = el('blind-copy').hidden = !done;
    el('blind-start').textContent = running ? 'Abandonner' : done ? 'Recommencer' : 'Commencer';
    if (done) {
      el('total').textContent = this.total;
      el<HTMLTableElement>('verdicts').tBodies[0].replaceChildren(...verdicts.map(([motor, verdict]) => {
        const row = document.createElement('tr');
        row.append(...[NAMES[motor].full, verdict].map((text) => Object.assign(document.createElement('td'), { textContent: text })));
        return row;
      }));
    }
    if (!running) return;
    const [{ motor, sides }] = this.rounds;
    el('round-name').textContent = NAMES[motor].full;
    el('round-count').textContent = `${verdicts.length + 1} / ${verdicts.length + this.rounds.length}`;
    document.querySelector<HTMLInputElement>('input[name="side"][value="0"]')!.checked = true;
    this.listen(motor, sides[0]);
  }
}
