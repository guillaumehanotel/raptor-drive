import type { Desert, PlaceSpec } from './config';

/** What the player knows of a place. */
export const STAGES = ['Inconnu', 'Découvert', 'Exploré', 'Accompli'] as const;
export type Stage = 0 | 1 | 2 | 3;
export interface Tally { total: number; known: number; explored: number; done: number }

const PREFIX = 'jpl-realm:atlas:';

/** The atlas of the story mode, on this device. Nothing of the Libre mode is read or written here. */
export class Progress {
  private readonly stages: Record<string, Stage>;
  /** One atlas per map: the ids are the same on all of them. */
  constructor(private readonly map: string) {
    let kept: unknown = null;
    try { kept = JSON.parse(localStorage.getItem(PREFIX + map) ?? 'null'); } catch { /* unreadable: starts again */ }
    this.stages = Object.fromEntries(Object.entries(kept && typeof kept === 'object' ? kept : {}).filter(([, v]) => v === 1 || v === 2 || v === 3)) as Record<string, Stage>;
  }
  of(id: string): Stage { return this.stages[id] ?? 0; }
  set(id: string, stage: Stage): void {
    if (stage) this.stages[id] = stage; else delete this.stages[id];
    try { localStorage.setItem(PREFIX + this.map, JSON.stringify(this.stages)); } catch { /* full or refused: kept for the session */ }
  }
  /** Never goes back. True when something new was learnt. */
  reach(id: string, stage: Stage): boolean { if (this.of(id) >= stage) return false; this.set(id, stage); return true; }
  reset(): void { for (const id of Object.keys(this.stages)) delete this.stages[id]; localStorage.removeItem(PREFIX + this.map); }

  tally(places: readonly PlaceSpec[], region?: Desert): Tally {
    const tally: Tally = { total: 0, known: 0, explored: 0, done: 0 };
    for (const p of places) if (!region || p.region === region) {
      const stage = this.of(p.id);
      tally.total++;
      if (stage > 0) tally.known++;
      if (stage > 1) tally.explored++;
      if (stage > 2) tally.done++;
    }
    return tally;
  }
  /** 0..1. A discovery is worth a third of what there is to do. */
  share(places: readonly PlaceSpec[], region?: Desert): number { const t = this.tally(places, region); return t.total ? (t.known + t.explored + t.done) / (3 * t.total) : 0; }
}
