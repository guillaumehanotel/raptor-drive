import type { Car } from './vehicle';

const DEG = Math.PI / 180;
export const REFERENCE_MASS = 2200;

/**
 * How the Ranger drives, and every other vehicle unless its profile says otherwise. The forces are written for a vehicle
 * of REFERENCE_MASS and follow the mass: a lighter one pushes and brakes the same, it is only thrown around more.
 */
export const TUNING = {
  mass: REFERENCE_MASS,       // kg, a real Raptor is ~2 600 kg

  suspensionRest: 0.42,       // m
  suspensionTravel: 0.4,      // m
  bumpStop: 0.1,              // m of extra sink before a hard landing is caught
  bumpStopKeep: 0.3,          // share of the falling speed kept per step past that point
  suspensionStiffness: 24,
  suspensionCompression: 2.2, // damping while compressing
  suspensionRelaxation: 3.0,  // damping while extending
  maxSuspensionForce: 1e6,

  engineForce: 6600,          // N per wheel (four-wheel drive)
  reverseForce: 2600,
  brakeForce: 120,
  handbrakeForce: 160,        // rear wheels only
  idleBrake: 8,               // engine braking
  parkingBrake: 120,          // holds the truck on a slope when nothing is pressed
  sandDrag: 0.9,              // m/s², lost to soft sand whatever the speed
  sandDragSpeed: 0.02,        // 1/s, extra loss per m/s
  power: 1,                   // of the engine, both ways
  launch: 0,                  // share of push added at walking pace, or missing when negative
  topSpeed: 80,               // m/s, where the engine stops pushing: the sand holds the truck well below

  boostSpeed: 93,             // m/s, where the boost stops pushing: drag settles the truck around 300 km/h
  boostPush: 17,              // m/s², whatever the grip of the tires
  boostKick: 9,               // m/s² more when it starts...
  boostKickTime: 0.9,         // ...fading over this many s
  megaBoostSpeed: 146,        // m/s, same after a somersault: drag settles the truck around 500 km/h
  megaBoostPush: 40,          // m/s²
  megaBoostTime: 15,          // s a landed somersault gives
  megaBoostLevel: 1.6,        // how much stronger the effects get (flames, blur, camera)

  rearSteer: false,           // the back wheels turn instead of the front ones
  maxSteer: 0.6,              // rad, at low speed
  cornering: 15,              // m/s², lateral acceleration asked at full lock (sets the lock at speed)
  steerInRate: 4.5,           // 1/s, share of the lock applied per second
  steerOutRate: 9,            // 1/s, the wheel centers faster than it turns
  cornerAssist: 8,            // m/s², extra turn at full lock where the tires saturate on sand (arcade)...
  cornerAssistFrom: 15,       // m/s: none below...
  cornerAssistFull: 35,       // m/s: all of it above
  fastAssist: 0.25,           // m/s² more per m/s above the next speed: the same force would hardly turn a very fast vehicle
  fastAssistFrom: 40,         // m/s

  // Fast over bumps the vehicle would hardly touch the ground: it is held close to it, and steers even in the air.
  hugFrom: 25,                // m/s: free flight below...
  hugFull: 60,                // m/s: held at full strength above
  hugHeight: 5,               // m, let go above
  hugPull: 35,                // m/s², toward the ground
  hugClimb: 14,               // m/s away from the ground: a real jump, left alone until the landing
  leapPull: 16,               // m/s² of extra weight in a fast jump, none during a figure
  podHeight: 60,              // the podracer floats: it follows the relief, up and down, from much higher
  podPull: 110,
  podFall: 30,                // m/s, no faster toward the ground
  airTurnFrom: 32,            // m/s: in the air the steering rolls the vehicle below...
  airTurnFull: 48,            // m/s: and turns it above

  frictionSlip: 1.6,          // grip limit
  sideGrip: 0.16,             // share of the sideways speed cancelled per step: sand gives a little
  sideGripFirm: 0.32,         // same on rock, salt and gravel
  asphaltGrip: 0.22,          // share of grip gained on asphalt...
  mudGrip: 0.38,              // ...and lost in mud
  mudDrag: 1.6,               // times the sand drag, added in mud
  firmGroundDrag: 0.25,       // share of the sand drag left on hard ground
  maxGroundTilt: 35 * DEG,    // steeper ground (cliffs) is not used to orient the truck
  climbSlope: 0.72,           // upward part of the ground normal: full traction above (about 44°)
  wallSlope: 0.6,             // no traction below (about 53°)
  sideGripStill: 1.0,         // same near standstill, so the truck does not creep down a slope
  sideGripSliding: 0.012,     // same, sliding

  driftMinSpeed: 7,           // m/s
  driftMinSteer: 0.2,         // share of the lock needed to start or leave a slide
  driftAngle: 28 * DEG,       // nose angle held with no steering
  driftAngleIn: 50 * DEG,     // steering into the slide
  driftAngleOut: 8 * DEG,     // counter-steering
  driftIn: 1.3,               // 1/s, how fast the grip lets go: the angle builds up with it
  driftOut: 1.8,              // 1/s, how fast it comes back
  driftFollow: 3.5,           // 1/s, how fast the nose goes to the wanted angle
  driftAssist: 10,            // 1/s, strength of the spin-out protection
  driftMaxYawRate: 2.3,       // rad/s
  driftCurve: 8,              // m/s², how tightly a slide turns with no steering
  driftCurveIn: 17,           // steering into the slide
  driftCurveOut: 0,           // counter-steering
  driftEngine: 0.42,          // share of the engine force, so a held slide settles at a steady speed

  airSpin: 1,                 // times the speed of the figures (FREE in handling.ts)
  airDelay: 0.08,             // s without any wheel on the ground
  airNoseDown: 6 * DEG,       // tilts are relative to the slope below
  airNoseUp: 20 * DEG,
  airRoll: 18 * DEG,
  airStiffness: 14,
  airDamping: 5,
  airSpinStop: 9,             // 1/s, a truck that takes off mid-slide keeps its angle instead of spinning
  // The body on its springs, for the eye only (body-lean.ts). For a two-wheeler, `leanRoll` is how far it lies down.
  leanRoll: 1,
  leanPitch: 1,
  leanBounce: 1,
  leanFrequency: 1.5,         // Hz
  leanDamping: 0.42,          // under 1: one visible swing back after a turn or a stop

  landingSlide: 0.5,          // grip given up on touchdown, so a crooked landing slides instead of flipping
};

export type Tuning = typeof TUNING;

const POD = REFERENCE_MASS / 1500; // its forces were tuned at its own mass

/** Only what sets a vehicle apart. Try values with tools/test-vehicles.mjs. */
export const PROFILES: Partial<Record<Car, Partial<Tuning>>> = {
  // Sure-footed family car: flat, well braked, lost in deep sand.
  peugeot: {
    mass: 1350, power: 0.95, topSpeed: 78, brakeForce: 155, cornering: 17, cornerAssist: 10, steerInRate: 5.5,
    suspensionStiffness: 28, leanRoll: 0.7, leanPitch: 0.8, sandDrag: 1.3, mudDrag: 2.4, sideGripFirm: 0.42, asphaltGrip: 0.4,
    driftAngle: 20 * DEG, driftAngleIn: 36 * DEG, driftOut: 3, boostSpeed: 90,
  },
  // Goes anywhere, in no hurry: sand, mud and steep rock hardly slow it down.
  landcruiser: {
    mass: 2700, power: 0.85, launch: 0.5, topSpeed: 47, brakeForce: 105, cornering: 12.5, cornerAssist: 7, steerInRate: 3.4,
    sandDrag: 0.4, sandDragSpeed: 0.014, mudDrag: 0.4, mudGrip: 0.08, climbSlope: 0.62, wallSlope: 0.5,
    suspensionStiffness: 20, suspensionTravel: 0.5, leanRoll: 1.35, leanPitch: 1.3, leanFrequency: 1.15,
    driftAngle: 22 * DEG, driftAngleIn: 40 * DEG, boostPush: 13, boostKick: 6, boostSpeed: 80,
  },
  // Pete's: a heavy front, a light tail that comes round gladly, springs of another age.
  oldtimer: {
    mass: 1900, power: 0.86, launch: 0.4, topSpeed: 50, brakeForce: 100, cornering: 13.5, cornerAssist: 7.5, steerInRate: 4,
    sandDrag: 0.5, sandDragSpeed: 0.015, mudDrag: 0.55, mudGrip: 0.06, climbSlope: 0.58, wallSlope: 0.46,
    suspensionStiffness: 19, suspensionTravel: 0.48, leanRoll: 1.5, leanPitch: 1.5, leanBounce: 1.3, leanFrequency: 1.3, leanDamping: 0.3,
    driftAngle: 26 * DEG, driftAngleIn: 46 * DEG, boostPush: 13, boostKick: 7, boostSpeed: 82,
  },
  // A wasp: darts, wobbles, slides for nothing.
  tuktuk: {
    mass: 450, power: 0.62, topSpeed: 32, brakeForce: 100, maxSteer: 0.75, cornering: 15, steerInRate: 9, steerOutRate: 14,
    suspensionStiffness: 26, suspensionCompression: 1.2, suspensionRelaxation: 1.4, leanRoll: 1.7, leanPitch: 2, leanBounce: 1.6, leanFrequency: 2.1, leanDamping: 0.16,
    driftMinSpeed: 5, driftIn: 2.6, driftAngle: 34 * DEG, driftAngleIn: 58 * DEG, hugPull: 20, airSpin: 1.3, boostSpeed: 78, boostKick: 14,
  },
  // Weighs nothing: slow, then flies and spins.
  verona: {
    mass: 180, power: 0.34, launch: 0.3, topSpeed: 19, brakeForce: 75, maxSteer: 0.7, cornering: 14, cornerAssist: 14, cornerAssistFrom: 6, cornerAssistFull: 16, steerInRate: 8, steerOutRate: 14,
    hugPull: 8, leapPull: 2, airSpin: 1.8, leanRoll: 1.1, boostPush: 11, boostKick: 3, boostSpeed: 70,
  },
  // A boat with curtains: everything comes late, and it keeps rolling.
  vw: {
    mass: 1500, power: 0.7, launch: -0.2, topSpeed: 45, brakeForce: 85, idleBrake: 2, sandDragSpeed: 0.016, cornering: 11, cornerAssist: 5.5, steerInRate: 2.4, steerOutRate: 5,
    suspensionStiffness: 16, suspensionTravel: 0.5, suspensionCompression: 1.4, suspensionRelaxation: 1.7,
    leanRoll: 1.9, leanPitch: 1.7, leanBounce: 1.4, leanFrequency: 0.8, leanDamping: 0.28,
    driftAngle: 24 * DEG, driftAngleIn: 40 * DEG, boostPush: 12, boostKick: 4, boostSpeed: 78,
  },
  // Glides over any ground, faster and faster, but its turns are decided long before.
  teemto: {
    mass: 1500, power: 1.8 * POD, launch: -0.35, topSpeed: 180, brakeForce: 100 * POD, handbrakeForce: 160 * POD, idleBrake: 3 * POD, parkingBrake: 120 * POD,
    sandDrag: 0.5, firmGroundDrag: 0.8, mudDrag: 0, mudGrip: 0, asphaltGrip: 0, sideGrip: 0.2, sideGripFirm: 0.2,
    cornering: 13, steerInRate: 2.8, steerOutRate: 5, driftAngle: 32 * DEG, driftOut: 1.2, boostKick: 14, boostSpeed: 198, megaBoostSpeed: 230,
  },
  // Looks like a joke, drives like nothing else.
  multipla: {
    mass: 1400, power: 1.05, launch: 0.35, topSpeed: 60, brakeForce: 200, cornering: 17, cornerAssist: 10.5, steerInRate: 5, sideGrip: 0.24,
    leanRoll: 1.5, driftAngle: 18 * DEG, driftAngleIn: 32 * DEG, driftOut: 3.2, landingSlide: 0.2, boostPush: 27, boostKick: 14, boostSpeed: 98,
  },
  // A toy: light, eager, flat on its big wheels, and it swings its tail as soon as it is asked.
  barbie: {
    mass: 1150, power: 1.15, launch: 0.2, topSpeed: 76, brakeForce: 155, cornering: 18, cornerAssist: 10.5, steerInRate: 6.5, steerOutRate: 11, suspensionStiffness: 28, suspensionTravel: 0.32,
    leanRoll: 0.75, leanPitch: 1.1, leanFrequency: 1.9, driftIn: 2, driftAngle: 30 * DEG, driftAngleIn: 52 * DEG, driftOut: 2.4, airSpin: 1.25, boostPush: 20, boostKick: 13, boostSpeed: 98,
  },
  // Queen of the slide: slow to answer, then sideways for as long as you like.
  impala: {
    mass: 2000, topSpeed: 86, brakeForce: 95, cornering: 12, cornerAssist: 6.5, steerInRate: 2.9, suspensionStiffness: 18, suspensionTravel: 0.45, suspensionCompression: 1.6, suspensionRelaxation: 2,
    leanRoll: 1.5, leanPitch: 1.8, leanFrequency: 1, leanDamping: 0.32, driftIn: 2, driftOut: 1, driftAngle: 40 * DEG, driftAngleIn: 62 * DEG, driftAngleOut: 14 * DEG, driftEngine: 0.62, driftCurveIn: 15, boostKick: 11,
  },
  // Swallows the dunes: stays on them, whatever the speed.
  sandshark: {
    mass: 1100, power: 1.2, topSpeed: 82, sandDrag: 0.35, mudDrag: 0.9, sideGrip: 0.25, cornerAssist: 9.5,
    suspensionStiffness: 20, suspensionTravel: 0.6, suspensionCompression: 3.2, suspensionRelaxation: 4, leanBounce: 0.6, leanRoll: 0.8,
    hugPull: 60, hugHeight: 7, hugClimb: 20, leapPull: 26, landingSlide: 0.15, driftAngle: 24 * DEG, boostSpeed: 97,
  },
  // Refuses to stay down: any bump is a ramp.
  hopper: {
    mass: 1000, launch: 0.2, topSpeed: 70, sandDrag: 0.7, suspensionStiffness: 18, suspensionTravel: 0.55, suspensionCompression: 1.2, suspensionRelaxation: 1.1,
    hugPull: 5, leapPull: 0, hugClimb: 8, airSpin: 1.6, landingSlide: 0.2, bumpStopKeep: 0.1, leanBounce: 1.7, leanDamping: 0.28, leanRoll: 1.3, boostSpeed: 90,
  },
  // Nothing at first, then it never stops pulling.
  delorean: {
    mass: 1250, power: 0.95, launch: -0.25, topSpeed: 80, brakeForce: 110, cornering: 14, steerInRate: 4, suspensionStiffness: 27, leanRoll: 0.7, leanPitch: 1.3,
    airSpin: 1.2, leapPull: 6, driftAngle: 30 * DEG, boostPush: 12, boostKick: 0, boostSpeed: 116,
  },
  // Leans like a ship, nods at every pedal, bounces for a while. Hard to upset all the same.
  citroen: {
    mass: 800, power: 0.5, topSpeed: 42, brakeForce: 80, cornering: 13.5, steerInRate: 3.8, sandDrag: 0.65,
    suspensionStiffness: 13, suspensionTravel: 0.55, suspensionCompression: 1.2, suspensionRelaxation: 1.2,
    leanRoll: 1.55, leanPitch: 2.2, leanBounce: 1.8, leanFrequency: 0.95, leanDamping: 0.18, driftAngle: 24 * DEG, boostPush: 11, boostKick: 5, boostSpeed: 80,
  },
  // Lies down in the turns, shoots out of them. Its narrow tires let go early: the turn comes from the assistance.
  sv650: {
    mass: 320, power: 1.4, topSpeed: 82, brakeForce: 165, cornering: 14.5, cornerAssist: 19, cornerAssistFrom: 8, cornerAssistFull: 24, steerInRate: 8, steerOutRate: 13, sandDrag: 1.2,
    leanRoll: 1.35, hugPull: 24, airSpin: 1.35, driftAngle: 24 * DEG, boostPush: 22, boostKick: 13, boostSpeed: 96,
  },
  // A rally kart: turns before you think of it.
  gti: {
    mass: 1000, power: 1.2, launch: 0.25, topSpeed: 66, brakeForce: 175, cornering: 22, cornerAssist: 13, steerInRate: 9, steerOutRate: 13,
    suspensionStiffness: 34, suspensionTravel: 0.32, leanRoll: 0.55, leanPitch: 0.7, leanFrequency: 2.2, driftMinSpeed: 5, driftIn: 2.6, driftOut: 3.4, driftAngle: 26 * DEG, driftAngleIn: 44 * DEG, driftCurveIn: 21,
    boostKick: 12, boostSpeed: 92,
  },
  // Lives sideways: a flick of the wheel and it goes, wide open, and swaps sides just as fast. The turbo comes late, then all at once.
  nissan: {
    mass: 1200, power: 1.1, launch: -0.12, topSpeed: 76, brakeForce: 145, cornering: 16.5, cornerAssist: 9, steerInRate: 7, steerOutRate: 12, sandDrag: 1.15, asphaltGrip: 0.34,
    suspensionStiffness: 33, suspensionTravel: 0.3, leanRoll: 0.65, leanPitch: 0.9, leanFrequency: 1.9,
    driftMinSpeed: 5, driftMinSteer: 0.1, driftIn: 3.6, driftOut: 2.6, driftAngle: 42 * DEG, driftAngleIn: 64 * DEG, driftAngleOut: 2 * DEG, driftFollow: 5.5, driftMaxYawRate: 3, driftCurve: 11, driftCurveIn: 20, driftEngine: 0.75,
    boostPush: 20, boostKick: 15, boostSpeed: 95,
  },
  // Spins around on the spot: its back wheels steer.
  forklift: {
    mass: 3200, power: 0.6, launch: 1.2, topSpeed: 26, brakeForce: 110, rearSteer: true, maxSteer: 1.15, cornering: 13, cornerAssist: 6, steerInRate: 6, sandDrag: 1.1,
    suspensionStiffness: 36, suspensionTravel: 0.22, leanRoll: 0.35, leanPitch: 1.4, driftAngle: 36 * DEG, driftAngleIn: 60 * DEG, airSpin: 0.9, boostPush: 10, boostKick: 6, boostSpeed: 70,
  },
  // A building on wheels: slow to start, to turn and to stop, and nothing stops it. The boom sways behind the turns.
  boomlift: {
    mass: 4500, power: 0.55, launch: 0.5, topSpeed: 24, brakeForce: 55, idleBrake: 3, cornering: 9.5, cornerAssist: 4.5, steerInRate: 2, steerOutRate: 3.5, mudDrag: 0.7,
    suspensionStiffness: 30, leanRoll: 0.8, leanPitch: 1.2, leanFrequency: 0.65, leanDamping: 0.25, driftIn: 0.7, driftOut: 1, driftAngle: 20 * DEG, driftAngleIn: 34 * DEG,
    airSpin: 0.85, hugPull: 50, leapPull: 26, boostPush: 8, boostKick: 2, boostSpeed: 68,
  },
};

/** The stronger boost follows the plain one, never past what the Ranger reaches: the desert has to load in time. */
export function tuningOf(car: Car): Tuning {
  const own = { ...TUNING, ...PROFILES[car] };
  if (PROFILES[car]?.megaBoostSpeed) return own;
  own.megaBoostSpeed = Math.min(TUNING.megaBoostSpeed, TUNING.megaBoostSpeed * own.boostSpeed / TUNING.boostSpeed);
  own.megaBoostPush = TUNING.megaBoostPush * own.boostPush / TUNING.boostPush;
  return own;
}
