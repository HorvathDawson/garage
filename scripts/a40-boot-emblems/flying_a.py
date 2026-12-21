"""Flying A mascot: a clean vector drawing, extruded and radiused, for the spinning boot splash.

  python3 scripts/a40-boot-emblems/flying_a.py [--overlay]

The outline is drawn as a handful of anchor points (mm, side view, nose to
the right as on the bonnet), read off the bonnet scan (flying-a-scan.stl, cut
out by extract.py) and joined with smooth curves, sharp only at the wing
tips, feet and notch. So the shape is the car's, but the edges are drawn, not
scanned. It is saved as flying-a.svg, then made a solid like the casting:
3.0 mm each side of the centre plane, faces crowned 1.1 mm, every edge
rounded 2.4 mm. --overlay draws the curves over the scan's silhouette
(scripts/output/a40-dash/flying-a/overlay.png) to check the trace.

Writes the mesh to scripts/output/a40-dash/flying-a/ for render.mjs.
"""
from pathlib import Path
import sys

import numpy as np
import shapely

from vector import catmull_rom, mesh_solid, signed_distance, write_svg

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "output" / "a40-dash" / "flying-a"

# Anchors in 0.1 mm grid units of the scan window (x = 10*(mm+75), y = 10*(40-mm)); * = sharp corner.
OUTER = """
125,210* 175,190 260,180 400,165 560,148 720,132 880,120 1000,112 1080,111 1160,113 1240,140
1310,195 1360,265 1382,340 1374,410 1345,470 1300,535 1250,600 1192,658 1160,671 1082,666*
1120,612 1162,555 1176,520 1158,500 1120,495 990,495 870,500 830,513 795,545 750,600 705,658
675,672 590,668* 640,610 680,560 698,518* 640,512 605,506 591,490 595,465 598,440* 520,438
430,442 360,445 305,428 270,395 255,365 250,347* 400,338 560,332 650,329 690,322 676,314
600,313 400,318 250,320* 215,305 180,280 150,250* 300,243 500,236 650,231 735,224 740,216 712,211
550,213 350,219 150,218*
"""
HOLES = [  # the slash through the A, and the A's counter
    "953,166 968,175 966,200 920,265 860,340 815,395 780,412* 778,398 800,355 860,282 920,200 940,172",
    "932,402* 960,355 1000,300 1045,245 1090,212 1150,205 1215,218 1265,255 1292,310 1292,360 "
    "1270,390 1240,400 1100,405 1000,408",
]
HALF, CROWN, EDGE = 3.0, 1.1, 2.4      # mm


def parse(s):
    pts, cor = [], []
    for tok in s.split():
        x, y = map(float, tok.rstrip("*").split(","))
        pts.append((x / 10 - 75, 40 - y / 10))
        cor.append(tok.endswith("*"))
    return pts, cor


def outline():
    loops = [catmull_rom(*parse(s), step=0.1) for s in [OUTER] + HOLES]
    return shapely.Polygon(loops[0], loops[1:]).buffer(0)


def overlay(geom):
    """The drawn curves over the scan's silhouette, to check the trace."""
    from PIL import Image, ImageDraw
    REC = np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])
    d = (HERE / "flying-a-scan.stl").read_bytes()
    v = np.frombuffer(d[84:84 + int(np.frombuffer(d[80:84], np.uint32)[0]) * 50], REC)["v"].copy()
    p = v.reshape(-1, 3)
    v -= (p.min(0) + p.max(0)) / 2
    px = lambda x, y: ((x + 75) * 10, (40 - y) * 10)
    im = Image.new("RGB", (1500, 750))
    dr = ImageDraw.Draw(im)
    for t in v:
        dr.polygon([px(a[0], a[1]) for a in t], fill=(90, 90, 90))
    for r in [geom.exterior, *geom.interiors]:
        dr.line([px(*c) for c in r.coords], fill=(255, 60, 60), width=3)
    for s in [OUTER] + HOLES:
        for q, c in zip(*parse(s)):
            X, Y = px(*q)
            dr.ellipse([X - 5, Y - 5, X + 5, Y + 5], outline=(0, 255, 255) if c else (255, 255, 0))
    im.save(OUT / "overlay.png")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    geom = outline()
    write_svg(HERE / "flying-a.svg", geom)
    if "--overlay" in sys.argv:
        overlay(geom)
    G = 0.1
    x0, y0, x1, y1 = geom.bounds
    xs, ys = np.arange(x0 - 1, x1 + 1, G), np.arange(y0 - 1, y1 + 1, G)
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    d2 = signed_distance(geom, X, Y, band=EDGE + 1)
    face = HALF + CROWN * np.sin(np.pi / 2 * np.clip(-d2 / 5, 0, 1))    # crowned both sides
    mesh_solid(xs, ys, d2, face, face, EDGE, OUT, refine=lambda p, n: exact_surface(geom, p, n))


def field(d, z):
    """The solid's signed distance from the outline distance d and height z (mm)."""
    top = HALF + CROWN * np.sin(np.pi / 2 * np.clip(-d / 5, 0, 1))
    wx, wy = d + EDGE, np.maximum(z - top, -top - z) + EDGE
    return np.minimum(np.maximum(wx, wy), 0) + np.hypot(np.maximum(wx, 0), np.maximum(wy, 0)) - EDGE


def exact_surface(geom, p0, n0):
    """Move vertices onto the exact surface and give them exact normals (keeps the
    grid's values for the odd vertex where the exact gradient is undefined)."""
    p = p0.copy()
    bd = geom.boundary
    shapely.prepare(geom)
    shapely.prepare(bd)
    for _ in range(1):     # one step: the field is a true distance, and a second would land
                           # wall vertices exactly on the outline, where its direction is undefined
        pts = shapely.points(p[:, 0], p[:, 1])
        near = shapely.get_coordinates(shapely.shortest_line(pts, bd))[1::2]
        v = p[:, :2] - near
        dist = np.linalg.norm(v, axis=1)
        sign = np.where(shapely.contains_xy(geom, p[:, 0], p[:, 1]), -1.0, 1.0)
        d = sign * dist
        gd = sign[:, None] * v / np.maximum(dist, 1e-9)[:, None]      # gradient of d in x, y
        e = 1e-3
        fd = (field(d + e, p[:, 2]) - field(d - e, p[:, 2])) / (2 * e)
        fz = (field(d, p[:, 2] + e) - field(d, p[:, 2] - e)) / (2 * e)
        g = np.column_stack([fd[:, None] * gd, fz])
        gn = np.linalg.norm(g, axis=1, keepdims=True)
        ok = (gn[:, 0] > 0.5) & np.isfinite(gn[:, 0])
        g = np.where(ok[:, None], g / np.where(ok[:, None], gn, 1), n0)
        step = np.where(ok, field(d, p[:, 2]), 0)
        p = p - np.clip(step, -0.05, 0.05)[:, None] * g               # Newton step onto f = 0
    print(f"exact normals for {ok.mean():.4%} of vertices")
    return p, g


if __name__ == "__main__":
    main()
