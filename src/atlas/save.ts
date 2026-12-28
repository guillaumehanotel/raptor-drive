/**
 * What the player has done, in one save. No drawing and no page here: it runs in Node (tools/check-atlas.mjs).
 *
 *   import { save } from './atlas/save';
 *   save.discover('barrage'); save.explore('barrage'); save.accomplish('barrage'); save.restore('barrage');
 *   save.record('saut-du-gue', 41.5); save.collect('postcards', 'pont'); save.follow('barrage');
 *   const off = save.on((what) => { if (what.kind === 'stage') … });
 *
 * Kept by itself, a moment after each change and when the page goes away. An older save, a damaged field or one of a newer
 * version never stop the game: what is understood is taken, the rest is left as it was.
 */
export const VERSION = 2;
const KEY = 'jpl-save', SPARE = 'jpl-save-before', LATE = 400; // ms
/** What other modules still keep apart: it travels with the exported text, so that one text is the whole game. */
export const NEIGHBOURS = ['jpl-canton', 'jpl-canton-relay', 'jpl-heard', 'jpl-relay', 'jpl-garage', 'jpl-home-truck-v1', 'jpl-tools'] as const;

/** Never goes back: a place that was restored is also accomplished, explored and discovered. */
export const STAGES = ['unknown', 'seen', 'found', 'explored', 'done', 'restored'] as const;
export type Stage = (typeof STAGES)[number];
export type JobState = 'offered' | 'taken' | 'done';
const JOBS: readonly JobState[] = ['offered', 'taken', 'done'];
export const SIGNS = ['cross', 'drop', 'star', 'skull'] as const;
export type Sign = (typeof SIGNS)[number];
export interface Mark { id: string; x: number; z: number; sign: Sign }
export const MAX_MARKS = 12;

export interface Data {
  version: number;
  /** ms since 1970, of the last change. */
  at: number;
  /** s spent playing. */
  played: number;
  /** Per place: how far, and when it got there (ms since 1970). */
  places: Record<string, { stage: number; at: number }>;
  jobs: Record<string, JobState>;
  records: Record<string, { value: number; at: number }>;
  collections: Record<string, string[]>;
  /** Part of a track that was driven, 0..1 along it. */
  trails: Record<string, [from: number, to: number]>;
  /** What is unfolded of a sheet: so many columns from the east, so many rows from the north. */
  sheets: Record<string, { west: number; south: number }>;
  marks: Mark[];
  followed: string | null;
  pose: { x: number; z: number; heading: number } | null;
}
export type Change =
  | { kind: 'stage'; id: string; stage: Stage; before: Stage }
  | { kind: 'job'; id: string; state: JobState }
  | { kind: 'record'; name: string; value: number; before: number | null }
  | { kind: 'collect'; what: string; id: string; count: number }
  | { kind: 'follow'; id: string | null }
  | { kind: 'marks' } | { kind: 'trail'; id: string } | { kind: 'sheet'; id: string }
  /** Everything at once: imported, forgotten, or changed by another tab. */
  | { kind: 'all' };
/** What a store must do: localStorage, or a Map in the checks. */
export interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }

const blank = (): Data => ({ version: VERSION, at: 0, played: 0, places: {}, jobs: {}, records: {}, collections: {}, trails: {}, sheets: {}, marks: [], followed: null, pose: null });
type Loose = Record<string, unknown>;
const object = (v: unknown): Loose => (v && typeof v === 'object' && !Array.isArray(v) ? v as Loose : {});
const finite = (v: unknown, missing: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : missing);
const part = (v: unknown): number => Math.min(1, Math.max(0, finite(v, 0)));
/** `__proto__` as a name would not be kept as one. */
const named = (v: Loose): [string, unknown][] => Object.entries(v).filter(([name]) => name && name.length < 80 && name !== '__proto__');

/** Any object to a save that can be used. What it does not know stays in it. */
export function mend(raw: unknown): Data {
  const from = object(raw), data = { ...from, ...blank() } as Data & Loose, version = finite(from.version, 1);
  // A save of a newer game keeps its number: its own fields are still in there.
  data.version = Math.max(VERSION, version);
  data.at = finite(from.at, 0);
  data.played = Math.max(0, finite(from.played, 0));
  // Version 1 (V16, the atlas of the finite world): { discovered: [], explored: [], accomplished: [] }.
  for (const [list, stage] of [['discovered', 2], ['explored', 3], ['accomplished', 4]] as const) if (Array.isArray(from[list])) for (const id of from[list] as unknown[]) if (typeof id === 'string') data.places[id] = { stage, at: 0 };
  for (const [id, v] of named(object(from.places))) {
    const told = typeof v === 'object' ? object(v).stage : v, stage = typeof told === 'string' ? STAGES.indexOf(told as Stage) : Math.round(finite(told, 0));
    if (stage > 0) data.places[id] = { stage: Math.min(STAGES.length - 1, stage), at: finite(object(v).at, 0) };
  }
  for (const [id, v] of named(object(from.jobs))) if (JOBS.includes(v as JobState)) data.jobs[id] = v as JobState;
  for (const [id, v] of named(object(from.records))) { const value = finite(typeof v === 'number' ? v : object(v).value, NaN); if (!Number.isNaN(value)) data.records[id] = { value, at: finite(object(v).at, 0) }; }
  for (const [what, v] of named(object(from.collections))) if (Array.isArray(v)) data.collections[what] = [...new Set(v.filter((id): id is string => typeof id === 'string'))];
  for (const [id, v] of named(object(from.trails))) if (Array.isArray(v) && v.length === 2) { const a = part(v[0]), b = part(v[1]); if (b !== a) data.trails[id] = [Math.min(a, b), Math.max(a, b)]; }
  for (const [id, v] of named(object(from.sheets))) data.sheets[id] = { west: Math.max(0, Math.round(finite(object(v).west, 0))), south: Math.max(0, Math.round(finite(object(v).south, 0))) };
  if (Array.isArray(from.marks)) for (const [n, v] of from.marks.map(object).entries()) if (Number.isFinite(v.x) && Number.isFinite(v.z) && data.marks.length < MAX_MARKS) data.marks.push({ id: typeof v.id === 'string' ? v.id : `mark-${n}`, x: v.x as number, z: v.z as number, sign: SIGNS.includes(v.sign as Sign) ? v.sign as Sign : 'cross' });
  data.followed = typeof from.followed === 'string' ? from.followed : null;
  const pose = object(from.pose);
  data.pose = Number.isFinite(pose.x) && Number.isFinite(pose.z) ? { x: pose.x as number, z: pose.z as number, heading: finite(pose.heading, 0) } : null;
  return data;
}

// ---- As text: « JPL2.<sum>.<base64url of the JSON> »

const sum = (text: string): string => { let h = 0x811c9dc5; for (let k = 0; k < text.length; k++) h = Math.imul(h ^ text.charCodeAt(k), 0x01000193); return (h >>> 0).toString(36); };
const pack = (text: string): string => { const bytes = new TextEncoder().encode(text); let raw = ''; for (const byte of bytes) raw += String.fromCharCode(byte); return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unpack = (text: string): string => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
export type Imported = { ok: true } | { ok: false; why: 'empty' | 'cut' | 'unreadable' };

export class Save {
  private data: Data;
  private readonly heard = new Set<(change: Change) => void>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private dirty = false;

  constructor(private readonly store: Store | null, private readonly now: () => number = Date.now) { this.data = this.read(); }

  private read(): Data {
    for (const key of [KEY, SPARE]) {
      try { const text = this.store?.getItem(key); if (text) return mend(JSON.parse(text)); } catch { /* damaged: the one before */ }
    }
    return blank();
  }
  private touch(change: Change): void {
    this.data.at = this.now();
    this.dirty = true;
    this.timer ??= setTimeout(() => this.flush(), LATE);
    (this.timer as { unref?(): void }).unref?.();
    this.tell(change);
  }
  private tell(change: Change): void { for (const run of [...this.heard]) { try { run(change); } catch (error) { console.error(error); } } }
  /** Writes now. Nothing to call: it is done by itself. */
  flush(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.dirty) return;
    this.dirty = false;
    try {
      const before = this.store?.getItem(KEY);
      this.store?.setItem(KEY, JSON.stringify(this.data));
      // Only one that can be read again replaces the spare one.
      if (before) { JSON.parse(before); this.store?.setItem(SPARE, before); }
    } catch { /* full or closed store: the game goes on, in memory */ }
  }

  // ---- The places
  stage(id: string): Stage { return STAGES[this.data.places[id]?.stage ?? 0]; }
  /** As a number, to compare: 0 unknown … 5 restored. */
  level(id: string): number { return this.data.places[id]?.stage ?? 0; }
  since(id: string): number { return this.data.places[id]?.at ?? 0; }
  /** True if that is news. */
  private raise(id: string, level: number): boolean {
    const before = this.level(id);
    if (!id || level <= before) return false;
    this.data.places[id] = { stage: level, at: this.now() };
    this.touch({ kind: 'stage', id, stage: STAGES[level], before: STAGES[before] });
    return true;
  }
  /** Seen from afar. */
  spot(id: string): boolean { return this.raise(id, 1); }
  discover(id: string): boolean { return this.raise(id, 2); }
  explore(id: string): boolean { return this.raise(id, 3); }
  accomplish(id: string): boolean { return this.raise(id, 4); }
  restore(id: string): boolean { return this.raise(id, 5); }

  // ---- Missions and what is done besides
  job(id: string): JobState | null { return this.data.jobs[id] ?? null; }
  setJob(id: string, state: JobState): boolean {
    const before = this.data.jobs[id];
    // Done stays done: a round is run again without going back on the list.
    if (before && JOBS.indexOf(state) <= JOBS.indexOf(before)) return false;
    this.data.jobs[id] = state;
    this.touch({ kind: 'job', id, state });
    return true;
  }

  // ---- Records and collections
  best(name: string): number | null { return this.data.records[name]?.value ?? null; }
  get records(): readonly string[] { return Object.keys(this.data.records); }
  /** Keeps the best. `low`: the smallest is the best, a time for instance. True if it is a record. */
  record(name: string, value: number, low = false): boolean {
    const before = this.best(name);
    if (!Number.isFinite(value) || (before !== null && (low ? value >= before : value <= before))) return false;
    this.data.records[name] = { value, at: this.now() };
    this.touch({ kind: 'record', name, value, before });
    return true;
  }
  collected(kind: string): readonly string[] { return this.data.collections[kind] ?? []; }
  collect(kind: string, id: string): boolean {
    const list = this.data.collections[kind] ??= [];
    if (list.includes(id)) return false;
    list.push(id);
    this.touch({ kind: 'collect', what: kind, id, count: list.length });
    return true;
  }

  // ---- The map itself
  trail(id: string): readonly [number, number] | null { return this.data.trails[id] ?? null; }
  /** A track was driven around `t`, 0..1 along it. Nothing is written for less than half a percent. */
  tread(id: string, t: number): void {
    const own = this.data.trails[id];
    if (!own) { this.data.trails[id] = [Math.max(0, t - 0.003), Math.min(1, t + 0.003)]; this.touch({ kind: 'trail', id }); return; }
    if (t > own[0] - 0.005 && t < own[1] + 0.005) return;
    own[0] = Math.min(own[0], t); own[1] = Math.max(own[1], t);
    this.touch({ kind: 'trail', id });
  }
  sheet(id: string): Readonly<{ west: number; south: number }> { return this.data.sheets[id] ?? { west: 0, south: 0 }; }
  unfold(id: string, west: number, south: number): boolean {
    const own = this.data.sheets[id] ??= { west: 0, south: 0 };
    if (west <= own.west && south <= own.south) return false;
    own.west = Math.max(own.west, west); own.south = Math.max(own.south, south);
    this.touch({ kind: 'sheet', id });
    return true;
  }
  get marks(): readonly Readonly<Mark>[] { return this.data.marks; }
  /** Null when there are too many. */
  mark(x: number, z: number, sign: Sign = 'cross'): string | null {
    if (this.data.marks.length >= MAX_MARKS || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    let n = this.data.marks.length;
    while (this.data.marks.some(({ id }) => id === `mark-${n}`)) n++;
    this.data.marks.push({ id: `mark-${n}`, x: Math.round(x), z: Math.round(z), sign });
    this.touch({ kind: 'marks' });
    return `mark-${n}`;
  }
  erase(id: string): void {
    const at = this.data.marks.findIndex((one) => one.id === id);
    if (at < 0) return;
    this.data.marks.splice(at, 1);
    if (this.data.followed === id) this.follow(null);
    this.touch({ kind: 'marks' });
  }
  get followed(): string | null { return this.data.followed; }
  /** A place, a mark, or nothing. */
  follow(id: string | null): void {
    if (id === this.data.followed) return;
    this.data.followed = id;
    this.touch({ kind: 'follow', id });
  }
  /** Where the player was. Written with the next change or when the page goes: it is not one by itself. */
  get pose(): Data['pose'] { return this.data.pose; }
  stand(x: number, z: number, heading: number, dt = 0): void {
    const pose = this.data.pose ??= { x: 0, z: 0, heading: 0 };
    pose.x = Math.round(x * 10) / 10; pose.z = Math.round(z * 10) / 10; pose.heading = Math.round(heading * 1000) / 1000;
    this.data.played += dt;
    this.dirty = true;
  }
  /** s. */
  get played(): number { return this.data.played; }

  // ---- The whole
  /** Called after each change. Returns what stops it. */
  on(run: (change: Change) => void): () => void { this.heard.add(run); return () => { this.heard.delete(run); }; }
  export(): string {
    const others: Record<string, string> = {};
    for (const key of NEIGHBOURS) { try { const text = this.store?.getItem(key); if (text) others[key] = text; } catch { /* closed store */ } }
    const body = pack(JSON.stringify({ save: this.data, others }));
    return `JPL${VERSION}.${sum(body)}.${body}`;
  }
  /** Replaces everything, or nothing at all when the text is not whole. Bare JSON is taken too. */
  import(text: string): Imported {
    const clean = text.replace(/[\s\u200b\ufeff]+/g, '');
    if (!clean) return { ok: false, why: 'empty' };
    let told: Loose;
    try {
      if (/^JPL\d/i.test(clean)) {
        const [, check, body] = clean.split('.');
        if (!body || sum(body) !== check) return { ok: false, why: 'cut' };
        told = object(JSON.parse(unpack(body)));
      } else told = object(JSON.parse(text));
    } catch { return { ok: false, why: 'unreadable' }; }
    const from = 'save' in told ? object(told.save) : told;
    if (!['places', 'version', 'discovered', 'records', 'collections'].some((key) => key in from)) return { ok: false, why: 'unreadable' };
    this.data = mend(from);
    const others = object(told.others);
    if ('others' in told) for (const key of NEIGHBOURS) { try { const kept = others[key]; if (typeof kept === 'string') this.store?.setItem(key, kept); else this.store?.removeItem(key); } catch { /* closed store */ } }
    this.touch({ kind: 'all' });
    this.flush();
    return { ok: true };
  }
  /** Starts again. The neighbours keep theirs. */
  forget(): void { this.data = blank(); this.touch({ kind: 'all' }); this.flush(); }
  /** Another tab wrote: its version is taken, unless this one has something to write. */
  reload(): void { if (this.timer) return; this.data = this.read(); this.dirty = false; this.tell({ kind: 'all' }); }
  /** A copy, for the checks and the reports. */
  look(): Data { return structuredClone(this.data); }
}

const own = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
/** The one of the game. */
export const save = new Save(own());
if (typeof document !== 'undefined') {
  addEventListener('pagehide', () => save.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) save.flush(); });
  addEventListener('storage', (e) => { if (e.key === KEY && document.hidden) save.reload(); });
}
