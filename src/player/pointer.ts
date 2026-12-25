const TURN = 0.0026; // rad per pixel

/**
 * The mouse on foot. The cursor is taken so that it can turn without end; Escape gives it back with the menu, and a
 * click on the desert takes it again. Without the lock, any button held turns the view.
 */
export class Pointer {
  /** rad since last time: right, down. */
  private readonly moved = { x: 0, y: 0 };
  private factor = 1;
  private wanted = false;
  private freed = false; // the player asked for the cursor
  private dragging = false;

  /** `onFree`: the player pressed Escape, which the browser keeps for itself while the cursor is taken. */
  constructor(private readonly element: HTMLElement, onFree: () => void) {
    element.addEventListener('pointerdown', (e) => {
      if (!this.wanted || e.pointerType !== 'mouse') return;
      this.freed = false;
      if (e.button === 0) this.lock();
      this.dragging = true;
      element.setPointerCapture(e.pointerId);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) element.addEventListener(end, () => { this.dragging = false; });
    document.addEventListener('mousemove', (e) => {
      if (!this.wanted || !(this.locked || this.dragging)) return;
      // Chrome on Windows sometimes sends a jump of half a screen.
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.moved.x += e.movementX * TURN;
      this.moved.y += e.movementY * TURN;
    });
    document.addEventListener('pointerlockchange', () => {
      if (this.locked || !this.wanted) return;
      this.freed = true;
      if (document.hasFocus()) onFree();
    });
    element.addEventListener('wheel', (e) => {
      if (this.wanted) this.factor *= Math.exp(Math.min(200, Math.max(-200, e.deltaY)) * 0.001);
    }, { passive: true });
  }

  private get locked(): boolean { return document.pointerLockElement === this.element; }

  /** Pete walks, nothing covers the desert, and the player holds a mouse. */
  want(yes: boolean, mouse: boolean): void {
    if (yes === this.wanted) return;
    this.wanted = yes;
    this.moved.x = this.moved.y = 0;
    this.factor = 1;
    this.dragging = false;
    if (yes) { if (mouse && !this.freed) this.lock(); } else {
      this.freed = false;
      if (this.locked) document.exitPointerLock();
    }
  }

  take(): { x: number; y: number; zoom: number } {
    TAKEN.x = this.moved.x;
    TAKEN.y = this.moved.y;
    TAKEN.zoom = this.factor;
    this.moved.x = this.moved.y = 0;
    this.factor = 1;
    return TAKEN;
  }

  /** The browser may refuse, right after Escape for instance: dragging still works. */
  private lock(): void {
    if (this.locked) return;
    const answer = this.element.requestPointerLock?.() as Promise<void> | undefined;
    answer?.catch?.(() => {});
  }
}
const TAKEN = { x: 0, y: 0, zoom: 1 };
