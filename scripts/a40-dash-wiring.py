"""
A40 Austin: digital dash + EPAS gateway power/CAN wiring diagram.

Writes public/assets/projects/a40-austin/blog/dash/dash-wiring.svg. Laid out
by hand (blocks in signal order, left to right, straight runs between pins
that face each other) instead of auto-routed, so it reads like a schematic.
No dependencies: plain Python writing SVG.

Power architecture (matches content/a40/digital-dash.md):
  * Constant +12 V (5 A fuse at the source, 18-14 AWG) -> Mini-Box DCDC-USB V(in).
    Ignition-switched sense -> DCDC-USB IGN. V(in) must be CONSTANT, not switched,
    or the delayed shutdown cannot work.
  * DCDC-USB V(out) jumpered to 5 V (default 12 V: set and MEASURE first),
    Automotive mode, OFFDELAY 1 min + HARDOFF 1 min. Mini-USB = config only.
  * V(out) 5 V feeds the Pi 5 USB-C (5 A pigtail) and, on its own pair, the
    display (its only feed). Short, heavy leads: >= 5.0 V at the Pi under load.
  * PSW -> Pi 5 J2 power button: clean shutdown after OFFDELAY.
  * PiCAN FD Duo Isolated on the GPIO header, powered from the Pi; bus sides
    isolated. can0 Haltech 1 Mbit/s (terminator OFF, bus already has two);
    can1 Prius EPAS 500 kbit/s (terminator ON, 120 ohm at the column too).

Run: python3 scripts/a40-dash-wiring.py
"""
from __future__ import annotations

from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "assets" / "projects" / "a40-austin" / "blog" / "dash" / "dash-wiring.svg"

W, H = 1640, 960
ROW = 30          # pin pitch
HEAD = 64         # box title area
FONT = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
MONO = "'Space Mono', 'DejaVu Sans Mono', Menlo, monospace"

BG = "#0f172a"
BOX = "#1e293b"
EDGE = "#475569"
TEXT = "#e2e8f0"
DIM = "#94a3b8"

WIRE = {  # function -> (colour, legend)
    "12v": ("#ef4444", "+12 V constant"),
    "ign": ("#f59e0b", "Ignition sense"),
    "5v": ("#f472b6", "+5 V"),
    "gnd": ("#cbd5e1", "Ground"),
    "psw": ("#60a5fa", "Shutdown pulse (PSW)"),
    "canh": ("#facc15", "CAN high"),
    "canl": ("#22c55e", "CAN low"),
    "ribbon": ("#a78bfa", "Ribbon / FPC"),
}

svg: list[str] = []


def text(x, y, s, size=14, color=TEXT, weight=400, anchor="start", family=FONT, italic=False):
    st = ' font-style="italic"' if italic else ""
    svg.append(f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" fill="{color}" '
               f'font-weight="{weight}" text-anchor="{anchor}"{st}>{escape(s)}</text>')


class Block:
    def __init__(self, x, y, w, title, sub, left=(), right=(), notes=(), rows=None):
        self.x, self.y, self.w = x, y, w
        self.left, self.right = list(left), list(right)
        n = rows or max(len(self.left), len(self.right), 1)
        self.h = HEAD + n * ROW + 10 + len(notes) * 18 + (8 if notes else 0)
        svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{self.h}" rx="10" fill="{BOX}" stroke="{EDGE}" stroke-width="1.5"/>')
        text(x + 16, y + 28, title, 17, TEXT, 700)
        text(x + 16, y + 48, sub, 12.5, DIM)
        for i, p in enumerate(self.left):
            if p:
                self._pin(x, self.py(i), p, "start")
        for i, p in enumerate(self.right):
            if p:
                self._pin(x + w, self.py(i), p, "end")
        ny = y + HEAD + n * ROW + 18
        for k, nt in enumerate(notes):
            text(x + 16, ny + k * 18, nt, 12, DIM, italic=True)

    def py(self, i):
        return self.y + HEAD + i * ROW + ROW / 2

    def _pin(self, x, y, label, anchor):
        svg.append(f'<circle cx="{x}" cy="{y}" r="4.5" fill="{BG}" stroke="{TEXT}" stroke-width="1.5"/>')
        text(x + (14 if anchor == "start" else -14), y + 4.5, label, 13, TEXT, anchor=anchor)

    def L(self, i):
        return (self.x, self.py(i))

    def R(self, i):
        return (self.x + self.w, self.py(i))


def wire(kind, *pts, label=None, at=0, dy=-8, dot_start=False):
    col = WIRE[kind][0]
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    width = 6 if kind == "ribbon" else 3
    svg.append(f'<path d="{d}" fill="none" stroke="{BG}" stroke-width="{width + 4}" stroke-linejoin="round"/>')
    svg.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="round"/>')
    if dot_start:
        svg.append(f'<circle cx="{pts[0][0]}" cy="{pts[0][1]}" r="5" fill="{col}"/>')
    if label:
        (x0, y0), (x1, y1) = pts[at], pts[at + 1]
        text((x0 + x1) / 2, (y0 + y1) / 2 + dy, label, 11.5, DIM, anchor="middle", family=MONO)


def tag(x, y, s, color):
    w = 8 + 7.4 * len(s)
    svg.append(f'<rect x="{x}" y="{y - 14}" width="{w}" height="20" rx="4" fill="none" stroke="{color}" stroke-width="1.2"/>')
    text(x + w / 2, y + 0.5, s, 11.5, color, 700, "middle", MONO)


def build() -> str:
    svg.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">')
    svg.append(f'<rect width="{W}" height="{H}" rx="14" fill="{BG}"/>')
    text(32, 42, "A40 dash + EPAS gateway: power and CAN", 22, TEXT, 700)
    text(32, 66, "Left to right: car feeds → DCDC-USB → Pi 5 + CAN HAT → display, ECU, steering column.", 13.5, DIM)

    top = 110
    veh = Block(32, top + 30, 230, "Car", "fuse box + chassis stud",
                right=["+12 V constant", "Ignition (fused)", "Chassis GND"],
                notes=["5 A fuse at the source", "Battery + master switch upstream"])
    dc = Block(400, top, 290, "Mini-Box DCDC-USB", "Automotive mode",
               left=["", "V(in)", "IGN", "GND"],
               right=["V(out) 5 V", "GND", "", "PSW +", "PSW −"],
               notes=["Jumper V(out) to 5 V (default 12 V):", "set it and MEASURE before the Pi.",
                      "OFFDELAY 1 min + HARDOFF 1 min.", "Mini-USB port = config only."])
    pi = Block(870, top, 300, "Raspberry Pi 5", "4 GB, NVMe boot",
               left=["USB-C 5 V", "USB-C GND", "", "J2 PWR_BUT", "J2 GND"],
               right=["DSI (CAM/DISP 1)", "", "PCIe FPC"],
               notes=["config.txt: usb_max_current_enable=1", "(or EEPROM PSU_MAX_CURRENT=5000)"])
    hat_y = pi.y + pi.h + 46
    hat = Block(870, hat_y, 300, "PiCAN FD Duo Isolated", "2× MCP2518FD, SPI0 CE0 / CE1",
                right=["ch0 CAN_H", "ch0 CAN_L", "ch0 GND (iso)", "", "ch1 CAN_H", "ch1 CAN_L", "ch1 GND (iso)"],
                notes=["can0 IRQ GPIO25 · can1 IRQ GPIO5", "Logic power from the Pi header.", "No 12 V into the HAT."])
    disp = Block(1330, top - 10, 278, "Waveshare 12.3\" DSI", "1920×720, 5 V ≥ 1 A",
                 left=["DSI in", "5 V", "GND"])
    nvme = Block(1330, disp.y + disp.h + 26, 278, "NVMe SSD", "M.2 adapter on PCIe",
                 left=["PCIe"])
    # Align the right-hand blocks with the pins that feed them.
    ecu = Block(1330, hat.py(0) - HEAD - ROW / 2, 278, "Haltech Nexus S2", "can0 · 1 Mbit/s",
                left=["CAN_H", "CAN_L", "CAN GND"],
                notes=["Bus already has 2 terminators:", "measure ~60 Ω, add none."])
    epas = Block(1330, ecu.y + ecu.h + 24, 278, "Prius Gen 4 EPAS column", "can1 · 500 kbit/s · if fitted",
                 left=["CAN_H", "CAN_L", "GND"],
                 notes=["120 Ω at this end too.", "Motor feed + IG wake: separate."])

    # header stack Pi -> HAT
    sx = pi.x + pi.w / 2
    svg.append(f'<rect x="{sx - 70}" y="{pi.y + pi.h}" width="140" height="{hat.y - pi.y - pi.h}" fill="#334155" stroke="{EDGE}"/>')
    text(sx, pi.y + pi.h + 28, "40-pin header (stacked)", 12, TEXT, 600, "middle")

    # car -> DCDC (straight across)
    xm = 330
    wire("12v", veh.R(0), (xm, veh.R(0)[1]), (xm, dc.L(1)[1]), dc.L(1), label="18-14 AWG", at=0)
    wire("ign", veh.R(1), (xm - 14, veh.R(1)[1]), (xm - 14, dc.L(2)[1]), dc.L(2))
    wire("gnd", veh.R(2), (xm - 28, veh.R(2)[1]), (xm - 28, dc.L(3)[1]), dc.L(3), )

    # DCDC -> Pi power (straight), PSW -> J2
    wire("5v", dc.R(0), pi.L(0))
    text((dc.x + dc.w + 62 + pi.x) / 2, dc.R(0)[1] - 8, "18 AWG ≤ 30 cm", 11.5, DIM, anchor="middle", family=MONO)
    wire("gnd", dc.R(1), pi.L(1))
    wire("psw", dc.R(3), pi.L(3), label="2-wire, check polarity", at=0)
    wire("gnd", dc.R(4), pi.L(4))

    # DCDC -> display: its own pair, over the top
    tap_x = dc.x + dc.w + 34
    over = top - 34
    wire("5v", (tap_x, dc.R(0)[1]), (tap_x, over), (disp.x - 60, over), (disp.x - 60, disp.L(1)[1]), disp.L(1),
         label="own pair, 18-20 AWG: the display's only feed", at=1, dot_start=True)
    wire("gnd", (tap_x + 14, dc.R(1)[1]), (tap_x + 14, over + 12), (disp.x - 46, over + 12), (disp.x - 46, disp.L(2)[1]), disp.L(2),
         dot_start=True)

    # ribbons
    wire("ribbon", pi.R(0), (disp.x - 100, pi.R(0)[1]), (disp.x - 100, disp.L(0)[1]), disp.L(0), label="DSI", at=0)
    wire("ribbon", pi.R(2), (disp.x - 100, pi.R(2)[1]), (disp.x - 100, nvme.L(0)[1]), nvme.L(0), label="PCIe", at=0)

    # CAN
    for i, (kind, lab) in enumerate([("canh", "twisted pair"), ("canl", None), ("gnd", None)]):
        wire(kind, hat.R(i), (hat.x + hat.w + 60 + i * 0, hat.R(i)[1]), ecu.L(i), label=lab, at=0)
    for i, (kind, lab) in enumerate([("canh", "twisted pair, ~1-1.5 m"), ("canl", None), ("gnd", None)]):
        a, b = hat.R(4 + i), epas.L(i)
        mx = hat.x + hat.w + 70 + i * 14
        wire(kind, a, (mx, a[1]), (mx, b[1]), b, label=lab, at=0)
    text(hat.x + 16, hat.py(1) + 4, "ch0 terminator", 12, DIM)
    tag(hat.x + 16, hat.py(2) + 4, "120 Ω OFF", "#94a3b8")
    text(hat.x + 16, hat.py(5) + 4, "ch1 terminator", 12, DIM)
    tag(hat.x + 16, hat.py(6) + 4, "120 Ω ON", "#facc15")

    # legend
    lx, ly = 32, H - 150
    text(lx, ly, "Wires", 14, TEXT, 700)
    for k, (kind, (col, name)) in enumerate(WIRE.items()):
        cx = lx + (k % 2) * 210
        cy = ly + 26 + (k // 2) * 26
        svg.append(f'<line x1="{cx}" y1="{cy - 4}" x2="{cx + 34}" y2="{cy - 4}" stroke="{col}" stroke-width="{6 if kind == "ribbon" else 3}" stroke-linecap="round"/>')
        text(cx + 44, cy, name, 12.5, TEXT)
    text(lx + 440, ly + 26, "V(in) must be CONSTANT 12 V, or there's no delayed shutdown.", 12.5, DIM)
    text(lx + 440, ly + 52, "~33 W at 5 V ≈ 3 A from 12 V: the 5 A fuse holds.", 12.5, DIM)
    text(lx + 440, ly + 78, "Need ≥ 5.0 V at the Pi under load.", 12.5, DIM)

    svg.append("</svg>")
    return "\n".join(svg)


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(build())
    print("wrote", OUT, f"({OUT.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
