import closeIcon from '@tabler/icons/outline/x.svg?raw';
import bookIcon from '@tabler/icons/outline/notebook.svg?raw';
import { isMapKey } from '../world-map';
import { COLLECTIONS, foldOf, hearOf, JOBS, measure, RECORDS, REGIONS, SHEET, SIGN_NAMES, spotOf, squareOf } from './data';
import { SIGNS } from './drawings';
import { draw, grains, lit, placeOf, post, tally, target, type Pose } from './ink';
import { opened, PANEL, UNIT, ux, uy, viewOf, type Open } from './layout';
import { sketch, widthOf, write } from './letters';
import { rustle } from './rustle';
import { save as theirs, SIGNS as SIGN_LIST, type Save, type Sign } from './save';
import './atlas.css';

export interface AtlasHost {
  /** Where the player is, and where he looks. Null: nowhere on this sheet. */
  pose(): Pose | null;
  /** The game stops while the map is read. */
  onToggle?(open: boolean): void;
  /** Where the paper is heard. */
  sound?: { readonly context: AudioContext | null; readonly channel: AudioNode | null };
}
type Device = 'mouse' | 'keys' | 'pad' | 'touch';

const OPEN = 340, SHUT = 200; // ms
const CLOSEST = 3.4; // points of the screen per unit of 10 m
const BOOK = 336; // points, the width of the notebook
const PAN = 620; // points per second, with the keys and the stick
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), v));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const hand = (text: string, size = 10, more = '', shake = 0.8): string => { const w = widthOf(text, { size }) + 3, h = size * 1.55; return `<svg class="hand ${more}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="-1.5 ${(-size * 1.3).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" aria-hidden="true"><path d="${write(text, { size, shake })}"/></svg>`; };
const escape = (text: string): string => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * The road map of Pete: unfolded over the game, read with the mouse, the keys, a gamepad or the fingers.
 * Nothing exists of it before `prepare()` (or the first opening), and nothing runs while it is closed.
 */
export class Atlas {
  isOpen = false;
  /** What the pencil points at: a place or a mark. */
  chosen: string | null = null;
  private root!: HTMLElement;
  private field!: HTMLElement;
  private view!: HTMLElement;
  private turn!: HTMLElement;
  private inks!: SVGGElement;
  private light!: SVGGElement;
  private book!: HTMLElement;
  private slip!: HTMLElement;
  private tip!: HTMLElement;
  private readonly strips: HTMLElement[] = [];
  private readonly panels: HTMLElement[][] = [];
  private ready: Promise<void> | null = null;
  /** Points per unit as asked, as laid out; and the north-east corner of the paper on the screen. */
  private zoom = 1;
  private laid = 0;
  private x = 0;
  private y = 0;
  private sheet: Open = { west: 1, south: 2 };
  /** What was open the last time it was looked at: the rest unfolds before the player. */
  private seen: Open;
  /** Where things are drawn, in units, and for which distance. */
  private at: ReadonlyMap<string, readonly [x: number, y: number]> = new Map();
  private drawn = 0;
  /** The notebook lies beside the map, or not; null: as the screen allows. */
  private booked: boolean | null = null;
  private lines = 0;
  private readonly fresh = new Set<string>();
  private device: Device = 'mouse';
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private press = 0;
  private settle = 0;
  private frame = 0;
  /** A drawing asked for: many changes make one. */
  private due = 0;
  private last = 0;
  private readonly held = new Set<string>();
  private pads = new Set<number>();
  private pencil = { x: 0, y: 0 };
  private closing: Animation | null = null;
  private readonly off: () => void;

  constructor(private readonly host: AtlasHost, private readonly save: Save = theirs) {
    // A mission sends somewhere: the sheet opens as far as there, before the eyes of the player.
    const send = (id: string) => { const job = JOBS.find((one) => one.id === id); if (job && save.job(id) !== 'done') hearOf(save, job.at); };
    for (const { id } of JOBS) if (save.job(id)) send(id);
    this.seen = this.extent();
    this.off = save.on((change) => {
      if (change.kind === 'stage') this.fresh.add(change.id); else if (change.kind === 'job') { this.fresh.add(change.id); send(change.id); } else if (change.kind === 'all') { this.fresh.clear(); this.seen = this.extent(); }
      if (this.isOpen && !this.due) this.due = requestAnimationFrame(() => { this.due = 0; if (this.isOpen) this.refresh(); });
    });
    addEventListener('keydown', this.onKey, { capture: true });
    addEventListener('keyup', this.onKeyUp, { capture: true });
    addEventListener('blur', this.onBlur);
  }

  // ---- Made once

  /** Reads the pictures and builds the page, hidden. To be called when there is time: the first opening then costs what the others cost. */
  prepare(): Promise<void> {
    return this.ready ??= (async () => {
      const base = import.meta.env.BASE_URL, root = this.root = document.createElement('section');
      root.id = 'atlas';
      root.hidden = true;
      root.role = 'dialog';
      root.ariaLabel = `Carte, ${SHEET.name}`;
      root.innerHTML = `<svg id="atlas-inks" aria-hidden="true"><defs>${grains()}</defs><g id="atlas-light"></g><g id="atlas-ink"></g></svg><div class="table"></div><div class="field"><div class="view"><div class="turn"><div class="shadow"></div><div class="wad" data-side="west"></div><div class="wad" data-side="south"></div></div></div></div><div class="tip" hidden><svg viewBox="0 0 46 46" width="46" height="46"><path d="M2 2L7 12L12 7Z" fill="#f2ddb0" stroke="#33261f" stroke-width="1.4" stroke-linejoin="round"/><path d="M2 2L4 6L6 4Z" fill="#33261f"/><path d="M7 12L12 7L40 35L35 40Z" fill="#e0a13a" stroke="#33261f" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.500 9.500L37.500 37.500" stroke="#a8691f" stroke-width="1.2"/><path d="M35 40L40 35L44 39L39 44Z" fill="#c4392a" stroke="#33261f" stroke-width="1.4" stroke-linejoin="round"/></svg></div><aside class="book" tabindex="-1"></aside><div class="slip" role="status" hidden></div><button type="button" class="shut" aria-label="Replier la carte">${closeIcon}</button><button type="button" class="leaf" aria-label="Carnet">${bookIcon}</button>`;
      const get = <T extends Element>(name: string) => root.querySelector<T>(name)!;
      this.field = get('.field'); this.view = get('.view'); this.turn = get('.turn'); this.book = get('.book'); this.slip = get('.slip'); this.tip = get('.tip'); this.inks = get('#atlas-ink'); this.light = get('#atlas-light');
      const picture = `${base}atlas/canton.webp`, cover = `${base}atlas/cover.webp`, table = `${base}atlas/table.webp`;
      get<HTMLElement>('.table').style.backgroundImage = `url(${table})`;
      let into: HTMLElement = this.turn;
      for (let c = 0; c < SHEET.cols; c++) {
        const strip = document.createElement('div'), list: HTMLElement[] = [];
        strip.className = 'strip';
        let over: HTMLElement = strip;
        for (let r = 0; r < SHEET.rows; r++) {
          const panel = document.createElement('div'), recto = document.createElement('div'), verso = document.createElement('div'), col = SHEET.cols - 1 - c;
          panel.className = 'panel'; recto.className = 'recto'; verso.className = c || r ? 'verso' : 'verso cover';
          recto.style.cssText = `background-image:url(${picture});background-size:${SHEET.cols * 100}% ${SHEET.rows * 100}%;background-position:${(col / (SHEET.cols - 1)) * 100}% ${(r / (SHEET.rows - 1)) * 100}%`;
          recto.innerHTML = `<svg viewBox="${col * PANEL.w} ${r * PANEL.h} ${PANEL.w} ${PANEL.h}" aria-hidden="true"><use href="#atlas-light"/><use href="#atlas-ink"/></svg>`; // apart: a change in one starts the strokes of the other again
          if (!c && !r) verso.style.backgroundImage = `url(${cover})`;
          panel.append(recto, verso);
          over.append(panel);
          over = panel;
          list.push(panel);
        }
        into.append(strip);
        into = strip;
        this.strips.push(strip);
        this.panels.push(list);
      }
      this.listen();
      document.body.append(root);
      await Promise.all([picture, cover, table].map((src) => { const image = new Image(); image.src = src; return image.decode().catch(() => { /* drawn as it comes */ }); }));
      if (this.isOpen) return;
      // Painted once where nobody sees it: the first gesture then has all its pictures.
      root.classList.add('unseen');
      root.hidden = false;
      this.sheet = this.extent();
      this.fit();
      this.refresh();
      // The whole gesture, image by image: folded paper is not painted as flat paper is.
      this.unfold(this.sheet, false, false);
      const all = root.getAnimations({ subtree: true });
      for (const one of all) one.pause();
      for (const ms of [30, 110, 190, 270, OPEN]) { if (this.isOpen) break; for (const one of all) one.currentTime = ms; await painted(); }
      if (this.isOpen) return;
      this.rest();
      root.classList.remove('unseen');
      root.hidden = true;
    })();
  }

  private listen(): void {
    const { root, field } = this;
    root.querySelector('.shut')!.addEventListener('click', () => this.close());
    root.querySelector('.leaf')!.addEventListener('click', () => this.lie(!this.bookOpen));
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') this.use('mouse'); });
    root.addEventListener('pointerdown', (e) => this.use(e.pointerType === 'touch' ? 'touch' : 'mouse'));
    // Nothing of it reaches the game behind.
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'click', 'touchstart', 'touchmove', 'wheel']) root.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    field.addEventListener('pointerdown', (e) => {
      if (e.button === 2) { this.markAt(e.clientX, e.clientY); return; }
      if (e.button) return;
      field.setPointerCapture(e.pointerId);
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      clearTimeout(this.press);
      if (this.fingers.size === 1) {
        this.moved = 0;
        if (e.pointerType === 'touch') this.press = window.setTimeout(() => { if (this.moved < 9 && this.fingers.size === 1) { this.moved = 99; navigator.vibrate?.(12); this.markAt(e.clientX, e.clientY); } }, 480);
      } else this.moved = 99;
    });
    field.addEventListener('pointermove', (e) => {
      const finger = this.fingers.get(e.pointerId);
      if (!finger) { if (e.pointerType !== 'touch') field.classList.toggle('over', !!this.pick(e.clientX, e.clientY, 30)); return; }
      const dx = e.clientX - finger.x, dy = e.clientY - finger.y, other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const before = Math.hypot(finger.x - other.x, finger.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        this.x += dx / 2; this.y += dy / 2;
        this.zoomBy(now / Math.max(20, before), (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
      } else { this.moved += Math.hypot(dx, dy); if (this.moved > 5) { this.x += dx; this.y += dy; field.classList.add('held'); this.place(); } }
      finger.x = e.clientX; finger.y = e.clientY;
    });
    const up = (e: PointerEvent) => {
      if (!this.fingers.delete(e.pointerId)) return;
      clearTimeout(this.press);
      field.classList.remove('held');
      if (e.type === 'pointerup' && this.moved <= 5) { this.choose(this.pick(e.clientX, e.clientY, e.pointerType === 'touch' ? 46 : 34)); this.clear(); }
    };
    field.addEventListener('pointerup', up);
    field.addEventListener('pointercancel', up);
    field.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomBy(Math.exp(-clamp(e.deltaMode ? e.deltaY * 30 : e.deltaY, -240, 240) * 0.0016), e.clientX, e.clientY); }, { passive: false });
    // Chosen once it is shown; once more, with the keys or the gamepad, it is followed, as the slip says.
    this.book.addEventListener('click', (e) => { const row = (e.target as Element).closest<HTMLElement>('[data-at]'); if (!row) return; if (!e.detail && this.chosen === row.dataset.at) { this.act('follow'); return; } if (this.covered) this.read(false); this.show(row.dataset.at!); });
    const point = (e: Event) => this.lit((e.target as Element).closest<HTMLElement>('[data-square]')?.dataset.square ?? '');
    this.book.addEventListener('pointerover', point);
    this.book.addEventListener('focusin', point);
    this.book.addEventListener('pointerleave', () => this.lit(''));
    this.book.addEventListener('focusout', () => this.lit(''));
    this.slip.addEventListener('click', (e) => { const act = (e.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act; if (act) this.act(act); });
    addEventListener('resize', () => { if (this.isOpen) this.fit(); });
  }

  // ---- Open, closed

  toggle(): void { if (this.isOpen) this.close(); else void this.open(); }

  async open(): Promise<void> {
    if (this.isOpen) return;
    this.isOpen = true;
    await this.prepare();
    if (!this.isOpen) return;
    const { root, save, host } = this, pose = host.pose();
    if (this.closing) { this.closing.onfinish = null; this.closing = null; }
    this.rest();
    if (pose) { const need = foldOf(pose.x, pose.z); save.unfold(SHEET.id, need.west, need.south); }
    this.sheet = this.extent();
    const before = this.seen;
    this.chosen = null;
    this.booked = null;
    // There, but not seen: the gesture starts once all of it is painted, and is never lost behind that.
    root.classList.add('unseen');
    root.hidden = false;
    document.body.classList.add('reading-map');
    host.onToggle?.(true);
    this.drawn = 0;
    this.write();
    this.fit();
    this.refresh();
    this.seen = { ...this.sheet };
    this.pencil = { x: this.middle, y: innerHeight * 0.5 };
    if (pose && opened(this.sheet, pose.x, pose.z)) { const at = this.toScreen(pose.x, pose.z); this.pencil = { x: at.x + 26, y: at.y + 22 }; }
    this.last = performance.now();
    this.pads = this.buttons();
    this.frame = requestAnimationFrame(this.run);
    // Held at its first image, painted, then let go.
    this.unfold(before);
    const held = root.getAnimations({ subtree: true });
    for (const one of held) one.pause();
    await painted();
    root.classList.remove('unseen');
    for (const one of held) if (one.playState === 'paused') one.play();
    if (this.isOpen && host.sound) rustle(host.sound, 'open');
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    cancelAnimationFrame(this.frame);
    this.held.clear();
    this.fingers.clear();
    clearTimeout(this.press);
    clearTimeout(this.settle);
    if (!this.root || this.root.hidden) return;
    const { root } = this;
    if (this.host.sound) rustle(this.host.sound, 'shut');
    const end = () => { this.closing = null; root.hidden = true; this.rest(); };
    if (still.matches) end();
    else {
      const how: KeyframeAnimationOptions = { duration: SHUT, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)', fill: 'forwards' };
      for (const [c, strip] of this.strips.entries()) if (c && c < this.sheet.west) strip.animate([{ transform: 'none' }, { transform: `rotateY(${c % 2 ? 178 : -178}deg)` }], how);
      for (const list of this.panels) for (const [r, panel] of list.entries()) if (r && r < this.sheet.south) panel.animate([{ transform: 'none' }, { transform: `rotateX(${r % 2 ? 178 : -178}deg)` }], { ...how, delay: 30, duration: SHUT - 30 });
      // What lay under it goes first: a shadow without its paper is a ghost.
      for (const one of Array.from(root.querySelectorAll<HTMLElement>('.shadow, .wad, .slip, .tip'))) one.animate([{ opacity: 0 }, { opacity: 0 }], how);
      if (this.bookOpen) this.book.animate([{ translate: '0 0' }, { translate: '115% 0' }], how);
      this.closing = root.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], how);
      this.closing.onfinish = end;
    }
    // The player has his hands back at once.
    document.body.classList.remove('reading-map');
    this.host.onToggle?.(false);
  }

  private rest(): void { for (const one of this.root.getAnimations({ subtree: true })) one.cancel(); }
  private extent(): Open { const { start } = SHEET, own = this.save.sheet(SHEET.id); return { west: clamp(Math.max(start.west, own.west), 1, SHEET.cols), south: clamp(Math.max(start.south, own.south), 1, SHEET.rows) }; }

  /** The gesture: it turns over, falls open downwards, then to the west. What was never open comes last, slower, and from under the rest: folded over it, its bare back would hide the map. `alone`: only that. */
  private unfold(before: Open, alone = false, heard = true): void {
    if (still.matches) return;
    const ease = 'cubic-bezier(0.2, 0.7, 0.25, 1)', { sheet } = this, wait = alone ? 60 : OPEN + 60;
    for (const list of this.panels) for (let r = 1; r < sheet.south; r++) { const late = r >= before.south; if (late || !alone) list[r].animate([{ transform: `rotateX(${(late ? r - before.south : r) % 2 ? 178 : -178}deg)` }, { transform: 'none' }], { duration: late ? 420 : OPEN * 0.38, delay: late ? wait : OPEN * 0.2, easing: ease, fill: 'backwards' }); }
    for (let c = 1; c < sheet.west; c++) { const late = c >= before.west; if (late || !alone) this.strips[c].animate([{ transform: `rotateY(${(late ? c - before.west : c) % 2 ? 178 : -178}deg)` }, { transform: 'none' }], { duration: late ? 460 : OPEN * 0.5, delay: late ? wait : OPEN * 0.5, easing: ease, fill: 'backwards' }); }
    const more = before.west < sheet.west || before.south < sheet.south;
    if (more && heard && this.host.sound) rustle(this.host.sound, 'more', wait / 1000);
    for (const one of Array.from(this.root.querySelectorAll<HTMLElement>('.shadow, .wad'))) one.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: more ? wait + 380 : OPEN - 90, fill: 'backwards' });
    if (alone) return;
    this.turn.style.transformOrigin = `${(-PANEL.w * this.laid) / 2}px ${(PANEL.h * this.laid) / 2}px`;
    this.turn.animate([{ transform: 'translateY(30vh) rotateY(172deg) scale(0.85)' }, { transform: 'none' }], { duration: OPEN * 0.66, easing: 'cubic-bezier(0.45, 0.2, 0.3, 1)' });
    this.root.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 90 });
    if (this.bookOpen) this.book.animate([{ translate: '115% 0' }, { translate: '0 0' }], { duration: OPEN - 60, delay: 40, easing: ease, fill: 'backwards' });
  }
  /** The paper is pushed there by hand, from where it was. */
  private slide(from: { x: number; y: number; zoom: number }): void {
    if (still.matches || (Math.abs(from.x - this.x) < 2 && Math.abs(from.y - this.y) < 2 && from.zoom === this.zoom)) return;
    this.view.animate([{ transform: `translate(${from.x}px, ${from.y}px) scale(${from.zoom / this.laid})` }, { transform: this.view.style.transform }], { duration: 240, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
  }

  // ---- Where things are

  private get narrow(): boolean { return innerWidth < 1000 || innerWidth < innerHeight; }
  private get bookOpen(): boolean { return this.lines > 0 && (this.booked ?? !this.narrow); }
  /** The notebook takes the whole of a phone held upright. */
  private get covered(): boolean { return this.bookOpen && innerWidth < 640; }
  /** What the notebook leaves. */
  private get room(): { x: number; y: number; w: number; h: number } { const small = this.narrow, side = this.bookOpen && !this.covered ? BOOK + (small ? 74 : 26) : 0; return { x: small ? 8 : 34, y: small ? 8 : 22, w: innerWidth - (small ? 16 : 68) - side, h: innerHeight - (small ? 16 : 44) }; }
  private get middle(): number { const { x, w } = this.room; return x + w / 2; }
  toScreen(x: number, z: number): { x: number; y: number } { return { x: this.x + ((x - SHEET.x1) / UNIT) * this.zoom, y: this.y + uy(z) * this.zoom }; }
  private toLand(x: number, y: number): { x: number; z: number } { return { x: SHEET.x1 + ((x - this.x) / this.zoom) * UNIT, z: SHEET.z0 + ((y - this.y) / this.zoom) * UNIT }; }
  /** The whole of what is open; closer on a small screen, around the player. No bare table on one side while paper is hidden on the other. */
  private fit(): void {
    const { room, sheet } = this, w = sheet.west * PANEL.w, h = sheet.south * PANEL.h, whole = Math.min(room.w / w, room.h / h), pose = this.host.pose(), at = pose && opened(sheet, pose.x, pose.z) ? { x: ux(pose.x) - SHEET.cols * PANEL.w, y: uy(pose.z) } : { x: -w / 2, y: h / 2 };
    this.zoom = this.narrow ? clamp(room.w / w, Math.max(whole, 0.62), 1.2) : clamp(whole, 0.5, 1.7);
    const W = w * this.zoom, H = h * this.zoom;
    this.x = W <= room.w ? room.x + (room.w + W) / 2 : this.middle - at.x * this.zoom;
    this.y = H <= room.h ? room.y + (room.h - H) / 2 : room.y + room.h * 0.46 - at.y * this.zoom;
    this.lay(0);
  }
  private get least(): number { const { room, sheet } = this; return Math.max(this.narrow ? 0.42 : 0.3, Math.min(1, room.w / (sheet.west * PANEL.w), room.h / (sheet.south * PANEL.h)) * 0.94); }
  private zoomBy(by: number, x: number, y: number): void {
    const next = clamp(this.zoom * by, this.least, CLOSEST), ratio = next / this.zoom;
    this.x = x + (this.x - x) * ratio; this.y = y + (this.y - y) * ratio;
    this.zoom = next;
    this.place();
    // Laid out again, sharp, once the hand rests.
    clearTimeout(this.settle);
    this.settle = window.setTimeout(() => this.lay(), 130);
  }
  /** The paper follows the hand, never out of sight. */
  private place(loose = 0.1): void {
    const { room, sheet } = this, w = sheet.west * PANEL.w * this.zoom, h = sheet.south * PANEL.h * this.zoom, cx = room.x + room.w / 2, cy = room.y + room.h / 2;
    this.x = w < room.w ? clamp(this.x, room.x + w * (1 - loose), room.x + room.w + w * loose) : loose ? clamp(this.x, cx + room.w * loose, cx - room.w * loose + w) : clamp(this.x, room.x + room.w, room.x + w);
    this.y = h < room.h ? clamp(this.y, room.y - h * loose, room.y + room.h - h * (1 - loose)) : loose ? clamp(this.y, cy - room.h * loose, cy + room.h * loose - h) : clamp(this.y, room.y + room.h - h, room.y);
    this.view.style.transform = `translate(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px) scale(${(this.zoom / (this.laid || this.zoom)).toFixed(4)})`;
  }
  private lay(loose?: number): void {
    const { sheet, zoom } = this, w = PANEL.w * zoom, h = PANEL.h * zoom;
    this.laid = zoom;
    for (const [c, strip] of this.strips.entries()) { strip.style.cssText = `width:${w}px;height:${h}px;${c ? '' : `left:${-w}px;top:0;`}${c < sheet.west ? '' : 'display:none'}`; for (const [r, panel] of this.panels[c].entries()) panel.style.cssText = `width:${w}px;height:${h}px;${r < sheet.south ? '' : 'display:none'}`; }
    const [shadow, west, south] = Array.from(this.turn.querySelectorAll<HTMLElement>('.shadow, .wad')), W = w * sheet.west, H = h * sheet.south;
    shadow.style.cssText = `width:${W}px;height:${H}px;left:${-W}px`;
    west.style.cssText = `left:${-W - 7}px;top:4px;width:9px;height:${H - 1}px;${sheet.west < SHEET.cols ? '' : 'display:none'}`;
    south.style.cssText = `left:${-W + 3}px;top:${H - 2}px;width:${W - 6}px;height:9px;${sheet.south < SHEET.rows ? '' : 'display:none'}`;
    const { p, l, n } = viewOf(zoom), { style } = this.root;
    style.setProperty('--p', (p / zoom).toFixed(4));
    style.setProperty('--l', (l / zoom).toFixed(4));
    style.setProperty('--n', (n / zoom).toFixed(4));
    this.root.classList.toggle('narrow', this.narrow);
    this.root.style.setProperty('--middle', `${this.middle.toFixed(0)}px`);
    this.root.classList.toggle('booked', this.bookOpen);
    this.root.classList.toggle('covered', this.covered);
    this.x = Math.round(this.x); this.y = Math.round(this.y);
    this.place(loose);
    if (this.drawn && this.drawn !== zoom) this.ink();
  }

  // ---- What is on it

  /** After any change: the drawing, the notebook, the slip. */
  private refresh(): void {
    if (this.root.hidden) return;
    const next = this.extent(), before = this.sheet;
    this.write();
    if (next.west !== before.west || next.south !== before.south) {
      // A new fold, while one looks.
      const from = { x: this.x, y: this.y, zoom: this.zoom };
      this.sheet = next;
      this.fit();
      this.slide(from);
      this.unfold(before, true);
      this.seen = { ...next };
    }
    this.ink();
    this.fresh.clear();
    this.tell();
  }
  private ink(): void {
    this.drawn = this.laid;
    const { svg, at } = draw(this.save, this.sheet, this.host.pose(), this.fresh, this.laid);
    this.inks.innerHTML = svg;
    this.at = at;
  }
  private lit(square: string): void { this.light.innerHTML = square && lit(square); }

  private write(): void {
    const { save } = this, rows: string[] = [];
    const section = (title: string, lines: string[]) => { if (lines.length) rows.push(`<section><h2 aria-label="${escape(title)}">${hand(title, 13)}</h2>${lines.join('')}</section>`); };
    const line = (name: string, right: string, said: string, at = '', more = '', sign = '', square = '') => { const inner = `${sign}${hand(name, 10, more)}${right}`; return at ? `<button type="button" class="row" data-at="${at}" data-square="${square}" aria-label="${escape(said)}">${inner}</button>` : `<p class="row" aria-label="${escape(said)}">${inner}</p>`; };
    section(SHEET.name, REGIONS.flatMap(({ id, name }) => {
      const { all, found, missing, help } = tally(save, id);
      if (!found && !all.some((one) => save.level(one.id))) return [];
      return [line(name, sticks(all.length, found), `${name} : ${found} sur ${all.length}`), ...(help ? [line(`Il en manque ${missing.length}`, '', `Il en manque ${missing.length}`, '', 'red')] : [])];
    }));
    const jobs = JOBS.filter(({ id }) => save.job(id)).sort((a, b) => Number(!!a.side) - Number(!!b.side)), open = jobs.filter(({ id }) => save.job(id) !== 'done');
    const job = ({ id, name, at, side }: (typeof JOBS)[number]) => { const spot = spotOf(at), square = spot ? squareOf(spot.x, spot.z) : ''; return line(name, hand(square, 10, save.followed === at ? 'red' : 'blue'), `${name}, ${square}`, at, '', `<svg class="post" viewBox="-13 -10 26 21" width="26" height="21" aria-hidden="true">${post(side, save.job(id) === 'taken')}</svg>`, square); };
    section('Missions', open.filter(({ side }) => !side).map(job));
    section('À côté', open.filter(({ side }) => side).map(job));
    section('Collections', COLLECTIONS.filter(({ kind }) => save.collected(kind).length).map(({ kind, name, items }) => { const got = Math.min(items.length, save.collected(kind).length); return line(name, boxes(items.map(([id]) => save.collected(kind).includes(id))), `${name} : ${got} sur ${items.length}`); }));
    section('Records', save.records.flatMap((id) => { const info = RECORDS.find((one) => one.id === id), best = save.best(id); return info && best !== null ? [line(info.name, hand(measure(best, info.unit), 10, 'blue'), `${info.name} : ${measure(best, info.unit)}`)] : []; }));
    // The focus stays on the line it was on.
    const held = this.reading ? Array.from(this.book.querySelectorAll('button')).indexOf(document.activeElement as HTMLButtonElement) : -1;
    this.book.innerHTML = rows.join('');
    this.lines = rows.length;
    this.root.classList.toggle('blank', !rows.length);
    if (held >= 0) this.book.querySelectorAll('button')[held]?.focus();
  }

  /** The place under the pencil. */
  private tell(): void {
    const { slip, save, chosen } = this, aim = placeOf(save, chosen), own = save.marks.find(({ id }) => id === chosen);
    slip.hidden = !aim;
    if (!aim) return;
    const { x, z } = aim, pose = this.host.pose(), known = !!own || !spotOf(chosen) || save.level(aim.id) >= 2, far = pose ? Math.hypot(x - pose.x, z - pose.z) : null, followed = save.followed === chosen;
    const key = (keys: string, pad: string) => `<kbd class="keys">${keys}</kbd><kbd class="buttons">${pad}</kbd>`;
    const facts = [squareOf(x, z), far === null ? '' : far < 1000 ? `${Math.round(far / 10) * 10} m` : `${(far / 1000).toFixed(1).replace('.', ',')} km`].filter(Boolean);
    // Not known yet: what sends there, or how it is known.
    const name = own ? SIGN_NAMES[own.sign] : known ? aim.name : JOBS.find(({ id, at }) => at === chosen && save.job(id) && save.job(id) !== 'done')?.name ?? 'Vu de loin';
    const signs = own ? SIGN_LIST.map((sign) => `<button type="button" class="quiet" data-act="sign-${sign}" aria-label="${SIGN_NAMES[sign]}" aria-pressed="${sign === own.sign}"><svg viewBox="-15 -15 30 30">${`<path d="${SIGNS[sign]}"/>`}</svg></button>`).join('') : '';
    slip.innerHTML = `<span role="heading" aria-level="2" aria-label="${escape(name)}">${hand(name, 15, '', 0).replace('stroke-width', '')}</span><span class="facts">${facts.map((one) => `<span>${one}</span>`).join('')}</span><span class="acts">${signs}<button type="button" data-act="follow">${key('Entrée', 'A')}${followed ? 'Ne plus suivre' : 'Suivre'}</button>${own ? `<button type="button" class="quiet" data-act="erase">${key('Suppr', 'X')}Gommer</button>` : ''}</span>`;
  }
  private act(what: string): void {
    const { save, chosen } = this;
    if (!chosen) return;
    if (what === 'follow') save.follow(save.followed === chosen ? null : chosen);
    else if (what === 'erase') { this.chosen = null; save.erase(chosen); }
    else if (what.startsWith('sign-')) { const own = save.marks.find(({ id }) => id === chosen), sign = what.slice(5) as Sign; if (own) { const { x, z } = own, followed = save.followed === chosen; save.erase(chosen); this.chosen = save.mark(x, z, sign); if (followed) save.follow(this.chosen); this.tell(); } }
  }

  /** On the screen: where a thing is drawn. */
  private spotted(id: string): { x: number; y: number } | null { const at = this.at.get(id); return at ? { x: this.x + (at[0] - SHEET.cols * PANEL.w) * this.zoom, y: this.y + at[1] * this.zoom } : null; }
  /** The closest thing one can choose. */
  private pick(x: number, y: number, reach: number): string | null {
    let best: string | null = null, gap = reach;
    for (const id of this.at.keys()) {
      const at = this.spotted(id)!, spot = spotOf(id), bias = !spot ? -4 : spot.kind === 'place' ? 0 : 6, d = Math.hypot(at.x - x, at.y - y) + bias;
      if (d < gap) [best, gap] = [id, d];
      if (spot?.desk) { const real = this.toScreen(spot.x, spot.z), e = Math.hypot(real.x - x, real.y - y); if (e < gap) [best, gap] = [id, e]; }
    }
    return best;
  }
  private choose(id: string | null): void { if (id === this.chosen) return; this.chosen = id; if (!this.root.hidden) this.tell(); }
  /** What is chosen is not under the slip. */
  private clear(): void {
    const at = this.chosen && this.spotted(this.chosen), over = at ? at.y + 40 - (innerHeight - this.slip.offsetHeight - 24) : 0;
    if (over <= 0) return;
    const from = { x: this.x, y: this.y, zoom: this.zoom };
    this.y -= over; this.place(0.3); this.slide(from);
  }
  /** Brings a place to the middle, and points at it. Its fold is opened first. */
  show(id: string): void {
    const aim = placeOf(this.save, id);
    if (!aim || !this.isOpen) return;
    const { west, south } = foldOf(aim.x, aim.z);
    if (this.save.unfold(SHEET.id, west, south)) this.refresh();
    const { room } = this, from = { x: this.x, y: this.y, zoom: this.zoom }, W = this.sheet.west * PANEL.w * this.zoom, H = this.sheet.south * PANEL.h * this.zoom;
    this.choose(id);
    const at = this.spotted(id) ?? this.toScreen(aim.x, aim.z);
    // Only what is out of sight is brought back, and never past the edge of the paper.
    if (at.x < room.x + 50 || at.x > room.x + room.w - 50 || W > room.w) this.x += this.middle - at.x;
    if (at.y < room.y + 50 || at.y > room.y + room.h - 90 || H > room.h * 1.02) this.y += room.y + room.h * 0.44 - at.y;
    this.place(0);
    this.slide(from);
    this.clear();
    const now = this.spotted(id) ?? this.toScreen(aim.x, aim.z);
    this.pencil = { x: now.x + 9, y: now.y + 9 };
  }
  private markAt(x: number, y: number): void {
    const at = this.toLand(x, y), under = this.pick(x, y, 24);
    if (under?.startsWith('mark-')) { this.chosen = null; this.save.erase(under); this.tell(); return; }
    if (!opened(this.sheet, at.x, at.z) || at.x < SHEET.x0 || at.z < SHEET.z0 || at.x > SHEET.x1 || at.z > SHEET.z1) return;
    const id = this.save.mark(at.x, at.z);
    if (id) this.choose(id);
  }
  /** The notebook beside the map, or put away. */
  private lie(on: boolean): void {
    if (on === this.bookOpen) return;
    const middle = this.middle, from = { x: this.x, y: this.y, zoom: this.zoom };
    this.booked = on;
    this.x += this.middle - middle;
    this.lay(0);
    // Pete stays in what is left.
    const pose = this.host.pose(), { room } = this, at = (this.chosen && this.spotted(this.chosen)) || (pose && opened(this.sheet, pose.x, pose.z) ? this.toScreen(pose.x, pose.z) : null);
    if (at && !this.covered) { const x = clamp(at.x, room.x + 60, room.x + room.w - 60); if (x !== at.x) { this.x += x - at.x; this.place(0); } }
    this.slide(from);
    if (on && !still.matches) this.book.animate([{ translate: '115% 0' }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' });
  }
  /** The hands go to the notebook, or come back to the map. */
  private read(on = !this.reading): void {
    if (on) { this.lie(true); (this.book.querySelector<HTMLElement>(`button[data-at="${this.chosen ?? ''}"]`) ?? this.book.querySelector<HTMLElement>('button'))?.focus(); return; }
    (document.activeElement as HTMLElement | null)?.blur();
    if (this.narrow) this.lie(false);
  }
  private get reading(): boolean { return this.book.contains(document.activeElement); }
  private step(by: number): void { const list = Array.from(this.book.querySelectorAll<HTMLElement>('button')); list[clamp(list.indexOf(document.activeElement as HTMLElement) + by, 0, list.length - 1)]?.focus(); }

  // ---- Hands

  private use(device: Device): void {
    if (device === this.device && this.root.classList.contains(`by-${device}`)) return;
    this.device = device;
    for (const one of ['mouse', 'keys', 'pad', 'touch']) this.root.classList.toggle(`by-${one}`, one === device);
    this.tip.hidden = device === 'mouse' || device === 'touch';
  }
  private readonly onBlur = (): void => { this.held.clear(); };
  private readonly onKeyUp = (e: KeyboardEvent): void => { this.held.delete(e.code); };
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (!this.isOpen) return;
    if (/^F\d+$/.test(e.code) || e.ctrlKey || e.metaKey) return;
    // The game hears nothing of it.
    e.stopImmediatePropagation();
    if (isMapKey(e) || e.code === 'Escape') { e.preventDefault(); if (!e.repeat) this.close(); return; }
    const MOVES = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'];
    this.use('keys');
    if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) this.read(); return; }
    if (this.reading) { if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); this.step(1); return; } if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); this.step(-1); return; } if (e.code === 'Enter' || e.code === 'Space') return; }
    if (MOVES.includes(e.code)) { e.preventDefault(); this.held.add(e.code); return; }
    if (e.repeat) return;
    if (e.code === 'Enter' || e.code === 'Space') { if (document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) return; e.preventDefault(); this.act('follow'); }
    else if (e.code === 'KeyX' || e.code === 'KeyE') this.markAt(this.pencil.x, this.pencil.y);
    else if (e.code === 'Delete' || e.code === 'Backspace') this.act(this.chosen?.startsWith('mark-') ? 'erase' : '');
    else if (e.code === 'KeyC') { const pose = this.host.pose(); if (pose) { const at = this.toScreen(pose.x, pose.z); this.x += this.middle - at.x; this.y += innerHeight / 2 - at.y; this.place(); this.pencil = { x: this.middle, y: innerHeight / 2 }; } }
  };
  private buttons(): Set<number> { const out = new Set<number>(); for (const pad of navigator.getGamepads?.() ?? []) if (pad?.connected && pad.mapping === 'standard') for (const [n, button] of pad.buttons.entries()) if (button.value > 0.4) out.add(n); return out; }

  /** Only while it is open: the keys that are held, the gamepad, and the pencil which follows them. */
  private readonly run = (now: number): void => {
    if (!this.isOpen) return;
    this.frame = requestAnimationFrame(this.run);
    const dt = Math.min(0.05, (now - this.last) / 1000), { held } = this;
    this.last = now;
    let mx = Number(held.has('ArrowRight') || held.has('KeyD')) - Number(held.has('ArrowLeft') || held.has('KeyA')), my = Number(held.has('ArrowDown') || held.has('KeyS')) - Number(held.has('ArrowUp') || held.has('KeyW')), mz = Number(held.has('Equal') || held.has('NumpadAdd')) - Number(held.has('Minus') || held.has('NumpadSubtract'));
    const pad = navigator.getGamepads?.().find((one) => one?.connected && one.mapping === 'standard');
    if (pad) {
      const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : v), sx = dead(pad.axes[0]) + dead(pad.axes[2]), sy = dead(pad.axes[1]) + dead(pad.axes[3]), wz = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0), pressed = this.buttons();
      const hit = (n: number) => pressed.has(n) && !this.pads.has(n);
      if (sx || sy || Math.abs(wz) > 0.1 || pressed.size) this.use('pad');
      if (this.reading) { if (hit(12)) this.step(-1); if (hit(13)) this.step(1); if (hit(0)) (document.activeElement as HTMLElement).click(); if (hit(1) || hit(3)) this.read(false); }
      else {
        mx += sx + Number(pressed.has(15)) - Number(pressed.has(14)); my += sy + Number(pressed.has(13)) - Number(pressed.has(12)); mz += wz;
        if (hit(0)) this.act('follow');
        if (hit(2)) this.markAt(this.pencil.x, this.pencil.y);
        if (hit(3)) this.read(true);
        if (hit(1) || hit(8) || hit(10)) { this.pads = pressed; this.close(); return; }
      }
      this.pads = pressed;
    }
    if (mz) { this.zoomBy(Math.exp(mz * dt * 1.7), this.pencil.x, this.pencil.y); }
    if (mx || my) {
      const l = Math.max(1, Math.hypot(mx, my)), { room } = this, { pencil } = this, edge = 90;
      pencil.x += (mx / l) * PAN * dt; pencil.y += (my / l) * PAN * dt;
      const x = clamp(pencil.x, room.x + edge, room.x + room.w - edge), y = clamp(pencil.y, room.y + edge, room.y + room.h - edge);
      if (x !== pencil.x || y !== pencil.y) { const bx = this.x, by = this.y; this.x += x - pencil.x; this.y += y - pencil.y; this.place(); if (bx !== this.x) pencil.x = x; if (by !== this.y) pencil.y = y; pencil.x = clamp(pencil.x, 6, innerWidth - 6); pencil.y = clamp(pencil.y, 6, innerHeight - 6); }
      this.choose(this.pick(pencil.x, pencil.y, 40));
    } else if (this.chosen && !this.tip.hidden) {
      // It leans on what it is close to.
      const at = this.spotted(this.chosen);
      if (at) { const pull = 1 - Math.exp(-dt * 12); this.pencil.x += (at.x + 9 - this.pencil.x) * pull; this.pencil.y += (at.y + 9 - this.pencil.y) * pull; }
    }
    if (!this.tip.hidden) this.tip.style.transform = `translate(${this.pencil.x.toFixed(1)}px, ${this.pencil.y.toFixed(1)}px)`;
  };

  /** What is followed, for whoever shows the way. */
  get target(): ReturnType<typeof target> { return target(this.save); }
  dispose(): void { this.off(); this.close(); removeEventListener('keydown', this.onKey, { capture: true }); removeEventListener('keyup', this.onKeyUp, { capture: true }); removeEventListener('blur', this.onBlur); this.root?.remove(); }
}

/** Two images of the page, or a moment when it draws none. */
const painted = (): Promise<void> => new Promise((done) => { const late = setTimeout(done, 400); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(late); done(); })); });

/** Counted as in prison, by fives. What is not found yet is a dot. */
function sticks(count: number, found: number): string {
  let d = '', dots = '', x = 2;
  for (let k = 0; k < count; k++) {
    if (k && k % 5 === 0) x += 5;
    if (k < found) { if (k % 5 === 4) d += sketch(`M${x - 25} 11L${x - 1} 3`, k + count, 0.5); else d += sketch(`M${x} 1L${x - 0.6} 14`, k * 3 + count, 0.6); } else dots += `M${x} 9h.01`;
    x += 6;
  }
  return `<svg class="hand" width="${x}" height="16" viewBox="0 0 ${x} 16" aria-hidden="true"><path d="${d || 'M0 0'}"/><path d="${dots || 'M0 0'}" opacity=".5"/></svg>`;
}
function boxes(list: boolean[]): string {
  let d = '', fill = '';
  for (const [k, on] of list.entries()) { const x = 1 + k * 15; d += sketch(`M${x} 3L${x + 10} 3L${x + 10} 13L${x} 13Z`, k + 3, 0.5); if (on) fill += sketch(`M${x + 1} 12L${x + 4} 4L${x + 4} 12L${x + 7} 4L${x + 7} 12L${x + 10} 5`, k + 9, 0.6); }
  return `<svg class="hand" width="${list.length * 15}" height="16" viewBox="0 0 ${list.length * 15} 16" aria-hidden="true"><path d="${d}"/><path d="${fill || 'M0 0'}" stroke="#b83a27" stroke-width="2"/></svg>`;
}
