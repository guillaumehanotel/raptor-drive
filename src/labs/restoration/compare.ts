import type { Relay } from '../../relay';
import type { Renewal } from '../contract';
import type { Stage } from '../stage';
import './compare.css';

const settle = (ms: number) => new Promise((next) => setTimeout(next, ms));

/** The same place, from the same eye: two pictures taken one after the other, and an edge to slide between them. */
export async function compare(stage: Stage, relay: Relay, frame: () => void): Promise<void> {
  const before = { work: structuredClone(relay.work), hour: stage.daylight.hour }, pictures: string[] = [];
  document.getElementById('compare')?.remove();
  frame();
  for (const [state, hour] of [[0, 15.8], [3, 19.25]] as [Renewal, number][]) {
    relay.jump(state);
    stage.daylight.hour = hour;
    stage.ground.follow(stage.camera.position, 999);
    await settle(700);
    // The drawing is only kept until the end of its image.
    await new Promise<void>((done) => { const part = { update() { stage.remove(part); queueMicrotask(() => { stage.renderer.render(stage.scene, stage.camera); pictures.push(stage.renderer.domElement.toDataURL('image/jpeg', 0.92)); done(); }); } }; stage.add(part); });
  }
  relay.resume(before.work);
  stage.daylight.hour = before.hour;

  const box = document.createElement('div'), [dry, alive] = pictures.map((src) => { const image = new Image(); image.src = src; image.alt = ''; return image; });
  box.id = 'compare';
  const slider = document.createElement('input'), close = document.createElement('button'), edge = document.createElement('i');
  Object.assign(slider, { type: 'range', min: '0', max: '100', step: '0.1', value: '50', ariaLabel: 'Avant ou après' });
  close.type = 'button';
  close.textContent = 'Fermer';
  const slide = () => box.style.setProperty('--at', `${slider.value}%`);
  slider.addEventListener('input', slide);
  const leave = () => { box.remove(); removeEventListener('keydown', escape); };
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') leave(); };
  addEventListener('keydown', escape);
  close.addEventListener('click', leave);
  box.append(alive, dry, edge, slider, close);
  slide();
  document.body.append(box);
  slider.focus();
}
