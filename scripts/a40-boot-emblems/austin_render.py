"""Classic Austin emblem (winged wheel over the script), rendered in chrome.

  python3 scripts/a40-boot-emblems/austin_render.py [--trace reference.png]

The shapes come from a reference picture of the emblem (RGBA, emblem opaque on
a clear background). --trace writes two 1-bit masks next to this script: the
silhouette and the dark detail lines (feather edges, barbs, scrolls). Those
are committed, so normally this only renders from them.

Rendering: the masks are upsampled and smoothed (so no pixel steps), each
feather between the lines becomes its own rounded dome on top of a gently
domed body, and the height map is lit as polished chrome (studio sky over a
dark horizon), the same shader as the grille badge. Writes the 1920x720
splash to scripts/output/a40-dash/austin/frames/frame-00.png for package.py.
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, label, zoom

HERE = Path(__file__).resolve().parent
MESH = HERE.parent / "output" / "a40-dash" / "austin"
SIL, LINES = HERE / "austin-silhouette.png", HERE / "austin-lines.png"

spec = importlib.util.spec_from_file_location("splash", HERE.parent / "a40-splash-generator.py")
splash = importlib.util.module_from_spec(spec)
spec.loader.exec_module(splash)

H = 720
SS = 1              # mesh grid: one vertex per render px
HEIGHT_FRAC = 1.3   # emblem height in grid px / 720


def trace(ref):
    a = np.asarray(Image.open(ref).convert("RGBA"), np.float32)
    sil = a[..., 3] > 128
    lum = a[..., :3].mean(-1)
    lines = sil & (lum < gaussian_filter(lum, 4) - 28) & (lum < 110)
    Image.fromarray(sil).save(SIL)
    Image.fromarray(lines).save(LINES)
    print(f"traced {ref} -> {SIL.name}, {LINES.name}")


def smooth_mask(m, k, blur, thresh=0.5):
    """Upsample a 1-bit mask by k and round off its pixel steps."""
    f = zoom(m.astype(np.float32), k, order=1)
    return gaussian_filter(f, blur) > thresh


CX = 657            # emblem centre line, reference px
ROWS = 5            # feather rows per wing
RING = (656, 44, 108, 31)   # steering-wheel ring ellipse: cx, cy, rx, ry (reference px)
SHAFT_W = 26


def wing_zone(shape):
    """Where the wings are (reference px): outside the shaft, above the scrolls."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    dx = np.abs(xx - CX)
    bottom = np.interp(dx, [0, 130, 330, 500], [235, 245, 205, 75])
    return (dx > SHAFT_W / 2 + 2) & (yy > 58) & (yy < bottom)


def feathers(sil, k):
    """Height field of clean, layered feathers filling the wing silhouette (render px)."""
    Hh, Ww = sil.shape
    h = np.zeros((Hh, Ww), np.float32)
    cols = sil.any(0)
    top = np.array([np.argmax(sil[:, x]) if cols[x] else 0 for x in range(Ww)], np.float32)
    zone = wing_zone((int(Hh / k) + 1, int(Ww / k) + 1))
    zone = zoom(zone.astype(np.float32), k, order=0)[:Hh, :Ww] > 0.5
    wing = sil & zone
    bot = np.array([np.max(np.nonzero(wing[:, x])[0]) if wing[:, x].any() else 0 for x in range(Ww)], np.float32)
    order = 0
    for j in reversed(range(ROWS)):                     # top row last: it overlaps the one below
        t = (j + 0.55) / ROWS
        for side in (-1, 1):
            xb = (CX + side * 16) * k
            xt = (CX + side * 495) * k
            L0 = (175 - 18 * j) * k
            xs = []
            x = xt - side * L0 * 0.45
            while (x - xb) * side > 0:
                xs.append(x)
                x -= side * L0 * 0.4
            for x in reversed(xs):                      # tip first, body-side feathers on top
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
                r = int(L * 0.6)
                y0, y1 = max(int(cy) - r, 0), min(int(cy) + r, Hh)
                x0, x1 = max(int(x) - r, 0), min(int(x) + r, Ww)
                if y1 <= y0 or x1 <= x0:
                    continue
                gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
                dx, dy = (gx - x) * side, gy - cy
                a = dx * ca + dy * sa * side            # along the feather, + = towards the tip
                b = -dx * sa * side + dy * ca           # across
                an = a / (L / 2)
                half = (w / 2) * np.clip(1 - an, 0, 1) ** 0.6 * np.clip(1 + an, 0, 1) ** 0.25   # pointed tip
                q = np.clip(np.abs(b) / np.maximum(half, 1e-3), 0, 2)
                inside = (np.abs(an) < 1) & (q < 1)
                dome = np.sqrt(np.clip(1 - q ** 2, 0, 1)) * (0.75 + 0.25 * np.clip(1 - an, 0, 1))
                rachis = 0.18 * np.exp(-(b / (0.06 * w)) ** 2)
                barbs = 0.03 * np.cos(2 * np.pi * (a * 0.6 + np.abs(b)) / (0.075 * L))
                f = (0.55 + 0.45 * dome + rachis + barbs * dome) + order * 1e-3
                m = inside & wing[y0:y1, x0:x1]
                patch = h[y0:y1, x0:x1]
                patch[m] = f[m]
                order += 1
    return h, wing


def main():
    if "--trace" in sys.argv:
        trace(sys.argv[sys.argv.index("--trace") + 1])
    sil0 = np.asarray(Image.open(SIL).convert("L")) > 127
    lines0 = np.asarray(Image.open(LINES).convert("L")) > 127
    k = H * SS * HEIGHT_FRAC / (np.ptp(np.nonzero(sil0.any(1))[0]) + 9)   # reference px -> render px
    sil = smooth_mask(sil0, k, 1.0 * k)
    # centre parts (wheel, shaft, scrolls) and the script keep the traced detail lines, cleaned up
    fh, wing = feathers(sil, k)
    Hh, Ww = sil.shape
    yy, xx = np.mgrid[0:Hh, 0:Ww].astype(np.float32) / k          # reference px
    d_out = distance_transform_edt(sil) / k
    body = np.sqrt(np.clip(d_out / 10, 0, 1))
    # steering-wheel ring: an elliptical torus, open in the middle, with one spoke
    cx, cy, rx, ry = RING
    e = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    rdist = np.abs(e - 0.9) * (rx + ry) / 2                         # ~distance to the ring's centre line
    ring = np.sqrt(np.clip(1 - (rdist / 8.5) ** 2, 0, 1))
    hole = (e < 0.9 - 8.5 * 2 / (rx + ry)) & (yy < 62)
    spoke = np.sqrt(np.clip(1 - ((xx - cx) / 6.5) ** 2, 0, 1)) * (yy < cy + 18) * (yy > cy - ry)
    hub = np.sqrt(np.clip(1 - ((xx - cx) ** 2 + (yy - cy - 8) ** 2) / 11 ** 2, 0, 1))
    # shaft: a round rod down the middle, with a collar under the wings
    rod = np.sqrt(np.clip(1 - ((xx - CX) / (SHAFT_W / 2)) ** 2, 0, 1)) * (yy > cy) * (yy < 352)
    collar = np.sqrt(np.clip(1 - ((xx - CX) / 22) ** 2, 0, 1)) * (np.abs(yy - 238) < 7)
    # base: a smooth plate with a spiral scroll each side
    base = (yy > 225) & ~wing
    th = np.zeros_like(xx)
    for side in (-1, 1):
        sx, sy = CX + side * 68, 290
        rr = np.hypot(xx - sx, yy - sy)
        ang = np.arctan2(yy - sy, (xx - sx) * side)
        phase = (rr / 9.0 - ang / (2 * np.pi)) % 1.0
        th += np.where(rr < 34, 0.22 * np.cos(2 * np.pi * phase) * np.clip(1 - rr / 34, 0, 1), 0)
    swell = np.sqrt(np.clip(d_out / 45, 0, 1))                    # the plate bulges, so it catches the sky
    centre = 0.3 * body + 0.35 * swell + 0.25 * np.where(base, 1 + th, 0.6)
    centre = np.where(rod > 0, np.maximum(centre, 0.55 + 0.45 * rod), centre)
    centre = np.where(collar > 0, np.maximum(centre, 0.6 + 0.4 * collar), centre)
    wheel = np.maximum(ring, np.maximum(spoke, hub))
    centre = np.where((yy < 66) & (wheel > 0), np.maximum(centre, 0.5 + 0.5 * wheel), centre)
    sil = sil & ~(hole & (spoke < 0.05) & (hub < 0.05))
    # the script keeps a plain round profile
    script = yy > 365
    d_any = distance_transform_edt(sil) / k
    rest = np.where(script, np.sqrt(1 - (1 - np.clip(d_any / 4.5, 0, 1)) ** 2), centre)
    feather_h = np.where(fh > 0, 0.25 * body + 0.75 * fh, 0.25 * body)
    h = np.where(wing & (np.abs(xx - CX) > SHAFT_W / 2 + 2), feather_h, rest) * sil
    h = np.where((rod > 0) & (yy > 58), np.maximum(h, 0.6 + 0.4 * rod), h) * sil
    h = gaussian_filter(h, 0.5 * k)
    if '--debug' in sys.argv:
        Image.fromarray((np.clip(h, 0, 1.3) / 1.3 * 255).astype(np.uint8)).save('/tmp/austin-h.png')
    ys, xs = np.nonzero(sil)
    h, sil = (a[ys.min() - 8:ys.max() + 9, xs.min() - 8:xs.max() + 9] for a in (h, sil))

    # to a mesh for render.html: relief on the front, flat back, edges closed
    from build_mesh import pillow_mesh
    pillow_mesh(gaussian_filter(sil.astype(np.float32), 0.7), 1, 0, sil.shape[0], 2.2 * k, MESH,
                extra=h * 7.0 * k)
    print(f"Austin emblem mesh -> {MESH} (render: node render.mjs austin 1 3300)")


if __name__ == "__main__":
    main()
