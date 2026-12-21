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


def main():
    here = os.path.dirname(__file__)
    repo_root = os.path.abspath(os.path.join(here, os.pardir))

    default_pi_out = os.path.join(
        here, "output", "a40-dash", "a40-boot-splash-portrait.png"
    )
    default_blog_out = os.path.join(
        repo_root,
        "public",
        "assets",
        "projects",
        "a40-austin",
        "blog",
        "dash",
        "a40-boot-splash-landscape.png",
    )

    parser = argparse.ArgumentParser(
        description=(
            "Render the A40 boot splash. By default writes two files: "
            "a portrait-rotated PNG for the Pi (Plymouth) and a landscape "
            "PNG for the blog frontend."
        )
    )
    parser.add_argument(
        "--rotate",
        type=int,
        default=90,
        choices=[0, 90, 180, 270],
        help="Rotation applied to the Pi/Plymouth output (default: 90).",
    )
    parser.add_argument(
        "--out",
        default=default_pi_out,
        help="Output path for the Pi/Plymouth (rotated) splash.",
    )
    parser.add_argument(
        "--blog-out",
        default=default_blog_out,
        help="Output path for the landscape blog splash. Use '' to skip.",
    )
    args = parser.parse_args()

    base = render_splash()

    # Pi / Plymouth output (pre-rotated to match the panel's portrait native).
    pi_img = base.rotate(args.rotate, expand=True) if args.rotate else base
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    pi_img.save(args.out, "PNG", optimize=True)
    print(f"Pi splash:    {os.path.abspath(args.out)}  ({pi_img.size[0]}x{pi_img.size[1]})")

    # Blog / frontend output (always landscape, never rotated).
    if args.blog_out:
        os.makedirs(os.path.dirname(os.path.abspath(args.blog_out)), exist_ok=True)
        base.save(args.blog_out, "PNG", optimize=True)
        print(f"Blog splash:  {os.path.abspath(args.blog_out)}  ({base.size[0]}x{base.size[1]})")

if __name__ == "__main__":
    main()