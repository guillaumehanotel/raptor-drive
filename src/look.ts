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
  towers: number; // m, how thick those heaps are: 150 = a thin sheet, 1000 = the towers of the monsoon
  ranges: [number, number]; // the far ranges on its horizon: how high they stand (the sine of the angle), and how level their tops are (0 = peaks, 1 = tablelands)
}

export interface Look {
  moods: Mood[];
  /** One per desert, in the order of BIOMES. */
  airs: Air[];
  ambient: {
    tint: Tint; // on the light of the sky: what the shade is made of
    day: number; // strength of that light by day
    low: number; // when the sun stands on the horizon: whole valleys are in the shade then, with nothing else to light them
    night: number; // and by night
    ground: number; // 0 = the same bounce everywhere, 1 = the colour of the ground of the place
    dusk?: Tint; // takes the place of `tint` while the sun is on the horizon: a rosy light on a rosy shade is one colour
    moon: Tint; // on the light of the moon: the bluer, the less red rock stays red by night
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
    ranges: number; // of the far ranges painted on the horizon: 0 = none, 1 = what each desert says
    stone?: Tint; // on those ranges: bare, they are of the blue of the air
    stars: number; // Milky Way, moonlight through dust and silver linings
    dawn: number; // how much cooler the east is before sunrise than the west after sunset
  };
  grade: {
    film: number; // 0 = the ACES curve alone, 1 = the curve below
    exposure: number; // by day
    night: number; // by night: the eye gets used to it
    gain: number; // of the curve below, on top of the exposure
    contrast: number; // around middle grey, 1 = none added
    saturation: number;
    dim: number; // by night, the saturation left to what is dark and warm: under a moon the eye sees little red (1 = as by day)
    keep: number; // 0 = bright colours wash out to white, 1 = they keep their hue
    shadows: Tint; // on the dark tones
    lights: Tint; // on the bright ones
  };
  sand: {
    relief: number; // 1 = sand takes the light as its slopes are; lower, they are told apart more: a dune of ten degrees reads as a dune
  };
}

const mood = (at: number, sun: number, bounce: number, ...colors: number[]): Mood => ({
  at, sun, bounce, ...(Object.fromEntries(MOOD_COLORS.map((name, i) => [name, colors[i] ?? 0])) as Record<MoodColor, number>),
});
const DESERTS = 6;
const still = (): Air => ({ sky: [1, 1, 1], haze: [1, 1, 1], sun: [1, 1, 1], cirrus: 1, cumulus: 0.2, towers: 400, ranges: [0, 0] });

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
  ambient: { tint: [1, 1, 1], day: 1, low: 1, night: 2.3, ground: 0, moon: [1, 1, 1] },
  fog: { clear: 0, dust: 0, reach: 0.5, lift: 0.46, depth: 46, blue: 0 },
  sky: { cirrus: 1, cumulus: 0, shade: 0.62, ranges: 0, stars: 0, dawn: 0 },
  grade: { film: 0, exposure: 1.15, night: 1.8, gain: 1.2, contrast: 1, saturation: 1, dim: 1, keep: 0, shadows: [1, 1, 1], lights: [1, 1, 1] },
  sand: { relief: 1 },
};

type Change = { [K in keyof Look]?: Look[K] extends unknown[] ? Look[K] : Partial<Look[K]> };
/** A look made from another: whole tables are replaced, the rest is changed value by value. */
export const derive = (base: Look, change: Change): Look => {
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
const air = (sky: Tint, haze: Tint, sun: Tint, cirrus: number, cumulus: number, towers: number, ranges: [number, number]): Air => ({ sky, haze, sun, cirrus, cumulus, towers, ranges });

/** What each desert does to its air, the same under the three directions. */
const AIRS = airs(
  // Sahara: dust in the air, a pale sky, hardly a cloud. Far off, the low edge of a plateau of stone.
  air([1.06, 1.02, 0.94], [1.04, 1, 0.9], [1.02, 1, 0.96], 0.7, 0.04, 220, [0.02, 0.4]),
  // Mojave: dry and clear, a few heaps in the afternoon. A basin between jagged ranges.
  air([0.86, 0.93, 1.05], [0.93, 0.97, 1.06], [1.02, 1, 0.96], 0.5, 0.2, 420, [0.06, 0]),
  // Outback: red dust on the horizon under a deep sky. Old ranges worn down to long level lines.
  air([0.94, 0.98, 1.06], [1.08, 0.97, 0.9], [1.03, 0.99, 0.95], 0.35, 0.14, 560, [0.022, 0.9]),
  // Atacama: thin air of the heights, the darkest and purest sky, a cold light. The wall of the Andes.
  air([0.68, 0.81, 1.02], [0.8, 0.9, 1.05], [0.99, 1, 1.03], 0.25, 0.02, 260, [0.085, 0]),
  // Namib: the mist of the coast, apricot. The escarpment inland.
  air([1.02, 1, 0.98], [1.06, 0.99, 0.93], [1.03, 1, 0.95], 0.6, 0.07, 170, [0.035, 0.2]),
  // Arizona: the clouds of the monsoon over the red rock. Tablelands, one behind the other.
  air([0.94, 0.99, 1.06], [1, 0.99, 1.02], [1.01, 1, 0.98], 0.45, 0.28, 950, [0.045, 1]),
);

/** A: sunny. A bright golden day, warm dust in the air, soft shade. */
const SOLAR: Look = derive(LEGACY, {
  moods: [
    mood(-14, 0, 0.11, 0x0d1735, 0x172b52, 0x253856, 0xff794a, 0x3e395b, 0x264164, 0x323054, 0x1d3255, 0x363054, 0x263953),
    mood(-7, 0, 0.22, 0x1a2962, 0x405280, 0x85637b, 0xff773f, 0xe4723d, 0x515785, 0xc36a66, 0x76618f, 0xcc5b50, 0x555787),
    mood(-1, 0, 0.5, 0x31528f, 0x807aa3, 0xd7816d, 0xff7032, 0xff8126, 0x7d74a4, 0xffaa52, 0xd3879c, 0xff693c, 0xec8d85),
    //            zenith    middle    haze      light     near      far       ember     belt      clouds: near, far
    mood(3, 2.1, 0.65, 0x2d5a98, 0x93a0c4, 0xf0b088, 0xff9a52, 0xff9a48, 0x9a8cae, 0xfcc078, 0xdcaab4, 0xffa468, 0xf0b0a8),
    mood(12, 3.1, 0.85, 0x2e6eb4, 0x8cb6da, 0xf4d09c, 0xffcc8a, 0xfccb86, 0xd8c8b8, 0xf0d6a8, 0xc4c8d0, 0xffe6be, 0xf4e2d4),
    mood(30, 3.8, 1, 0x2a74c4, 0x74b6e6, 0xf0dcb6, 0xffe0aa, 0xf6dcae, 0xdcd6c4, 0xd0d6cc, 0xc0d2da, 0xfffaf0, 0xf8f4ec),
    mood(75, 3.9, 1.15, 0x266fc2, 0x70b4e8, 0xecdcc0, 0xfff2da, 0xeedcbc, 0xe0d8c6, 0xc4d2d6, 0xbcd0dc, 0xffffff, 0xfbf9f4),
  ],
  airs: AIRS,
  ambient: { tint: [1.04, 0.98, 1], day: 0.95, low: 0.95, ground: 1 },
  fog: { clear: 0.5, dust: 0.8, reach: 0.6, lift: 0.5, blue: 0.35 },
  sky: { cirrus: 0.55, cumulus: 1, shade: 0.72, ranges: 0.7, stars: 0.75, dawn: 0.75 },
  grade: { film: 1, gain: 1.35, contrast: 1.06, saturation: 1.1, keep: 0.5, shadows: [1.02, 0.99, 0.98], lights: [1.04, 1, 0.93] },
});

/** B: contrasted. Clear air, a deep sky, blue distances, violet shade under a warm sun. The one chosen: see the journal of the overhaul. */
const CONTRAST: Look = derive(LEGACY, {
  moods: [
    // At night, ink under the stars and bright air over the ridges opposite the sun.
    mood(-14, 0, 0.10, 0x090e26, 0x132447, 0x26355b, 0xff7050, 0x322c50, 0x274771, 0x272450, 0x1d3563, 0x262848, 0x344972),
    mood(-7, 0, 0.21, 0x102054, 0x304678, 0x714f79, 0xff6634, 0xd24e38, 0x354d83, 0xbc4664, 0x644d91, 0xbd4455, 0x4c467a),
    mood(-1, 0, 0.49, 0x1e3c81, 0x6a66a1, 0xc47170, 0xff6026, 0xff751e, 0x625e9d, 0xff9556, 0xc1749d, 0xff5232, 0xd66486),
    mood(3, 2.0, 0.65, 0x27508f, 0x8a88b8, 0xe89f7a, 0xff8840, 0xff8a3a, 0x7f7cab, 0xf9b060, 0xc892b0, 0xff9058, 0xe89aa8),
    mood(12, 3.0, 0.85, 0x2460a8, 0x7fa8d0, 0xf0c79a, 0xffc584, 0xffc078, 0xb9b8d6, 0xf2cfa0, 0xb4b9d8, 0xffdcae, 0xe8d2d6),
    mood(30, 3.9, 1, 0x1c5cb2, 0x5a9ddb, 0xdcd6cc, 0xffdba6, 0xf4dcb4, 0xbfcfe4, 0xb6cddc, 0x9cc0e0, 0xfff6e6, 0xeef0f4),
    mood(75, 3.6, 1.15, 0x1a58b0, 0x5ea3e0, 0xd4dde2, 0xfff3e0, 0xe6e2d4, 0xc6d6e6, 0x9cc4e2, 0x93bfe2, 0xffffff, 0xf4f6fa),
  ],
  airs: AIRS,
  // (Deep shade at noon, next to a strong sun. From dusk to dawn the shade is where one drives: the ground has to be read there.)
  ambient: { tint: [0.96, 0.94, 1.15], day: 0.74, low: 1.5, night: 2.4, ground: 1, moon: [0.4, 0.7, 1.12] },
  fog: { clear: 0.7, dust: 0.5, reach: 0.45, lift: 0.6, blue: 0.7 },
  // (A cloud that took most of the sun would leave ground lit by the sky alone: seen from under it, a dull violet place and no shadow.)
  sky: { cirrus: 0.45, cumulus: 1, shade: 0.55, ranges: 1, stars: 1, dawn: 1 },
  grade: { film: 1, night: 1.5, gain: 1.3, contrast: 1.13, saturation: 1.1, dim: 0.3, keep: 0.4, shadows: [1, 0.975, 1.05], lights: [1.03, 1, 0.95] },
  sand: { relief: 0.55 },
});

/** C: painted. Gouache: a teal sky, peach haze, lavender distances, colours that keep their hue in the light. */
const PAINTED: Look = derive(LEGACY, {
  moods: [
    mood(-14, 0, 0.10, 0x0a1937, 0x13314e, 0x293d5c, 0xff8152, 0x422f57, 0x244962, 0x352654, 0x193552, 0x383051, 0x2d455f),
    mood(-7, 0, 0.21, 0x1a3159, 0x465483, 0x83567e, 0xff7048, 0xe05b54, 0x435f82, 0xcb5a86, 0x8c6a9c, 0xd54d70, 0x75538e),
    mood(-1, 0, 0.5, 0x225083, 0x857699, 0xe79089, 0xff7236, 0xff833e, 0x846e9d, 0xf98b6f, 0xe488a2, 0xff7050, 0xee79a4),
    mood(3, 2.0, 0.65, 0x2a5a8c, 0x8e8ab4, 0xf0a48a, 0xff8c50, 0xff8e4c, 0x8a78b0, 0xfab070, 0xd090b8, 0xff9862, 0xe89cb4),
    mood(12, 3.0, 0.85, 0x27689c, 0x7fb0c4, 0xf4c8a4, 0xffc282, 0xfcc490, 0xc0b0d4, 0xf2caa8, 0xb8b8d8, 0xffe0b8, 0xecd0dc),
    mood(30, 3.7, 1, 0x22709e, 0x66b4c8, 0xf0d4bc, 0xffd8a2, 0xf6d6b6, 0xc8bcdc, 0xdccfc4, 0xa8cad4, 0xfff4e2, 0xf0dce6),
    mood(75, 3.7, 1.15, 0x1f6c9c, 0x62b2cc, 0xe8d8c8, 0xfff0d8, 0xecdac4, 0xccc4dc, 0xbcd0d4, 0xa6cad6, 0xffffff, 0xf4eaf0),
  ],
  airs: AIRS,
  ambient: { tint: [1.03, 0.9, 1.1], day: 0.85, low: 0.85, ground: 1 },
  fog: { clear: 0.3, dust: 0.7, reach: 0.5, lift: 0.7, depth: 60, blue: 0.9 },
  sky: { cirrus: 0.5, cumulus: 1, shade: 0.75, ranges: 1, stars: 0.9, dawn: 1.2 },
  grade: { film: 1, gain: 1.28, contrast: 1.04, saturation: 1.2, keep: 0.75, shadows: [1.04, 0.96, 1.08], lights: [1.03, 0.99, 0.94] },
});

/** D: told. The Adventure mode, measured on its illustrations (docs/aventure/v17/mesures-illustrations.md): a shade that is never black nor navy, warmed by the ground on the walls, mauve on the paving; middle tones, few bright colours. */
const STORY: Look = derive(CONTRAST, {
  airs: AIRS.map((one, k) => (k === 5 ? { ...one, cirrus: 0.15, cumulus: 0.3, towers: 1500, ranges: [0.105, 1] } : one)),
  ambient: { tint: [2.1, 1.06, 0.82], dusk: [1.3, 1.14, 0.98], day: 1.12, low: 1.35, night: 2.2, ground: 1 },
  sky: { stone: [2.3, 0.86, 0.6] },
  grade: { contrast: 1.16, saturation: 0.98, gain: 0.88, keep: 0.5, shadows: [1.03, 0.985, 1], lights: [1.03, 1, 0.94] },
});

export const LOOKS: Record<string, Look> = { legacy: LEGACY, solar: SOLAR, contrast: CONTRAST, painted: PAINTED, story: STORY };
/** The one the game shows when the address names none. */
export const USUAL = 'contrast';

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
