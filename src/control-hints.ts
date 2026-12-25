import { type Action, type ActionId, actionOf, type Cap } from './help-actions';
import type { Device } from './input';
import type { PlayerState } from './player/states';

/** `context`: discreet after a while; `always`: never; `minimal`: only what cannot wait, beside Pete or his vehicle. */
export type HintMode = 'context' | 'always' | 'minimal';
const MODES: readonly HintMode[] = ['context', 'always', 'minimal'];
const STORAGE_KEY = 'raptor-drive:hints';

/** What the game knows, written over at each image. The rules below ask for nothing else. */
export interface Facts {
  /** The keys drive or move Pete: neither menu, nor radio, nor storm between two deserts. */
  active: boolean;
  /** The first lessons are on the screen: one thing at a time. */
  teaching: boolean;
  state: PlayerState;
  /** Pete can leave his vehicle. */
  doors: boolean;

  // At the wheel.
  pace: number; // m/s
  standing: boolean; // slow enough to step out
  stopped: number; // s
  helpless: boolean; // on its roof, or stuck
  upright: boolean;
  banner: boolean; // the big line that says so is on the screen
  rushing: boolean; // under an arch, neither brake nor boost answers
  radio: boolean; // there are stations
  /** 0..1, how far the button has been held: to jump out, to step out, to choose a station. */
  ejecting: number;
  leaving: number;
  tuning: number;

  // On foot.
  near: boolean;
  fallen: boolean; // the vehicle beside him lies on its side
  enter: string; // « Monter dans le Raptor »
  apart: boolean; // whistling would bring the vehicle back
  away: number; // m to it
  armed: boolean;
  soil: boolean; // still, on ground where he can take root
  menaced: boolean;
  falling: boolean;
  glide: boolean; // the poncho would open
  impact: number; // s before the ground
  bounce: boolean; // fast enough to bounce on it
  window: number; // s before the ground when the ball has to be ready
}
export const newFacts = (): Facts => ({
  active: false, teaching: false, state: 'driving', doors: false, pace: 0, standing: true, stopped: 0, helpless: false, upright: true, banner: false, rushing: false, radio: false, ejecting: 0, leaving: 0, tuning: 0,
  near: false, fallen: false, enter: '', apart: false, away: 0, armed: false, soil: false, menaced: false, falling: false, glide: false, impact: Infinity, bounce: false, window: 0,
});

type Situation = 'none' | 'parked' | 'driving' | 'helpless' | 'walking' | 'falling' | 'gliding' | 'ball' | 'rooted';
export type HintId = 'exit' | 'eject' | 'station' | 'pick' | 'view' | 'map' | 'boost' | 'handbrake' | 'reset' | 'enter' | 'right' | 'whistle' | 'fire' | 'volley' | 'root' | 'ball' | 'jump' | 'glide' | 'fold' | 'bounce' | 'stand' | 'uproot';

/**
 * How the key answers: `press` at once; `charge` only once it has been held long enough, and it fills up meanwhile;
 * `hold` for as long as it is down; `repeat` again and again while it is.
 */
export type Gesture = 'press' | 'charge' | 'hold' | 'repeat';

interface Hint {
  action: ActionId;
  gesture: Gesture;
  /** On a gamepad, when it is not the same. */
  padGesture?: Gesture;
  /** Otherwise that of the action. */
  label?: string | ((facts: Facts) => string);
  when: (facts: Facts, held: Held) => boolean;
  /** 0..1, of a `charge`. */
  progress?: (facts: Facts) => number;
  /** Cannot wait: it stands out, and never fades. */
  urgent?: boolean;
  /** Right now, not before. */
  now?: (facts: Facts) => boolean;
}

/** Facts that come and go, once they have settled. */
interface Held { soil: boolean; apart: boolean; menaced: boolean; bounce: boolean }

const HINTS: Record<HintId, Hint> = {
  exit: { action: 'exit', gesture: 'press', padGesture: 'charge', progress: (f) => f.leaving, when: (f) => f.doors && (!f.helpless || f.standing) },
  eject: { action: 'eject', gesture: 'charge', progress: (f) => f.ejecting, when: (f) => f.doors && (!f.helpless || !f.standing) },
  station: { action: 'station', gesture: 'press', when: (f) => f.radio },
  pick: { action: 'pick', gesture: 'charge', progress: (f) => f.tuning, when: (f) => f.radio },
  view: { action: 'view', gesture: 'press', when: () => true },
  map: { action: 'map', gesture: 'press', when: () => true },
  boost: { action: 'boost', gesture: 'hold', when: (f) => !f.rushing },
  handbrake: { action: 'handbrake', gesture: 'hold', when: (f) => !f.rushing },
  reset: { action: 'reset', gesture: 'press', label: (f) => (f.upright ? 'Replacer le véhicule' : 'Redresser'), urgent: true, when: (f) => !f.banner },
  enter: { action: 'enter', gesture: 'press', label: (f) => f.enter, when: (f) => f.near && !f.fallen },
  right: { action: 'enter', gesture: 'press', label: 'Redresser le véhicule', when: (f) => f.near && f.fallen },
  whistle: { action: 'whistle', gesture: 'press', when: (f, h) => h.apart && !f.near },
  fire: { action: 'fire', gesture: 'press', when: (f, h) => f.armed && !h.menaced },
  volley: { action: 'fire', gesture: 'repeat', label: 'Tir rapide', urgent: true, when: (f, h) => f.armed && h.menaced },
  root: { action: 'root', gesture: 'press', when: (_, h) => h.soil },
  ball: { action: 'ball', gesture: 'press', when: (_, h) => !h.soil && !h.bounce },
  jump: { action: 'jump', gesture: 'press', when: () => true },
  glide: { action: 'glide', gesture: 'press', urgent: true, when: (f) => f.glide },
  fold: { action: 'glide', gesture: 'press', label: 'Replier le poncho', when: () => true },
  bounce: { action: 'bounce', gesture: 'press', urgent: true, when: (_, h) => h.bounce, now: (f) => f.impact < f.window },
  stand: { action: 'ball', gesture: 'press', label: 'Se relever', when: () => true },
  uproot: { action: 'root', gesture: 'press', label: 'Se déraciner', when: () => true },
};

/** From top to bottom. What comes and goes is on top: the rest does not move. Never more than `MOST` at once. */
const LISTS: Record<Situation, HintId[]> = {
  none: [],
  parked: ['exit', 'station', 'view', 'map'],
  driving: ['eject', 'boost', 'handbrake', 'pick'],
  helpless: ['reset', 'exit', 'eject'],
  walking: ['enter', 'right', 'whistle', 'fire', 'volley', 'root', 'ball', 'jump'],
  falling: ['glide', 'bounce', 'ball'],
  gliding: ['fold', 'bounce', 'ball'],
  ball: ['enter', 'right', 'whistle', 'stand'],
  rooted: ['enter', 'right', 'whistle', 'uproot'],
};
export const MOST = 4;

const MOVING = { from: 6, until: 3 }; // m/s: between the two, stepping out and jumping out both answer
const SETTLE = { soil: [0.2, 0], apart: [0.6, 0.8], menaced: [0.15, 2.5] } as const; // s before it is believed, and before it is forgotten
const BOUNCE = { from: 1.1, until: 1.8 }; // s before the ground
const CALM = 5; // s without news, then the list draws back
const FORGET = 30; // s a line has to be away to be news again
const BESIDE = 4; // s « Monter » is written under Pete, then the list has it
const OFFER = { after: 1.2, until: 6 }; // s stopped, when the door is offered without the list
const CALL = { away: 60, time: 5 }; // m, s: the whistle, when the vehicle was left behind
const KNOWN = { glide: 2, bounce: 1, whistle: 2 }; // times done, after which it is no longer written beside Pete
const LEARNT = 3; // times, beyond which nobody counts
const GLOW = 0.14; // s a key stays lit, however short the press
const LONG = 0.4; // s of a hold that counts as done

/** A line of the list. */
export interface Row {
  id: HintId;
  label: string;
  cap: Cap;
  gesture: Gesture;
  /** The key is down, or was a moment ago. */
  lit: boolean;
  /** 0..1, how much of the key is filled. */
  fill: number;
  urgent: boolean;
  /** Never done. */
  novel: boolean;
  /** Nothing new for a while. */
  calm: boolean;
}
interface Past { came: number; seen: number; glow: number; down: number; fill: number; served: boolean }
/** Written beside Pete, for a moment. */
export interface Invitation { id: HintId; action: Action; label: string; cap: Cap }

/** The keys, whoever reads them. */
export interface Keys {
  readonly device: Device;
  /** Ctrl may be used: not on a QWERTY keyboard, where it closes the tab with the key that walks. */
  readonly ctrlSafe: boolean;
  isDown(codes: readonly string[]): boolean;
  /** Pressed since the last image, even if it is already up. */
  wasStruck(codes: readonly string[]): boolean;
}

const QWERTY_ABILITY: Cap = { text: 'Q', codes: ['KeyQ'] };
/** The one key written for an action. The help has the others. */
export function capOf(action: Action, keys: Keys): Cap {
  if (keys.device === 'pad' && action.pad) return action.pad[0];
  if (keys.device === 'touch' && action.touch) return action.touch[0];
  return !keys.ctrlSafe && action.keys[0].codes[0] === 'ControlLeft' ? QWERTY_ABILITY : action.keys[0];
}
const some = (caps: readonly Cap[] | undefined, test: (codes: readonly string[]) => boolean): boolean => {
  if (caps) for (const cap of caps) if (test(cap.codes)) return true;
  return false;
};

/**
 * What the player can do here, in a few lines. It only reads `Facts` and the keys; `HintList` draws the rows, and Pete's
 * prompt the invitation. An action is written in one place at a time.
 */
export class ControlHints {
  /** To draw, from top to bottom: the first `count` ones. */
  readonly rows: Row[] = Array.from({ length: MOST }, () => ({ id: 'jump', label: '', cap: QWERTY_ABILITY, gesture: 'press', lit: false, fill: 0, urgent: false, novel: false, calm: false }));
  count = 0;
  /** « Toutes les commandes » draws back with the rest. */
  calm = false;
  invitation: Invitation | null = null;
  mode: HintMode;

  private situation: Situation = 'none';
  private readonly held: Held = { soil: false, apart: false, menaced: false, bounce: false };
  private readonly settling = { soil: 0, apart: 0, menaced: 0 };
  private clock = 0;
  private news = 0; // s, on the clock: when the situation last changed
  private nearFor = 0;
  private called = 0; // s the whistle has been offered, since he left his vehicle
  private readonly offered: Invitation = { id: 'enter', action: actionOf('enter'), label: '', cap: QWERTY_ABILITY };
  /** By line: when it came, when it was last on the screen, until when its key stays lit, and for how long it has been held. */
  private readonly past = Object.fromEntries((Object.keys(HINTS) as HintId[]).map((id) => [id, { came: -FORGET, seen: -FORGET, glow: 0, down: 0, fill: 0, served: false }])) as Record<HintId, Past>;
  /** Times each was done, up to `LEARNT`. */
  private readonly done: Partial<Record<HintId, number>> = {};
  private readonly keysDown: (codes: readonly string[]) => boolean;
  private readonly keysStruck: (codes: readonly string[]) => boolean;

  constructor(private readonly keys: Keys) {
    let stored: { mode?: unknown; done?: unknown } = {};
    try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') ?? {}; } catch { /* the usual one */ }
    this.mode = MODES.includes(stored.mode as HintMode) ? stored.mode as HintMode : 'context';
    if (stored.done && typeof stored.done === 'object') for (const [id, times] of Object.entries(stored.done)) if (id in HINTS && Number.isFinite(times)) this.done[id as HintId] = times as number;
    this.keysDown = (codes) => keys.isDown(codes);
    this.keysStruck = (codes) => keys.wasStruck(codes);
  }

  set(mode: HintMode): void {
    this.mode = mode;
    this.wake();
    this.save();
  }

  /** Back at full strength: the player comes back to the road. */
  wake(): void { this.news = this.clock; }

  /** The list is on the screen: on a touch one, the buttons say it all. */
  get listed(): boolean { return this.mode !== 'minimal' && this.keys.device !== 'touch'; }

  /** Once per image, after the game has moved. */
  update(facts: Facts, dt: number): void {
    this.clock += dt;
    this.answer(facts, dt); // first: a press may already have changed everything
    this.settle(facts, dt);
    const situation = this.read(facts);
    if (situation !== this.situation) {
      this.situation = situation;
      if (situation !== 'none') this.wake();
    }
    this.invite(facts, dt);
    this.fill(facts);
  }

  // --- What the player does ---------------------------------------------------------------------------------------

  /** The keys of what was on the screen when he pressed them. */
  private answer(facts: Facts, dt: number): void {
    for (let i = 0; i < this.count; i++) this.touch(this.rows[i].id, facts, dt);
    if (this.invitation) this.touch(this.invitation.id, facts, dt);
  }

  private touch(id: HintId, facts: Facts, dt: number): void {
    const past = this.past[id], hint = HINTS[id], { keys, pad } = actionOf(hint.action), gesture = this.gestureOf(hint), before = past.fill;
    past.fill = hint.progress?.(facts) ?? 0;
    const struck = some(keys, this.keysStruck) || some(pad, this.keysStruck), down = some(keys, this.keysDown) || some(pad, this.keysDown);
    if (!down && !struck) { past.down = 0; past.served = false; return; }
    if (struck) past.served = false;
    past.down += dt;
    // Full, it is done: Pete is already out when this is read, and nothing fills any more.
    const reached = gesture === 'press' ? struck : gesture === 'charge' ? past.fill >= 1 || (down && past.fill < before && before > 0.6) : past.down > LONG;
    if (gesture !== 'charge' || reached) past.glow = this.clock + GLOW;
    if (reached) this.learn(id);
  }

  private learn(id: HintId): void {
    const past = this.past[id], times = this.done[id] ?? 0;
    if (past.served) return;
    past.served = true;
    if (times >= LEARNT) return;
    this.done[id] = times + 1;
    this.save();
  }

  private gestureOf(hint: Hint): Gesture { return this.keys.device === 'pad' ? hint.padGesture ?? hint.gesture : hint.gesture; }

  /** Its key was pressed a moment ago, even if the line is gone since. */
  glows(id: HintId): boolean { return this.clock < this.past[id].glow; }

  private times(id: HintId): number { return this.done[id] ?? 0; }

  private save(): void {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: this.mode, done: this.done })); } catch { /* private window: until the page is closed */ }
  }

  // --- Where he is ------------------------------------------------------------------------------------------------

  private settle(facts: Facts, dt: number): void {
    const { held, settling } = this;
    for (const name of SETTLING) {
      if (facts[name] === held[name]) settling[name] = 0;
      else if ((settling[name] += dt) >= SETTLE[name][facts[name] ? 0 : 1]) { held[name] = facts[name]; settling[name] = 0; }
    }
    const flying = facts.falling || facts.state === 'gliding';
    held.bounce = flying && facts.bounce && facts.impact < (held.bounce ? BOUNCE.until : BOUNCE.from);
    this.nearFor = facts.near ? this.nearFor + dt : 0;
    if (facts.state === 'driving') this.called = 0;
  }

  private read(facts: Facts): Situation {
    const { state } = facts;
    if (!facts.active || facts.teaching) return 'none';
    if (state === 'driving') {
      if (facts.helpless) return 'helpless';
      return facts.pace > (this.situation === 'driving' ? MOVING.until : MOVING.from) ? 'driving' : 'parked';
    }
    if (state === 'gliding' || state === 'ball' || state === 'rooted') return state;
    if (state === 'thrown' || state === 'walking') return facts.falling ? 'falling' : 'walking';
    return 'none'; // on his way through the door
  }

  // --- Beside Pete ------------------------------------------------------------------------------------------------

  /** One thing, for a moment, when it cannot wait for him to look at the corner of the screen. */
  private invite(facts: Facts, dt: number): void {
    const id = facts.active ? this.pickInvitation(facts, dt) : null;
    if (!id) { this.invitation = null; return; }
    const { offered } = this;
    offered.id = id;
    offered.action = actionOf(HINTS[id].action);
    offered.label = labelOf(id, facts);
    offered.cap = capOf(offered.action, this.keys);
    this.invitation = offered;
  }

  private pickInvitation(facts: Facts, dt: number): HintId | null {
    const { situation, held, listed } = this;
    if (facts.state === 'driving') return !listed && facts.doors && !facts.helpless && facts.stopped > OFFER.after && facts.stopped < OFFER.until ? 'exit' : null;
    if (situation === 'falling' && facts.glide && !held.bounce && this.times('glide') < KNOWN.glide) return 'glide';
    if (held.bounce && this.times('bounce') < KNOWN.bounce) return 'bounce';
    if (situation !== 'walking' && situation !== 'ball' && situation !== 'rooted') return null;
    if (facts.near) return !listed || this.nearFor < BESIDE ? (facts.fallen ? 'right' : 'enter') : null;
    if (situation === 'walking' && held.apart && facts.away > CALL.away && !held.menaced && this.called < CALL.time && this.times('whistle') < KNOWN.whistle) { this.called += dt; return 'whistle'; }
    return null;
  }

  // --- The list ---------------------------------------------------------------------------------------------------

  private fill(facts: Facts): void {
    const { clock, keys, held, mode } = this, always = mode === 'always';
    this.calm = !always && clock - this.news > CALM;
    this.count = 0;
    if (!this.listed) return;
    for (const id of LISTS[this.situation]) {
      const hint = HINTS[id];
      if (this.count === MOST) break;
      if (id === this.invitation?.id || !hint.when(facts, held)) continue;
      const past = this.past[id], row = this.rows[this.count++];
      if (clock - past.seen > FORGET) past.came = clock;
      past.seen = clock;
      const now = hint.now?.(facts) ?? false;
      row.id = id;
      row.label = labelOf(id, facts);
      row.cap = capOf(actionOf(hint.action), keys);
      row.gesture = this.gestureOf(hint);
      row.fill = row.gesture === 'charge' ? hint.progress?.(facts) ?? 0 : 0;
      row.lit = now || clock < past.glow;
      row.urgent = hint.urgent ?? false;
      row.novel = !this.times(id);
      row.calm = this.calm && !row.urgent && clock - past.came > CALM;
    }
  }
}

const SETTLING = ['soil', 'apart', 'menaced'] as const;
function labelOf(id: HintId, facts: Facts): string {
  const { label, action } = HINTS[id];
  if (typeof label === 'function') return label(facts);
  if (label) return label;
  const { short, label: whole } = actionOf(action);
  return short ?? whole;
}
