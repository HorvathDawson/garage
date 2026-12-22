#!/usr/bin/env python3
"""Rack narrowing against front track, for content/a40/steering.md.

Numbers come from src/blog/a40-constants.generated.json, so re-run this after
changing the stock rack length, hub face or wheel offset. Needs matplotlib.

    python3 scripts/a40-rack-plot.py
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/assets/projects/a40-austin/blog/plots/rack_narrowing.png"
constants = json.loads((ROOT / "src/blog/a40-constants.generated.json").read_text())["constants"]
c = {k: v["value"] for k, v in constants.items()}

IN = 25.4
BG, INK, LINE = "#0f172a", "#fcf7f0", "#4d7cfe"
# The inner joints move with the wheels, so this is the track at which the stock rack needs no cut.
uncut = c["front_track"] + c["rack_narrowing"]
points = [
    (c["front_track"], "The build", "#34d399", (20, 24)),
    (c["a40_stock_outer"] - c["tyre_width"], "Tyres as wide as stock A40", "#f65e79", (45, 14)),
]
bands = [(0, 6, "routine, under 6\"", "#34d399"), (6, 8, "moderate, 6 to 8\"", "#e0c341"),
         (8, 10, "difficult, 8 to 10\"", "#a855f7"), (10, 12.2, "about the limit, 10 to 11\"", "#f65e79")]

plt.rcParams.update({"font.family": ["Inter", "DejaVu Sans"], "font.size": 11, "text.color": INK,
                     "axes.labelcolor": INK, "xtick.color": INK, "ytick.color": INK, "axes.edgecolor": "#334155"})
fig, ax = plt.subplots(figsize=(8.3, 5.8), facecolor=BG)
ax.set_facecolor(BG)
x0, x1 = 1110, 1450
for lo, hi, label, colour in bands:
    ax.axhspan(lo * IN, hi * IN, color=colour, alpha=0.10, lw=0)
    ax.text(x1 - 8, (lo + 0.7 if lo else 3) * IN, label, color=colour, ha="right", va="center")
ax.plot([x0, uncut], [uncut - x0, 0], color=LINE, lw=3)
for track, label, colour, offset in points:
    cut = uncut - track
    ax.plot(track, cut, "o", ms=10, color=colour, zorder=3)
    ax.annotate(f"{label}: {cut:.0f} mm ({cut / IN:.1f}\")", (track, cut), xytext=offset, textcoords="offset points",
                color=colour, va="center", arrowprops={"arrowstyle": "-", "color": colour, "shrinkB": 6})
ax.set(xlim=(x0, x1), ylim=(0, 12.2 * IN), xlabel=f"Front track on ET{c['wheel_et']:.0f} wheels (mm)",
       ylabel="Total cut from the rack (mm)")
ax.set_title("How much comes out of the Miata rack", pad=12, fontsize=14)
inches = ax.secondary_yaxis("right", functions=(lambda v: v / IN, lambda v: v * IN))
inches.set_ylabel("inches")
fig.tight_layout()
fig.savefig(OUT, dpi=200, facecolor=BG)
