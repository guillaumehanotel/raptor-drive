import type { Near } from '../canton/sites';
import type { Stage } from '../labs/stage';
import { lampPower, Mood } from '../architecture/material';
import { deck } from './plan';
import { Quarter } from './quarter';

/** La Corolle in the open country: raised when one comes near, taken down when one is gone. */
export class Arrival implements Near {
  readonly mood = new Mood().set({ uGrime: 0.2, uSandy: 0.12, uMoss: 0.3, uGrow: 1, uLife: 1 });
  private quarter: Quarter | null = null;
  private readonly passer: { at: Stage['focus']; velocity: Stage['focus']; driving: boolean };
  private constructor(private readonly stage: Stage) { this.passer = { at: stage.focus.clone(), velocity: stage.focus.clone().set(0, 0, 0), driving: false }; }

  static async raise(stage: Stage): Promise<Arrival> {
    const self = new Arrival(stage), quarter = (self.quarter = await Quarter.open(self.mood, stage.world));
    await quarter.light();
    // Its materials are ready before it is shown: a town that appears never holds an image back.
    quarter.group.visible = false;
    stage.scene.add(quarter.group);
    stage.ground.decks.push(deck);
    return self;
  }
  get triangles(): number { return this.quarter?.triangles ?? 0; }
  get town(): Quarter { return this.quarter!; }
  show(on: boolean): void { this.quarter!.group.visible = on; }
  update(dt: number): void {
    const { stage, passer, quarter, mood: { uniforms: { uClock, uPower } } } = this, { daylight } = stage;
    uClock.value = (uClock.value + dt) % 3600;
    uPower.value = lampPower(daylight.hour, daylight.night);
    if (!quarter?.group.visible) return;
    quarter.watch(stage.camera);
    passer.velocity.copy(stage.focus).sub(passer.at).divideScalar(Math.max(dt, 1e-3));
    passer.at.copy(stage.focus);
    passer.driving = stage.mode === 'drive';
    quarter.crowd.update(dt, stage.camera, daylight.hour, stage.mode === 'orbit' ? null : passer);
  }
  settle(): void { this.quarter?.watch(this.stage.camera); }
  dispose(): void {
    const { decks } = this.stage.ground, k = decks.indexOf(deck);
    if (k >= 0) decks.splice(k, 1);
    this.quarter?.dispose();
    this.quarter = null;
  }
}
