"""Shared helpers: vector outlines -> SVG, and outline + height -> a solid mesh.

A solid here is a "rounded extrusion": the outline pushed back to a flat back
face, with every edge rounded to radius r, and a front face that can carry
relief (feathers, a crown). It is built as a signed distance field and meshed
with marching cubes, so edges are exact curves, not pixel steps, and the
normals come from the field (smooth shading, no faceting).

Mesh files for render.html: pos.bin, nrm.bin (float32 xyz), idx.bin (uint32).
"""
from pathlib import Path

import numpy as np


def catmull_rom(pts, corner, step):
    """Closed centripetal Catmull-Rom curve through anchors; sharp where corner."""
    pts = np.asarray(pts, float)
    n, out = len(pts), []
    for i in range(n):
        p1, p2 = pts[i], pts[(i + 1) % n]
        p0 = pts[i - 1] if not corner[i] else 2 * p1 - p2
        p3 = pts[(i + 2) % n] if not corner[(i + 1) % n] else 2 * p2 - p1
        t1 = np.linalg.norm(p1 - p0) ** 0.5 + 1e-9
        t2 = t1 + np.linalg.norm(p2 - p1) ** 0.5 + 1e-9
        t3 = t2 + np.linalg.norm(p3 - p2) ** 0.5 + 1e-9
        m = max(2, int(np.linalg.norm(p2 - p1) / step))
        for t in np.linspace(t1, t2, m, endpoint=False):
            a1 = (t1 - t) / t1 * p0 + t / t1 * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / t2 * a1 + t / t2 * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return np.array(out)


def smooth_loop(c, sigma, corner_deg=55, win=None):
    """Even-spaced closed polyline, smoothed between its corners (corners stay put)."""
    from scipy.ndimage import gaussian_filter1d
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.vstack([c, c[:1]]), axis=0).T))]
    t = np.arange(0, seg[-1], max(sigma / 4, 0.25))
    cc = np.vstack([c, c[:1]])
    c = np.stack([np.interp(t, seg, cc[:, 0]), np.interp(t, seg, cc[:, 1])], 1)
    N = len(c)
    w = max(2, int((win or 3 * sigma) / (t[1] - t[0])))
    v1, v2 = c - np.roll(c, w, 0), np.roll(c, -w, 0) - c
    ang = np.abs(np.arctan2(v1[:, 0] * v2[:, 1] - v1[:, 1] * v2[:, 0], (v1 * v2).sum(1)))
    idx = np.nonzero((ang > np.radians(corner_deg)) & (ang >= np.roll(ang, 1)) & (ang >= np.roll(ang, -1)))[0]
    sg = sigma / (t[1] - t[0])
    if len(idx) == 0:
        return np.stack([gaussian_filter1d(c[:, k], sg, mode="wrap") for k in (0, 1)], 1)
    c2 = np.roll(c, -idx[0], 0)
    cuts = np.r_[idx - idx[0], N]
    parts = []
    for i0, i1 in zip(cuts[:-1], cuts[1:]):
        run = c2[i0:i1 + 1] if i1 < N else np.vstack([c2[i0:], c2[:1]])
        if len(run) > 6:
            s = min(sg, len(run) / 4)
            pad = min(int(s * 3) + 1, len(run) - 1)
            ext = np.vstack([2 * run[0] - run[pad:0:-1], run, 2 * run[-1] - run[-2:-pad - 2:-1]])
            ext = np.stack([gaussian_filter1d(ext[:, k], s) for k in (0, 1)], 1)
            run = ext[pad:pad + len(run)]
        parts.append(run[:-1])
    return np.roll(np.vstack(parts), idx[0], 0)


def write_svg(path, geom, scale=1.0, flip_y=True, fill="#d8dde3"):
    """Write a shapely (Multi)Polygon as an SVG path (evenodd: holes are holes)."""
    import shapely
    polys = list(geom.geoms) if hasattr(geom, "geoms") else [geom]
    x0, y0, x1, y1 = geom.bounds
    sy = -1 if flip_y else 1

    def ring(r):
        p = np.asarray(r.coords)[:-1]
        p = (p - [x0, y1 if flip_y else y0]) * [scale, sy * scale]
        return "M" + " L".join(f"{a:.2f},{b:.2f}" for a, b in p) + " Z"

    d = " ".join(ring(p.exterior) + " " + " ".join(ring(i) for i in p.interiors) for p in polys)
    w, h = (x1 - x0) * scale, (y1 - y0) * scale
    Path(path).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.1f}mm" height="{h:.1f}mm">\n'
        f'<path fill="{fill}" fill-rule="evenodd" d="{d}"/>\n</svg>\n')
    shapely.prepare(geom)


def signed_distance(geom, X, Y, band=None):
    """Exact signed distance to a shapely polygon on a grid (negative inside).

    With band (and a coarse estimate from a raster) only points within band of
    the edge get the exact distance, which is what the mesh needs."""
    import shapely
    shapely.prepare(geom)
    inside = shapely.contains_xy(geom, X, Y)
    bd = geom.boundary
    shapely.prepare(bd)
    d = np.full(X.shape, np.inf, np.float32)
    if band is None:
        sel = np.ones(X.shape, bool)
    else:
        from scipy.ndimage import distance_transform_edt
        g = abs(X[1, 0] - X[0, 0]) if X.shape[0] > 1 else abs(Y[0, 1] - Y[0, 0])
        rough = (distance_transform_edt(inside) + distance_transform_edt(~inside)) * g
        sel = rough < band
        d[~sel] = rough[~sel]
    d[sel] = shapely.distance(shapely.points(X[sel], Y[sel]), bd)
    return np.where(inside, -d, d).astype(np.float32)


def rounded_solid(d2, top, back, r, zs):
    """3D field of the outline (d2, signed, on an x-y grid) pushed from z=-back up to
    z=top (a grid too: relief), every edge rounded to r. Returns field [x, y, z]."""
    back = np.asarray(back, np.float32)
    b = back[..., None] if back.ndim == 2 else back
    wx = (d2 + r)[..., None]
    wy = np.maximum(zs[None, None, :] - top[..., None], -b - zs[None, None, :]) + r
    return np.minimum(np.maximum(wx, wy), 0) + np.hypot(np.maximum(wx, 0), np.maximum(wy, 0)) - r


def mesh_solid(xs, ys, d2, top, back, r, out, scale=1.0, chunk=240, refine=None):
    """Marching cubes over rounded_solid in x slabs; writes pos/nrm/idx.bin (units * scale).

    refine(pos, normals) -> (pos, normals), if given, replaces the grid's estimates with exact
    values (vertices on the true surface, normals from the exact field): marching
    cubes normals are off by a degree or two here and there, which a mirror shows as
    shimmer when it moves."""
    from skimage.measure import marching_cubes
    G = xs[1] - xs[0]
    back = np.asarray(back, np.float32)
    zs = np.arange(-back.max() - 2 * G, top.max() + 2 * G, G)
    P, Nn, F, base = [], [], [], 0
    for i0 in range(0, len(xs) - 1, chunk):
        i1 = min(i0 + chunk, len(xs) - 1)
        f = rounded_solid(d2[i0:i1 + 1], top[i0:i1 + 1], back[i0:i1 + 1] if back.ndim == 2 else back, r, zs).astype(np.float32)
        if f.min() > 0:
            continue
        v, t, n, _ = marching_cubes(f, 0, spacing=(G, G, G))
        v += [xs[i0], ys[0], zs[0]]
        P.append(v), Nn.append(-n), F.append(t + base)
        base += len(v)
    pos, nrm, idx = np.vstack(P), np.vstack(Nn), np.vstack(F)
    if refine is not None:
        pos, nrm = refine(pos, nrm)
    pos = pos * scale
    pos[:, 0] -= (pos[:, 0].min() + pos[:, 0].max()) / 2
    pos[:, 1] -= (pos[:, 1].min() + pos[:, 1].max()) / 2
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    pos.astype("<f4").tofile(out / "pos.bin")
    nrm.astype("<f4").tofile(out / "nrm.bin")
    idx.astype("<u4").tofile(out / "idx.bin")
    print(f"{len(pos)} vertices, {len(idx)} triangles -> {out}")
