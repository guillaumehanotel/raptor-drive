const TRAVEL = 11; // px of drag per step
const SWEEP = 270; // degrees from silent to full

/** Draws a rotary knob over a range input, which keeps the value, the keyboard and the screen readers. */
export function addKnob(input: HTMLInputElement): void {
  const steps = Number(input.max);
  const angle = (value: number) => (value / steps - 0.5) * SWEEP;
  const marks = Array.from({ length: steps + 1 }, (_, i) => `<path d="M0-27V-23" transform="rotate(${angle(i)})"/>`).join('');
  const knob = document.createElement('div');
  knob.className = 'knob';
  knob.innerHTML = `<svg viewBox="-30 -30 60 60" aria-hidden="true"><g class="marks">${marks}</g><circle class="skirt" r="19.5"/><circle class="cap" r="15.5"/><path class="pointer" d="M0-18V-8"/></svg>`;
  input.after(knob);
  const lights = Array.from(knob.querySelectorAll('.marks path'));
  const pointer = knob.querySelector<SVGElement>('.pointer')!;

  const draw = () => {
    const value = input.valueAsNumber;
    pointer.style.rotate = `${angle(value)}deg`;
    lights.forEach((light, i) => light.classList.toggle('on', i <= value && value > 0));
  };
  const turn = (value: number) => {
    const before = input.value;
    input.value = String(value); // the input clamps it
    if (input.value !== before) input.dispatchEvent(new Event('input'));
  };
  input.addEventListener('input', draw);
  draw();

  let start: { y: number; value: number } | null = null;
  knob.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    knob.setPointerCapture(e.pointerId);
    start = { y: e.clientY, value: input.valueAsNumber };
  });
  knob.addEventListener('pointermove', (e) => { if (start) turn(start.value + Math.round((start.y - e.clientY) / TRAVEL)); });
  knob.addEventListener('lostpointercapture', () => { start = null; });
  knob.addEventListener('wheel', (e) => {
    e.preventDefault();
    turn(input.valueAsNumber - Math.sign(e.deltaY));
  }, { passive: false });
}
