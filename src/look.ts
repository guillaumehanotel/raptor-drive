/**
 * The look of the desert, in one place: the colours of the sky and of the light hour by hour, what each desert does to
 * its air, the shade, the haze and the final grade. The daylight, the sky and the tone curve read `look`; the
 * environment lab (`?environment-lab`) changes it while the game runs. No three.js here.
 *
 * `?look=<name>` picks one of LOOKS. To change the look of the game, this is the file to edit.
 */

/** Multiplies a colour, channel by channel: 1 leaves it as it is. */
export type Tint = [number, number, number];

export const MOOD_COLORS = ['zenith', 'middle', 'haze', 'light', 'near', 'far', 'ember', 'belt', 'cloudNear', 'cloudFar'] as const;
export type MoodColor = (typeof MOOD_COLORS)[number];

/** The sky and the light when the sun stands `at` degrees above the horizon. Colours are sRGB numbers; what each paints is told in sky.ts. */
export type Mood = Record<MoodColor, number> & {
  at: number;
  sun: number; // intensity
  bounce: number; // how bright the ground is, 1 = in the afternoon
};

/** What one desert does to the air above it. */
export interface Air {
  sky: Tint; // on the upper sky
  haze: Tint; // on the horizon and on the haze
  sun: Tint; // on the light of the sun
  cirrus: number; // share of the high clouds it keeps
  cumulus: number; // share of its sky under heaps of cloud, 0..1
}

export interface Look {
  moods: Mood[];
  /** One per desert, in the order of BIOMES. */
  airs: Air[];
  ambient: {
    tint: Tint; // on the light of the sky: what the shade is made of
    day: number; // strength of that light by day
    night: number; // and by night
    ground: number; // 0 = the same bounce everywhere, 1 = the colour of the ground of the place
  };
  fog: {
    clear: number; // 0 = the haze grows evenly with the distance, 1 = the middle distance stays twice clearer
    dust: number; // 0..1, share of the lit dust of the place in the haze nearby
    reach: number; // share of the sight where that dust has given way to the colour of the sky
    lift: number; // share of its own colour that a high place keeps, right behind the ground that is loaded
    depth: number; // m, thickness of the haze that lies on the ground
    blue: number; // 0..1, how much the far relief takes the colour of the sky above
  };
  sky: {
    cirrus: number; // strength of the high clouds
    cumulus: number; // of the heaps of cloud: 0 = none, 1 = what each desert says
    shade: number; // share of the sun a cloud takes from the ground under it
  };
  grade: {
    film: number; // 0 = the ACES curve alone, 1 = the curve below
    exposure: number; // by day
    night: number; // by night: the eye gets used to it
    gain: number; // of the curve below, on top of the exposure
    contrast: number; // around middle grey, 1 = none added
    saturation: number;
    keep: number; // 0 = bright colours wash out to white, 1 = they keep their hue
    shadows: Tint; // on the dark tones
    lights: Tint; // on the bright ones
  };
}

const mood = (at: number, sun: number, bounce: number, ...colors: number[]): Mood => ({
  at, sun, bounce, ...(Object.fromEntries(MOOD_COLORS.map((name, i) => [name, colors[i] ?? 0])) as Record<MoodColor, number>),
});
const DESERTS = 6;
const still = (): Air => ({ sky: [1, 1, 1], haze: [1, 1, 1], sun: [1, 1, 1], cirrus: 1, cumulus: 0.2 });

/** The game as it was before the overhaul: kept to compare with, and so that nothing changes by accident. */
const LEGACY: Look = {
  moods: [
    //             zenith    middle    haze      light     near      far       ember     belt      clouds: near, far
    mood(-14, 0, 0.1, 0x0b1430, 0x142046, 0x202b4a, 0xff7a3c, 0x2e3450, 0x1a2342, 0x1b274d, 0x16224a, 0x202a48, 0x1a2340),
    mood(-7, 0, 0.2, 0x15244f, 0x2f3d70, 0x574a70, 0xff6a34, 0xc25a38, 0x2b3560, 0x8f5568, 0x3e4274, 0x9c4a56, 0x3c3d68),
    mood(-1, 0, 0.5, 0x233f7a, 0x6a669c, 0xc07a74, 0xff6a30, 0xff6a24, 0x565c8c, 0xf2955a, 0xb3799c, 0xff5f3e, 0xd87792),
    mood(3, 1.8, 0.65, 0x2b5290, 0x8d8fb8, 0xe0a07e, 0xff9048, 0xff8c34, 0x8580a6, 0xf8b76c, 0xd49db0, 0xff9a5c, 0xeca2a6),
    mood(12, 2.7, 0.85, 0x2f66aa, 0x93b2d2, 0xedc190, 0xffc98a, 0xf8c27a, 0xd4bdb0, 0xe6cfac, 0xbac0ce, 0xffe4bc, 0xf2ded2),
    mood(30, 3.2, 1, 0x2f6fb8, 0x86b6e0, 0xe6cda6, 0xffe2b8, 0xe9cfa4, 0xe2ceae, 0xc2c9c8, 0xb8c7d0, 0xfff8ec, 0xf6f4f0),
    mood(75, 3.5, 1.15, 0x2a69b6, 0x7fb4e4, 0xe2d2b4, 0xfff0d6, 0xe2d2b4, 0xe2d2b4, 0xb9cbd4, 0xb9cbd4, 0xffffff, 0xffffff),
  ],
  airs: Array.from({ length: DESERTS }, still),
  ambient: { tint: [1, 1, 1], day: 1, night: 2.3, ground: 0 },
  fog: { clear: 0, dust: 0, reach: 0.5, lift: 0.46, depth: 46, blue: 0 },
  sky: { cirrus: 1, cumulus: 0, shade: 0.62 },
  grade: { film: 0, exposure: 1.15, night: 1.8, gain: 1.2, contrast: 1, saturation: 1, keep: 0, shadows: [1, 1, 1], lights: [1, 1, 1] },
};

type Change = { [K in keyof Look]?: Look[K] extends unknown[] ? Look[K] : Partial<Look[K]> };
/** A look made from another: whole tables are replaced, the rest is changed value by value. */
const derive = (base: Look, change: Change): Look => {
  const made = JSON.parse(JSON.stringify(base)) as Look;
  for (const key of Object.keys(change) as (keyof Look)[]) {
    const value = change[key];
    if (Array.isArray(value)) (made[key] as unknown) = value;
    else Object.assign(made[key], value);
  }
  return made;
};
/** The six deserts, in the order of BIOMES. */
const airs = (sahara: Air, mojave: Air, outback: Air, atacama: Air, namib: Air, arizona: Air): Air[] => [sahara, mojave, outback, atacama, namib, arizona];
const air = (sky: Tint, haze: Tint, sun: Tint, cirrus: number, cumulus: number): Air => ({ sky, haze, sun, cirrus, cumulus });

/** Clear air: a deep sky, blue distances, violet shade under a warm sun. */
const CONTRAST: Look = derive(LEGACY, {
  moods: [
    //             zenith    middle    haze      light     near      far       ember     belt      clouds: near, far
    mood(-14, 0, 0.1, 0x0b1430, 0x142046, 0x202b4a, 0xff7a3c, 0x2e3450, 0x1a2342, 0x1b274d, 0x16224a, 0x202a48, 0x1a2340),
    mood(-7, 0, 0.2, 0x15244f, 0x2f3d70, 0x574a70, 0xff6a34, 0xc25a38, 0x2b3560, 0x8f5568, 0x3e4274, 0x9c4a56, 0x3c3d68),
    mood(-1, 0, 0.5, 0x233f7a, 0x6a669c, 0xc07a74, 0xff6a30, 0xff6a24, 0x565c8c, 0xf2955a, 0xb3799c, 0xff5f3e, 0xd87792),
    mood(3, 2.0, 0.65, 0x27508f, 0x8a88b8, 0xe89f7a, 0xff8840, 0xff8a3a, 0x7f7cab, 0xf9b060, 0xc892b0, 0xff9058, 0xe89aa8),
    mood(12, 3.0, 0.85, 0x2460a8, 0x7fa8d0, 0xf0c79a, 0xffbf7a, 0xffc078, 0xb9b8d6, 0xf2cfa0, 0xb4b9d8, 0xffdcae, 0xe8d2d6),
    mood(30, 3.9, 1, 0x1c5cb2, 0x5a9ddb, 0xdcd6cc, 0xffd49c, 0xf4dcb4, 0xbfcfe4, 0xb6cddc, 0x9cc0e0, 0xfff6e6, 0xeef0f4),
    mood(75, 3.6, 1.15, 0x1a58b0, 0x5ea3e0, 0xd4dde2, 0xfff3e0, 0xe6e2d4, 0xc6d6e6, 0x9cc4e2, 0x93bfe2, 0xffffff, 0xf4f6fa),
  ],
  ambient: { tint: [0.98, 0.93, 1.14], day: 0.72, night: 2.3, ground: 1 },
  fog: { clear: 0.7, dust: 0.5, reach: 0.45, lift: 0.6, blue: 0.7 },
  sky: { cirrus: 0.45, cumulus: 1, shade: 0.8 },
  grade: { film: 1, gain: 1.3, contrast: 1.12, saturation: 1.12, keep: 0.4, shadows: [1.0, 0.97, 1.04], lights: [1.03, 1, 0.95] },
});
/** For trials: the same under a sky half covered. */
const CLOUDY: Look = derive(CONTRAST, { sky: { cumulus: 2.4 } });

export const LOOKS: Record<string, Look> = { legacy: LEGACY, contrast: CONTRAST, cloudy: CLOUDY };
/** The one the game shows when the address names none. */
export const USUAL = 'legacy';

const params = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
/** The environment lab is open: the grade is read from live values, and more of the shaders can be looked into. */
export const LAB = params.has('environment-lab');
const asked = params.get('look') ?? '';
export const lookName = Object.hasOwn(LOOKS, asked) ? asked : USUAL;

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
/** The look in use. Changed in place by `setLook`, never replaced: whoever reads it keeps the same object. */
export const look: Look = copy(LOOKS[lookName]);
/** Goes up each time the look changes: whoever draws from it compares and redraws. */
export const lookState = { revision: 0 };

/** Another look, or a few values of one, at once and for everybody. */
export function setLook(next: Partial<Look>): void {
  Object.assign(look, copy({ ...look, ...next }));
  lookState.revision++;
}
