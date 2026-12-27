import offIcon from '@tabler/icons/outline/volume-off.svg?raw';
import type { GameAudio } from './audio';

const KEY = 'KeyB';

/** Everything silent at once: a key, an entry of the pause, a setting. A sign stays on the screen meanwhile, or the game would seem broken. */
export class Mute {
  private readonly sign = document.createElement('div');
  private readonly entry = document.getElementById('pause-sound')!;
  private readonly value = document.getElementById('pause-sound-value')!;
  private readonly radios = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="sound"]'));

  constructor(private readonly audio: GameAudio) {
    this.sign.id = 'muted';
    this.sign.innerHTML = offIcon;
    this.sign.setAttribute('role', 'img');
    this.sign.ariaLabel = 'Son coupé';
    document.body.append(this.sign);
    window.addEventListener('keydown', (e) => {
      if (e.code === KEY && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) audio.mute(!audio.muted);
    });
    this.entry.addEventListener('click', () => audio.mute(!audio.muted));
    for (const radio of this.radios) radio.addEventListener('change', () => { if (radio.checked) audio.mute(radio.value === 'off'); });
    audio.onMute = () => this.draw();
    this.draw();
  }

  private draw(): void {
    const { muted } = this.audio;
    this.sign.hidden = !muted;
    this.entry.ariaChecked = String(!muted);
    this.value.textContent = muted ? 'Coupé' : 'Activé';
    for (const radio of this.radios) radio.checked = (radio.value === 'off') === muted;
  }
}
