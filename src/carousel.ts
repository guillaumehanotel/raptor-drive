import { NAMES } from './cars';
import type { Car } from './vehicle';

const NOTCH = { travel: 50, pause: 110 }; // px of wheel per vehicle, then ms: a trackpad sends a long tail
const twoDigits = (n: number) => String(n).padStart(2, '0');
const $ = (id: string) => document.getElementById(id)!;

/** The strip of vehicles at the bottom of the title screen. The game decides when a chosen one appears. */
export class Carousel {
  /** The highlighted vehicle: it may still be loading. */
  selected: Car;
  private readonly strip = $('garage-strip');
  private readonly cards = new Map<Car, HTMLButtonElement>();

  constructor(private readonly cars: readonly Car[], current: Car, private readonly choose: (car: Car, direction: number) => void) {
    this.selected = current;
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
      card.append(image, name);
      card.addEventListener('click', () => this.pick(car, Math.sign(cars.indexOf(car) - cars.indexOf(this.selected))));
      this.cards.set(car, card);
      this.strip.append(card);
    }
    $('garage-previous').addEventListener('click', () => this.step(-1));
    $('garage-next').addEventListener('click', () => this.step(1));

    const root = $('garage');
    // The mouse leaves the focus on "Jouer": Enter starts right after a choice.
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
    window.addEventListener('resize', () => this.center(false));
    this.select(current);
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
    $('car-name').textContent = NAMES[car].full;
    $('car-count').textContent = `${twoDigits(this.cars.indexOf(car) + 1)} / ${twoDigits(this.cars.length)}`;
    this.center(true);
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

  center(smooth: boolean): void {
    const { strip } = this;
    const card = this.cards.get(this.selected)!;
    const still = !smooth || matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({ left: card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2, behavior: still ? 'instant' : 'smooth' });
  }
}
