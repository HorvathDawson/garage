"""Classic Austin emblem (winged wheel over the script), as a clean vector solid in chrome.

  python3 scripts/a40-boot-emblems/austin.py [--trace reference.png]

The outline is the reference picture's (austin-silhouette.png, a 1-bit mask
traced from it with --trace), redrawn as smooth vector curves and saved as
austin.svg. Everything on the face is modelled, not traced: layered feathers,
the steering-wheel ring and spoke, the rod and collar, the domed base with
its two scrolls, and a round-profile script. Each part is a smooth height
function, so where parts meet they meet on a clean line. The outline plus
that relief becomes a rounded solid (vector.py) for render.mjs.

Units: reference pixels (1 px ~ 0.1 mm); the mesh is written in mm.
"""
import sys
from pathlib import Path

import numpy as np
import shapely
from PIL import Image

from vector import mesh_solid, signed_distance, smooth_loop, write_svg

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "output" / "a40-dash" / "austin"
SIL = HERE / "austin-silhouette.png"

CX = 657                    # centre line
RING = (656, 44, 108, 31)   # steering-wheel ring ellipse: cx, cy, rx, ry
ROWS = 5                    # feather rows per wing
G = 0.7                     # grid, px
BACK, EDGE = 8.0, 5.0       # back face depth and edge radius, px
PLATE = 10.0                # face height of the flat parts, px


def trace(ref):
    a = np.asarray(Image.open(ref).convert("RGBA"))
    Image.fromarray(a[..., 3] > 128).save(SIL)
    print(f"traced {ref} -> {SIL.name}")


def outline(mask):
    """The mask as smooth vector curves (y up: y = -row), ring hole cut, ring and spoke added."""
    from scipy.ndimage import gaussian_filter
    from skimage.measure import find_contours
    f = gaussian_filter(np.pad(mask.astype(np.float32), 4), 1.2)
    polys = []
    for c in find_contours(f, 0.5):
        if len(c) < 30:
            continue
        c = c[:, ::-1] - 4
        # the script came from a small picture: its edges wobble at a longer wavelength
        script = c[:, 1].mean() > 365
        c = smooth_loop(c, sigma=6.0 if script else 3.0, corner_deg=70 if script else 70, win=10 if script else 6)
        polys.append(shapely.Polygon(c * [1, -1]).buffer(0))
    polys.sort(key=lambda p: -p.area)
    geom = shapely.Polygon()
    for p in polys:       # even-odd: a loop inside the shape is a hole
        geom = geom.symmetric_difference(p)
    cx, cy, rx, ry = RING
    ell = lambda sx, sy: shapely.affinity.scale(shapely.Point(cx, -cy).buffer(1, 256), sx, sy)
    hole = ell(rx * 0.9 - 8.5, ry * 0.9 - 8.5).difference(shapely.box(cx - 6.5, -cy - ry, cx + 6.5, -cy + 1))
    hole = hole.difference(shapely.Point(cx, -cy - 8).buffer(11, 64))
    ring = ell(rx * 0.9 + 8.5, ry * 0.9 + 8.5).difference(ell(rx * 0.9 - 8.5, ry * 0.9 - 8.5))
    return geom.difference(hole).union(ring).buffer(0.3).buffer(-0.3)


def ease(t):
    """0..1 rise with a finite slope at 0 (a sqrt profile there shows as beading)."""
    return np.sin(np.pi / 2 * np.clip(t, 0, 1))


def tube(dist, radius, top):
    """Height of a round bar: dist from its centre line, radius, crown height. Continuous outside."""
    return top - radius + np.sqrt(np.clip(radius ** 2 - dist ** 2, 0, None)) - 3 * np.clip(dist - radius, 0, None)


def edge_drop(s, rf):
    """Rounded edge of a raised part: s = signed distance to its outline (< 0 inside)."""
    inner = -(rf - np.sqrt(np.clip(rf ** 2 - (s + rf) ** 2, 0, None)))
    return np.where(s < -rf, 0, np.where(s < 0, inner, -rf - 4 * s))


def wing_zone(mask):
    rows, cols = np.mgrid[0:mask.shape[0], 0:mask.shape[1]]
    dx = np.abs(cols - CX)
    bottom = np.interp(dx, [0, 130, 330, 500], [235, 245, 205, 75])
    return mask & (dx > 15) & (rows > 58) & (rows < bottom)


def feathers(X, R, mask):
    """Layered feathers (X = column, R = row grids). Returns the max of all feather heights."""
    wing = wing_zone(mask)
    Ww = mask.shape[1]
    cols = mask.any(0)
    top = np.array([np.argmax(mask[:, x]) if cols[x] else 0 for x in range(Ww)], float)
    bot = np.array([np.max(np.nonzero(wing[:, x])[0]) if wing[:, x].any() else 0 for x in range(Ww)], float)
    h = np.full(X.shape, -1e3, np.float32)
    gx, gy = X[:, 0], R[0, :]
    for j in reversed(range(ROWS)):                     # top row last: it lies over the row below
        t = (j + 0.55) / ROWS
        for side in (-1, 1):
            xb, xt = CX + side * 16, CX + side * 495
            L0 = 175 - 18 * j
            xs, x = [], xt - side * L0 * 0.45
            while (x - xb) * side > 0:
                xs.append(x)
                x -= side * L0 * 0.4
            for k, x in enumerate(reversed(xs)):        # tip first; feathers nearer the body lie on top
                xi = int(np.clip(x, 0, Ww - 1))
                if bot[xi] <= top[xi]:
                    continue
                u = abs(x - xb) / abs(xt - xb)
                L = L0 * (0.85 + 0.3 * u)
                w = L * (0.34 - 0.08 * u)
                cy = top[xi] + t * (bot[xi] - top[xi])
                i2 = int(np.clip(x + side * L * 0.3, 0, Ww - 1))
                slope = (top[i2] - top[xi]) / (side * L * 0.3 + 1e-6)
                ang = np.arctan(slope * (1 - t)) + side * np.radians(-(10 + 9 * j) * (1 - u * 0.7))
                ca, sa = np.cos(ang), np.sin(ang)
                r = L * 0.62
                ix = np.nonzero(np.abs(gx - x) < r)[0]
                iy = np.nonzero(np.abs(gy - cy) < r)[0]
                if not len(ix) or not len(iy):
                    continue
                sl = (slice(ix[0], ix[-1] + 1), slice(iy[0], iy[-1] + 1))
                dx, dy = (X[sl] - x) * side, R[sl] - cy
                a = dx * ca + dy * sa * side            # along, + towards the tip
                b = -dx * sa * side + dy * ca           # across
                an = a / (L / 2)
                half = (w / 2) * np.clip(1 - an, 0, 1) ** 0.6 * np.clip(1 + an, 0, 1) ** 0.25 + 0.3
                s = np.maximum(np.abs(b) - half, (np.abs(an) - 1) * L / 2)
                q = np.clip(np.abs(b) / half, 0, 1)
                dome = 3.2 * np.sqrt(1 - q ** 2) * (0.7 + 0.3 * np.clip(1 - an, 0, 1)) * (np.abs(an) < 1)
                rachis = 0.6 * np.exp(-(b / (0.07 * w)) ** 2) * np.clip(1 - an ** 2, 0, 1)
                base = PLATE + 2.0 + 2.2 * (ROWS - 1 - j) + 0.35 * k
                f = base + dome + rachis + edge_drop(s, 2.2)
                h[sl] = np.maximum(h[sl], f)
    return h


def relief(X, Y, d2, mask):
    """Face height over the grid (px): plate + feathers + ring, rod, collar, base, script."""
    R = -Y                                              # row coordinate (down)
    inside_d = np.clip(-d2, 0, None)
    h = PLATE + 2.5 * ease(inside_d / 12)        # every flat part bulges a little
    h = np.maximum(h, feathers(X, R, mask))
    cx, cy, rx, ry = RING
    e = np.sqrt(((X - cx) / rx) ** 2 + ((R - cy) / ry) ** 2)
    ring = tube(np.abs(e - 0.9) * (rx + ry) / 2, 8.5, PLATE + 20)
    spoke = tube(np.abs(X - cx), 6.0, PLATE + 17) + edge_drop(np.maximum(R - (cy + 14), (cy - ry) - R), 3)
    hub = tube(np.hypot(X - cx, R - cy - 8), 11, PLATE + 21)
    rod = tube(np.abs(X - CX), 13, PLATE + 22) + edge_drop(np.maximum(R - 352, cy - R), 6)
    collar = tube(np.abs(R - 238), 7, PLATE + 25) + edge_drop(np.abs(X - CX) - 24, 4)
    # base plate under the wings: a smooth dome with a spiral scroll each side
    base = R > 225
    th = np.zeros_like(X)
    for side in (-1, 1):
        sx, sy = CX + side * 68, 290
        rr = np.hypot(X - sx, R - sy)
        ang = np.arctan2(R - sy, (X - sx) * side)
        phase = (rr / 9.0 - ang / (2 * np.pi)) % 1.0
        th += 1.3 * np.sin(np.pi * phase) ** 2 * np.clip(1 - rr / 34, 0, 1) ** 0.5 * (rr < 34)
    plate = PLATE + 7 * ease(inside_d / 40) + th
    h = np.where(base & (R < 365), np.maximum(h, plate), h)
    for part in (ring, spoke, hub, rod, collar):
        h = np.maximum(h, part)
    script = R > 365
    h = np.where(script, PLATE + 2 + 4 * ease(inside_d / 7), h)
    return h.astype(np.float32)


def main():
    if "--trace" in sys.argv:
        trace(sys.argv[sys.argv.index("--trace") + 1])
    mask = np.asarray(Image.open(SIL).convert("L")) > 127
    geom = outline(mask)
    write_svg(HERE / "austin.svg", geom, scale=0.1)
    x0, y0, x1, y1 = geom.bounds
    xs, ys = np.arange(x0 - 3, x1 + 3, G), np.arange(y0 - 3, y1 + 3, G)
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    d2 = signed_distance(geom, X, Y, band=EDGE + 3)
    h = relief(X, Y, d2, mask)
    if "--debug" in sys.argv:
        Image.fromarray((np.clip((h.T[::-1] - PLATE + 5) / 40, 0, 1) * 255).astype(np.uint8)).save(OUT / "relief.png")
    mesh_solid(xs, ys, d2, h, BACK, EDGE, OUT, scale=0.1)


if __name__ == "__main__":
    main()
