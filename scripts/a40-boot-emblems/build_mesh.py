"""Flying A: scan outline -> clean, rounded chrome model.

The scan's outline is right but its surface is lumpy, and it filled the slots
between the wing bars. So: take the side silhouette from the scan, reopen the
two slots and the gap at the apex, smooth it, then build a solid whose cross
section is round like the casting (a tube of radius R that flattens out on
the wide parts). Writes pos.bin / idx.bin (float32 xyz, uint32 triangles) for
render.mjs into scripts/output/a40-dash/flying-a/. pillow_mesh() is shared
with austin_render.py.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "output" / "a40-dash" / "flying-a"
REC = np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])

S0, X0, Y1, WMM, HMM = 10, -75, 40, 150, 75     # silhouette raster: 0.1 mm, window in mm
S = 5                                           # mesh grid: 0.2 mm
R = 3.3                                         # tube radius, mm (strokes ~6.5 mm wide)


def silhouette() -> Image.Image:
    d = (HERE / "flying-a-scan.stl").read_bytes()
    n = int(np.frombuffer(d[80:84], np.uint32)[0])
    v = np.frombuffer(d[84:84 + n * 50], REC)["v"].copy()
    p = v.reshape(-1, 3)
    v -= (p.min(0) + p.max(0)) / 2
    px = lambda x, y: ((x - X0) * S0, (Y1 - y) * S0)
    im = Image.new("L", (WMM * S0, HMM * S0), 0)
    dr = ImageDraw.Draw(im)
    for t in v:
        dr.polygon([px(a[0], a[1]) for a in t], fill=255)
    im = im.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))   # close scan pinholes
    # the wing panel had bigger holes where the scan half-caught the slots: close harder there
    big = im.filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.MinFilter(41))
    box = Image.new("L", im.size, 0)
    ImageDraw.Draw(box).rectangle([px(-62, 22)[0], px(-62, 22)[1], px(2, -3)[0], px(2, -3)[1]], fill=255)
    im = Image.composite(big, im, box)
    dr = ImageDraw.Draw(im)

    def slot(x0, y0, x1, y1, w):     # the gaps between the wing bars, which the scan filled
        dr.line([px(x0, y0), px(x1, y1)], fill=0, width=int(w * S0))
        cx, cy = px(x1, y1)
        dr.ellipse([cx - w * S0 / 2, cy - w * S0 / 2, cx + w * S0 / 2, cy + w * S0 / 2], fill=0)

    slot(-80, 16.4, -1, 17.8, 2.4)
    slot(-80, 6.6, -6, 8.0, 2.4)
    dr.rectangle([0, px(0, -27.5)[1], im.width, im.height], fill=0)        # flat feet
    a, b = px(18.5, 29.0), px(28.5, 25.6)
    dr.ellipse([a[0], a[1], b[0], b[1]], fill=255)                        # scan gap at the apex
    return im.filter(ImageFilter.GaussianBlur(S0 * 1.1)).point(lambda a: 255 if a > 127 else 0)


def clean_outline(im: Image.Image) -> Image.Image:
    """Redraw the silhouette as clean curves: trace each outline, find its corners
    (wing tips, feet, slot ends), smooth the runs between corners hard so the
    scan's wobble goes and straight edges come out straight, and fill again."""
    from skimage.measure import find_contours
    m = np.asarray(im, np.float32) / 255
    out = Image.new("L", im.size, 0)
    dr = ImageDraw.Draw(out)
    loops = find_contours(np.pad(m, 1), 0.5)
    loops.sort(key=lambda c: -len(c))
    for n, c in enumerate(loops):
        if len(c) < 40:
            continue
        c = c[:, ::-1] - 1                                   # (x, y) px
        # resample at even spacing
        seg = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
        t = np.arange(0, seg[-1], 2.0)
        c = np.stack([np.interp(t, seg, c[:, 0]), np.interp(t, seg, c[:, 1])], 1)
        N = len(c)
        # corners: big turn over +-1.6 mm
        w = int(1.6 * S0 / 2)
        v1 = c - np.roll(c, w, 0)
        v2 = np.roll(c, -w, 0) - c
        ang = np.abs(np.arctan2(v1[:, 0] * v2[:, 1] - v1[:, 1] * v2[:, 0], (v1 * v2).sum(1)))
        corner = (ang > np.radians(55)) & (ang >= np.maximum(np.roll(ang, 1), np.roll(ang, -1)))
        idx = np.nonzero(corner)[0]
        sig = 2.2 * S0 / 2                                   # 2.2 mm along the edge
        if len(idx) == 0:
            sm = np.stack([gaussian_filter1d(c[:, k], sig, mode="wrap") for k in (0, 1)], 1)
        else:
            sm = c.copy()
            c2 = np.roll(c, -idx[0], 0)
            idx2 = np.r_[idx - idx[0], N]
            parts = []
            for i0, i1 in zip(idx2[:-1], idx2[1:]):
                run = c2[i0:i1 + 1] if i1 < N else np.vstack([c2[i0:], c2[:1]])
                if len(run) > 6:
                    pad = int(sig * 3)
                    # mirror-pad so the run's ends (the corners) stay put
                    ext = np.vstack([2 * run[0] - run[pad:0:-1], run, 2 * run[-1] - run[-2:-pad - 2:-1]])
                    ext = np.stack([gaussian_filter1d(ext[:, k], min(sig, len(run) / 4)) for k in (0, 1)], 1)
                    run = ext[pad:pad + len(run)]
                parts.append(run[:-1])
            sm = np.roll(np.vstack(parts), idx[0], 0)
        dr.polygon([tuple(p) for p in sm], fill=255 if n == 0 else 0)
    return out


def pillow_mesh(inside_img, s, x0, y1, r, out, extra=None):
    """Solid with a round cross-section from a silhouette (grey image 0..1, s px per unit).

    Front and back share the silhouette ring, so it is closed. `extra` (same
    shape, units) adds relief on the front face, e.g. feather lines.
    """
    inside = inside_img > 0.5
    sd = distance_transform_edt(inside) - distance_transform_edt(~inside)   # px, + inside
    sd = gaussian_filter(sd.astype(np.float32), 1.2)
    inside = sd > 0.35
    dd = np.clip(sd / s, 0, r)
    z = np.sqrt(np.maximum(r * r - (r - dd) ** 2, 0))
    zf = z + (extra * np.clip(dd / r, 0, 1) if extra is not None else 0)
    pad = np.pad(inside, 1)
    edge = inside & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    z[edge] = 0
    zf[edge] = 0
    gy, gx = np.gradient(sd)
    H, W = inside.shape
    ys, xs = np.nonzero(inside)
    n = len(xs)
    idx_f = -np.ones((H, W), np.int64)
    idx_f[ys, xs] = np.arange(n)
    interior = ~edge[ys, xs]
    idx_b = idx_f.copy()                     # back shares the silhouette ring with the front
    idx_b[ys[interior], xs[interior]] = n + np.arange(interior.sum())
    # snap the ring onto the smooth zero level (no pixel staircase)
    xf, yf = xs.astype(np.float64), ys.astype(np.float64)
    e = edge[ys, xs]
    step = sd[ys, xs] / (gx[ys, xs] ** 2 + gy[ys, xs] ** 2 + 1e-6)
    xf[e] -= (step * gx[ys, xs])[e]
    yf[e] -= (step * gy[ys, xs])[e]
    X, Y = xf / s + x0, y1 - yf / s
    pos = np.concatenate([np.stack([X, Y, zf[ys, xs]], 1),
                          np.stack([X[interior], Y[interior], -z[ys, xs][interior]], 1)])
    q = inside[:-1, :-1] & inside[:-1, 1:] & inside[1:, :-1] & inside[1:, 1:]
    qy, qx = np.nonzero(q)

    def quads(idx, flip):
        a, b, c, d = idx[qy, qx], idx[qy, qx + 1], idx[qy + 1, qx], idx[qy + 1, qx + 1]
        t = np.concatenate([np.stack([a, c, b], 1), np.stack([b, c, d], 1)])
        return t[:, ::-1] if flip else t

    tris = np.concatenate([quads(idx_f, False), quads(idx_b, True)])
    pos[:, 0] -= (pos[:, 0].min() + pos[:, 0].max()) / 2
    pos[:, 1] -= (pos[:, 1].min() + pos[:, 1].max()) / 2
    out.mkdir(parents=True, exist_ok=True)
    pos.astype("<f4").tofile(out / "pos.bin")
    tris.astype("<u4").tofile(out / "idx.bin")
    print(f"{len(pos)} vertices, {len(tris)} triangles -> {out}")


def main():
    im = clean_outline(silhouette())
    im.save(OUT / 'outline.png') if OUT.exists() else None
    g = np.asarray(im.resize((WMM * S, HMM * S), Image.LANCZOS), np.float32) / 255
    pillow_mesh(g, S, X0, Y1, R, OUT)


if __name__ == "__main__":
    main()
