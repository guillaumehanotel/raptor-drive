"""Build the `fuel` site (roadside gas station) of Raptor Drive.

Run from any shell, Blender opens nothing interactive:
    blender -b --factory-startup -P assets/sites/fuel/build_fuel.py

Produces next to this file:
    fuel.blend                 editable source (collections SOURCE, REF, PREVIEW, EXPORT)
    export/fuel_{near,mid,far}.glb               fixed part of the site, at the site pivot
    export/fuel__<module>__<variant>__<lod>.glb  variable / shared modules, at their own pivot
    export/manifest.json       modules, seed-1 transforms, placement rules, masks, statistics
    export/fuel_atlas.png      shared albedo atlas (alpha = accent tint mask)

Everything is authored in game space (metres, X across, Y up, +Z forward) and converted
to Blender with (x, y, z) -> (x, -z, y), which the glTF exporter turns back into game space.
Dimensions follow BRIEFS-BLENDER.md (fiche 01 fuel) and the prototype in src/sites.ts.
"""
import bpy, math, os, json
import numpy as np
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
EXPORT_DIR = os.path.join(HERE, 'export')
KIND, SEED = 'fuel', 1
LODS = ('near', 'mid', 'far')
os.makedirs(EXPORT_DIR, exist_ok=True)


def srgb(hex_colour):
    h = hex_colour.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


# Palette from src/sites.ts. Seed 1 picks accent = blue ([red, blue, rust, ochre][seed % 4]).
C = {k: srgb(v) for k, v in dict(
    concrete='B6A595', rust='94472D', iron='493D37', tar='514F50', glass='29414A',
    cream='EAD8B2', red='B94024', ochre='E9A33A', blue='437A80', green='64684B',
    rubber='2B2928', cream_paint='E6D6B4', lens='1E2122', galvanized='9C9A92', soffit='CDBD9C', shadow='171513', letter='EFE3BD').items()}
ACCENT = C['blue']

# ---------------------------------------------------------------------------------------------
# Atlas: one 1024^2 albedo shared by every piece of the site (+ a 256^2 ORM at the same layout).
# Unique surfaces get a dedicated tile mapped 1:1, the rest sample generic swatches.
# ---------------------------------------------------------------------------------------------
A = 1024
TILES = {}
for name, rect in {
    'apron': (0, 0, 512, 512),
    'sign_face': (512, 0, 512, 160),
    'pump_face': (512, 160, 192, 128),
    'fascia_ghost': (0, 512, 1024, 48),
    'fascia_plain': (0, 560, 512, 48),
    'shop_glass': (512, 560, 256, 48),
    'door': (768, 560, 64, 80),
    'vent': (832, 560, 64, 80),
    'wreck_side': (896, 560, 128, 80),
    'pump_side': (704, 160, 96, 128),
    'roof': (800, 160, 224, 224),
    'soffit': (512, 288, 192, 96),
    'lens': (704, 288, 96, 96),
    'apron_edge': (512, 384, 512, 128),
    'stripe': (704, 384, 320, 16),
}.items():
    TILES[name] = rect
SWATCHES = ['concrete', 'cream', 'iron', 'rust', 'glass', 'rubber', 'accent', 'red',
            'cream_paint', 'galvanized', 'ochre', 'tar', 'hub', 'shadow', 'plank', 'cream_shade']
for i, name in enumerate(SWATCHES):
    TILES[name] = ((i % 8) * 128, 640 + (i // 8) * 128, 128, 128)
SWATCH_METRES = 3.0  # a swatch covers this many metres before faces get compressed into it

# Near level only: large surfaces use tiled CC0 Poly Haven materials (assets/sites/_shared/polyhaven),
# turned to grey and tinted per vertex (COLOR_0) with the palette. Atlas tile -> (material, sRGB tint).
POLYHAVEN = os.path.join(REPO, 'assets', 'sites', '_shared', 'polyhaven')
TILED_SOURCES = dict(asphalt=('asphalt_02', 3.0), concrete=('brushed_concrete', 2.5),
                     steel=('green_metal_rust', 1.0))   # Poly Haven id, real tile size in metres
TILED = {
    'apron': ('asphalt', '67645F'), 'apron_edge': ('asphalt', '5C5955'), 'roof': ('asphalt', '625E5A'),
    'tar': ('asphalt', '67645F'),
    'cream': ('concrete', 'EAD8B2'), 'concrete': ('concrete', 'B6A595'), 'cream_shade': ('concrete', 'D2C3A4'),
    'soffit': ('concrete', 'D8CCB0'),
    'iron': ('steel', '544740'),
}
MATERIAL_SLOTS = ('atlas', 'asphalt', 'concrete', 'steel')
GREY_MEAN = 0.92   # mean sRGB value of the neutralised tiled albedos
_tiled = [False]

ROUGH = dict(apron=0.93, apron_edge=0.9, sign_face=0.6, pump_face=0.55, fascia_ghost=0.62,
             fascia_plain=0.62, shop_glass=0.22, door=0.58, vent=0.6, wreck_side=0.7,
             pump_side=0.6, roof=0.9, soffit=0.8, lens=0.28, concrete=0.88, cream=0.86,
             iron=0.55, rust=0.72, glass=0.22, rubber=0.92, accent=0.58, red=0.6,
             cream_paint=0.6, galvanized=0.5, ochre=0.6, tar=0.92, hub=0.55, shadow=0.95,
             plank=0.78, cream_shade=0.8)


def uv_rect(name, pad=4.0):
    x, y, w, h = TILES[name]
    return ((x + pad) / A, 1 - (y + h - pad) / A, (x + w - pad) / A, 1 - (y + pad) / A)


class Painter:
    """numpy painter working in tile-local coordinates: u left->right, v bottom->top, in [0, 1]."""

    def __init__(self):
        self.rgb = np.zeros((A, A, 3), np.float32)
        self.mask = np.zeros((A, A), np.float32)  # accent tint mask, stored in albedo alpha
        self.rng = np.random.default_rng(1977)

    def grid(self, name):
        x, y, w, h = TILES[name]
        v, u = np.mgrid[0:h, 0:w].astype(np.float32)
        return (u + 0.5) / w, 1 - (v + 0.5) / h, (slice(y, y + h), slice(x, x + w)), w, h

    def noise(self, h, w, cells_x, cells_y, octaves=4):
        total, amp, norm = np.zeros((h, w), np.float32), 1.0, 0.0
        for o in range(octaves):
            cx, cy = max(1, int(cells_x * 2 ** o)), max(1, int(cells_y * 2 ** o))
            g = self.rng.random((cy + 2, cx + 2)).astype(np.float32)
            ys = np.linspace(0, cy, h, endpoint=False)
            xs = np.linspace(0, cx, w, endpoint=False)
            y0, x0 = ys.astype(int), xs.astype(int)
            fy, fx = ys - y0, xs - x0
            fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
            a = g[y0][:, x0] * (1 - fx) + g[y0][:, x0 + 1] * fx
            b = g[y0 + 1][:, x0] * (1 - fx) + g[y0 + 1][:, x0 + 1] * fx
            total += amp * (a * (1 - fy[:, None]) + b * fy[:, None])
            norm += amp
            amp *= 0.5
        return total / norm

    def base(self, name, colour, amp=0.08, cells=4, tint=0.0):
        u, v, sl, w, h = self.grid(name)
        n = self.noise(h, w, cells * w / max(w, h), cells * h / max(w, h))
        self.rgb[sl] = colour[None, None, :] * (1 + amp * (n[..., None] - 0.5) * 2)
        self.mask[sl] = tint
        return u, v, sl, w, h

    def paint(self, sl, where, colour, alpha=1.0, tint=None):
        region = self.rgb[sl]
        a = (where.astype(np.float32) * alpha)[..., None]
        region[:] = region * (1 - a) + np.asarray(colour, np.float32)[None, None, :] * a
        if tint is not None:
            m = self.mask[sl]
            m[:] = np.where(where > 0.5, tint, m)

    def specks(self, sl, w, h, count, colour, size=1, alpha=0.8, vmax=1.0):
        for _ in range(count):
            px, py = self.rng.integers(0, w), self.rng.integers(int(h * (1 - vmax)), h)
            region = self.rgb[sl][max(0, py - size + 1):py + size, max(0, px - size + 1):px + size]
            region[:] = region * (1 - alpha) + colour * alpha


def polygon_mask(u, v, poly):
    """Even-odd fill of a polygon given in the same (u, v) space as the grids."""
    inside = np.zeros(u.shape, bool)
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if y1 == y2:
            continue
        cond = ((y1 > v) != (y2 > v)) & (u < (x2 - x1) * (v - y1) / (y2 - y1) + x1)
        inside ^= cond
    return inside


def rect(u, v, x0, y0, x1, y1):
    return (u >= x0) & (u <= x1) & (v >= y0) & (v <= y1)


# Industrial block letters on a 5 x 7 cell, stroke 1.25. Each glyph = list of polygons (even-odd).
S_ = 1.25
GLYPHS = {
    'G': [[(0, 0), (5, 0), (5, 3.6), (2.5, 3.6), (2.5, 2.5), (3.75, 2.5), (3.75, S_), (S_, S_),
           (S_, 7 - S_), (5, 7 - S_), (5, 7), (0, 7)]],
    'A': [[(0, 0), (1.85, 7), (3.15, 7), (5, 0), (3.7, 0), (3.25, 1.7), (1.75, 1.7), (1.3, 0)],
          [(2.08, 2.95), (2.92, 2.95), (2.5, 4.75)]],
    'S': [[(0, 0), (5, 0), (5, 4.1), (S_, 4.1), (S_, 7 - S_), (5, 7 - S_), (5, 7), (0, 7), (0, 2.9),
           (5 - S_, 2.9), (5 - S_, S_), (0, S_)]],
}
SEGMENTS = {  # seven-segment digits: a b c d e f g
    '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg',
    '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}


def text_mask(u, v, text, x0, y0, height, gap=1.1):
    scale = height / 7
    mask = np.zeros(u.shape, bool)
    x = x0
    for ch in text:
        for poly in GLYPHS[ch]:
            mask ^= polygon_mask(u, v, [(x + px * scale, y0 + py * scale) for px, py in poly])
        x += (5 + gap) * scale
    return mask


def text_width(text, height, gap=1.1):
    return (len(text) * (5 + gap) - gap) * height / 7


def digit_mask(u, v, digits, x0, y0, h, aspect):
    """Seven-segment digits, h tall; `aspect` converts v units to u units for stroke width."""
    w, t = h * 0.5 * aspect, h * 0.12
    tu = t * aspect
    mask = np.zeros(u.shape, bool)
    for i, d in enumerate(digits):
        x = x0 + i * w * 1.45
        if d == '.':
            mask |= rect(u, v, x - w * 0.5, y0, x - w * 0.5 + tu, y0 + t)
            continue
        seg = {'a': (x, y0 + h - t, x + w, y0 + h), 'd': (x, y0, x + w, y0 + t),
               'g': (x, y0 + h / 2 - t / 2, x + w, y0 + h / 2 + t / 2),
               'f': (x, y0 + h / 2, x + tu, y0 + h), 'b': (x + w - tu, y0 + h / 2, x + w, y0 + h),
               'e': (x, y0, x + tu, y0 + h / 2), 'c': (x + w - tu, y0, x + w, y0 + h / 2)}
        for s in SEGMENTS[d]:
            mask |= rect(u, v, *seg[s])
    return mask


def build_atlas():
    p = Painter()
    darker = lambda c, f: c * f
    # Generic swatches -------------------------------------------------------------------
    u, v, sl, w, h = p.base('concrete', C['concrete'], 0.1, 5)
    p.specks(sl, w, h, 140, darker(C['concrete'], 0.78))
    u, v, sl, w, h = p.base('cream', C['cream'], 0.07, 3)
    p.paint(sl, np.clip((0.16 - v) / 0.16, 0, 1), darker(C['cream'], 0.86))  # splash band at the foot
    p.specks(sl, w, h, 60, darker(C['cream'], 0.9), 2, 0.5)
    u, v, sl, w, h = p.base('iron', C['iron'], 0.1, 6)
    p.specks(sl, w, h, 90, C['rust'], 1, 0.6)
    u, v, sl, w, h = p.base('rust', C['rust'], 0.18, 3)
    streak = p.noise(h, w, 18, 1, 2)
    p.paint(sl, np.clip((streak - 0.55) * 4, 0, 1), darker(C['rust'], 0.6), 0.7)
    u, v, sl, w, h = p.base('glass', C['glass'], 0.05, 2)
    p.paint(sl, np.clip(v, 0, 1) ** 2, darker(C['glass'], 0.55))          # darker under the eave
    p.paint(sl, np.abs((u + v * 0.6) % 1.0 - 0.45) < 0.05, darker(C['glass'], 1.35), 0.35)
    p.base('rubber', C['rubber'], 0.06, 4)
    u, v, sl, w, h = p.base('accent', ACCENT, 0.09, 4, tint=1.0)
    p.paint(sl, v > 0.0, ACCENT * 1.12, np.clip(v - 0.4, 0, 1) * 0.6)      # sun-bleached top
    p.specks(sl, w, h, 40, C['cream'] * 0.85, 2, 0.6, 0.35)                 # primer showing low
    u, v, sl, w, h = p.base('red', C['red'], 0.1, 4)
    p.paint(sl, v > 0.0, C['red'] * 1.15, np.clip(v - 0.3, 0, 1) * 0.5)
    p.specks(sl, w, h, 50, C['cream'] * 0.9, 2, 0.7)
    p.base('cream_paint', C['cream'] * 1.02, 0.05, 3)
    u, v, sl, w, h = p.base('galvanized', C['galvanized'], 0.12, 6)
    p.specks(sl, w, h, 120, np.array([0.85, 0.84, 0.8], np.float32), 1, 0.5)
    p.base('ochre', C['ochre'], 0.08, 3)
    p.base('tar', C['tar'], 0.07, 6)
    u, v, sl, w, h = p.base('hub', C['iron'] * 1.2, 0.12, 3)
    p.paint(sl, np.hypot(u - 0.5, v - 0.5) < 0.18, C['rust'], 0.8)
    p.base('shadow', np.array([0.09, 0.085, 0.08], np.float32), 0.05, 3)
    u, v, sl, w, h = p.base('plank', C['rust'] * 0.9, 0.16, 2)
    p.paint(sl, (np.abs(((v * 6) % 1.0) - 0.5) < 0.04), C['rust'] * 0.55, 0.8)
    p.base('cream_shade', C['soffit'], 0.06, 3)

    # Apron: tar slab 24 x 36 m (u -> +X, v -> -Z). Stall lines every 4 m along Z, 13.44 m wide.
    u, v, sl, w, h = p.base('apron', C['tar'], 0.09, 8)
    x, z = u * 24 - 12, 18 - v * 36
    repair = p.noise(h, w, 3, 4, 2)
    p.paint(sl, repair > 0.62, C['tar'] * 0.82, 0.9)                        # darker tar patches
    for i in range(9):
        zi = -18 + i * 4
        line = (np.abs(x) < 6.72) & (np.abs(z - zi) < 0.06 + 0.035)
        worn = p.noise(h, w, 30, 40, 2) > 0.38
        p.paint(sl, line & worn, C['cream'] * 0.92, 0.85)
    p.paint(sl, (np.abs(x) < 0.04) | (np.abs(z) < 0.05), C['tar'] * 0.55, 0.9)   # construction joints
    for px, pz in ((-3.5, -7), (1.5, -7), (-3.5, 1), (1.5, 1), (-3.5, 9), (1.5, 9), (8, -13)):
        blot = np.hypot((x - px) / 0.7, (z - pz) / 1.0) * (0.8 + 0.4 * p.noise(h, w, 20, 30, 2))
        p.paint(sl, blot < 1, C['tar'] * 0.7, np.clip(1 - blot, 0, 1) * 0.45)  # oil drips under engines
    u, v, sl, w, h = p.base('stripe', C['cream'] * 0.92, 0.06, 20)
    p.paint(sl, p.noise(h, w, 60, 2, 2) > 0.62, C['tar'] * 1.1, 0.85)                 # worn paint
    u, v, sl, w, h = p.base('apron_edge', C['tar'] * 0.95, 0.1, 10)
    p.paint(sl, v < 0.5, C['concrete'] * 0.75, 0.6)                             # exposed base layer

    # Sign face 8 x 2.48 m: accent box, cream border, GAS lettering.
    u, v, sl, w, h = p.base('sign_face', ACCENT, 0.08, 5, tint=1.0)
    p.paint(sl, v > 0.0, ACCENT * 1.14, np.clip(v - 0.35, 0, 1) * 0.7)         # sun on the top
    bu, bv = 0.12 / 8, 0.12 / 2.48
    border = ~rect(u, v, bu, bv, 1 - bu, 1 - bv)
    p.paint(sl, border, C['letter'], tint=0.0)
    th = 0.62
    tw = text_width('GAS', th, 1.4) * (2.48 / 8)  # glyph u-scale corrected for the 3.2 aspect
    glyph_u = lambda uu: (uu - 0.5) * (8 / 2.48) + text_width('GAS', th, 1.4) / 2
    letters = text_mask(glyph_u(u), v, 'GAS', 0, 0.19, th, 1.4)
    p.paint(sl, letters, C['letter'], tint=0.0)
    flakes = (p.noise(h, w, 40, 12, 2) > 0.7) & (v < 0.25)
    p.paint(sl, flakes, C['rust'], 0.7, tint=0.0)

    # Pump head face 1.08 x 0.72 m: cream panel, dark display with tarnished digits.
    u, v, sl, w, h = p.base('pump_face', C['cream_paint'], 0.06, 3)
    disp = rect(u, v, 0.12, 0.5, 0.88, 0.88)
    p.paint(sl, disp, C['glass'] * 0.55)
    p.paint(sl, disp & (v > 0.84), C['glass'] * 0.35)
    p.paint(sl, digit_mask(u, v, '00.00', 0.2, 0.57, 0.24, 0.72 / 1.08), np.array([0.42, 0.4, 0.33]), 0.55)
    for row, y in enumerate((0.28, 0.1)):
        p.paint(sl, rect(u, v, 0.12, y, 0.55, y + 0.13), C['glass'] * 0.6)
        p.paint(sl, digit_mask(u, v, '1.29' if row == 0 else '1.07', 0.16, y + 0.02, 0.09, 0.72 / 1.08),
                np.array([0.45, 0.42, 0.35]), 0.5)
    p.paint(sl, rect(u, v, 0.64, 0.1, 0.88, 0.41), C['red'] * 0.9)               # grade button panel
    p.paint(sl, digit_mask(u, v, '7', 0.72, 0.16, 0.18, 0.72 / 1.08), C['cream'], 0.9)  # maintenance no.
    u, v, sl, w, h = p.base('pump_side', C['red'], 0.1, 3)
    p.paint(sl, rect(u, v, 0.1, 0.55, 0.9, 0.62), C['cream'] * 0.9)
    p.paint(sl, v < 0.12, C['rust'] * 0.9, 0.7)

    # Canopy fascia, lower cream band 23 x 0.59 m (u -> length). Ghost of a removed sign.
    u, v, sl, w, h = p.base('fascia_ghost', C['cream_paint'], 0.06, 12)
    ghost = rect(u, v, 0.3, 0.14, 0.7, 0.9)
    p.paint(sl, ghost, C['cream_paint'] * 1.06)
    for bu_ in (0.31, 0.5, 0.69):
        for bv_ in (0.24, 0.8):
            p.paint(sl, np.hypot((u - bu_) * 23, (v - bv_) * 0.59) < 0.03, C['iron'])
            p.paint(sl, (np.abs((u - bu_) * 23) < 0.02) & (v < bv_), C['rust'], np.clip((v - bv_ + 0.5) * 2, 0, 1) * 0.5)
    drip = p.noise(h, w, 80, 1, 1)
    p.paint(sl, np.clip((drip - 0.6) * 3, 0, 1) > 0, C['cream_paint'] * 0.8, 0.35)
    u, v, sl, w, h = p.base('fascia_plain', C['cream_paint'], 0.06, 8)
    drip = p.noise(h, w, 40, 1, 1)
    p.paint(sl, np.clip((drip - 0.6) * 3, 0, 1) > 0, C['cream_paint'] * 0.8, 0.35)
    u, v, sl, w, h = p.base('soffit', C['soffit'], 0.07, 4)
    p.paint(sl, (np.abs(((u * 8) % 1.0) - 0.5) > 0.47), C['soffit'] * 0.8)        # panel joints
    u, v, sl, w, h = p.base('lens', C['lens'], 0.05, 2)
    p.paint(sl, rect(u, v, 0.1, 0.1, 0.9, 0.9), np.array([0.3, 0.31, 0.3]), 0.35)

    # Shop end glazing 7 x 1.28 m: dark glass, three mullions painted, faded hours sticker.
    u, v, sl, w, h = p.base('shop_glass', C['glass'], 0.05, 6)
    p.paint(sl, v > 0, C['glass'] * 0.55, np.clip(v, 0, 1) ** 1.5)
    p.paint(sl, rect(u, v, 0.08, 0.35, 0.14, 0.62), C['cream'] * 0.7, 0.6)
    u, v, sl, w, h = p.base('door', C['iron'] * 1.1, 0.08, 3)
    p.paint(sl, (np.abs(((v * 14) % 1.0) - 0.5) < 0.18) & rect(u, v, 0.15, 0.08, 0.85, 0.3), C['shadow'])
    p.paint(sl, rect(u, v, 0.78, 0.45, 0.86, 0.5), C['galvanized'])                  # handle
    p.paint(sl, v < 0.1, C['rust'], 0.6)
    u, v, sl, w, h = p.base('vent', C['galvanized'] * 0.8, 0.08, 3)
    p.paint(sl, np.abs(((v * 10) % 1.0) - 0.5) < 0.2, C['shadow'], 0.8)
    u, v, sl, w, h = p.base('wreck_side', C['rust'], 0.15, 4)
    p.paint(sl, v > 0.45, ACCENT * 0.85, np.clip((p.noise(h, w, 8, 4, 2) - 0.35) * 3, 0, 1), tint=None)
    u, v, sl, w, h = p.base('roof', np.array([0.36, 0.34, 0.33], np.float32), 0.1, 6)
    p.paint(sl, (np.abs(((u * 6) % 1.0) - 0.5) < 0.02), np.array([0.25, 0.24, 0.23]))   # membrane laps
    return p


# ---------------------------------------------------------------------------------------------
# Geometry builder (game space). Vertices are welded per part so that bevels follow box edges.
# ---------------------------------------------------------------------------------------------
class Part:
    def __init__(self, name):
        self.name = name
        self.verts, self.lookup = [], {}
        self.faces, self.uvs, self.smooth = [], [], []
        self.mats, self.tints = [], []
        self.bevel = {}

    def vid(self, p):
        key = (round(p[0], 4), round(p[1], 4), round(p[2], 4))
        i = self.lookup.get(key)
        if i is None:
            i = self.lookup[key] = len(self.verts)
            self.verts.append(Vector(p))
        return i

    def face(self, pts, uvs, smooth=False, mat='atlas', tint=None):
        ids = [self.vid(p) for p in pts]
        if len(set(ids)) < 3:
            return None
        self.faces.append(ids)
        self.uvs.append(uvs)
        self.smooth.append(smooth)
        self.mats.append(mat)
        self.tints.append(tint)
        return ids


def xform(pos=(0, 0, 0), rx=0.0, rz=0.0, ry=0.0):
    """Game-space transform with three.js 'YXZ' Euler semantics (R = Ry * Rx * Rz)."""
    return Matrix.Translation(Vector(pos)) @ Euler((rx, ry, rz), 'ZXY').to_matrix().to_4x4()


def quad_uv(tile, mode, w, h, flip=False, seed=0):
    u0, v0, u1, v1 = uv_rect(tile)
    if mode == 'swatch':
        fw, fh = min(1.0, w / SWATCH_METRES), min(1.0, h / SWATCH_METRES)
        ou = ((seed * 0.37) % 1.0) * (1 - fw)
        ov = ((seed * 0.61) % 1.0) * (1 - fh)
        a, b = u0 + (u1 - u0) * ou, v0 + (v1 - v0) * ov
        u1, v1, u0, v0 = a + (u1 - u0) * fw, b + (v1 - v0) * fh, a, b
    uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    if flip:
        uvs = [(u1, v0), (u0, v0), (u0, v1), (u1, v1)]
    return uvs


_seed_counter = [0]


def quad(part, bl, br, tr, tl, tile, mode='swatch', flip=False, M=None, smooth=False, facing=None):
    """Quad given counter-clockwise as seen from outside (bottom-left, bottom-right, top-right, top-left).
    `facing` (local space) re-orders the corners when the given winding points the other way."""
    pts = [Vector(p) for p in (bl, br, tr, tl)]
    if facing is not None and (pts[1] - pts[0]).cross(pts[3] - pts[0]).dot(Vector(facing)) < 0:
        pts = [pts[1], pts[0], pts[3], pts[2]]
    w, h = (pts[1] - pts[0]).length, (pts[3] - pts[0]).length
    if M is not None:
        pts = [M @ p for p in pts]
    _seed_counter[0] += 1
    if _tiled[0] and tile in TILED:
        mat, tint = TILED[tile]
        return part.face(pts, world_uv(pts, TILED_SOURCES[mat][1]), smooth, mat, tint)
    return part.face(pts, quad_uv(tile, mode, w, h, flip, _seed_counter[0]), smooth)


def world_uv(pts, size):
    """Planar projection at real scale on the dominant axis, so tiled textures keep their size."""
    n = (pts[1] - pts[0]).cross(pts[3] - pts[0])
    ax = max(range(3), key=lambda i: abs(n[i]))
    if ax == 1:
        return [(p.x / size, -p.z / size) for p in pts]
    if ax == 0:
        return [(-p.z * (1 if n.x > 0 else -1) / size, p.y / size) for p in pts]
    return [(p.x * (1 if n.z > 0 else -1) / size, p.y / size) for p in pts]


FACES = {  # outward normal, up vector
    'px': ((1, 0, 0), (0, 1, 0)), 'nx': ((-1, 0, 0), (0, 1, 0)),
    'pz': ((0, 0, 1), (0, 1, 0)), 'nz': ((0, 0, -1), (0, 1, 0)),
    'py': ((0, 1, 0), (0, 0, -1)), 'ny': ((0, -1, 0), (0, 0, 1)),
}


def box(part, centre, size, tiles='concrete', rx=0.0, rz=0.0, ry=0.0, skip=(), bevel=0.0, M=None):
    """Axis box like the prototype's `block` (size = width X, height Y, length Z)."""
    half = Vector(size) / 2
    T = xform(centre, rx, rz, ry)
    if M is not None:
        T = M @ T
    spec = tiles if isinstance(tiles, dict) else {'*': tiles}
    corners = {}
    for name, (n, up) in FACES.items():
        if name in skip:
            continue
        n, up = Vector(n), Vector(up)
        r = up.cross(n)
        a, b = abs(r.dot(half)), abs(up.dot(half))
        c = Vector((n.x * half.x, n.y * half.y, n.z * half.z))
        pts = [c - r * a - up * b, c + r * a - up * b, c + r * a + up * b, c - r * a + up * b]
        t = spec.get(name, spec.get('*'))
        tile, mode, flip = (t, 'swatch', False) if isinstance(t, str) else (t + ('', False))[:3] if len(t) == 2 else t
        if mode == '':
            mode = 'swatch'
        ids = quad(part, *pts, tile, mode, flip, T)
        if ids:
            for p, i in zip(pts, ids):
                corners[tuple(round(x * 2 / max(s, 1e-9)) for x, s in zip(p, size))] = i
    if bevel > 0:
        keys = list(corners)
        for i, k1 in enumerate(keys):
            for k2 in keys[i + 1:]:
                if sum(1 for a, b in zip(k1, k2) if a != b) == 1:
                    e = tuple(sorted((corners[k1], corners[k2])))
                    part.bevel[e] = max(part.bevel.get(e, 0), bevel)


def cylinder(part, centre, radius, length, tile, sides=12, rx=0.0, rz=0.0, ry=0.0, caps=(True, True),
             radius_top=None, M=None, cap_tile=None):
    """Cylinder along local Y like the prototype's `drum`."""
    T = xform(centre, rx, rz, ry)
    if M is not None:
        T = M @ T
    rt = radius if radius_top is None else radius_top
    u0, v0, u1, v1 = uv_rect(tile)
    circ = 2 * math.pi * radius
    fu = min(1.0, circ / SWATCH_METRES)
    fv = min(1.0, length / SWATCH_METRES)
    ring = lambda r, y: [T @ Vector((r * math.sin(2 * math.pi * i / sides), y, r * math.cos(2 * math.pi * i / sides)))
                         for i in range(sides)]
    bot, top = ring(radius, -length / 2), ring(rt, length / 2)
    for i in range(sides):
        j = (i + 1) % sides
        ua, ub = u0 + (u1 - u0) * fu * i / sides, u0 + (u1 - u0) * fu * (i + 1) / sides
        vb, vt = v0, v0 + (v1 - v0) * fv
        part.face([bot[i], bot[j], top[j], top[i]], [(ua, vb), (ub, vb), (ub, vt), (ua, vt)], True)
    ct = cap_tile or tile
    cu0, cv0, cu1, cv1 = uv_rect(ct)
    cuv = lambda i: (cu0 + (cu1 - cu0) * (0.5 + 0.5 * math.sin(2 * math.pi * i / sides)),
                     cv0 + (cv1 - cv0) * (0.5 + 0.5 * math.cos(2 * math.pi * i / sides)))
    if caps[1]:
        part.face(top, [cuv(i) for i in range(sides)])
    if caps[0]:
        part.face(list(reversed(bot)), [cuv(i) for i in reversed(range(sides))])


def tube(part, path, radius, tile, sides=6):
    """Swept tube along a polyline (hoses). Smooth shaded, open ends."""
    u0, v0, u1, v1 = uv_rect(tile)
    rings, prev_n = [], None
    for k, p in enumerate(path):
        p = Vector(p)
        t = (Vector(path[min(k + 1, len(path) - 1)]) - Vector(path[max(k - 1, 0)])).normalized()
        n = prev_n if prev_n is not None else (Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0)))
        n = (n - t * n.dot(t)).normalized()
        prev_n = n
        b = t.cross(n)
        rings.append([p + (n * math.cos(2 * math.pi * i / sides) + b * math.sin(2 * math.pi * i / sides)) * radius
                      for i in range(sides)])
    for k in range(len(rings) - 1):
        for i in range(sides):
            j = (i + 1) % sides
            va, vb = v0 + (v1 - v0) * k / len(rings), v0 + (v1 - v0) * (k + 1) / len(rings)
            ua, ub = u0 + (u1 - u0) * i / sides, u0 + (u1 - u0) * (i + 1) / sides
            part.face([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]],
                      [(ua, va), (ub, va), (ub, vb), (ua, vb)], True)


def prism(part, profile, x0, x1, tile_side, tile_cap, M=None, bevel=0.0):
    """Extrude a (z, y) profile, counter-clockwise with z right and y up, between local x0 and x1."""
    T = M or Matrix.Identity(4)
    n = len(profile)
    left = [T @ Vector((x0, y, z)) for z, y in profile]
    right = [T @ Vector((x1, y, z)) for z, y in profile]
    cu0, cv0, cu1, cv1 = uv_rect(tile_cap)
    zs, ys = [p[0] for p in profile], [p[1] for p in profile]
    span = lambda z, y: (cu0 + (cu1 - cu0) * (z - min(zs)) / (max(zs) - min(zs)),
                         cv0 + (cv1 - cv0) * (y - min(ys)) / (max(ys) - min(ys)))
    part.face(list(reversed(right)), [span(z, y) for z, y in reversed(profile)])
    part.face(left, [span(z, y) for z, y in profile])
    for i in range(n):
        j = (i + 1) % n
        seg = (Vector(profile[j]) - Vector(profile[i])).length
        uvs = quad_uv(tile_side, 'swatch', seg, abs(x1 - x0))
        ids = part.face([left[j], left[i], right[i], right[j]], [uvs[0], uvs[1], uvs[2], uvs[3]])
        if bevel and ids:
            part.bevel[tuple(sorted((ids[0], ids[3])))] = bevel
            part.bevel[tuple(sorted((ids[1], ids[2])))] = bevel


# ---------------------------------------------------------------------------------------------
# Modules. Each returns a Part in its own local frame (origin on the ground, game axes).
# ---------------------------------------------------------------------------------------------
def build_apron(lod):
    """Parking slab 24 x 36 m, top at Y 0.035 (prototype: tar block centred at -0.19, 0.45 thick)."""
    p = Part('apron')
    W, L, top, bottom = 24, 36, 0.035, -0.415
    box(p, (0, (top + bottom) / 2, 0), (W, top - bottom, L),
        {'py': ('apron', 'fit'), '*': 'apron_edge'}, skip=('ny',), bevel=0.6 if lod == 'near' else 0)
    if lod == 'near':   # stall lines of the prototype, painted on the tiled asphalt
        y = top + 0.004
        for i in range(9):
            z = -L / 2 + i * 4
            quad(p, (-6.72, y, z + 0.06), (6.72, y, z + 0.06), (6.72, y, z - 0.06), (-6.72, y, z - 0.06),
                 'stripe', 'fit')
    return p


def shop_openings(L=23):
    """Bays of the prototype shed: every 3.6 m from -L/2 + 2; the first one is a door."""
    out, k = [], -L / 2 + 2
    while k < L / 2:
        out.append((k, k < 2.1 - L / 2))
        k += 3.6
    return out


def build_shop(lod, W=10.0, L=23.0, H=4.0):
    """Shop `shed` 10 x 23 m, 4 m high. Long facades face +-X, glazed ends face +-Z."""
    p = Part('shop')
    plinth, base = 0.45, -0.3
    bays = shop_openings(L)
    if lod == 'far':
        box(p, (0, (H + base) / 2, 0), (W, H - base, L), {'*': 'cream', 'py': 'roof'}, skip=('ny',))
        box(p, (0, H, 0), (W + 0.7, 0.28, L + 0.7), {'*': 'iron', 'py': 'roof'}, rx=0.022, skip=('ny',))
        return p
    for d in (-1, 1):
        x = d * W / 2
        M = xform((0, 0, 0), ry=0 if d > 0 else math.pi)   # build the +X facade, mirror for -X
        # Facade surface split around openings, with recessed reveals in `near`.
        cuts = []
        for k, door in bays:
            zc = k if d > 0 else -k
            y0, y1 = (0.0, 2.5) if door else (1.17, 2.53)
            cuts.append((zc - 0.86, zc + 0.86, y0, y1, door))
        cuts.sort()
        z = -L / 2
        segments = []
        for a, b, y0, y1, door in cuts:
            segments.append((z, a, None))
            segments.append((a, b, (y0, y1, door)))
            z = b
        segments.append((z, L / 2, None))
        wall_bottom = plinth
        for a, b, op in segments:
            # facade in local frame: plane x = W/2, outward +X, right = -Z, so bl has the larger z
            def wq(y0, y1, tile='cream'):
                if y1 - y0 > 1e-4 and b - a > 1e-4:
                    quad(p, (W / 2, y0, b), (W / 2, y0, a), (W / 2, y1, a), (W / 2, y1, b), tile, M=M)
            if op is None:
                wq(wall_bottom, H)
                continue
            y0, y1, door = op
            lo = max(y0, wall_bottom)
            wq(wall_bottom, lo)
            wq(y1, H)
            depth = 0.14 if lod == 'near' else 0.0
            back = W / 2 - depth
            tile = ('door', 'fit') if door else ('glass', 'swatch')
            if depth:
                quad(p, (back, y0, b), (back, y0, a), (back, y1, a), (back, y1, b), tile[0], tile[1], M=M)
                quad(p, (W / 2, y0, a), (back, y0, a), (back, y1, a), (W / 2, y1, a), 'cream_shade', M=M, facing=(0, 0, 1))  # jamb
                quad(p, (back, y0, b), (W / 2, y0, b), (W / 2, y1, b), (back, y1, b), 'cream_shade', M=M,
                     facing=(0, 0, -1))  # jamb
                quad(p, (W / 2, y1, b), (W / 2, y1, a), (back, y1, a), (back, y1, b), 'cream_shade', M=M,
                     facing=(0, -1, 0))  # head
                if not door:
                    quad(p, (back, y0, b), (back, y0, a), (W / 2, y0, a), (W / 2, y0, b), 'concrete', M=M,
                         facing=(0, 1, 0))
                    box(p, (W / 2 + 0.04, y0 - 0.04, (a + b) / 2), (0.14, 0.08, b - a + 0.16), 'concrete',
                        skip=('nx',), M=M)  # sill
                if door and lo > y0:
                    pass
            else:
                quad(p, (W / 2 + 0.012, y0, b), (W / 2 + 0.012, y0, a), (W / 2 + 0.012, y1, a),
                     (W / 2 + 0.012, y1, b), tile[0], tile[1], M=M)
        # Plinth (soubassement), proud by 4 cm, interrupted by the doors.
        z = -L / 2
        door_spans = sorted((c[0], c[1]) for c in cuts if c[4])
        spans, start = [], -L / 2 - 0.04
        for a, b in door_spans:
            spans.append((start, a))
            start = b
        spans.append((start, L / 2 + 0.04))
        for a, b in spans:
            if lod == 'near':
                box(p, (W / 2 + 0.02, (plinth + base) / 2, (a + b) / 2), (0.04 + 1e-3, plinth - base, b - a),
                    'concrete', skip=('nx', 'ny'), M=M)
            else:
                quad(p, (W / 2 + 0.01, base, b), (W / 2 + 0.01, base, a), (W / 2 + 0.01, plinth, a),
                     (W / 2 + 0.01, plinth, b), 'concrete', M=M)
        if lod == 'near':  # door thresholds fill the plinth gap at floor level
            for a, b in door_spans:
                quad(p, (W / 2, base, b), (W / 2, base, a), (W / 2, 0.0, a), (W / 2, 0.0, b), 'concrete', M=M)
        else:
            for a, b in door_spans:
                quad(p, (W / 2, base, b), (W / 2, base, a), (W / 2, 0.0, a), (W / 2, 0.0, b), 'concrete', M=M)
        # Accent band at the eaves (prototype: 0.12 x 0.42 line at y = h - 0.55).
        box(p, (W / 2 + 0.03, H - 0.55, 0), (0.06, 0.42, L), 'accent', skip=('nx',), M=M,
            bevel=0.15 if lod == 'near' else 0)
    # Glazed ends (prototype: glass line w*0.7 x h*0.32 at h/2 through the whole length).
    for d in (-1, 1):
        M = xform((0, 0, 0), ry=0 if d > 0 else math.pi)
        gx, gy0, gy1 = W * 0.35, H * 0.5 - H * 0.16, H * 0.5 + H * 0.16
        zf = L / 2
        # end wall pieces around the glazing; local frame: plane z = L/2, outward +Z, right = +X
        quad(p, (-W / 2, base, zf), (W / 2, base, zf), (W / 2, plinth, zf), (-W / 2, plinth, zf), 'concrete', M=M)
        quad(p, (-W / 2, plinth, zf), (W / 2, plinth, zf), (W / 2, gy0, zf), (-W / 2, gy0, zf), 'cream', M=M)
        quad(p, (-W / 2, gy1, zf), (W / 2, gy1, zf), (W / 2, H, zf), (-W / 2, H, zf), 'cream', M=M)
        quad(p, (-W / 2, gy0, zf), (-gx, gy0, zf), (-gx, gy1, zf), (-W / 2, gy1, zf), 'cream', M=M)
        quad(p, (gx, gy0, zf), (W / 2, gy0, zf), (W / 2, gy1, zf), (gx, gy1, zf), 'cream', M=M)
        depth = 0.16 if lod == 'near' else 0.0
        if depth:
            zb = zf - depth
            quad(p, (-gx, gy0, zb), (gx, gy0, zb), (gx, gy1, zb), (-gx, gy1, zb), 'shop_glass', 'fit', M=M)
            quad(p, (-gx, gy0, zf), (-gx, gy0, zb), (-gx, gy1, zb), (-gx, gy1, zf), 'cream_shade', M=M)
            quad(p, (gx, gy0, zb), (gx, gy0, zf), (gx, gy1, zf), (gx, gy1, zb), 'cream_shade', M=M)
            quad(p, (-gx, gy1, zf), (-gx, gy1, zb), (gx, gy1, zb), (gx, gy1, zf), 'cream_shade', M=M)
            quad(p, (-gx, gy0, zb), (-gx, gy0, zf), (gx, gy0, zf), (gx, gy0, zb), 'concrete', M=M)
            for mx in (-gx / 2, 0.0, gx / 2):  # mullions
                box(p, (mx, (gy0 + gy1) / 2, zb + 0.05), (0.09, gy1 - gy0, 0.1), 'iron', skip=('nz',), M=M)
        else:
            quad(p, (-gx, gy0, zf + 0.012), (gx, gy0, zf + 0.012), (gx, gy1, zf + 0.012), (-gx, gy1, zf + 0.012),
                 'shop_glass', 'fit', M=M)
    # Roof slab with drip edge (prototype: iron 10.7 x 0.28 x 23.7 at y = h, pitched 0.022 rad on X).
    box(p, (0, H, 0), (W + 0.7, 0.28, L + 0.7), {'*': 'iron', 'py': 'roof'}, rx=0.022,
        bevel=0.3 if lod == 'near' else 0)
    if lod == 'near':
        box(p, (W / 2 - 1.4, H + 0.5, -L / 2 + 3), (0.9, 0.7, 0.9), {'*': 'galvanized', 'py': 'vent'}, bevel=0.2)
        cylinder(p, (-2.5, H + 0.6, 6), 0.14, 0.9, 'galvanized', 8)
        cylinder(p, (-2.5, H + 1.08, 6), 0.24, 0.06, 'galvanized', 8)
    return p


def build_plank(lod):
    """Boarded window: rust plank 2.15 x 0.26 x 0.1 tilted 0.4 rad around X, like the prototype."""
    p = Part('plank')
    if lod == 'far':
        return p
    box(p, (0, 0, 0), (0.1, 0.26, 2.15), 'plank', rx=0.4, bevel=0.2 if lod == 'near' else 0)
    if lod == 'near':
        box(p, (-0.02, 0, 0), (0.06, 0.24, 1.9), 'plank', rx=-0.35)   # second, crossed board
    return p


def build_roofunit(lod):
    """Optional rooftop unit, prototype rust block 1.6 x 1 x 2 (60 % of seeds)."""
    p = Part('roofunit')
    box(p, (0, 0, 0), (1.6, 1.0, 2.0), {'*': 'rust', 'py': 'vent'}, skip=('ny',),
        bevel=0.3 if lod == 'near' else 0)
    if lod == 'near':
        cylinder(p, (0, 0.52, 0.3), 0.42, 0.05, 'shadow', 10, caps=(False, True))
        for z in (-0.7, 0.7):
            box(p, (0, -0.47, z), (1.7, 0.06, 0.12), 'iron', skip=('ny',))
    return p


def build_canopy(lod):
    """Canopy 15 x 23 m: underside 5.36, top 6.29, fascia (cream band + accent band), beams,
    dead light boxes and three clad columns at Z -8, 0, 8. Local origin under the column line."""
    p = Part('canopy')
    W, L, y_low, y_mid, y_top = 15.1, 23.1, 5.36, 5.95, 6.29
    hw, hl = W / 2, L / 2
    if lod == 'far':
        box(p, (0, (y_low + y_top) / 2, 0), (W, y_top - y_low, L),
            {'*': 'cream_paint', 'py': 'roof', 'ny': 'soffit'})
        for z in (-8, 0, 8):
            box(p, (0, y_low / 2, z), (0.45, y_low, 0.45), 'iron', skip=('ny', 'py'))
        return p
    t = 0.14 if lod == 'near' else 0.0
    soffit_y = 5.85 if lod == 'near' else y_low
    bev = 0.4 if lod == 'near' else 0
    # Fascia: four sides; the -X side (towards the road) carries the ghost sign, its +Z end is bent.
    bend_len = 2.6

    def fascia_side(M, length, ghost, bent=False):
        straight_end = hl - bend_len if bent else hl
        a, b = -length / 2, straight_end if bent else length / 2
        # local frame: outward +X at x = hw, right = -Z
        def faces(Mx, za, zb, ghost_fit):
            quad(p, (hw, y_low, zb), (hw, y_low, za), (hw, y_mid, za), (hw, y_mid, zb),
                 'fascia_ghost' if ghost_fit else 'fascia_plain', 'fit' if ghost_fit else 'swatch', M=Mx)
            quad(p, (hw, y_mid, zb), (hw, y_mid, za), (hw, y_top, za), (hw, y_top, zb), 'accent', M=Mx)
            quad(p, (hw, y_top, zb), (hw, y_top, za), (hw - max(t, 0.14), y_top, za), (hw - max(t, 0.14), y_top, zb),
                 'accent', M=Mx)  # cap
            if t:
                quad(p, (hw - t, y_low, zb), (hw, y_low, zb), (hw, y_low, za), (hw - t, y_low, za), 'iron', M=Mx,
                     facing=(0, -1, 0))
                quad(p, (hw - t, y_low, za), (hw - t, y_low, zb), (hw - t, soffit_y, zb), (hw - t, soffit_y, za),
                     'cream_shade', M=Mx)  # inner return, seen from the driver's seat
        faces(M, a, b, ghost)
        if bent:
            # hinge at z = straight_end, the free corner drops 0.55 m and leans out a little
            hinge = Vector((hw, y_top, straight_end))
            R = (Matrix.Translation(hinge) @ Euler((0.0, 0.05, 0.0), 'XYZ').to_matrix().to_4x4()
                 @ Matrix.Rotation(0.22, 4, 'X') @ Matrix.Translation(-hinge))
            faces(M @ R, straight_end + 0.02, length / 2, False)
            # torn back: the end of the bent piece shows the steel edge
            quad(p, (hw - t, y_low, length / 2), (hw, y_low, length / 2), (hw, y_top, length / 2),
                 (hw - t, y_top, length / 2), 'rust', M=M @ R)

    fascia_side(xform(ry=0), L, False)
    fascia_side(xform(ry=math.pi), L, True, bent=True)
    # short sides (+-Z): build as if at +X with the length W, then rotate
    for ry in (math.pi / 2, -math.pi / 2):
        M = xform(ry=ry)
        hw_saved = hw
        # a short side sits at distance hl from the centre and spans W
        za, zb = -W / 2, W / 2
        quad(p, (hl, y_low, zb), (hl, y_low, za), (hl, y_mid, za), (hl, y_mid, zb), 'fascia_plain', M=M)
        quad(p, (hl, y_mid, zb), (hl, y_mid, za), (hl, y_top, za), (hl, y_top, zb), 'accent', M=M)
        if t:
            quad(p, (hl - t, y_low, zb), (hl, y_low, zb), (hl, y_low, za), (hl - t, y_low, za), 'iron', M=M,
                 facing=(0, -1, 0))
            quad(p, (hl - t, y_low, za), (hl - t, y_low, zb), (hl - t, soffit_y, zb), (hl - t, soffit_y, za),
                 'cream_shade', M=M)
    # Roof deck just under the fascia top, and the soffit.
    inner = 0.14
    quad(p, (-hw + inner, y_top - 0.08, hl - inner), (hw - inner, y_top - 0.08, hl - inner),
         (hw - inner, y_top - 0.08, -hl + inner), (-hw + inner, y_top - 0.08, -hl + inner), 'roof')
    quad(p, (-hw + inner, soffit_y, -hl + inner), (hw - inner, soffit_y, -hl + inner),
         (hw - inner, soffit_y, hl - inner), (-hw + inner, soffit_y, hl - inner), 'soffit', 'fit')
    if lod == 'near':
        # Main beam along Z over the columns, three cross beams, bottom at 5.42 (above the fascia edge).
        beam_b = 5.42
        box(p, (0, (beam_b + soffit_y) / 2, 0), (0.42, soffit_y - beam_b, L - 2 * inner), 'iron', skip=('py',),
            bevel=0.3)
        for z in (-8, 0, 8):
            box(p, (0, (beam_b + soffit_y) / 2, z), (W - 2 * inner, soffit_y - beam_b, 0.36), 'iron',
                skip=('py',), bevel=0.3)
        # Light boxes, one per bay and side, all dead; one lens missing, one box hanging.
        k = 0
        for zc in (-10.0, -4.0, 4.0, 10.0):
            for xc in (-3.6, 3.6):
                k += 1
                hang = 0.0
                rot = 0.0
                if k == 6:
                    hang, rot = 0.25, 0.3
                lens = 'shadow' if k == 3 else 'lens'
                box(p, (xc, soffit_y - 0.07 - hang, zc), (0.62, 0.14, 1.25), {'*': 'galvanized', 'ny': lens},
                    rx=rot, skip=('py',), bevel=0.15)
    elif lod == 'mid':
        box(p, (0, (5.42 + y_low + 0.3) / 2, 0), (0.42, 0.3, L - 0.3), 'iron', skip=('py',))
    # Columns 0.45 m square with a cast foot and a capital bracket.
    for z in (-8, 0, 8):
        top = soffit_y - (0.43 if lod == 'near' else 0)
        box(p, (0, top / 2, z), (0.45, top, 0.45), 'iron', skip=('ny', 'py'), bevel=0.3 if lod == 'near' else 0)
        if lod == 'near':
            box(p, (0, 0.2, z), (0.62, 0.4, 0.62), 'concrete', skip=('ny',), bevel=0.8)
            box(p, (0, top - 0.12, z), (0.6, 0.24, 0.6), 'iron', skip=('ny',), bevel=0.2)
    return p


def build_pump(lod):
    """Fuel pump 0.84 (X) x 1.8 (Y) x 1 (Z), displays facing +-X towards both lanes."""
    p = Part('pump')
    if lod == 'far':
        box(p, (0, 0.9, 0), (0.84, 1.8, 1.0), {'*': 'red', 'px': ('pump_face', 'fit'), 'nx': ('pump_face', 'fit')},
            skip=('ny',))
        return p
    near = lod == 'near'
    box(p, (0, 0.06, 0), (0.98, 0.12, 1.14), 'concrete', skip=('ny',), bevel=0.4 if near else 0)
    box(p, (0, 0.56, 0), (0.84, 0.88, 1.0), {'*': ('pump_side', 'fit')}, skip=('ny', 'py'), bevel=0.2 if near else 0)
    box(p, (0, 1.36, 0), (0.97, 0.72, 1.08), {'*': 'cream_paint', 'px': ('pump_face', 'fit'),
                                                'nx': ('pump_face', 'fit')}, bevel=0.2 if near else 0)
    box(p, (0, 1.76, 0), (0.88, 0.08, 1.02), 'red', skip=('ny',), bevel=0.4 if near else 0)
    if near:
        # Holster with the nozzle put away, on the +Z flank, and a hose loop resting on the body.
        box(p, (0, 1.05, 0.55), (0.3, 0.32, 0.1), 'iron', skip=('nz',), bevel=0.2)
        box(p, (0.02, 1.0, 0.64), (0.08, 0.1, 0.24), 'galvanized', rx=0.5)       # nozzle spout
        box(p, (0.0, 1.13, 0.64), (0.07, 0.24, 0.07), 'rubber')                      # grip
        hose = [(0.18, 1.62, 0.54)]
        for i in range(1, 10):
            s = i / 9
            hose.append((0.2 + 0.03 * math.sin(s * math.pi), 1.62 - 1.28 * math.sin(s * math.pi * 0.95),
                         0.54 + 0.06 + 0.06 * math.sin(s * math.pi)))
        hose.append((0.06, 1.18, 0.62))
        tube(p, hose, 0.022, 'rubber', 5)
    return p


def build_sign(lod, text_w=8.0, y=8.5):
    """Pole sign `sign` module: square mast 0.32, box 8 x 2.48 x 0.38, two faces read correctly."""
    p = Part('sign')
    h = text_w * 0.31
    bottom = y - h / 2
    face = {'pz': ('sign_face', 'fit'), 'nz': ('sign_face', 'fit'), '*': 'accent'}
    if lod == 'far':
        box(p, (0, bottom / 2, 0), (0.32, bottom + 0.6, 0.32), 'iron', skip=('ny', 'py'))
        box(p, (0, y, 0), (text_w, h, 0.38), face)
        return p
    near = lod == 'near'
    box(p, (0, (bottom - 0.6) / 2 + 0.3 - 0.3, 0), (0.32, bottom + 0.6, 0.32), 'iron', skip=('ny', 'py'),
        bevel=0.2 if near else 0)
    if near:
        box(p, (0, 0.05, 0), (0.7, 0.1, 0.7), 'galvanized', skip=('ny',), bevel=0.3)    # base plate
        for side in (-1, 1):                                                              # brackets
            box(p, (side * 0.9, bottom - 0.12, 0), (0.12, 0.24, 0.3), 'iron', skip=('py',))
        box(p, (0, bottom - 0.3, 0), (2.1, 0.14, 0.2), 'iron', bevel=0.2)
        # Caisson with faces recessed 3 cm inside a cream rim.
        rim, d = 0.12, 0.38
        box(p, (0, y, 0), (text_w, h, d - 0.06), {'*': 'accent', 'pz': ('sign_face', 'fit'),
                                                   'nz': ('sign_face', 'fit')}, bevel=0)
        for z in (-1, 1):
            zf = z * (d / 2)
            Mz = xform(ry=0 if z > 0 else math.pi)
            for (x0, y0, x1, y1) in ((-text_w / 2, y + h / 2 - rim, text_w / 2, y + h / 2),
                                     (-text_w / 2, y - h / 2, text_w / 2, y - h / 2 + rim)):
                box(p, ((x0 + x1) / 2, (y0 + y1) / 2, d / 2 - 0.03), (x1 - x0, y1 - y0, 0.06),
                    'cream_paint', skip=('nz',), M=Mz)
            for x0 in (-text_w / 2, text_w / 2 - rim):
                box(p, (x0 + rim / 2, y, d / 2 - 0.03), (rim, h - 2 * rim, 0.06), 'cream_paint',
                    skip=('nz', 'py', 'ny'), M=Mz)
    else:
        box(p, (0, y, 0), (text_w, h, 0.38), face)
    return p


def build_wreck(lod):
    """Simplified utility-truck wreck (parking version of fiche 02), cab towards +Z.
    Envelope from the prototype: chassis 2.5 x 6.4, axles at Z +-2, roof near Y 2.65."""
    p = Part('wreck')
    sag = xform((0, 0, 0), rx=-0.07)
    if lod == 'far':
        box(p, (0, 0.49, 0), (2.5, 0.57, 6.4), 'iron', rx=-0.07, skip=('ny',))
        box(p, (0, 1.51, 1.85), (2.54, 2.25, 2.28), {'*': 'rust', 'pz': 'glass'}, rx=-0.1, skip=('ny',))
        box(p, (0, 1.23, -1.2), (2.5, 1.2, 3.8), 'accent', rx=-0.07, skip=('ny',))
        return p
    near = lod == 'near'
    # Chassis rails and bumper.
    for x in (-0.75, 0.75):
        box(p, (x, 0.62, 0), (0.18, 0.24, 6.3), 'iron', skip=(), M=sag)
    box(p, (0, 0.6, 3.15), (2.4, 0.26, 0.16), 'galvanized', M=sag, bevel=0.2 if near else 0)
    # Cab: profile (z, y) with a raked windscreen, extruded across 2.5 m.
    cab = [(0.7, 0.75), (3.05, 0.75), (3.1, 1.45), (2.75, 2.3), (2.5, 2.65), (0.7, 2.65)]
    prism(p, cab, -1.25, 1.25, 'rust', 'wreck_side', M=sag @ xform(rx=-0.03), bevel=0.3 if near else 0)
    # Windscreen and side windows as shallow dark panels on the cab.
    Mc = sag @ xform(rx=-0.03)
    ws_a, ws_b = Vector((2.75, 2.3)), Vector((2.5, 2.6))
    nrm = Vector((ws_b.y - ws_a.y, -(ws_b.x - ws_a.x))).normalized() * 0.012
    quad(p, (-1.05, 2.33 + nrm.y, 2.73 + nrm.x), (1.05, 2.33 + nrm.y, 2.73 + nrm.x),
         (1.05, 2.58 + nrm.y, 2.55 + nrm.x), (-1.05, 2.58 + nrm.y, 2.55 + nrm.x), 'glass', M=Mc)
    for s in (-1, 1):
        xs = s * 1.262
        if s > 0:
            quad(p, (xs, 1.75, 2.4), (xs, 1.75, 1.0), (xs, 2.45, 1.0), (xs, 2.45, 2.25), 'glass', M=Mc)
        else:   # empty frame on the left, dark cab inside
            quad(p, (xs, 1.75, 1.0), (xs, 1.75, 2.4), (xs, 2.45, 2.25), (xs, 2.45, 1.0), 'shadow', M=Mc)
        if near:  # headlights: one ochre, one empty
            box(p, (s * 0.82, 1.24, 3.11), (0.5, 0.28, 0.1), 'ochre' if s > 0 else 'shadow', M=sag, skip=('nz',))
    # Bed: floor + three walls, open top so the inside is visible (accent paint, tintable).
    bed_y0, bed_y1, bz0, bz1 = 0.78, 1.75, -3.1, 0.62
    bz, bl = (bz0 + bz1) / 2, bz1 - bz0
    box(p, (0, bed_y0 + 0.05, bz), (2.5, 0.1, bl), {'*': 'accent', 'py': 'rust'}, M=sag)
    if near:
        for s in (-1, 1):
            box(p, (s * 1.21, (bed_y0 + bed_y1) / 2, bz), (0.08, bed_y1 - bed_y0, bl),
                {'*': 'accent', 'px' if s > 0 else 'nx': ('wreck_side', 'swatch')}, M=sag, bevel=0.2)
        box(p, (0, (bed_y0 + bed_y1) / 2, bz0 + 0.04), (2.34, bed_y1 - bed_y0, 0.08), 'accent', M=sag, bevel=0.2)
        box(p, (0, (bed_y0 + bed_y1) / 2 - 0.25, bz1 - 0.05), (2.34, bed_y1 - bed_y0 - 0.5, 0.1), 'iron', M=sag)
    else:
        box(p, (0, (bed_y0 + bed_y1) / 2, bz), (2.5, bed_y1 - bed_y0, bl), 'accent', M=sag, skip=('ny',))
    # Wheels: 1.1 m flattened tyres, hub, sagging towards the rear axle like the prototype.
    sides = 12 if near else 8
    for s in (-1, 1):
        for axle in (-2, 2):
            cy = 0.39 + axle * 0.07
            cylinder(p, (s * 1.2, cy + 0.04, axle), 0.55, 0.46, 'rubber', sides, rz=math.pi / 2,
                     cap_tile='hub' if near else 'rubber')
    return p


BUILDERS = dict(apron=build_apron, shop=build_shop, canopy=build_canopy, pump=build_pump, sign=build_sign,
                plank=build_plank, roofunit=build_roofunit)
# The wreck is the shared module of fiche 02, built by assets/sites/wreck/build_wreck.py (Sketchfab, CC BY).
WRECK_GLB = os.path.join(REPO, 'assets', 'sites', 'wreck', 'export', 'wreck_{lod}.glb')
WRECK_NODE = 'wreck__rusty__{lod}'


def import_wreck(lod, coll):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=WRECK_GLB.format(lod=lod))
    keep = None
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.name == WRECK_NODE.format(lod=lod):
            keep = o
        else:
            bpy.data.objects.remove(o)
    for c in list(keep.users_collection):
        c.objects.unlink(keep)
    coll.objects.link(keep)
    keep.name = f'src.wreck.{lod}'
    return keep

# Seed-1 layout, from buildSite('fuel') in src/sites.ts (game space, site pivot).
SHOP_W, SHOP_L, SHOP_H = 10.0, 23.0, 4.0
STATIC = [  # (module, position, ry)
    ('apron', (-8, 0, 0), 0.0),
    ('shop', (10, 0, 0), 0.0),
    ('canopy', (-9, 0, 0), 0.0),
    ('pump', (-9, 0, -7), 0.0),
    ('pump', (-9, 0, 1), 0.0),
    ('pump', (-9, 0, 9), 0.0),
    ('sign', (-21, 0, -16), 0.0),
]
# Shop bays: roll() < 0.42 boards a bay; seed 1 boards only dir -1, k = 8.5. Roof unit: roll() < 0.6, absent.
SEED1_PLANKS = [(-1, 8.5)]
SEED1_ROOFUNIT = False
VARIABLE = [('wreck', (0, 0, -13), 0.0)] + [
    ('plank', (10 + d * (SHOP_W / 2 + 0.1), 1.9, k), 0.0) for d, k in SEED1_PLANKS] + (
    [('roofunit', (10 + SHOP_W * 0.25, SHOP_H + 0.5, 0), 0.0)] if SEED1_ROOFUNIT else [])


# ---------------------------------------------------------------------------------------------
# Blender side
# ---------------------------------------------------------------------------------------------
G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # game -> Blender


def to_blender(v):
    return Vector((v[0], -v[2], v[1]))


def collection(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def tiled_material(key):
    """Poly Haven set, albedo turned to grey (mean GREY_MEAN) so COLOR_0 carries the palette colour."""
    pid, _ = TILED_SOURCES[key]
    folder = os.path.join(POLYHAVEN, pid)
    def load(kind, size, data):
        img = bpy.data.images.load(os.path.join(folder, f'{pid}_{kind}_1k.jpg'))
        img.name = f'{key}_{kind}'
        if data:
            img.colorspace_settings.name = 'Non-Color'
        img.scale(size, size)
        return img
    diff = load('diff', 512, False)
    px = np.array(diff.pixels[:], np.float32).reshape(-1, 4)
    lum = px[:, :3] @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    grey = np.clip(lum / lum.mean() * GREY_MEAN, 0, 1)
    out = bpy.data.images.new(f'{key}_albedo', 512, 512)
    out.pixels.foreach_set(np.stack([grey, grey, grey, np.ones_like(grey)], 1).ravel())
    out.pack()
    bpy.data.images.remove(diff)
    nor = load('nor_gl', 512, True)
    nor.pack()
    arm = load('arm', 256, True)
    arm.pack()
    m = bpy.data.materials.new(f'site_{key}')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = out
    colattr = nt.nodes.new('ShaderNodeVertexColor')
    colattr.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    nt.links.new(tex.outputs['Color'], mix.inputs['A'])
    nt.links.new(colattr.outputs['Color'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
    ntex = nt.nodes.new('ShaderNodeTexImage')
    ntex.image = nor
    nmap = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(ntex.outputs['Color'], nmap.inputs['Color'])
    nt.links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
    atex = nt.nodes.new('ShaderNodeTexImage')
    atex.image = arm
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(atex.outputs['Color'], sep.inputs['Color'])
    nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
    nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
    return m


def bake_level(hi, low, lod):
    """Mid and far: one material. Smart UVs on the simplified mesh, albedo baked from the near level,
    accent mask baked from the atlas alpha into the albedo alpha."""
    size = dict(mid=512, far=256)[lod]
    me = low.data
    for layer in list(me.uv_layers):
        me.uv_layers.remove(layer)
    me.uv_layers.new(name='UVMap')
    bpy.ops.object.select_all(action='DESELECT')
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=3.0 / size, area_weight=0.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    albedo = bpy.data.images.new(f'fuel_baked_{lod}', size, size, alpha=True)
    mask = bpy.data.images.new(f'fuel_mask_{lod}', size, size, is_data=True)
    m = bpy.data.materials.new(f'fuel_site_{lod}')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.82
    bsdf.inputs['Specular IOR Level'].default_value = 0.35
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = albedo
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    mtex = nt.nodes.new('ShaderNodeTexImage')
    mtex.image = mask
    me.materials.clear()
    me.materials.append(m)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 4
    bake = scene.render.bake
    bake.use_selected_to_active = True
    bake.cage_extrusion = dict(mid=0.12, far=0.3)[lod]
    bake.max_ray_distance = dict(mid=0.4, far=0.9)[lod]
    bake.margin = 4
    def run(node, kind, source):
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
        bpy.ops.object.select_all(action='DESELECT')
        source.select_set(True)
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        if kind == 'DIFFUSE':
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})
        else:
            bpy.ops.object.bake(type='EMIT')
    run(tex, 'DIFFUSE', hi)
    # Mask source: a copy of the near level whose materials emit the atlas alpha (tiled ones emit 0).
    hm = hi.copy()
    hm.data = hi.data.copy()
    for c in hi.users_collection:
        c.objects.link(hm)
    for i, mat in enumerate(hm.data.materials):
        mm = bpy.data.materials.new(f'mask_{i}')
        mm.use_nodes = True
        mnt = mm.node_tree
        mnt.nodes.remove(mnt.nodes['Principled BSDF'])
        em = mnt.nodes.new('ShaderNodeEmission')
        mnt.links.new(em.outputs['Emission'], mnt.nodes['Material Output'].inputs['Surface'])
        if mat and mat.name == 'fuel_site':
            src_tex = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image.name == 'fuel_atlas')
            t = mnt.nodes.new('ShaderNodeTexImage')
            t.image = src_tex.image
            mnt.links.new(t.outputs['Alpha'], em.inputs['Color'])
        else:
            em.inputs['Color'].default_value = (0, 0, 0, 1)
        hm.data.materials[i] = mm
    run(mtex, 'EMIT', hm)
    bpy.data.objects.remove(hm)
    a = np.array(albedo.pixels[:], np.float32).reshape(-1, 4)
    k = np.array(mask.pixels[:], np.float32).reshape(-1, 4)
    a[:, 3] = (k[:, 0] > 0.5).astype(np.float32)
    albedo.pixels.foreach_set(a.ravel())
    albedo.alpha_mode = 'CHANNEL_PACKED'
    albedo.pack()
    nt.nodes.remove(mtex)
    bpy.data.images.remove(mask)
    return m


def make_material(atlas_img, orm_img):
    m = bpy.data.materials.new('fuel_site')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = atlas_img
    tex.interpolation = 'Linear'
    orm = nt.nodes.new('ShaderNodeTexImage')
    orm.image = orm_img
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(orm.outputs['Color'], sep.inputs['Color'])
    nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
    nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
    bsdf.inputs['Specular IOR Level'].default_value = 0.35
    return m


def level_material(base_mat, atlas, orm, lod):
    """Near keeps the 1024^2 atlas; mid and far get 512^2 and 256^2 copies (texture LOD)."""
    if lod == 'near':
        return base_mat
    size = dict(mid=512, far=256)[lod]
    img = atlas.copy()
    img.name = f'fuel_atlas_{size}'
    img.scale(size, size)
    img.pack()
    o = orm.copy()
    o.name = f'fuel_orm_{size // 4}'
    o.scale(size // 4, size // 4)
    o.pack()
    m = base_mat.copy()
    m.name = f'fuel_site_{lod}'
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE':
            n.image = img if n.image == atlas else o
    return m


def make_images(painter):
    atlas = bpy.data.images.new('fuel_atlas', A, A, alpha=True)
    px = np.concatenate([np.clip(painter.rgb, 0, 1), painter.mask[..., None]], axis=2)[::-1]
    atlas.pixels.foreach_set(px.astype(np.float32).ravel())
    atlas.filepath_raw = os.path.join(EXPORT_DIR, 'fuel_atlas.png')
    atlas.file_format = 'PNG'
    atlas.save()
    atlas.alpha_mode = 'CHANNEL_PACKED'
    atlas.pack()
    # ORM at 256^2: R occlusion (1, unused), G roughness per tile, B metalness (0, paint and rust only).
    R = 256
    orm = np.ones((R, R, 4), np.float32)
    orm[..., 2] = 0.0
    for name, (x, y, w, h) in TILES.items():
        orm[y // 4:(y + h) // 4, x // 4:(x + w) // 4, 1] = ROUGH.get(name, 0.8)
    orm_img = bpy.data.images.new('fuel_orm', R, R, alpha=False, is_data=True)
    orm_img.pixels.foreach_set(orm[::-1].ravel())
    orm_img.filepath_raw = os.path.join(EXPORT_DIR, 'fuel_orm.png')
    orm_img.file_format = 'PNG'
    orm_img.save()
    orm_img.colorspace_settings.name = 'Non-Color'
    orm_img.pack()
    return atlas, orm_img


def srgb_to_linear(c):
    c = np.asarray(c, np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def tint_linear(hex_colour):
    t = srgb_to_linear(srgb(hex_colour)) / srgb_to_linear(GREY_MEAN)
    return tuple(float(x) for x in np.clip(t, 0, 1)) + (1.0,)


def part_to_mesh(part, name, materials):
    me = bpy.data.meshes.new(name)
    verts = [to_blender(v) for v in part.verts]
    me.from_pydata(verts, [], part.faces)
    me.update(calc_edges=True)
    uv = me.uv_layers.new(name='UVMap')
    li = 0
    for poly, uvs, sm in zip(me.polygons, part.uvs, part.smooth):
        poly.use_smooth = sm
        for k in range(poly.loop_total):
            uv.data[poly.loop_start + k].uv = uvs[k]
    if part.bevel:
        bw = me.attributes.new('bevel_weight_edge', 'FLOAT', 'EDGE')
        for e in me.edges:
            key = tuple(sorted(e.vertices))
            bw.data[e.index].value = part.bevel.get(key, 0.0)
    for key in MATERIAL_SLOTS:
        me.materials.append(materials[key])
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    white = (1.0, 1.0, 1.0, 1.0)
    for poly, mat, tint in zip(me.polygons, part.mats, part.tints):
        poly.material_index = MATERIAL_SLOTS.index(mat)
        c = tint_linear(tint) if tint else white
        for li in poly.loop_indices:
            col.data[li].color = c
    return me


def add_dust(me, ground_z=0.0):
    """_DUST corner mask: 1 = dust lies here. Strongest near the ground and on surfaces facing up
    above head height (roofs, sign tops). Albedo stays clean: the engine picks the desert tint."""
    me.calc_loop_triangles()
    attr = me.attributes.get('_DUST') or me.attributes.new('_DUST', 'FLOAT', 'CORNER')
    vals = np.zeros(len(me.loops), np.float32)
    for poly in me.polygons:
        up = max(0.0, poly.normal.z)
        for li in poly.loop_indices:
            z = me.vertices[me.loops[li].vertex_index].co.z - ground_z
            ground = 1 - min(1.0, max(0.0, z / 1.1)) ** 0.7
            roof = (up ** 3) * (0.7 if z > 2.0 else 0.0)
            vals[li] = min(1.0, max(ground * (0.55 + 0.45 * (1 - up)), roof))
    attr.data.foreach_set('value', vals)


def new_object(name, me, coll, matrix=None):
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    if matrix is not None:
        ob.matrix_world = matrix
    return ob


def placement(pos, ry=0.0):
    """Game-space site placement converted to a Blender world matrix."""
    return G2B @ xform(pos, ry=ry) @ G2B.inverted()


def evaluated_copy(ob, name, coll, matrix):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.name = name
    me.transform(matrix)
    out = bpy.data.objects.new(name, me)
    coll.objects.link(out)
    return out


def triangulate_and_clean(ob):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(ob.data)
    bm.free()
    if 'bevel_weight_edge' in ob.data.attributes:
        ob.data.attributes.remove(ob.data.attributes['bevel_weight_edge'])
    add_dust(ob.data, ground_z=0.0)


def join(objs, name, coll):
    if len(objs) == 1:
        objs[0].name = objs[0].data.name = name
        return objs[0]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    out = bpy.context.view_layer.objects.active
    out.name = out.data.name = name
    return out


def export_glb(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=False, export_texcoords=True, export_normals=True,
                              export_tangents=False, export_attributes=True, export_vertex_color='MATERIAL',
                              export_materials='EXPORT', export_image_format='AUTO', export_cameras=False,
                              export_lights=False, export_extras=True)


def import_ref(coll, path, name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        coll.objects.link(o)
    return new


def collision_guides(coll):
    """Wireframes of the prototype `block` volumes = today's Rapier collider (204 triangles)."""
    blocks = [((-8, -0.19, 0), (24, 0.45, 36), 0), ((10, 1.75, 0), (10, 4.5, 23), 0),
              ((10, 4, 0), (10.7, 0.28, 23.7), 0.022), ((-21, 3.95, -16), (0.32, 9.1, 0.32), 0),
              ((-21, 8.5, -16), (8, 2.48, 0.38), 0), ((-9, 5.7, 0), (15, 0.68, 23), 0),
              ((-9, 6.12, 0), (15.1, 0.34, 23.1), 0)]
    for z in (-8, 0, 8):
        blocks += [((-9, 2.8, z), (0.45, 5.7, 0.45), 0), ((-9, 0.9, z + 1), (0.84, 1.8, 1), 0)]
    blocks += [((0, 0.49, -13), (2.5, 0.57, 6.4), -0.07), ((0, 1.51, -11.15), (2.54, 2.25, 2.28), -0.1),
               ((0, 1.23, -14.2), (2.5, 1.2, 3.8), -0.07)]
    for i, (c, s, rx) in enumerate(blocks):
        part = Part('col')
        box(part, c, s, 'shadow', rx=rx)
        me = bpy.data.meshes.new(f'col_{i:02d}')
        me.from_pydata([to_blender(v) for v in part.verts], [], part.faces)
        ob = new_object(f'REF_collision_{i:02d}', me, coll)
        ob.display_type = 'WIRE'
        ob.hide_render = True
    return len(blocks)


def mesh_stats(ob):
    me = ob.data
    me.calc_loop_triangles()
    return dict(triangles=len(me.loop_triangles), vertices=len(me.vertices),
                materials=len([m for m in me.materials if m]))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    painter = build_atlas()
    atlas, orm = make_images(painter)
    mat = make_material(atlas, orm)
    materials = dict(atlas=mat, **{k: tiled_material(k) for k in TILED_SOURCES})

    src = collection('SOURCE')
    ref = collection('REF')
    prev = collection('PREVIEW')
    exp = collection('EXPORT')
    sources = {}
    for lod in LODS:
        lc = collection(f'SOURCE_{lod}', src)
        for name, builder in BUILDERS.items():
            _tiled[0] = lod == 'near' and name not in ('plank', 'roofunit')
            part = builder(lod)
            _tiled[0] = False
            if not part.faces:
                continue
            me = part_to_mesh(part, f'{KIND}.{name}.{lod}', materials)
            ob = new_object(f'src.{name}.{lod}', me, lc)
            if part.bevel and lod == 'near':
                bev = ob.modifiers.new('Chamfer', 'BEVEL')
                bev.limit_method = 'WEIGHT'
                bev.width = 0.05
                bev.segments = 1
                bev.use_clamp_overlap = True
                bev.miter_outer = 'MITER_SHARP'
            sources[(name, lod)] = ob
        sources[('wreck', lod)] = import_wreck(lod, lc)
        lc.hide_render = True
    src.hide_render = True

    # PREVIEW: seed-1 scene with linked duplicates, one sub-collection per level.
    for lod in LODS:
        pc = collection(f'PREVIEW_{lod}', prev)
        for name, pos, ry in STATIC + VARIABLE:
            s = sources.get((name, lod))
            if s is None:
                continue
            ob = bpy.data.objects.new(f'prev.{name}.{lod}', s.data)
            for m in s.modifiers:
                nm = ob.modifiers.new(m.name, m.type)
                for attr in ('limit_method', 'width', 'segments', 'use_clamp_overlap', 'miter_outer'):
                    setattr(nm, attr, getattr(m, attr))
            pc.objects.link(ob)
            ob.matrix_world = placement(pos, ry)

    # REF: Ranger and props for scale, collision wireframes.
    ranger = import_ref(ref, os.path.join(REPO, 'public', 'models', 'ranger.glb'), 'ranger')
    collision_guides(ref)

    # EXPORT: applied, triangulated copies. Static part merged per level at the site pivot.
    manifest = dict(kind=KIND, seed=SEED, generator='assets/sites/fuel/build_fuel.py',
                    axes='glTF +Y up, game space: X across, Y up, +Z forward; metres',
                    atlas=dict(albedo='fuel_atlas (1024^2, sRGB, embedded)', orm='fuel_orm (256^2, linear)',
                               albedo_alpha='accent tint mask: 1 = repaint with the seed accent '
                                            '([red, blue, rust, ochre][seed % 4]); preview painted blue (seed 1). '
                                            'Material is OPAQUE, alpha is never used for blending.',
                               orm_channels='R occlusion (1, unused), G roughness, B metalness (0)'),
                    vertex_attributes=dict(_DUST='float per corner, 0..1: where desert dust settles '
                                                  '(foot of walls, ground, upward faces above 2 m). '
                                                  'Mix the per-desert dust tint in the shader.'),
                    lod_distances_m=dict(near=60, mid=250, far='fog'),
                    files={}, instances_seed1=[], rules={})
    stats = {}
    statics = {}
    for lod in LODS:
        ec = collection(f'EXPORT_{lod}', exp)
        lmat = level_material(mat, atlas, orm, lod)
        parts = []
        for name, pos, ry in STATIC:
            s = sources[(name, lod)]
            parts.append(evaluated_copy(s, f'tmp.{name}.{lod}.{len(parts)}', ec, placement(pos, ry)))
        static = join(parts, f'{KIND}__static__{lod}', ec)
        nodes = [static]
        for name, variant in (('plank', 'a'), ('roofunit', 'a')):
            s = sources.get((name, lod))
            if s is not None:
                nodes.append(evaluated_copy(s, f'{KIND}__{name}__{variant}__{lod}', ec, Matrix.Identity(4)))
        info = []
        for ob in nodes:
            triangulate_and_clean(ob)
            # drop unused material slots (modules only use the atlas)
            used = sorted({p.material_index for p in ob.data.polygons})
            if ob is static and lod != 'near':
                bake_level(statics['near'], ob, lod)
            elif lod != 'near' or ob is not static:
                remap = {old: new for new, old in enumerate(used)}
                keep = [ob.data.materials[i] for i in used]
                for p in ob.data.polygons:
                    p.material_index = remap[p.material_index]
                ob.data.materials.clear()
                for mm in keep:
                    ob.data.materials.append(lmat if mm is mat else mm)
            if not (ob is static and lod == 'near'):
                for col in list(ob.data.color_attributes):
                    ob.data.color_attributes.remove(col)
            st = mesh_stats(ob)
            info.append(dict(node=ob.name, pivot='site origin' if ob is static else 'module origin', **st))
        statics[lod] = static
        fname = f'{KIND}_{lod}.glb'
        path = os.path.join(EXPORT_DIR, fname)
        export_glb(nodes, path)
        stats[fname] = dict(bytes=os.path.getsize(path), nodes=info)
        manifest['files'][fname] = dict(
            level=lod, bytes=os.path.getsize(path),
            atlas=dict(near=1024, mid=512, far=256)[lod],
            nodes=info,
            note='node fuel__static__<lod> = fixed part at the site pivot (apron, shop shell with every bay '
                 'glazed, canopy and columns, three pumps, GAS sign). The other nodes are the variable or '
                 'shared modules at their own origin, placed by the engine (see rules).')
    # Mid and far previews show the baked exports, so the renders compare what the game will load.
    for lod in ('mid', 'far'):
        pc = bpy.data.collections[f'PREVIEW_{lod}']
        for ob in list(pc.objects):
            if ob.name.split('.')[1] in ('apron', 'shop', 'canopy', 'pump', 'sign'):
                bpy.data.objects.remove(ob)
        pc.objects.link(bpy.data.objects.new(f'prev.static.{lod}', statics[lod].data))
    bpy.context.scene.render.engine = 'BLENDER_EEVEE'
    exp.hide_render = True
    lcs = bpy.context.view_layer.layer_collection.children
    lcs['EXPORT'].hide_viewport = True
    for c in src.children:
        lcs['SOURCE'].children[c.name].hide_viewport = True

    for name, pos, ry in VARIABLE:
        module = 'assets/sites/wreck/export/wreck_<lod>.glb#wreck__rusty__<lod>' if name == 'wreck' else \
            f'{KIND}__{name}__a__<lod>'
        manifest['instances_seed1'].append(dict(module=module, position=list(pos), rotation_y=ry))
    manifest['rules'] = dict(
        wreck='always one at (0, 0, -13): shared module of fiche 02, node wreck__rusty__<lod> of '
              'assets/sites/wreck/export/wreck_<lod>.glb (Sketchfab model, CC BY: credit required)',
        plank='for each long facade dir in (-1, 1) and bay k = -L/2 + 2 + 3.6 i (k < L/2): if roll() < 0.42 '
              'place at (10 + dir * (W/2 + 0.1), 1.9, k), W = 10, L = 23. The first bay (k = -9.5) is a door '
              'in the prototype too; keep the roll order of src/sites.ts.',
        roofunit='after the bays: if roll() < 0.6 place at (10 + W * 0.25, H + 0.5, 0), H = 4',
        accent='[red, blue, rust, ochre][seed % 4], through the albedo alpha mask',
        draw_calls='near: static (+ planks merged) + wreck = 2; mid: 2; far: 2 (the wreck has its own '
                   'material and textures, shared by every site that uses it)',
        collision='unchanged: keep the Rapier collider built from `block` in buildSite (204 triangles)')
    with open(os.path.join(EXPORT_DIR, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, indent=2)

    # Hide the reference car in the source view, keep it for renders.
    scene['fuel_stats'] = json.dumps(stats)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'fuel.blend'), compress=True)
    with open(os.path.join(EXPORT_DIR, 'build_stats.json'), 'w') as f:
        json.dump(stats, f, indent=2)
    print('FUEL_BUILD_OK', json.dumps(stats))


if __name__ == '__main__':
    main()
