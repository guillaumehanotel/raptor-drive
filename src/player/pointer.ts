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
  /** The browser keeps the cursor for itself: a click then shoots, and still turns the view. */
  private refused = false;
  private clicked = false; // the last request came from a click
  private mouse = false;
  private firing = false;
  private fired = false; // since last time

  /** `onFree`: the player pressed Escape, which the browser keeps for itself while the cursor is taken. */
  constructor(private readonly element: HTMLElement, onFree: () => void) {
    element.addEventListener('pointerdown', (e) => {
      this.mouse = e.pointerType === 'mouse';
      if (!this.wanted || !this.mouse) return;
      this.freed = false;
      this.dragging = true;
    });
    // Not a pointer event: those only tell the first of several buttons. A tap of a finger is also told as a click of the mouse.
    element.addEventListener('mousedown', (e) => {
      if (!this.wanted || !this.mouse || e.button !== 0) return;
      // The click that takes the cursor back is only that.
      if (this.locked || this.refused || !element.requestPointerLock) this.firing = this.fired = true;
      if (!this.locked) this.lock(true);
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.firing = false; });
    for (const end of ['pointerup', 'pointercancel', 'blur'] as const) window.addEventListener(end, () => { this.dragging = this.firing = false; });
    document.addEventListener('mousemove', (e) => {
      if (!this.wanted || !(this.locked || this.dragging)) return;
      // Chrome on Windows sometimes sends a jump of half a screen.
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.moved.x += e.movementX * TURN;
      this.moved.y += e.movementY * TURN;
    });
    document.addEventListener('pointerlockerror', () => { this.refused ||= this.clicked; });
    document.addEventListener('pointerlockchange', () => {
      if (this.locked) { this.refused = false; return; }
      this.firing = false;
      if (!this.wanted) return;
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
    this.dragging = this.firing = this.fired = false;
    if (yes) { if (mouse && !this.freed) this.lock(); } else {
      this.freed = false;
      if (this.locked) document.exitPointerLock();
    }
  }

  take(): { x: number; y: number; zoom: number; fire: boolean; fireTap: boolean } {
    TAKEN.x = this.moved.x;
    TAKEN.y = this.moved.y;
    TAKEN.zoom = this.factor;
    TAKEN.fire = this.firing;
    TAKEN.fireTap = this.fired;
    this.fired = false;
    this.moved.x = this.moved.y = 0;
    this.factor = 1;
    return TAKEN;
  }

  /** The browser may refuse, right after Escape for instance: dragging still works. */
  private lock(clicked = false): void {
    if (this.locked) return;
    this.clicked = clicked;
    const answer = this.element.requestPointerLock?.() as Promise<void> | undefined; // some browsers only tell with the event
    answer?.catch?.(() => { this.refused ||= clicked; });
  }
}
const TAKEN = { x: 0, y: 0, zoom: 1, fire: false, fireTap: false };
