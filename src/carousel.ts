import { NAMES } from './cars';
import { RATED, RATINGS } from './ratings';
import type { Car } from './vehicle';

const LINGER = 120; // ms on a card: the mouse crosses the others on its way
const NOTCH = { travel: 50, pause: 110 }; // px of wheel per vehicle, then ms: a trackpad sends a long tail
const twoDigits = (n: number) => String(n).padStart(2, '0');
const $ = (id: string) => document.getElementById(id)!;

/** The two rows of vehicles at the bottom of the title screen. The game decides when a chosen one appears. */
export class Carousel {
  /** The highlighted vehicle: it may still be loading. */
  selected: Car;
  /** The one under the mouse, which will probably be chosen. */
  aimed: Car | null = null;
  private readonly strip = $('garage-strip');
  private readonly cards = new Map<Car, HTMLButtonElement>();
  private readonly ratings = RATED.map((label) => {
    const item = document.createElement('li');
    item.role = 'img';
    item.textContent = label;
    return item;
  });

  constructor(private readonly cars: readonly Car[], current: Car, private readonly choose: (car: Car, direction: number) => void) {
    this.selected = current;
    $('car-ratings').append(...this.ratings);
    let lingering = 0;
    for (const car of cars) {
      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.car = car;
      card.ariaLabel = NAMES[car].full;
      const image = new Image(320, 160);
      image.src = `${import.meta.env.BASE_URL}thumbnails/${car}.webp`;
      image.alt = '';
      image.draggable = false;
      const name = document.createElement('span');
      name.textContent = NAMES[car].short;
      const waiting = document.createElement('i');
      waiting.className = 'chevrons';
      waiting.append(...Array.from({ length: 3 }, () => document.createElement('i')));
      card.append(image, waiting, name);
      card.addEventListener('click', () => this.pick(car, Math.sign(cars.indexOf(car) - cars.indexOf(this.selected))));
      card.addEventListener('pointerenter', () => { lingering = window.setTimeout(() => { this.aimed = car; }, LINGER); });
      card.addEventListener('pointerleave', () => { clearTimeout(lingering); this.aimed = null; });
      this.cards.set(car, card);
      this.strip.append(card);
    }
    $('garage-previous').addEventListener('click', () => this.step(-1));
    $('garage-next').addEventListener('click', () => this.step(1));

    const root = $('garage');
    // The mouse leaves the focus on "Mode Libre": Enter starts right after a choice.
    root.addEventListener('pointerdown', (e) => e.preventDefault());
    let travel = 0, last = 0;
    root.addEventListener('wheel', (e) => {
      e.preventDefault();
      const now = performance.now();
      if (now - last < NOTCH.pause) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (Math.abs(travel) < (e.deltaMode ? 1 : NOTCH.travel)) return;
      this.step(Math.sign(travel));
      travel = 0;
      last = now;
    }, { passive: false });
    this.strip.style.setProperty('--columns', String(Math.ceil(cars.length / 2)));
    this.select(current);
    new ResizeObserver(() => this.reveal()).observe(this.strip); // also when it first appears
  }

  /** The next or previous vehicle, around the ends. */
  step(direction: number): void {
    const { cars } = this;
    this.pick(cars[(cars.indexOf(this.selected) + direction + cars.length) % cars.length], direction);
  }

  private pick(car: Car, direction: number): void {
    if (car !== this.selected) this.choose(car, direction);
  }

  select(car: Car): void {
    const focused = this.strip.contains(document.activeElement);
    this.selected = car;
    for (const [id, card] of this.cards) {
      card.ariaPressed = String(id === car);
      card.tabIndex = id === car ? 0 : -1;
    }
    if (focused) this.cards.get(car)!.focus({ preventScroll: true });
    this.reveal();
    $('car-name').textContent = NAMES[car].full;
    const notes = RATINGS[car];
    $('car-ratings').hidden = !notes;
    notes?.forEach((note, i) => {
      this.ratings[i].style.setProperty('--note', String(note / 10));
      this.ratings[i].ariaLabel = `${RATED[i]} ${note} sur 10`;
    });
    $('car-count').textContent = `${twoDigits(this.cars.indexOf(car) + 1)} / ${twoDigits(this.cars.length)}`;
  }

  /** On a phone the vehicles are on one line, wider than the screen. */
  private reveal(): void {
    const { strip } = this, card = this.cards.get(this.selected)!;
    if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: card.offsetLeft - strip.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
  }

  /** The vehicle being waited for, if any. */
  busy(car: Car | null): void {
    for (const [id, card] of this.cards) card.ariaBusy = String(id === car);
    if (car) this.mark(car, false);
  }

  /** It could not be loaded: its card offers to try again. */
  mark(car: Car, failed: boolean): void {
    const card = this.cards.get(car)!;
    card.classList.toggle('failed', failed);
    card.lastElementChild!.textContent = failed ? 'Réessayer' : NAMES[car].short;
    card.ariaLabel = failed ? `${NAMES[car].full}, échec du chargement, réessayer` : NAMES[car].full;
  }
}
