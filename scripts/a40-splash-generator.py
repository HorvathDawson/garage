"""A40 boot splash: the Devon's grille badge (red "40" fields, blue band,
chrome "Austin" script, chrome rim) in chrome and enamel.

Drawn, not traced: masks for each part (rim, enamel, band, script) become a
height map, and the height map is lit like polished chrome (a studio sky
reflected over a dark horizon) or glossy vitreous enamel. Rendered at 2x and
scaled down for clean edges. Fonts are OFL: Yellowtail (period car script) and
Playfair Display SC, in scripts/fonts/.
"""
from __future__ import annotations
import argparse
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

WIDTH, HEIGHT = 1920, 720
SS = 2  # supersampling
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "fonts")



def _blur(a: np.ndarray, r: float) -> np.ndarray:
    """Gaussian-ish blur: three box blurs along each axis (cumsum)."""
    r = max(1, int(round(r / 1.7)))
    out = a.astype(np.float32)
    for axis in (0, 1):
        for _ in range(3):
            pad = [(0, 0), (0, 0)]
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(out, pad, mode="edge"), axis=axis)
            hi = np.take(c, np.arange(2 * r + 1, c.shape[axis]), axis=axis)
            lo = np.take(c, np.arange(0, c.shape[axis] - 2 * r - 1), axis=axis)
            out = (hi - lo) / (2 * r + 1)
    return out


def _mask(draw_fn) -> np.ndarray:
    im = Image.new("L", (WIDTH * SS, HEIGHT * SS), 0)
    draw_fn(ImageDraw.Draw(im), SS)
    return np.asarray(im, np.float32) / 255


def _bevel(m: np.ndarray, width: float) -> np.ndarray:
    """Rounded height from a mask: 0 at the edge, 1 inside, soft shoulder."""
    h = np.clip(_blur(m, width) * 2 - 1, 0, 1) * m
    return np.sqrt(h)


def _normals(h: np.ndarray, strength: float):
    gy, gx = np.gradient(h)
    nx, ny, nz = -gx * strength, -gy * strength, np.ones_like(h)
    inv = 1 / np.sqrt(nx * nx + ny * ny + nz * nz)
    return nx * inv, ny * inv, nz * inv


def _chrome(nx, ny, nz, yy):
    """Polished chrome: reflect the view ray and look up a studio sky/horizon."""
    rx, ry = 2 * nz * nx, 2 * nz * ny
    # flat faces see a little above the horizon; the shield's own curve tilts it
    t = ry + 0.55 * (yy - 0.5) - 0.08
    sky = 0.98 - 0.55 * np.clip(-t, 0, 1) ** 0.6           # bright soft-box above
    ground = 0.30 + 0.35 * np.clip(t - 0.06, 0, 1) ** 0.7   # warm floor below
    horizon = np.exp(-((t - 0.02) / 0.035) ** 2)            # dark band
    v = np.where(t < 0.02, sky, ground) * (1 - 0.85 * horizon)
    spec = np.exp(-((rx - 0.35) ** 2 + (ry + 0.45) ** 2) / 0.02) * 0.6
    v = np.clip(v + spec, 0, 1)
    tint = np.stack([v * 0.97, v * 0.99, v * 1.03], -1)      # slightly cool steel
    t2 = np.clip(t, 0, 1)[..., None]
    warm = np.array([0.86, 0.80, 0.72], np.float32)           # floor reflection is warm
    return np.clip(tint * (1 - 0.35 * t2) + tint * warm * 0.35 * t2, 0, 1)


def _enamel(color, nx, ny, nz):
    light = np.array([-0.35, -0.55, 0.76])
    lam = np.clip(nx * light[0] + ny * light[1] + nz * light[2], 0, 1)
    rx, ry = 2 * nz * nx, 2 * nz * ny
    gloss = np.exp(-((rx - 0.25) ** 2 + (ry + 0.35) ** 2) / 0.004) * 0.55
    base = color[None, None, :] * (0.55 + 0.45 * lam[..., None])
    return np.clip(base + gloss[..., None], 0, 1)


def _font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(os.path.join(FONTS, name), size)


# Badge geometry (screen px): the A40 Devon grille badge, tall and narrow
# (about 1 : 2.8, measured off a ruler photo), flat top, pointed base.
BADGE_W, BADGE_TOP, BADGE_TIP, BADGE_V = 236, 52, 668, 74
BAND_ANGLE = 58      # degrees up from horizontal, lower left to upper right
BAND_W = 108         # band width across its length
RED = np.array([186, 26, 32], np.float32) / 255
BLUE = np.array([132, 192, 214], np.float32) / 255


def _badge(cx, k, inset=0.0):
    w = BADGE_W / 2 - inset
    top, tip = BADGE_TOP + inset, BADGE_TIP - inset * 1.4
    r = max(4.0, 16 - inset)
    pts = []
    for s in range(9):  # rounded top corners
        a = math.pi / 2 * s / 8
        pts.append((cx - w + r - r * math.cos(a), top + r - r * math.sin(a)))
    for s in range(9):
        a = math.pi / 2 * s / 8
        pts.append((cx + w - r + r * math.sin(a), top + r - r * math.cos(a)))
    pts += [(cx + w, tip - BADGE_V), (cx, tip), (cx - w, tip - BADGE_V)]
    return [(x * k, y * k) for x, y in pts]


def _band(cx, cy, k, half):
    """Strip of half-width `half` along the band's centre line, as a polygon."""
    a = math.radians(BAND_ANGLE)
    d = (math.cos(a), -math.sin(a))          # along the band (up-right)
    n = (math.sin(a), math.cos(a))           # across it (down-right)
    L = 900
    p = [(cx + d[0] * L + n[0] * half, cy + d[1] * L + n[1] * half),
         (cx - d[0] * L + n[0] * half, cy - d[1] * L + n[1] * half),
         (cx - d[0] * L - n[0] * half, cy - d[1] * L - n[1] * half),
         (cx + d[0] * L - n[0] * half, cy + d[1] * L - n[1] * half)]
    return [(x * k, y * k) for x, y in p]


def _text_mask(text, font, centre, rotate=0.0, squash=1.0):
    W, H = WIDTH * SS, HEIGHT * SS
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).text((W / 2, H / 2), text, font=font, anchor="mm", fill=255)
    if squash != 1.0:
        im = im.resize((int(W * squash), H), Image.LANCZOS)
        pad = Image.new("L", (W, H), 0)
        pad.paste(im, ((W - im.width) // 2, 0))
        im = pad
    if rotate:
        im = im.rotate(rotate, resample=Image.BICUBIC)
    out = Image.new("L", (W, H), 0)
    out.paste(im, (int(centre[0] * SS - W / 2), int(centre[1] * SS - H / 2)))
    return np.asarray(out, np.float32) / 255


def render_splash() -> Image.Image:
    cx = WIDTH / 2
    cy = (BADGE_TOP + BADGE_TIP - BADGE_V * 0.6) / 2
    W, H = WIDTH * SS, HEIGHT * SS
    yy = np.repeat(np.linspace(0, 1, H, dtype=np.float32)[:, None], W, 1)

    outer = _mask(lambda d, k: d.polygon(_badge(cx, k), fill=255))
    lip = _mask(lambda d, k: d.polygon(_badge(cx, k, inset=11), fill=255))      # inner edge of the rim
    field = _mask(lambda d, k: d.polygon(_badge(cx, k, inset=15), fill=255))    # enamel
    band = field * _mask(lambda d, k: d.polygon(_band(cx, cy, k, BAND_W / 2), fill=255))
    edge = field * np.clip(_mask(lambda d, k: d.polygon(_band(cx, cy, k, BAND_W / 2 + 4), fill=255)) - band, 0, 1)
    red_m = np.clip(field - band - edge, 0, 1)

    script = _font("Yellowtail-Regular.ttf", 112 * SS)
    script_m = _text_mask("Austin", script, (cx - 4, cy + 10), rotate=BAND_ANGLE) * band
    digits = _font("PlayfairDisplaySC-Bold.ttf", 140 * SS)
    top40 = (cx - 46, BADGE_TOP + 92)       # upright, tucked into the red corners
    bot40 = (cx + 46, BADGE_TIP - BADGE_V - 74)
    d1 = _text_mask("40", digits, top40, squash=0.62) * red_m
    d2 = _text_mask("40", digits, bot40, squash=0.62) * red_m
    digit_m = np.clip(d1 + d2, 0, 1)

    # --- height map: rim proud, enamel recessed, script and digits raised --
    rim_m = np.clip(outer - field, 0, 1)
    h = _bevel(outer, 18 * SS) * 1.2
    h = np.where(lip < 0.5, h, h - 0.35 * np.clip(_blur(lip, 3 * SS), 0, 1))
    h = np.where(field > 0.5, 0.45, h)
    h = np.maximum(h, edge * 0.62)
    h = np.where(script_m > 0.02, np.maximum(h, 0.5 + _bevel(script_m, 2.5 * SS) * 0.35), h)
    h = np.where(digit_m > 0.02, np.maximum(h, 0.5 + _bevel(digit_m, 3.0 * SS) * 0.4), h)
    h = _blur(h, 1.2 * SS)
    nx, ny, nz = _normals(h * 60 * SS, 1.0 / SS)

    chrome = _chrome(nx, ny, nz, yy)
    img = np.zeros((H, W, 3), np.float32)

    def put(layer, m):
        nonlocal img
        img = img * (1 - m[..., None]) + layer * m[..., None]

    put(chrome, rim_m)
    put(_enamel(RED, nx, ny, nz), red_m)
    put(_enamel(BLUE, nx, ny, nz), band)
    put(chrome, edge)
    # chrome letters cast a small shadow on the enamel
    for m in (script_m, digit_m):
        sh = np.roll(np.roll(_blur(m, 2.5 * SS), 4 * SS, 0), 3 * SS, 1) * field
        img *= (1 - 0.55 * np.clip(sh - m, 0, 1)[..., None])
    put(chrome, script_m)
    put(chrome, digit_m)

    glow = _blur(outer, 36 * SS) * (1 - outer)
    img += glow[..., None] * np.array([0.06, 0.05, 0.045], np.float32)

    out = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), "RGB")
    return out.resize((WIDTH, HEIGHT), Image.LANCZOS)


def _all_chrome(m: np.ndarray, h: np.ndarray) -> Image.Image:
    """Shade a solid chrome piece: mask + height map -> 1920x720 image on black."""
    W, H = WIDTH * SS, HEIGHT * SS
    yy = np.repeat(np.linspace(0, 1, H, dtype=np.float32)[:, None], W, 1)
    nx, ny, nz = _normals(_blur(h, 1.2 * SS) * 60 * SS, 1.0 / SS)
    img = _chrome(nx, ny, nz, yy) * m[..., None]
    glow = _blur(m, 36 * SS) * (1 - m)
    img += glow[..., None] * np.array([0.06, 0.05, 0.045], np.float32)
    out = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), "RGB")
    return out.resize((WIDTH, HEIGHT), Image.LANCZOS)


def _stroke(d, pts, r0, r1, k):
    """Tapered stroke along a polyline: radius r0 at the start to r1 at the end."""
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        r = (r0 + (r1 - r0) * i / max(1, n - 1)) * k
        d.ellipse([x * k - r, y * k - r, x * k + r, y * k + r], fill=255)


def _bezier(p0, p1, p2, p3, n=120):
    out = []
    for i in range(n + 1):
        t = i / n
        a, b, c, e = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]))
    return out


def render_flying_a() -> Image.Image:
    """The Devon's 'Flying A' bonnet mascot, drawn flat: a swept A with three wing bars."""
    def draw(d, k):
        # left leg: rises from the foot with an outward bulge and rolls over into the apex
        left = _bezier((770, 610), (700, 420), (760, 150), (930, 132))
        _stroke(d, left, 26, 24, k)
        # right leg: straight and slightly raked
        _stroke(d, [(930 + t * 140, 132 + t * 478) for t in np.linspace(0, 1, 120)], 24, 22, k)
        # crossbar
        _stroke(d, [(752 + t * 290, 420) for t in np.linspace(0, 1, 80)], 15, 15, k)
        # feet
        for x in (770, 1070):
            d.rounded_rectangle([(x - 46) * k, 600 * k, (x + 46) * k, 628 * k], radius=8 * k, fill=255)
        # wing bars streaming back off the right leg, shorter towards the bottom
        for i, (y, L) in enumerate([(178, 420), (250, 360), (322, 290)]):
            x0 = 930 + (y - 132) * 140 / 478
            bar = [(x0, y + 10), (x0 + L, y - 26 + i * 4), (x0 + L - 30, y + 14 + i * 4), (x0, y + 44)]
            d.polygon([(x * k, yy * k) for x, yy in bar], fill=255)

    m = _mask(draw)
    return _all_chrome(m, _bevel(m, 16 * SS))


def render_winged() -> Image.Image:
    """Classic Austin emblem in the 1930s-50s style: winged wheel over the script."""
    cx = WIDTH / 2
    gaps = []

    def wings(d, k):
        rows = [(196, 560), (226, 500), (256, 430), (286, 360), (316, 285), (346, 205)]
        for side in (-1, 1):
            for row, (y, L) in enumerate(rows):
                n = max(4, int(L / 46))
                for j in reversed(range(n)):          # tip first, so inner feathers overlap outer
                    u = j / (n - 1)
                    x = cx + side * (40 + u * (L - 60))
                    yc = y - 46 * u ** 1.6 + row * 6 * (1 - u)
                    ln, wd = 118 - 40 * u, 34 - 10 * u
                    ang = math.radians(-6 - 18 * u + row * 4 * (1 - u)) * side
                    ca, sa = math.cos(ang), math.sin(ang)
                    pts = []
                    for t in np.linspace(0, 2 * math.pi, 32):
                        # leaf: blunt at the root, pointed at the tip
                        px = math.cos(t) * ln / 2
                        py = math.sin(t) * wd / 2 * (0.75 + 0.25 * -math.cos(t))
                        pts.append(((x + side * (px * ca - py * sa)) * k, (yc + side * px * sa + py * ca) * k))
                    d.polygon(pts, fill=255, outline=0, width=int(3 * k))
        # wheel on top: rim, hub and the steering spoke
        r = 58
        d.ellipse([(cx - r) * k, (128 - r) * k, (cx + r) * k, (128 + r) * k], fill=255)
        d.ellipse([(cx - r + 13) * k, (128 - r + 13) * k, (cx + r - 13) * k, (128 + r - 13) * k], fill=0)
        d.rounded_rectangle([(cx - 9) * k, 80 * k, (cx + 9) * k, 172 * k], radius=6 * k, fill=255)
        # central shaft with a scrolled foot
        d.rounded_rectangle([(cx - 34) * k, 366 * k, (cx + 34) * k, 404 * k], radius=16 * k, fill=255, outline=0, width=int(3 * k))
        d.rounded_rectangle([(cx - 18) * k, 168 * k, (cx + 18) * k, 392 * k], radius=12 * k, fill=255, outline=0, width=int(3 * k))

    def script(d, k):
        f = _font("Yellowtail-Regular.ttf", 210 * SS)
        d.text((cx * k, 540 * k), "Austin", font=f, anchor="mm", fill=255)
        # underline swash from under the A out to a teardrop past the n
        sw = _bezier((cx - 170, 656), (cx - 40, 612), (cx + 130, 596), (cx + 270, 600), 80)
        _stroke(d, sw, 3, 14, k)
        d.ellipse([(cx + 254) * k, 585 * k, (cx + 292) * k, 617 * k], fill=255)

    mw = _mask(wings)
    ms = _mask(script)
    h = np.maximum(_bevel(mw, 7 * SS), _bevel(ms, 5 * SS) * 0.9)
    return _all_chrome(np.clip(mw + ms, 0, 1), h)


STYLES = {"badge": None, "flying-a": render_flying_a, "winged": render_winged}


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    blog_dir = os.path.join(here, os.pardir, "public", "assets", "projects", "a40-austin", "blog", "dash")

    parser = argparse.ArgumentParser(
        description="Render the A40 boot splash: a portrait-rotated PNG for the Pi "
                    "(Plymouth) and a landscape PNG for the blog.")
    parser.add_argument("--style", default="badge", choices=["badge", "flying-a", "winged", "all"],
                        help="badge = Devon grille badge (default), flying-a = bonnet mascot, "
                             "winged = classic Austin winged wheel + script; all = render every style")
    parser.add_argument("--rotate", type=int, default=90, choices=[0, 90, 180, 270],
                        help="Rotation applied to the Pi/Plymouth output (default: 90).")
    parser.add_argument("--out", default=None,
                        help="Pi/Plymouth output (default scripts/output/a40-dash/a40-boot-splash-portrait.png).")
    parser.add_argument("--blog-out", default=None, help="Landscape blog copy. Use '' to skip.")
    args = parser.parse_args()

    styles = list(STYLES) if args.style == "all" else [args.style]
    for style in styles:
        base = (STYLES[style] or render_splash)()
        suffix = "" if style == "badge" else f"-{style}"
        out = args.out or os.path.join(here, "output", "a40-dash", f"a40-boot-splash-portrait{suffix}.png")
        pi_img = base.rotate(args.rotate, expand=True) if args.rotate else base
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        pi_img.save(out, "PNG")
        print(f"Pi splash:    {os.path.abspath(out)}  ({pi_img.size[0]}x{pi_img.size[1]})")
        blog = args.blog_out
        if blog is None:
            blog = os.path.join(blog_dir, "a40-boot-splash-landscape.png" if style == "badge"
                                else f"a40-boot-splash-{style}.png")
        if blog:
            os.makedirs(os.path.dirname(os.path.abspath(blog)), exist_ok=True)
            base.save(blog, "PNG")
            print(f"Blog splash:  {os.path.abspath(blog)}")


if __name__ == "__main__":
    main()
