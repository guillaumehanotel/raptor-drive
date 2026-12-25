import type { Invitation } from '../control-hints';
import type { Cap } from '../help-actions';
import { engrave } from '../help-drawings';
import { setHidden, setText } from '../svg';
import { onTap } from '../touch';

/** The one line beside Pete: what cannot wait, with its key, or something to know. */
export class Prompt {
  private readonly box = document.getElementById('prompt')!;
  private readonly key = this.box.querySelector('kbd')!;
  private readonly label = document.getElementById('prompt-label')!;
  private cap: Cap | null = null;
  private message = '';
  private left = 0;

  constructor(press: () => void) { onTap(this.box, press); }

  /** Something to know, for a moment, in place of the offer. */
  say(message: string, time = 2): void {
    this.message = message;
    this.left = time;
  }

  /** What was said no longer holds. */
  hush(): void { this.left = 0; }

  offer(invitation: Invitation | null, dt: number): void {
    this.left -= dt;
    const saying = this.left > 0;
    setHidden(this.box, !saying && !invitation);
    if (!saying && !invitation) return; // it fades as it was
    this.box.classList.toggle('said', saying);
    if (saying) { setText(this.label, this.message); return; }
    const { cap, label, action } = invitation!;
    if (cap !== this.cap) {
      this.cap = cap;
      if (cap.icon) this.key.innerHTML = cap.icon; else engrave(this.key, cap.short ?? cap.text);
    }
    this.box.classList.toggle('door', action.id === 'enter' || action.id === 'exit');
    setText(this.label, label);
  }
}
