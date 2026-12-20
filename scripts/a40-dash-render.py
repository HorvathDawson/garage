"""Render the A40 digital dash: period-style gauge faces, needles and mock-ups.

The screen (Waveshare 12.3", 1920x720) sits behind the dash panel, so only the
gauge openings are visible. This script draws everything in screen pixels:

  gauges/<layout>/faces.png        1920x720 static layer: all five dial faces,
                                    printed scales, drum windows and unlit
                                    warning lenses, with the bezel's shadow
                                    baked in. Black outside the openings.
  gauges/<layout>/glass.png        1920x720 transparent overlay: glass sheen.
  gauges/<layout>/needle_*.png     Needle sprites (pointing up) + soft shadows.
  gauges/<layout>/cap_*.png        Needle hub caps (don't rotate).
  gauges/<layout>/lamp_*.png       Lit warning lamps, drawn over the lenses.
  gauges/<layout>/manifest.json    Pivots, hinge points, angle formulas,
                                    readout boxes and lamp positions, all in
                                    screen pixels, for the Slint app.
  gauges/<layout>/preview.png      Screen with demo values.
  gauges/<layout>/panel.png        Simulator only: the wood panel and trim as a
                                    screen-sized overlay, clear in the openings.
  ../dash-option-<layout>.jpg      Mock-up: the screen seen through the panel
                                    (wood, chrome trim) at this layout.

Layouts (all fit the 292.5 x 109.7 mm active area):
  stock  the original A40 openings, from the bezel scan (dashscan.dxf)
  plus   printed panel, same layout, openings about 30 % larger
  max    printed panel, openings as large as the screen allows

    pip install pillow numpy
    python3 scripts/a40-dash-render.py            # all layouts
    python3 scripts/a40-dash-render.py stock      # one layout

Fonts are bundled (scripts/fonts, Jost Medium), so output is identical on any
machine. Angles in the manifest use Slint's convention: degrees clockwise,
0 = needle pointing up.
"""

from __future__ import annotations

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, os.pardir))
DASH_DIR = os.path.join(REPO, "public", "assets", "projects", "a40-austin", "blog", "dash")
FONT_PATH = os.path.join(HERE, "fonts", "Jost-Medium.woff")

W, H = 1920, 720
MM_PER_PX = 25.4 / (math.hypot(W, H) / 12.3)   # 0.1524 mm/px
PX_PER_MM = 1.0 / MM_PER_PX                     # 6.56 px/mm
SS = 2                                          # supersampling

CREAM = np.array([236, 229, 207], np.float32)
INK = (30, 27, 24)
RED = (160, 34, 28)
AMBER = (196, 128, 32)
BLUE = (52, 84, 132)

# ---------------------------------------------------------------------------
# Layouts. Units: mm, origin at the screen centre, +y down.
# side: barrel opening (straight top/bottom, convex sides)
# centre: rounded square with all four sides bowed out
# ---------------------------------------------------------------------------

LAYOUTS = {
    "stock": dict(side=dict(w=23.0, h=39.0, bulge=2.5), side_x=(73.0, 121.0),
                  centre=dict(w=74.0, h=80.0, bx=5.0, by=4.6)),
    "plus": dict(side=dict(w=31.0, h=52.0, bulge=3.4), side_x=(73.0, 121.0),
                 centre=dict(w=88.0, h=92.0, bx=6.0, by=5.3)),
    "max": dict(side=dict(w=40.0, h=66.0, bulge=4.3), side_x=(74.0, 121.0),
                centre=dict(w=94.0, h=100.0, bx=6.4, by=5.8)),
}

# Slots, left to right. pivot: which side of the opening the needle hub sits on.
SIDE_GAUGES = {
    "oil":     dict(x=-1, pivot="L", title="OIL", unit="P.S.I.", lo=0, hi=100,
                    majors=[0, 50, 100], minors=10, bands=[(0, 15, RED)],
                    readout="battery", readout_label="VOLTS", demo=55, demo_text="13.8"),
    "coolant": dict(x=-0, pivot="R", title="WATER", unit="°C", lo=40, hi=130,
                    majors=[40, 85, 130], minors=9, bands=[(110, 130, RED)],
                    readout="oil_temp", readout_label="OIL °C", demo=88, demo_text="96"),
    "boost":   dict(x=0, pivot="L", title="BOOST", unit="P.S.I.", lo=-15, hi=30,
                    majors=[-15, 0, 15, 30], minors=9, bands=[(25, 30, RED)],
                    readout="afr", readout_label="A/F", demo=8, demo_text="12.1"),
    "fuel":    dict(x=1, pivot="R", title="FUEL", unit="", lo=0, hi=1,
                    majors=[0, 0.5, 1], labels={0: "E", 0.5: "½", 1: "F"}, minors=4,
                    bands=[(0, 0.1, AMBER)], readout="iat", readout_label="AIR °C",
                    demo=0.7, demo_text="31"),
}
SLOT_ORDER = ["oil", "coolant", "centre", "boost", "fuel"]

TACH = dict(lo=0, hi=9000, red=7500, start=225.0, sweep=270.0, demo=3400)
SIDE_SWEEP = 35.0   # side needles swing ±35° about horizontal


# ---------------------------------------------------------------------------
# Small helpers
# ---------------------------------------------------------------------------

def font(px: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_PATH, max(6, int(round(px))))


def to_px(x_mm: float, y_mm: float) -> tuple[float, float]:
    return W / 2 + x_mm * PX_PER_MM, H / 2 + y_mm * PX_PER_MM


def arc3(a, b, sag, n=40):
    """Points on the circular arc from a to b bowed out by `sag` (to the left
    of a->b in screen coordinates)."""
    ax, ay = a
    bx, by = b
    mx, my = (ax + bx) / 2, (ay + by) / 2
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy)
    nx, ny = dy / L, -dx / L            # left normal (screen coords, y down)
    if abs(sag) < 1e-6:
        return [(ax + dx * t, ay + dy * t) for t in np.linspace(0, 1, n)]
    r = (sag ** 2 + (L / 2) ** 2) / (2 * sag)
    cx, cy = mx - nx * (r - sag), my - ny * (r - sag)
    a0 = math.atan2(ay - cy, ax - cx)
    a1 = math.atan2(by - cy, bx - cx)
    da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
    return [(cx + r * math.cos(a0 + da * t), cy + r * math.sin(a0 + da * t))
            for t in np.linspace(0, 1, n)]


def side_outline(cx, cy, w, h, bulge):
    hw, hh = w / 2, h / 2
    s = hw - bulge
    tl, tr, br, bl = (cx - s, cy - hh), (cx + s, cy - hh), (cx + s, cy + hh), (cx - s, cy + hh)
    pts = [tl, tr]
    pts += arc3(tr, br, bulge)[1:]
    pts += [bl]
    pts += arc3(bl, tl, bulge)[1:]
    return pts


def centre_outline(cx, cy, w, h, bx, by):
    hw, hh = w / 2 - bx, h / 2 - by
    tl, tr, br, bl = (cx - hw, cy - hh), (cx + hw, cy - hh), (cx + hw, cy + hh), (cx - hw, cy + hh)
    pts = arc3(tl, tr, by)
    pts += arc3(tr, br, bx)[1:]
    pts += arc3(br, bl, by)[1:]
    pts += arc3(bl, tl, bx)[1:]
    return pts


def mask_from(polys_px, size=(W, H), ss=SS, round_px=0.0) -> np.ndarray:
    """Float mask 0..1 at screen resolution from polygons in screen px."""
    im = Image.new("L", (size[0] * ss, size[1] * ss), 0)
    d = ImageDraw.Draw(im)
    for p in polys_px:
        d.polygon([(x * ss, y * ss) for x, y in p], fill=255)
    if round_px:
        im = im.filter(ImageFilter.GaussianBlur(round_px * ss)).point(lambda v: 255 if v > 127 else 0)
    im = im.resize(size, Image.LANCZOS)
    return np.asarray(im, np.float32) / 255.0


def blur(a: np.ndarray, r: float) -> np.ndarray:
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255.0


def shift(a: np.ndarray, dx: int, dy: int, fill=0.0) -> np.ndarray:
    out = np.full_like(a, fill)
    h, w = a.shape[:2]
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    out[yd, xd] = a[ys, xs]
    return out


def smooth_noise(w, h, cells_x, cells_y, seed) -> np.ndarray:
    rng = np.random.default_rng(seed)
    small = (rng.random((cells_y, cells_x)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC), np.float32) / 255.0


# ---------------------------------------------------------------------------
# Geometry for one layout
# ---------------------------------------------------------------------------

def build_geometry(name: str) -> dict:
    L = LAYOUTS[name]
    sd, cd = L["side"], L["centre"]
    k = PX_PER_MM
    holes = {}
    xs = {"oil": -L["side_x"][1], "coolant": -L["side_x"][0],
          "boost": L["side_x"][0], "fuel": L["side_x"][1]}
    for slot, xmm in xs.items():
        cx, cy = to_px(xmm, 0)
        holes[slot] = dict(kind="side", cx=cx, cy=cy, w=sd["w"] * k, h=sd["h"] * k,
                           outline=side_outline(cx, cy, sd["w"] * k, sd["h"] * k, sd["bulge"] * k))
    cx, cy = to_px(0, 0)
    holes["centre"] = dict(kind="centre", cx=cx, cy=cy, w=cd["w"] * k, h=cd["h"] * k,
                           outline=centre_outline(cx, cy, cd["w"] * k, cd["h"] * k, cd["bx"] * k, cd["by"] * k))
    for h in holes.values():
        h["mask"] = mask_from([h["outline"]], round_px=2.0)
    return holes


def inside(mask: np.ndarray, x: float, y: float) -> bool:
    xi, yi = int(round(x)), int(round(y))
    return 0 <= xi < W and 0 <= yi < H and mask[yi, xi] > 0.5


def sample(mask, x, y) -> float:
    """Bilinear sample of the float mask (0 outside the screen)."""
    if not (0 <= x < W - 1 and 0 <= y < H - 1):
        return 0.0
    x0, y0 = int(x), int(y)
    fx, fy = x - x0, y - y0
    m = mask[y0:y0 + 2, x0:x0 + 2]
    return float(m[0, 0] * (1 - fx) * (1 - fy) + m[0, 1] * fx * (1 - fy) + m[1, 0] * (1 - fx) * fy + m[1, 1] * fx * fy)


def ray_to_edge(mask, px, py, ang_deg) -> float:
    """Sub-pixel distance from (px,py) along math angle (y up) to the 0.5 contour."""
    c, s = math.cos(math.radians(ang_deg)), -math.sin(math.radians(ang_deg))
    r = 0.0
    while sample(mask, px + c * (r + 1), py + s * (r + 1)) >= 0.5 and r < 2000:
        r += 1
    lo, hi = r, r + 1
    for _ in range(12):
        mid = (lo + hi) / 2
        if sample(mask, px + c * mid, py + s * mid) >= 0.5:
            lo = mid
        else:
            hi = mid
    return lo


# ---------------------------------------------------------------------------
# Printing on the faces (drawn at SS x into an L-mode "ink" layer per colour)
# ---------------------------------------------------------------------------

class Ink:
    """Collects printed artwork: each colour is a separate alpha layer."""

    def __init__(self):
        self.layers: dict[tuple, Image.Image] = {}

    def draw(self, colour) -> ImageDraw.ImageDraw:
        if colour not in self.layers:
            self.layers[colour] = Image.new("L", (W * SS, H * SS), 0)
        return ImageDraw.Draw(self.layers[colour])

    def line(self, colour, p0, p1, width):
        d = self.draw(colour)
        d.line([(p0[0] * SS, p0[1] * SS), (p1[0] * SS, p1[1] * SS)], fill=255, width=max(1, int(width * SS)))

    def arc_band(self, colour, cx, cy, r0, r1, a0, a1):
        """Filled annular sector, math angles a0..a1 (deg)."""
        pts = []
        for a in np.linspace(a0, a1, 60):
            pts.append((cx + r1 * math.cos(math.radians(a)), cy - r1 * math.sin(math.radians(a))))
        for a in np.linspace(a1, a0, 60):
            pts.append((cx + r0 * math.cos(math.radians(a)), cy - r0 * math.sin(math.radians(a))))
        self.draw(colour).polygon([(x * SS, y * SS) for x, y in pts], fill=255)

    def text(self, colour, xy, s, px, anchor="mm", spacing=0.0):
        f = font(px * SS)
        d = self.draw(colour)
        if spacing:
            # letter-spaced text, centred on xy
            widths = [d.textlength(ch, font=f) for ch in s]
            total = sum(widths) + spacing * SS * (len(s) - 1)
            x = xy[0] * SS - total / 2
            for ch, wch in zip(s, widths):
                d.text((x + wch / 2, xy[1] * SS), ch, font=f, fill=255, anchor="mm")
                x += wch + spacing * SS
        else:
            d.text((xy[0] * SS, xy[1] * SS), s, font=f, fill=255, anchor=anchor)

    def vtext(self, colour, xy, s, px, gap=1.05):
        """Letters stacked vertically, centred on xy (period style)."""
        n = len(s)
        y0 = xy[1] - (n - 1) * px * gap / 2
        for i, ch in enumerate(s):
            self.text(colour, (xy[0], y0 + i * px * gap), ch, px)

    def composite_onto(self, rgb: np.ndarray, soften=0.6):
        for colour, layer in self.layers.items():
            a = np.asarray(layer.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(soften)),
                           np.float32)[..., None] / 255.0
            a *= 0.94  # printed ink, not perfectly opaque
            rgb[:] = rgb * (1 - a) + np.array(colour, np.float32) * a


def side_pivot(h: dict, spec: dict) -> tuple[float, float, float]:
    """Pivot (x, y) and scale radius for a side gauge."""
    w = h["w"]
    R = 0.80 * w
    if spec["pivot"] == "L":
        px = h["cx"] - w / 2 + 0.07 * w
    else:
        px = h["cx"] + w / 2 - 0.07 * w
    py = h["cy"] - 0.07 * h["h"]
    return px, py, R


def side_angle(spec: dict, v: float) -> float:
    """Math angle (deg) of the needle for value v."""
    t = (v - spec["lo"]) / (spec["hi"] - spec["lo"])
    a = -SIDE_SWEEP + 2 * SIDE_SWEEP * t
    return a if spec["pivot"] == "L" else 180 - a


def tach_angle(rpm: float) -> float:
    return TACH["start"] - TACH["sweep"] * (rpm - TACH["lo"]) / (TACH["hi"] - TACH["lo"])


def slint_rot(math_deg: float) -> float:
    return 90.0 - math_deg


def print_side(ink: Ink, h: dict, spec: dict, meta: dict):
    w, hh = h["w"], h["h"]
    px, py, R = side_pivot(h, spec)
    sgn = 1 if spec["pivot"] == "L" else -1
    r_out = R
    r_maj = R - 0.16 * w
    r_min = R - 0.09 * w
    r_num = R - 0.32 * w
    lw = max(1.4, 0.022 * w)
    # colour bands just inside the tick ends
    for lo, hi, col in spec["bands"]:
        a0, a1 = side_angle(spec, lo), side_angle(spec, hi)
        ink.arc_band(col, px, py, R - 0.10 * w, R - 0.02 * w, min(a0, a1), max(a0, a1))
    # minor ticks
    n = spec["minors"]
    for i in range(n + 1):
        v = spec["lo"] + (spec["hi"] - spec["lo"]) * i / n
        a = math.radians(side_angle(spec, v))
        ink.line(INK, (px + r_min * math.cos(a), py - r_min * math.sin(a)),
                 (px + r_out * math.cos(a), py - r_out * math.sin(a)), lw * 0.7)
    # majors + numerals
    for v in spec["majors"]:
        a = math.radians(side_angle(spec, v))
        ink.line(INK, (px + r_maj * math.cos(a), py - r_maj * math.sin(a)),
                 (px + r_out * math.cos(a), py - r_out * math.sin(a)), lw * 1.5)
        lab = spec.get("labels", {}).get(v, f"{v:+d}" if spec["lo"] < 0 and v > 0 else f"{v:g}")
        ink.text(INK, (px + r_num * math.cos(a), py - r_num * math.sin(a)), lab, 0.115 * w)
    # title across the top of the face
    ink.text(INK, (h["cx"], h["cy"] - 0.405 * hh), spec["title"], 0.105 * w, spacing=0.012 * w)
    # drum readout window at the bottom of the face
    ww, wh = 0.62 * w, 0.115 * hh
    wy = h["cy"] + hh / 2 - 0.135 * hh
    meta["readout"] = dict(name=spec["readout"], label=spec["readout_label"],
                           x=h["cx"] - ww / 2, y=wy - wh / 2, w=ww, h=wh, text_px=wh * 0.70)
    ink.text(INK, (h["cx"], wy - wh / 2 - 0.045 * hh), spec["readout_label"], 0.068 * w)
    meta["pivot"] = (px, py)
    meta["R"] = R


def print_tach(ink: Ink, h: dict, meta: dict):
    m = h["mask"]
    cx, cy = h["cx"], h["cy"] - 0.01 * h["h"]
    s = min(h["w"], h["h"])
    inset = 0.035 * s
    lw = max(1.6, 0.0065 * s)
    num_px = 0.105 * s
    # red band from the redline, following the face edge
    red_pts_o, red_pts_i = [], []
    for rpm in np.linspace(TACH["red"], TACH["hi"], 30):
        a = tach_angle(rpm)
        e = ray_to_edge(m, cx, cy, a) - inset
        c, sn = math.cos(math.radians(a)), math.sin(math.radians(a))
        red_pts_o.append((cx + (e - 0.005 * s) * c, cy - (e - 0.005 * s) * sn))
        red_pts_i.append((cx + (e - 0.05 * s) * c, cy - (e - 0.05 * s) * sn))
    ink.draw(RED).polygon([(x * SS, y * SS) for x, y in red_pts_o + red_pts_i[::-1]], fill=255)
    for i in range(0, 37):
        rpm = i * 250
        a = tach_angle(rpm)
        e = ray_to_edge(m, cx, cy, a) - inset
        c, sn = math.cos(math.radians(a)), -math.sin(math.radians(a))
        major, half = i % 4 == 0, i % 2 == 0
        ln = 0.085 * s if major else (0.05 * s if half else 0.028 * s)
        width = lw * (2.0 if major else (1.3 if half else 0.8))
        ink.line(INK, (cx + (e - ln) * c, cy + (e - ln) * sn), (cx + e * c, cy + e * sn), width)
        if major:
            rn = e - ln - 0.075 * s
            col = RED if rpm >= TACH["red"] else INK
            ink.text(col, (cx + rn * c, cy + rn * sn), str(int(rpm) // 1000), num_px)
    ink.text(INK, (cx, cy + 0.115 * s), "R.P.M. × 1000", 0.042 * s, spacing=0.004 * s)
    # drum windows: km/h below the hub, gear above
    kw, kh = 0.26 * s, 0.08 * s
    ky = cy + 0.205 * s
    meta["readout"] = dict(name="speed", label="KM/H", x=cx - kw / 2, y=ky - kh / 2, w=kw, h=kh, text_px=kh * 0.72)
    ink.text(INK, (cx, ky + kh / 2 + 0.035 * s), "KM/H", 0.036 * s, spacing=0.008 * s)
    gw, gh = 0.085 * s, 0.085 * s
    gy = cy - 0.16 * s
    meta["gear"] = dict(name="gear", x=cx - gw / 2, y=gy - gh / 2, w=gw, h=gh, text_px=gh * 0.72)
    # warning lenses: indicators left/right of the hub (like the original),
    # four telltales in a row low on the face
    lens_r = 0.028 * s
    lamps = {"turn_l": (cx - 0.24 * s, cy, (60, 170, 70)), "turn_r": (cx + 0.24 * s, cy, (60, 170, 70))}
    row_y = cy + 0.36 * s
    for i, (nm, col) in enumerate([("beam", (60, 110, 220)), ("oil", (220, 40, 30)),
                                   ("temp", (220, 40, 30)), ("engine", (235, 150, 20))]):
        lamps[nm] = (cx + (i - 1.5) * 0.105 * s, row_y, col)
    meta["lamps"] = {k: dict(x=v[0], y=v[1], r=lens_r, colour=v[2]) for k, v in lamps.items()}
    meta["pivot"] = (cx, cy)
    meta["R"] = 0.40 * s


# ---------------------------------------------------------------------------
# Surface rendering
# ---------------------------------------------------------------------------

def face_base(holes: dict) -> tuple[np.ndarray, np.ndarray]:
    allmask = np.clip(sum(h["mask"] for h in holes.values()), 0, 1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rgb = np.zeros((H, W, 3), np.float32)
    shade = np.ones((H, W), np.float32)
    for h in holes.values():
        # soft radial falloff: lighter in the middle, aged toward the edge
        dx = (xx - h["cx"]) / (h["w"] / 2)
        dy = (yy - h["cy"]) / (h["h"] / 2)
        rr = np.sqrt(dx * dx + dy * dy)
        shade = np.where(h["mask"] > 0, 1.0 - 0.07 * np.clip(rr, 0, 1.4) ** 2, shade)
    paper = smooth_noise(W, H, 60, 24, 1) - 0.5
    grain = np.random.default_rng(2).normal(0, 1, (H, W)).astype(np.float32)
    blotch = smooth_noise(W, H, 14, 6, 3) - 0.5
    base = CREAM[None, None, :] * shade[..., None]
    base += (paper * 5 + grain * 1.6)[..., None]
    base += blotch[..., None] * np.array([6, 7, 12], np.float32)  # slight yellowing
    rgb[:] = base
    return rgb, allmask


def bake_bezel_shadow(rgb: np.ndarray, allmask: np.ndarray):
    """Shadow the panel's edge throws onto the face (light from above), plus a
    thin dark rim where the face meets the opening."""
    outside = 1 - allmask
    cast = blur(shift(outside, 0, 10, 1.0), 9) * allmask
    rim = blur(outside, 2.2) * allmask
    ao = blur(outside, 22) * allmask
    k = 1 - 0.55 * cast - 0.35 * rim - 0.18 * ao
    rgb *= np.clip(k, 0, 1)[..., None]


def drum_window(rgb: np.ndarray, box: dict):
    """Recessed black slot with a rotating-drum sheen and a thin bright lip."""
    x0, y0, w, h = box["x"], box["y"], box["w"], box["h"]
    r = h * 0.14
    m = mask_from([[(x0, y0), (x0 + w, y0), (x0 + w, y0 + h), (x0, y0 + h)]], round_px=r * 0.6)
    lip = np.clip(blur(m, 1.6) * 1.0 - m * 0.0, 0, 1) - m
    lip = np.clip(lip * 3, 0, 1)
    yy = np.arange(H, dtype=np.float32)[:, None]
    t = np.clip((yy - y0) / h, 0, 1)
    drum = 22 + 40 * np.clip(np.sin(np.pi * t), 0, 1) ** 1.5           # cylinder: light band in the middle
    inner_shadow = blur(shift(1 - m, 0, int(h * 0.12) + 1, 1.0), h * 0.10) * m
    slot = np.repeat((drum * (1 - 0.8 * inner_shadow))[..., None], 3, axis=2) * np.array([1.0, 0.97, 0.92])
    rgb[:] = rgb * (1 - m[..., None]) + slot * m[..., None]
    rgb[:] = rgb * (1 - 0.35 * lip[..., None])


def lens(rgb: np.ndarray, lamp: dict):
    """Unlit warning lens: dark tinted glass dome in a thin bezel."""
    cx, cy, r = lamp["x"], lamp["y"], lamp["r"]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    ring = np.clip(1 - np.abs(d - r * 1.12) / (r * 0.16), 0, 1)
    body = np.clip((r - d) + 0.5, 0, 1)
    tint = np.array(lamp["colour"], np.float32) * 0.18 + 12
    hl = np.clip(1 - np.hypot(xx - (cx - r * 0.35), yy - (cy - r * 0.4)) / (r * 0.45), 0, 1) ** 2
    col = tint[None, None, :] + hl[..., None] * 70
    rgb[:] = rgb * (1 - body[..., None]) + col * body[..., None]
    rim = (0.5 * ring * (1 - body))[..., None]
    rgb[:] = rgb * (1 - rim) + 150 * rim            # thin bright metal rim


def render_faces(holes: dict, layout: str):
    rgb, allmask = face_base(holes)
    ink = Ink()
    meta: dict = {}
    for slot in SLOT_ORDER:
        meta[slot] = {}
        if slot == "centre":
            print_tach(ink, holes[slot], meta[slot])
        else:
            print_side(ink, holes[slot], SIDE_GAUGES[slot], meta[slot])
    ink.composite_onto(rgb)
    for slot in SLOT_ORDER:
        drum_window(rgb, meta[slot]["readout"])
    drum_window(rgb, meta["centre"]["gear"])
    for lamp in meta["centre"]["lamps"].values():
        lens(rgb, lamp)
    bake_bezel_shadow(rgb, allmask)
    rgb *= allmask[..., None]
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB")
    return img, meta, allmask


def render_glass(allmask: np.ndarray, holes: dict) -> Image.Image:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    a = np.zeros((H, W), np.float32)
    for h in holes.values():
        u = ((xx - h["cx"]) / h["w"] + (yy - h["cy"]) / h["h"])   # diagonal coordinate
        sheen = np.clip(0.55 - u, 0, 1) ** 2 * 0.10                 # brighter top-left
        band = np.exp(-((u + 0.32) / 0.07) ** 2) * 0.07             # soft reflection streak
        a = np.where(h["mask"] > 0, a + sheen + band, a)
    a *= allmask
    rgba = np.zeros((H, W, 4), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = np.clip(a * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def render_needle(length: float, tail: float, width: float, colour=(22, 20, 18)):
    """Needle pointing up. Returns (needle, shadow, hinge (x, y))."""
    pad = int(width * 3)
    w = int(width * 2 + pad * 2)
    h = int(length + tail + pad * 2)
    hx, hy = w / 2, pad + length
    S = 4
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tip = (hx * S, (hy - length) * S)
    body = [(hx * S - width * 0.5 * S, hy * S), tip, (hx * S + width * 0.5 * S, hy * S),
            (hx * S + width * 0.75 * S, (hy + tail * 0.75) * S), (hx * S, (hy + tail) * S),
            (hx * S - width * 0.75 * S, (hy + tail * 0.75) * S)]
    d.polygon(body, fill=colour + (255,))
    # faint highlight down one edge so it reads as a pressed-steel needle
    d.line([(hx * S - width * 0.12 * S, hy * S), (tip[0] - 0.3 * S, tip[1] + 6 * S)], fill=(95, 92, 88, 255),
           width=max(1, int(width * 0.18 * S)))
    needle = im.resize((w, h), Image.LANCZOS)
    a = needle.getchannel("A").filter(ImageFilter.GaussianBlur(max(1.5, width * 0.6)))
    shadow = Image.new("RGBA", needle.size, (0, 0, 0, 0))
    shadow.putalpha(a.point(lambda v: int(v * 0.42)))
    return needle, shadow, (hx, hy)


def render_cap(r: float) -> Image.Image:
    S = 4
    n = int(r * 2 + 8)
    yy, xx = np.mgrid[0:n * S, 0:n * S].astype(np.float32) / S
    c = n / 2
    d = np.hypot(xx - c, yy - c)
    a = np.clip((r - d) * 1.5 + 0.5, 0, 1)
    hl = np.clip(1 - np.hypot(xx - (c - r * 0.35), yy - (c - r * 0.4)) / (r * 0.55), 0, 1) ** 2
    rim = np.clip(1 - np.abs(d - r * 0.92) / (r * 0.1), 0, 1)
    v = 18 + hl * 120 + rim * 30
    rgba = np.zeros((n * S, n * S, 4), np.float32)
    rgba[..., 0] = v
    rgba[..., 1] = v * 0.98
    rgba[..., 2] = v * 0.95
    rgba[..., 3] = a * 255
    return Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA").resize((n, n), Image.LANCZOS)


def render_lamp(r: float, colour, label: str) -> Image.Image:
    """Lit lamp sprite (lens + glow), centred."""
    n = int(r * 6)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    c = n / 2
    d = np.hypot(xx - c, yy - c)
    body = np.clip(r - d + 0.5, 0, 1)
    glow = np.exp(-(np.clip(d - r, 0, None) / (r * 0.9)) ** 2) * 0.55 * (1 - body)
    hot = np.clip(1 - d / r, 0, 1) ** 0.6
    col = np.array(colour, np.float32)
    rgb = col[None, None, :] * (0.75 + 0.25 * hot[..., None]) + hot[..., None] ** 3 * 90
    alpha = np.clip(body + glow, 0, 1)
    rgba = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    if label in ("<", ">"):
        d2 = ImageDraw.Draw(im)
        k = -1 if label == "<" else 1
        d2.polygon([(c + k * r * 0.55, c), (c - k * r * 0.35, c - r * 0.5), (c - k * r * 0.35, c + r * 0.5)],
                   fill=(255, 250, 235, 235))
    elif label:
        d2 = ImageDraw.Draw(im)
        d2.text((c, c), label, font=font(r * 0.62), fill=(255, 250, 235, 235), anchor="mm")
    return im


LAMP_LABELS = {"turn_l": "<", "turn_r": ">", "beam": "HI", "oil": "OIL", "temp": "TEMP", "engine": "ENG"}


# ---------------------------------------------------------------------------
# Composite helpers (preview + mock-ups)
# ---------------------------------------------------------------------------

def paste_rotated(base: Image.Image, sprite: Image.Image, hinge, pivot, rot_cw_deg, offset=(0, 0)):
    """Paste `sprite` so its hinge lands on `pivot`, rotated clockwise."""
    sw, sh = sprite.size
    # rotate about the hinge: pad so hinge is centre
    pad_w = int(2 * max(hinge[0], sw - hinge[0])) + 2
    pad_h = int(2 * max(hinge[1], sh - hinge[1])) + 2
    S = max(pad_w, pad_h)
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    canvas.paste(sprite, (int(round(S / 2 - hinge[0])), int(round(S / 2 - hinge[1]))))
    rot = canvas.rotate(-rot_cw_deg, resample=Image.BICUBIC)
    base.alpha_composite(rot, (int(round(pivot[0] - S / 2 + offset[0])), int(round(pivot[1] - S / 2 + offset[1]))))


def draw_readout_text(base: Image.Image, box: dict, text: str):
    d = ImageDraw.Draw(base)
    f = font(box["text_px"])
    d.text((box["x"] + box["w"] / 2, box["y"] + box["h"] / 2 + box["h"] * 0.04), text, font=f,
           fill=(238, 232, 214, 255), anchor="mm")


def render_screen(faces, glass, sprites, meta, demo=True, lamps_on=("turn_l", "beam")):
    base = faces.convert("RGBA")
    if demo:
        for slot in SLOT_ORDER:
            mt = meta[slot]
            box = mt["readout"]
            draw_readout_text(base, box, "105" if slot == "centre" else SIDE_GAUGES[slot]["demo_text"])
        draw_readout_text(base, meta["centre"]["gear"], "3")
        for nm in lamps_on:
            L = meta["centre"]["lamps"][nm]
            sp = sprites["lamp_" + nm]
            base.alpha_composite(sp, (int(L["x"] - sp.width / 2), int(L["y"] - sp.height / 2)))
    for slot in SLOT_ORDER:
        mt = meta[slot]
        if slot == "centre":
            ang = slint_rot(tach_angle(TACH["demo"]))
            key = "large"
        else:
            ang = slint_rot(side_angle(SIDE_GAUGES[slot], SIDE_GAUGES[slot]["demo"]))
            key = "small"
        n, s, hinge = sprites["needle_" + key], sprites["shadow_" + key], sprites["hinge_" + key]
        paste_rotated(base, s, hinge, mt["pivot"], ang, offset=sprites["shadow_offset"])
        paste_rotated(base, n, hinge, mt["pivot"], ang)
        cap = sprites["cap_" + key]
        base.alpha_composite(cap, (int(mt["pivot"][0] - cap.width / 2), int(mt["pivot"][1] - cap.height / 2)))
    base.alpha_composite(glass)
    return base


def wood_and_trim(holes: dict, screen: Image.Image) -> Image.Image:
    """Mock-up: the screen seen through a wood-finish panel with a chrome trim
    loop around the openings, like the original A40 dash."""
    margin_x, margin_y = int(30 * PX_PER_MM), int(36 * PX_PER_MM)
    CW, CH = W + 2 * margin_x, H + 2 * margin_y
    ox, oy = margin_x, margin_y
    yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
    # wood: warm brown with long horizontal grain and figure
    wave = smooth_noise(CW, CH, 5, 3, 11) * 60 + smooth_noise(CW, CH, 18, 8, 14) * 10
    period = 11.0
    grain = np.sin(2 * math.pi * (yy + wave) / period) * 0.5 + 0.5
    grain = grain ** 12 * (0.5 + smooth_noise(CW, CH, 40, 12, 15))   # thin, broken late-wood lines
    streak = smooth_noise(CW, CH, 5, 160, 12)              # long colour streaks
    pores = smooth_noise(CW, CH, 30, 900, 13)
    t = 0.72 - 0.30 * grain * (0.6 + 0.8 * streak) - 0.25 * (streak - 0.5) - 0.12 * (pores - 0.5)
    t = np.clip(t, 0, 1)
    dark = np.array([52, 27, 14], np.float32)
    light = np.array([128, 74, 40], np.float32)
    wood = dark + (light - dark) * t[..., None]
    varnish = 1.0 + 0.12 * np.exp(-((yy - CH * 0.28) / (CH * 0.18)) ** 2)    # soft sheen band
    wood *= varnish[..., None]
    # panel outline (rounded rectangle) on a dark background
    panel = Image.new("L", (CW * SS, CH * SS), 0)
    r = 18 * PX_PER_MM
    ImageDraw.Draw(panel).rounded_rectangle([12 * SS, 12 * SS, (CW - 12) * SS, (CH - 12) * SS], r * SS, fill=255)
    panel = np.asarray(panel.resize((CW, CH), Image.LANCZOS), np.float32) / 255
    # openings in canvas coords
    polys = [[(x + ox, y + oy) for x, y in h["outline"]] for h in holes.values()]
    open_m = mask_from(polys, size=(CW, CH), round_px=2.0)
    # chrome trim: loop around the group of openings, bulging round the centre
    side_h = max(h["h"] for k, h in holes.items() if k != "centre")
    xs = [h["cx"] + ox for h in holes.values()]
    xmin = min(h["cx"] - h["w"] / 2 for h in holes.values()) + ox - 8 * PX_PER_MM
    xmax = max(h["cx"] + h["w"] / 2 for h in holes.values()) + ox + 8 * PX_PER_MM
    cy = holes["centre"]["cy"] + oy
    band = Image.new("L", (CW * SS, CH * SS), 0)
    db = ImageDraw.Draw(band)
    bh = side_h / 2 + 8 * PX_PER_MM
    db.rounded_rectangle([xmin * SS, (cy - bh) * SS, xmax * SS, (cy + bh) * SS], bh * 0.6 * SS, fill=255)
    c = holes["centre"]
    db.rounded_rectangle([(c["cx"] + ox - c["w"] / 2 - 7 * PX_PER_MM) * SS, (cy - c["h"] / 2 - 7 * PX_PER_MM) * SS,
                          (c["cx"] + ox + c["w"] / 2 + 7 * PX_PER_MM) * SS, (cy + c["h"] / 2 + 7 * PX_PER_MM) * SS],
                         14 * PX_PER_MM * SS, fill=255)
    band = band.filter(ImageFilter.GaussianBlur(6 * PX_PER_MM * SS)).point(lambda v: 255 if v > 110 else 0)
    band = np.asarray(band.resize((CW, CH), Image.LANCZOS), np.float32) / 255
    tube_w = 3.2 * PX_PER_MM
    outer = blur(band, tube_w * 0.5)
    ring = np.clip(1 - np.abs(outer - 0.5) / 0.5, 0, 1)            # 0..1 across the tube
    ring = np.where(ring > 0.04, ring, 0)
    gy, gx = np.gradient(outer)
    nrm = np.hypot(gx, gy) + 1e-6
    light = np.clip((-gy / nrm) * 0.6 + 0.4, 0, 1)                  # lit from above
    env = 40 + 200 * np.clip(np.sin(ring * math.pi) ** 4 * (0.4 + 0.6 * light), 0, 1)
    env += 25 * np.sin(yy / CH * 40)                                  # streaky reflection
    chrome = np.repeat(env[..., None], 3, axis=2) * np.array([0.98, 0.99, 1.0])
    chrome_a = np.clip(ring * 1.6, 0, 1)
    # recess around each opening: dark bevel
    recess = blur(open_m, 1.2 * PX_PER_MM) * (1 - open_m)
    out = np.zeros((CH, CW, 3), np.float32) + 14
    out = out * (1 - panel[..., None]) + wood * panel[..., None]
    out *= (1 - 0.75 * recess)[..., None]
    # drop shadow of the trim on the wood
    sh = blur(shift(chrome_a, 0, int(1.2 * PX_PER_MM)), 4) * (1 - chrome_a)
    out *= (1 - 0.5 * sh)[..., None]
    out = out * (1 - chrome_a[..., None]) + chrome * chrome_a[..., None]
    # panel overlay for the simulator: the screen-sized crop, transparent in the openings
    crop = np.clip(out[oy:oy + H, ox:ox + W], 0, 255).astype(np.uint8)
    alpha = np.clip((1 - open_m[oy:oy + H, ox:ox + W]) * 255, 0, 255).astype(np.uint8)
    overlay = Image.fromarray(np.dstack([crop, alpha]), "RGBA")
    # screen through the openings
    scr = np.zeros((CH, CW, 3), np.float32)
    scr[oy:oy + H, ox:ox + W] = np.asarray(screen.convert("RGB"), np.float32)
    out = out * (1 - open_m[..., None]) + scr * open_m[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB"), overlay


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def build(layout: str):
    out = os.path.join(DASH_DIR, "gauges", layout)
    os.makedirs(out, exist_ok=True)
    holes = build_geometry(layout)
    faces, meta, allmask = render_faces(holes, layout)
    glass = render_glass(allmask, holes)

    side_w = holes["oil"]["w"]
    s_c = min(holes["centre"]["w"], holes["centre"]["h"])
    R_side = meta["oil"]["R"]
    nl, sl, hl = render_needle(length=0.40 * s_c, tail=0.09 * s_c, width=max(5.0, 0.018 * s_c))
    ns, ss_, hs = render_needle(length=R_side * 0.93, tail=0.16 * side_w, width=max(3.5, 0.06 * side_w))
    sprites = {
        "needle_large": nl, "shadow_large": sl, "hinge_large": hl,
        "needle_small": ns, "shadow_small": ss_, "hinge_small": hs,
        "cap_large": render_cap(0.045 * s_c), "cap_small": render_cap(max(5.0, 0.085 * side_w)),
        "shadow_offset": (round(0.006 * s_c), round(0.012 * s_c)),
    }
    for nm, L in meta["centre"]["lamps"].items():
        sprites["lamp_" + nm] = render_lamp(L["r"], L["colour"], LAMP_LABELS[nm])

    faces.save(os.path.join(out, "faces.png"))
    glass.save(os.path.join(out, "glass.png"))
    for key in ("needle_large", "shadow_large", "needle_small", "shadow_small", "cap_large", "cap_small"):
        sprites[key].save(os.path.join(out, key + ".png"))
    for nm in meta["centre"]["lamps"]:
        sprites["lamp_" + nm].save(os.path.join(out, f"lamp_{nm}.png"))

    def r1(v):
        return round(float(v), 1)

    manifest = {
        "layout": layout,
        "screen": [W, H],
        "mm_per_px": round(MM_PER_PX, 5),
        "angles": "Slint rotation-angle: degrees clockwise, 0 = needle up. angle = a0 + (a1 - a0) * t, t = (v - min) / (max - min)",
        "layers": ["faces.png", "needle shadows (offset by shadow_offset)", "needles", "caps",
                   "lit lamps", "readout text", "glass.png"],
        "shadow_offset": list(sprites["shadow_offset"]),
        "needles": {
            "large": dict(sprite="needle_large.png", shadow="shadow_large.png", size=list(nl.size),
                          hinge=[r1(hl[0]), r1(hl[1])], cap="cap_large.png", cap_size=list(sprites["cap_large"].size)),
            "small": dict(sprite="needle_small.png", shadow="shadow_small.png", size=list(ns.size),
                          hinge=[r1(hs[0]), r1(hs[1])], cap="cap_small.png", cap_size=list(sprites["cap_small"].size)),
        },
        "gauges": {},
        "lamps": {nm: dict(sprite=f"lamp_{nm}.png", x=r1(L["x"]), y=r1(L["y"]),
                           size=list(sprites["lamp_" + nm].size)) for nm, L in meta["centre"]["lamps"].items()},
        "font": "scripts/fonts/Jost-Medium.woff",
    }
    for slot in SLOT_ORDER:
        mt = meta[slot]
        if slot == "centre":
            g = dict(value="rpm", min=TACH["lo"], max=TACH["hi"], needle="large",
                     a0=r1(slint_rot(tach_angle(TACH["lo"]))), a1=r1(slint_rot(tach_angle(TACH["hi"]))),
                     gear=dict((k, r1(v)) if k not in ("name",) else (k, v) for k, v in mt["gear"].items()))
        else:
            sp = SIDE_GAUGES[slot]
            g = dict(value=slot, min=sp["lo"], max=sp["hi"], needle="small",
                     a0=r1(slint_rot(side_angle(sp, sp["lo"]))), a1=r1(slint_rot(side_angle(sp, sp["hi"]))))
        g["pivot"] = [r1(mt["pivot"][0]), r1(mt["pivot"][1])]
        g["readout"] = {k: (r1(v) if isinstance(v, float) else v) for k, v in mt["readout"].items()}
        manifest["gauges"][slot] = g
    with open(os.path.join(out, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

    screen = render_screen(faces, glass, sprites, meta)
    screen.convert("RGB").save(os.path.join(out, "preview.png"))
    mock, overlay = wood_and_trim(holes, screen)
    # simulator only: the panel drawn over the screen (palette PNG keeps it small)
    overlay.quantize(colors=128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(
        os.path.join(out, "panel.png"), optimize=False)
    mock.save(os.path.join(DASH_DIR, f"dash-option-{layout}.jpg"), quality=88)
    c = holes["centre"]
    print(f"{layout}: centre {c['w'] * MM_PER_PX:.0f}x{c['h'] * MM_PER_PX:.0f} mm, "
          f"side {side_w * MM_PER_PX:.0f}x{holes['oil']['h'] * MM_PER_PX:.0f} mm -> {out}")


def main():
    layouts = sys.argv[1:] or list(LAYOUTS)
    for name in layouts:
        build(name)


if __name__ == "__main__":
    main()
