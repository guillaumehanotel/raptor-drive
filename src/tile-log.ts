export interface TileLife {
  key: string;
  /** performance.now() of each stage, 0 while it has not come. */
  asked: number;
  computed: number;
  placed: number;
  gone: number;
  /** ms spent by the thread that computed it. */
  ms: number;
  /** m, the closest it has been to the truck once in place, and how far it is drawn. */
  closest: number;
  reach: number;
  /** Computed by the main thread: the truck was about to drive on it. */
  urgent: boolean;
}

/** What becomes of each tile of ground: when it was missing, computed, put in place, and whether it was ever seen. */
export class TileLog {
  readonly tiles: TileLife[] = [];
  private readonly open = new Map<string, TileLife>();

  private of(key: string): TileLife {
    let tile = this.open.get(key);
    if (!tile) {
      tile = { key, asked: performance.now(), computed: 0, placed: 0, gone: 0, ms: 0, closest: Infinity, reach: Infinity, urgent: false };
      this.open.set(key, tile);
      this.tiles.push(tile);
    }
    return tile;
  }

  asked(key: string, reach: number): void { this.of(key).reach = reach; }

  computed(key: string, ms: number): void {
    const tile = this.of(key);
    tile.computed = performance.now();
    tile.ms += ms;
  }

  placed(key: string, urgent = false): void {
    const tile = this.of(key);
    tile.placed = performance.now();
    tile.urgent = urgent;
  }

  /** Taken away, or forgotten before it was in place. */
  gone(key: string, closest = Infinity): void {
    const tile = this.open.get(key);
    if (!tile) return;
    tile.gone = performance.now();
    tile.closest = closest;
    this.open.delete(key);
  }
}
