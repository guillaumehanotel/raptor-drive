/** What sets an engine and its gearbox apart, for the sound and the rev counter. The arcade physics keeps its own push. */
export interface MotorSpec {
  /** rpm at rest. */
  idle: number;
  /** rpm where the red zone starts. */
  redline: number;
  /** Only their spread matters: drivetrain.ts sets the final drive from the speed of the vehicle. */
  ratios: readonly number[];
  reverse: number;
  /** m, of the wheels. */
  radius: number;
}

export const MOTORS = {
  ranger: { idle: 680, redline: 6000, ratios: [4.696, 2.985, 2.146, 1.769, 1.52, 1.275, 1, 0.854, 0.689, 0.636], reverse: 4.866, radius: 0.4675 },
  peugeot: { idle: 825, redline: 6000, ratios: [4.1, 2.37, 1.56, 1.16, 0.86, 0.67], reverse: 3.7, radius: 0.326 },
  landcruiser: { idle: 700, redline: 4200, ratios: [4.1, 2.35, 1.52, 1.12, 0.88], reverse: 4, radius: 0.4 },
  multipla: { idle: 850, redline: 4500, ratios: [3.9, 2.24, 1.44, 1.03, 0.77], reverse: 3.9, radius: 0.31 },
  impala: { idle: 640, redline: 5500, ratios: [2.48, 1.48, 1], reverse: 2.08, radius: 0.338 },
  batmobile: { idle: 720, redline: 6500, ratios: [3.1, 2.1, 1.55, 1.2, 0.96, 0.76], reverse: 3, radius: 0.66 },
  delorean: { idle: 870, redline: 6000, ratios: [3.36, 2.06, 1.38, 1.06, 0.82], reverse: 3.18, radius: 0.32 },
  gti: { idle: 900, redline: 6800, ratios: [2.92, 1.85, 1.36, 1.07, 0.87], reverse: 3.33, radius: 0.279 },
  nissan: { idle: 850, redline: 7200, ratios: [3.32, 1.9, 1.31, 1, 0.76], reverse: 3.38, radius: 0.311 },
  // The last gear of these two only serves the boost: without it, they would drone at half their revs flat out.
  vw: { idle: 790, redline: 4500, ratios: [4.6, 2.75, 1.72, 0.89], reverse: 4.6, radius: 0.338 },
  tuktuk: { idle: 1280, redline: 5500, ratios: [5.2, 2.75, 1.6, 1], reverse: 5.2, radius: 0.302 },
  citroen: { idle: 780, redline: 5850, ratios: [5.2, 2.8, 1.85, 1.32], reverse: 5.2, radius: 0.306 },
  sandshark: { idle: 1050, redline: 6500, ratios: [3.4, 2.1, 1.5, 1.14, 0.92], reverse: 3.4, radius: 0.53 },
  hopper: { idle: 860, redline: 7800, ratios: [3.3, 2.05, 1.45, 1.1, 0.88], reverse: 3.2, radius: 0.565 },
  sv650: { idle: 1250, redline: 10500, ratios: [2.46, 1.78, 1.38, 1.13, 0.96, 0.85], reverse: 2.46, radius: 0.315 },
  forklift: { idle: 760, redline: 2800, ratios: [4.4, 2.3], reverse: 4.4, radius: 0.319 },
  boomlift: { idle: 920, redline: 2600, ratios: [4.2, 2.2], reverse: 4.2, radius: 0.37 },
  teemto: { idle: 990, redline: 5900, ratios: [1], reverse: 1, radius: 0.47 },
  verona: { idle: 0, redline: 6000, ratios: [1], reverse: 1, radius: 0.355 },
} satisfies Record<string, MotorSpec>;

export type Motor = keyof typeof MOTORS;

/** rpm where the ignition cuts. */
export const limiterOf = (motor: Motor): number => MOTORS[motor].redline * 1.025;

/** 0 at rest, 1 at the red line: how high an engine sings, whatever its size. */
export const revsOf = (motor: Motor, rpm: number): number => {
  const { idle, redline } = MOTORS[motor];
  return Math.min(1, Math.max(0, (rpm - idle) / (redline - idle)));
};
