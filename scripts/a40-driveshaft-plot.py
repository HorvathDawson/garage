"""Driveshaft side and top views for the A40 rear post.

    python3 scripts/a40-driveshaft-plot.py

Reads the driveline numbers from content/a40/constants.yaml (through
a40_constants) and writes
public/assets/projects/a40-austin/blog/plots/driveshaft_angles.png.
"""
import math
import os
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

sys.path.insert(0, os.path.dirname(__file__))
from a40_constants import C  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "projects", "a40-austin", "blog", "plots",
                   "driveshaft_angles.png")
BG, FG, GRID = "#0f172a", "#e2e8f0", "#334155"
BOX, SHAFT, PINION, JOINT = "#4f7cff", "#f5d63d", "#f05a78", "#34d399"

L, drop, off = C.shaft_length, C.shaft_drop, C.shaft_offset
ea, pa = math.radians(C.engine_angle), math.radians(C.pinion_angle)
jf, jr = C.ujoint_front, C.ujoint_rear

plt.rcParams.update({"font.family": "Inter", "font.size": 13, "text.color": FG, "axes.labelcolor": FG,
                     "xtick.color": FG, "ytick.color": FG, "axes.edgecolor": GRID})
fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(14, 7.6), facecolor=BG, sharex=True)
fig.subplots_adjust(left=0.07, right=0.98, top=0.9, bottom=0.16, hspace=0.32)
E = 9.0  # how much of the gearbox and pinion axes to draw, in


def axis_lines(ax, y0, y1, slope_box, slope_pin):
    ax.plot([-E, 0], [y0 + E * slope_box, y0], color=BOX, lw=4, solid_capstyle="round")
    ax.plot([0, L], [y0, y1], color=SHAFT, lw=4, solid_capstyle="round")
    ax.plot([L, L + 6], [y1, y1 - 6 * slope_pin], color=PINION, lw=4, solid_capstyle="round")
    for x, y in ((0, y0), (L, y1)):
        ax.plot(x, y, "o", ms=16, mfc=BG, mec=JOINT, mew=3.5, zorder=5)
    ax.axhline(y0, color=GRID, lw=1, ls=":")


# Side view: the gearbox goes down to the rear, the pinion points slightly up at the nose.
axis_lines(ax1, 0, -drop, math.tan(ea), math.tan(pa))
ax1.set_title(f"Side view: gearbox {C.engine_angle:g}° tail-down, pinion {C.pinion_angle:g}° nose-up",
              color=FG, fontsize=15, loc="left")
ax1.annotate("", xy=(L + 2.5, -drop), xytext=(L + 2.5, 0), arrowprops=dict(arrowstyle="<->", color=FG, lw=1.5))
ax1.text(L + 3.2, -drop / 2, f'{drop:g}" drop', va="center", color=FG)
ax1.text(-E, 1.2, "SR20DET + gearbox", color=BOX, fontsize=14)
ax1.text(L - 4, 1.2, "RX-8 diff pinion", color=PINION, fontsize=14)
ax1.set_ylim(-4, 3)
ax1.set_ylabel("Up (in)")

# Top view: the engine sits right of the pinion, so the shaft also steps sideways.
axis_lines(ax2, 0, off, math.tan(math.radians(C.engine_plan_angle)), math.tan(math.radians(C.pinion_plan_angle)))
ax2.set_title(f'Top view: the shaft steps {off:g}" sideways (engine right of centre)', color=FG, fontsize=15,
              loc="left")
ax2.annotate("", xy=(L + 2.5, off), xytext=(L + 2.5, 0), arrowprops=dict(arrowstyle="<->", color=FG, lw=1.5))
ax2.text(L + 3.2, off / 2, f'{off:g}" step', va="center", color=FG)
ax2.text(1.2, -1.6, f"front joint {jf:.1f}°", color=JOINT, fontsize=15, fontweight="bold")
ax2.text(L - 9.5, -1.6, f"rear joint {jr:.1f}°", color=JOINT, fontsize=15, fontweight="bold")
ax2.set_ylim(-3, 3)
ax2.set_ylabel("Left (in)")
ax2.set_xlabel("Rearward from the gearbox joint (in)")
ax2.annotate("", xy=(L, -2.6), xytext=(0, -2.6), arrowprops=dict(arrowstyle="<->", color=FG, lw=1.5))
ax2.text(L / 2, -2.45, f'{L:g}" centre to centre', ha="center", va="bottom", color=FG)
for ax in (ax1, ax2):
    ax.set_facecolor(BG)
    ax.set_xlim(-E - 1, L + 10)
    ax.grid(color=GRID, lw=0.6, alpha=0.6)
fig.text(0.07, 0.04, f"The joints are within {abs(jf - jr):.1f}° of each other, so they nearly cancel. "
         "Vertical scale stretched; angles are true in the numbers.", color="#94a3b8", fontsize=12)
fig.savefig(OUT, dpi=150, facecolor=BG)
print("wrote", os.path.relpath(OUT))
