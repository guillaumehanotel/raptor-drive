/** What the gun is doing. It says nothing of the legs: they walk, run or jump on their own. */
export type WeaponState = 'holstered' | 'drawing' | 'ready' | 'firing' | 'fanning' | 'reloading' | 'holstering';

/** How the gun goes back to the hip. */
export type Flourish = 'quick' | 'classic' | 'double' | 'clumsy' | 'blow' | 'admire';

/** The rhythm of the gun, in seconds of the game. */
export const GUN = {
  rounds: 6,
  first: 0.13, // from the holster to the first shot
  grab: 0.05, // of which the hand takes this long to reach the grip
  again: 0.085, // to the first shot when the gun is still in the hand
  settled: 0.24, // and the pose stands still
  interval: 0.165, // between two shots of a burst
  lead: 0.055, // the left hand leaves for the hammer this long before the shot, and nothing stops it any more
  click: 0.19, // pressed for longer than this, it is held
  chain: 0.55, // after this long, the next shot starts a new burst: right hand alone
  empty: 0.24, // from the last shot to the reload
  reload: 1.25,
  tidy: 0.95, // fills up a half empty cylinder before the holster
  memory: 0.3, // a press waits this long for its turn
  late: 0.5, // the same, at the end of a reload
  rest: 3, // without a shot, then he puts it away
  leave: 0.12, // the hand stays on the grip this long once the gun is home
} as const;

const FLOURISH: Record<Flourish, number> = { quick: 0.42, classic: 0.95, double: 1.35, clumsy: 1.75, blow: 1.8, admire: 1.7 };

/** One shot, told once: the hand on the hammer, the round, the flash, the noise, the kick and the hit all come from it. */
export interface Shot {
  /** 1..6 in this cylinder. */
  number: number;
  /** The left hand did it. */
  fanned: boolean;
  /** Nothing left after it. */
  last: boolean;
  /** s since it was due, less than a step. */
  late: number;
}

/** What the step knows of the rest of the game. */
export interface Trigger {
  held: boolean;
  /** Pressed since the last step, even if already released. */
  tapped: boolean;
  /** The gun points where the shot must go. */
  aligned: boolean;
  /** He is running: no time for manners. */
  hurried: boolean;
}

/**
 * The rules of the gun: one button, six rounds, and a rhythm. It runs in the steps of the physics, so that a slow screen
 * changes neither the number of shots nor when they leave. The next shot is known before it happens: the left hand can
 * be drawn on its way to the hammer, and touch it when it goes off.
 */
export class Revolver {
  state: WeaponState = 'holstered';
  /** s in this state, and how long it lasts when that is known. */
  age = 0;
  length = 0;
  rounds: number = GUN.rounds;
  /** s since the last shot. */
  since = 99;
  /** s before the next one, once it is certain. */
  next = Infinity;
  /** The last shot, or the one to come, belongs to a burst. */
  fanned = false;
  /** Shots since he drew. */
  burst = 0;
  /** The gun was still in his hand when he drew. */
  warm = false;
  flourish: Flourish = 'classic';
  /** Only filling up: the gun could still fire. */
  tidy = false;
  /** Six rounds, six of them: the reload shows it. */
  proud = false;
  /** Chosen by the game when he puts it away: what he deserves. */
  choose: (hurried: boolean) => Flourish = (hurried) => (hurried ? 'quick' : 'classic');
  onState: (state: WeaponState, before: WeaponState) => void = () => {};

  private wish = 0;
  private pressed = 0;
  /** The button was already down when he took the gun over: it must come up first. */
  private stale = true;

  /** In his hand, not at his hip. */
  get inHand(): boolean {
    switch (this.state) {
      case 'holstered': return false;
      case 'drawing': return this.warm || this.age >= GUN.grab;
      case 'holstering': return this.age < this.length - GUN.leave;
      default: return true;
    }
  }
  get out(): boolean { return this.state !== 'holstered'; }
  /** A shot is on its way. */
  get engaged(): boolean { return this.next < Infinity; }
  /** Share of the reload done, 0 when there is none. */
  get loading(): number { return this.state === 'reloading' ? Math.min(1, this.age / this.length) : 0; }

  step(dt: number, { held, tapped, aligned, hurried }: Trigger): Shot | null {
    if (this.stale) {
      if (held) held = tapped = false;
      else this.stale = false;
    }
    this.age += dt;
    this.since += dt;
    this.pressed = held ? this.pressed + dt : 0;
    if (tapped) this.wish = GUN.memory;
    else if (this.state !== 'drawing') this.wish = Math.max(0, this.wish - dt);
    const asked = this.wish > 0 || (held && this.pressed > GUN.click);

    switch (this.state) {
      case 'holstered':
        if (asked || held) this.draw(false);
        return null;
      case 'holstering':
        if (asked || held) this.draw(this.inHand);
        else if (this.age >= this.length) this.go('holstered');
        return null;
      case 'drawing':
        this.next -= dt;
        if (this.next > 0) return null;
        if (!this.rounds) {
          this.next = Infinity;
          this.load(false);
          return null;
        }
        return this.fire(aligned);
      case 'reloading':
        if (this.tidy && asked) { // the rounds he has will do
          this.go('ready');
          this.engage(GUN.lead);
          return null;
        }
        if (!this.tidy && tapped) this.wish = this.length - this.age < GUN.late ? GUN.late + dt : 0;
        if (this.age < this.length) return null;
        this.rounds = GUN.rounds;
        if (asked) {
          this.go('ready');
          this.engage(0.02);
        } else if (this.tidy) this.stow(hurried);
        else this.go('ready');
        return null;
      default: return this.aim(dt, asked, aligned, hurried);
    }
  }

  /** Gun in hand, rounds in the cylinder. */
  private aim(dt: number, asked: boolean, aligned: boolean, hurried: boolean): Shot | null {
    if (this.engaged) {
      this.next -= dt;
      return this.next > 0 ? null : this.fire(aligned);
    }
    if (!this.rounds) {
      if (this.since >= GUN.empty) this.load(false);
      return null;
    }
    if (asked) {
      if (this.since > GUN.chain) { // out of the blue: the thumb is quicker
        this.fanned = false;
        this.engage(0);
        return this.fire(aligned);
      }
      const wait = GUN.interval - this.since;
      if (wait <= GUN.lead) {
        this.fanned = true;
        this.engage(Math.max(wait, GUN.lead * 0.7));
      }
      return null;
    }
    if (this.state !== 'ready' && this.since > GUN.interval * 1.6) this.go('ready');
    if (this.state === 'ready' && this.since > GUN.rest && this.age > GUN.rest * 0.5) {
      if (this.rounds < GUN.rounds) this.load(true);
      else this.stow(hurried);
    }
    return null;
  }

  private engage(after: number): void {
    this.next = after;
    this.wish = 0;
  }

  private fire(aligned: boolean): Shot | null {
    if (!aligned) { // he is still turning: it leaves as soon as the gun is there
      this.next = 0;
      return null;
    }
    const late = Math.max(0, Math.min(-this.next, 1 / 30));
    this.next = Infinity;
    this.wish = 0;
    this.since = late;
    this.rounds--;
    this.burst++;
    this.go(this.fanned ? 'fanning' : 'firing');
    return { number: GUN.rounds - this.rounds, fanned: this.fanned, last: !this.rounds, late };
  }

  private draw(warm: boolean): void {
    this.warm = warm;
    this.fanned = false;
    this.burst = 0;
    this.go('drawing');
    this.length = GUN.settled;
    this.engage(warm ? GUN.again : GUN.first);
    this.wish = 0;
  }

  private load(tidy: boolean): void {
    this.tidy = tidy;
    this.go('reloading');
    this.length = tidy ? GUN.tidy : GUN.reload;
  }

  private stow(hurried: boolean): void {
    this.flourish = this.choose(hurried);
    this.go('holstering');
    this.length = FLOURISH[this.flourish];
  }

  private go(state: WeaponState): void {
    const before = this.state;
    this.state = state;
    this.age = 0;
    this.length = 0;
    if (state !== before || state === 'firing' || state === 'fanning') this.onState(state, before);
  }

  /** Nothing asked any more: a menu, a map. The rounds stay. A button still down must be let go first. */
  hush(): void {
    this.wish = 0;
    this.stale = true;
    if (this.state === 'drawing') {
      this.go('ready');
      this.since = Math.min(this.since, GUN.chain);
    }
    this.next = Infinity;
  }

  /** Thrown off balance: the shot on its way is lost, not the wish. Held all along, the button works again after it. */
  hold(): void {
    if (this.state === 'drawing') { this.go('ready'); this.since = Math.min(this.since, GUN.chain); }
    this.next = Infinity;
  }

  /** What took the gun from him was not his choice: a button still down counts again. */
  resume(): void { this.stale = false; }

  /** At his hip, at once: he needs his hands for something else. An unfinished reload is lost, not the rounds. */
  drop(): void {
    this.hush();
    this.since = 99;
    if (this.state !== 'holstered') this.go('holstered');
  }

  /** Another desert, another vehicle: a full cylinder. */
  reset(): void {
    this.drop();
    this.rounds = GUN.rounds;
    this.burst = 0;
  }
}
