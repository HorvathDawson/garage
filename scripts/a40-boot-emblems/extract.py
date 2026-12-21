"""Cut the Flying A mascot out of the A40 hood scan.

  python3 scripts/a40-boot-emblems/extract.py austin_hood.stl

Writes flying-a-scan.stl next to this script (already committed, so this only
needs rerunning for a new scan). The mascot is fused to the bonnet in the
scan; it is the thin (~10 mm) part on the centre line above the bonnet's
crown, so keep triangles near x = 0 that sit above the surface either side.
"""
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
REC = np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])


def read_stl(p):
    d = Path(p).read_bytes()
    n = int(np.frombuffer(d[80:84], np.uint32)[0])
    return np.frombuffer(d[84:84 + n * 50], REC)["v"].copy()


def write_stl(p, tris, name=b"flying A"):
    rec = np.zeros(len(tris), REC)
    rec["v"] = tris
    rec["n"] = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    Path(p).write_bytes(name.ljust(80, b" ") + np.uint32(len(tris)).tobytes() + rec.tobytes())


def main():
    v = read_stl(sys.argv[1])           # scan axes: x across, y fore-aft (front = -y), z up
    c = v.mean(1)
    near = (c[:, 1] > -1020) & (c[:, 1] < -840) & (np.abs(c[:, 0]) < 80) & (c[:, 2] > -90)
    m, c = v[near], c[near]
    # bonnet height along the centre line, from the strip either side of the mascot
    side = (np.abs(c[:, 0] + 2) > 12) & (np.abs(c[:, 0] + 2) < 28)
    bins = np.arange(-1030, -810, 4.0)
    hz = np.array([c[side & (c[:, 1] >= b - 6) & (c[:, 1] < b + 10), 2].max()
                   if (side & (c[:, 1] >= b - 6) & (c[:, 1] < b + 10)).any() else np.nan for b in bins])
    ok = ~np.isnan(hz)
    bonnet = np.interp(c[:, 1], bins[ok], hz[ok])
    keep = (np.abs(c[:, 0] + 2) < 11) & (c[:, 2] > bonnet + 4) & (c[:, 2] > -22)
    m = m[keep]
    p = m.reshape(-1, 3)
    ctr = (p.min(0) + p.max(0)) / 2
    # to profile axes: X fore-aft, Y up, Z across
    q = np.stack([-(m[..., 1] - ctr[1]), m[..., 2] - ctr[2], m[..., 0] - ctr[0]], -1).astype("<f4")
    write_stl(HERE / "flying-a-scan.stl", q)
    print(f"{len(q)} triangles -> {HERE / 'flying-a-scan.stl'}")


if __name__ == "__main__":
    main()
