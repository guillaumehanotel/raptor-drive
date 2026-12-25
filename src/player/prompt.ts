import { setHidden, setText } from '../svg';
import { onTap } from '../touch';

/** The one line that says what the door button does here, and only when it does something. */
export class Prompt {
  private readonly box = document.getElementById('prompt')!;
  private readonly label = document.getElementById('prompt-label')!;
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

  offer(text: string | null, dt: number): void {
    this.left -= dt;
    const saying = this.left > 0;
    setHidden(this.box, !saying && !text);
    if (!saying && !text) return; // it fades as it was
    this.box.classList.toggle('said', saying);
    setText(this.label, saying ? this.message : text!);
  }
}
