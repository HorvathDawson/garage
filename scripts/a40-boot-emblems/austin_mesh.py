"""Classic Austin emblem (winged wheel over the script) as a chrome model.

  python3 scripts/a40-boot-emblems/austin_mesh.py [--trace reference.png]

The shapes are traced from a reference picture of the emblem (an RGBA image
with the emblem opaque on a clear background): --trace writes two 1-bit
masks next to this script, the silhouette and the dark detail lines (feather
edges, script outlines). Those masks are committed, so normally this just
builds the mesh from them into scripts/output/a40-dash/austin/.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from build_mesh import pillow_mesh

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "output" / "a40-dash" / "austin"
SIL, LINES = HERE / "austin-silhouette.png", HERE / "austin-lines.png"
UP = 1            # mesh grid: 1 px per reference px
R = 7.0           # round-over radius, reference px


def trace(ref):
    a = np.asarray(Image.open(ref).convert("RGBA"), np.float32)
    sil = a[..., 3] > 128
    lum = a[..., :3].mean(-1)
    # detail = clearly darker than its surroundings (the engraved lines on the casting)
    loc = gaussian_filter(lum, 4)
    lines = sil & (lum < loc - 28) & (lum < 110)
    Image.fromarray(sil).save(SIL)
    Image.fromarray(lines).save(LINES)
    print(f"traced {ref} -> {SIL.name}, {LINES.name}")


def main():
    if "--trace" in sys.argv:
        trace(sys.argv[sys.argv.index("--trace") + 1])
    sil = Image.open(SIL).convert("L")
    w, h = sil.size
    g = np.asarray(sil.resize((w * UP, h * UP), Image.LANCZOS), np.float32) / 255
    g = gaussian_filter(g, 1.0)
    ln = np.asarray(Image.open(LINES).convert("L").resize((w * UP, h * UP), Image.LANCZOS), np.float32) / 255
    grooves = -2.0 * gaussian_filter(ln, 0.8)          # engraved feather / letter lines
    pillow_mesh(g, UP, 0, h, R, OUT, extra=grooves)


if __name__ == "__main__":
    main()
