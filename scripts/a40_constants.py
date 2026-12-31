"""A40 build constants: YAML inputs -> derived values -> generated JSON.

    python3 scripts/a40_constants.py           # write src/blog/a40-constants.generated.json
    python3 scripts/a40_constants.py --check   # exit 1 if the JSON is stale
    python3 scripts/a40_constants.py --test    # self-tests against A40-000 only

Inputs live in content/a40/constants.yaml (see its header). This module
adds the values computed from them (derive()). Suspension geometry is
not computed here: those numbers come from the Hardpoint engine
(scripts/hardpoint/snapshots.ts, `npm run snapshots`).

Plot scripts import the values:

    from a40_constants import C
    C.front_track          # 1234.0 (number)
    C.text("front_track")  # "1234 mm" (as the posts show it)
    C.entry("front_track") # full record (value, unit, status, note, ...)
"""

import argparse
import hashlib
import json
import math
import os
import re
import sys
from decimal import ROUND_HALF_UP, Decimal

import yaml

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
YAML_PATH = os.path.join(ROOT, "content", "a40", "constants.yaml")
ROADMAP_PATH = os.path.join(ROOT, "content", "a40", "roadmap.yaml")  # its buy jobs make the parts tables
OUT_PATH = os.path.join(ROOT, "src", "blog", "a40-constants.generated.json")
# Hardpoint numbers ({{hp_...}}), written by scripts/hardpoint/snapshots.ts; tables may use them.
HARDPOINT_PATH = os.path.join(ROOT, "src", "blog", "a40-hardpoint.generated.json")
STATUSES = ("locked", "working", "target", "open", "measure")
LB_IN = 0.17513  # N/mm per lb/in
G_ACC = 9.81


# ── Formatting (mirrored by formatNumber() in src/blog/a40Constants.ts) ──
def suffix_for(unit):
    if not unit:
        return ""
    return {"deg": "°", "%": "%", "in": '"'}.get(unit, " " + unit)


def format_number(value, decimals=0, round_to=None, signed=False):
    """Half-up rounding on the exact float (same as JS toFixed); U+2212 minus."""
    d = Decimal(value)
    if round_to:
        d = (d / Decimal(round_to)).quantize(Decimal(1), rounding=ROUND_HALF_UP) * Decimal(round_to)
        decimals = 0
    s = str(d.quantize(Decimal(1).scaleb(-decimals), rounding=ROUND_HALF_UP))
    if s.startswith("-"):
        s = "−" + s[1:]
        if s.strip("−0.") == "":
            s = s[1:]  # no "−0"
    elif signed and d != 0:
        s = "+" + s
    return s


def default_decimals(v):
    if isinstance(v, int) or float(v).is_integer():
        return 0
    return len(repr(float(v)).split(".")[1])


class Entry(dict):
    """value, unit, status, note, decimals (+ label, round_to, signed, kind)."""

    def raw(self, decimals=None, round_to=None):
        if isinstance(self["value"], str):
            return self["value"]
        if round_to is None and decimals is None:
            round_to = self.get("round_to")  # an explicit :N overrides the entry's rounding
        return format_number(self["value"], self["decimals"] if decimals is None else decimals,
                             round_to, self.get("signed", False))

    def text(self, decimals=None, round_to=None):
        if isinstance(self["value"], str):
            return self["value"]
        return self.raw(decimals, round_to) + suffix_for(self["unit"])


def entry(value, unit="", status="working", note="", decimals=None, **extra):
    if decimals is None:
        decimals = 0 if isinstance(value, str) else default_decimals(value)
    e = Entry(value=value, unit=unit, status=status, note=note, decimals=decimals)
    e.update({k: v for k, v in extra.items() if v is not None})
    return e


# ── Inputs ───────────────────────────────────────────────────
def load_yaml(path=YAML_PATH):
    with open(path, encoding="utf-8") as f:
        doc = yaml.safe_load(f)
    inputs = {}
    for key, spec in doc["constants"].items():
        if not re.fullmatch(r"[a-z][a-z0-9_]*", key):
            raise ValueError(f"constants.yaml: bad key {key!r} (snake_case only)")
        missing = {"value", "unit", "status", "note"} - set(spec)
        if missing:
            raise ValueError(f"constants.yaml: {key} is missing {sorted(missing)}")
        if spec["status"] not in STATUSES:
            raise ValueError(f"constants.yaml: {key} status {spec['status']!r} not in {STATUSES}")
        inputs[key] = entry(spec["value"], spec["unit"] or "", spec["status"], spec["note"] or "",
                            spec.get("decimals"), label=spec.get("label"), kind="input")
    return inputs, doc.get("tables", {})


# ── Derived values ───────────────────────────────────────────
def derive(i):
    """Values computed from the inputs `i` (dict of name -> value). Pure."""
    d = {}

    def put(name, value, unit="", status="working", note="", decimals=None, **kw):
        d[name] = entry(value, unit, status, note, decimals, kind="derived", **kw)
        return value

    # Mass: from the mass budget (content/a40/hardpoint/mass.json, added up by Hardpoint in the snapshots)
    i = dict(i)
    i["operating_mass"] = put("operating_mass", i["hp_mass_total"], "kg", "engine",
                              "Mass budget: every part with its weight and position, driver and full tank.", decimals=0,
                              label="Operating mass (driver + full tank)")
    i["front_weight_fraction"] = put("front_weight_fraction", i["hp_mass_front_pct"], "%", "engine",
                                     "Static front share, from the mass budget. Corner-weigh once rolling.", decimals=0)
    i["unsprung_front"] = put("unsprung_front", i["hp_unsprung_front"], "kg", "engine",
                              "Per corner, from the mass budget.", decimals=0)
    i["unsprung_rear"] = put("unsprung_rear", i["hp_unsprung_rear"], "kg", "engine",
                             "Per corner, from the mass budget.", decimals=0)
    i["cg_height"] = put("cg_height", i["hp_mass_cg"], "mm", "engine",
                         "CG height above the ground, from the mass budget.", decimals=0)
    put("curb_mass", i["operating_mass"] - i["driver_mass"], "kg", note="Operating mass minus the driver.")
    ff = i["front_weight_fraction"] / 100
    put("rear_weight_fraction", 100 - math.floor(i["front_weight_fraction"] + 0.5), "%", decimals=0,
        note="100 minus the rounded front share, so the two always add up to 100.")
    put("front_weight_ratio", ff, "", decimals=2, note="Front fraction as a ratio.")
    put("rear_weight_ratio", 1 - ff, "", decimals=2)
    put("axle_load_front", i["operating_mass"] * ff, "kg", decimals=0, note="Operating mass × front fraction.")
    put("sprung_mass", i["operating_mass"] - 2 * i["unsprung_front"] - 2 * i["unsprung_rear"], "kg",
        note="Operating mass minus four unsprung corners.")
    mcf = put("corner_mass_front", (i["operating_mass"] * ff - 2 * i["unsprung_front"]) / 2, "kg", decimals=0,
              note="(mass × front fraction − 2 × unsprung) / 2.")
    mcr = put("corner_mass_rear", (i["operating_mass"] * (1 - ff) - 2 * i["unsprung_rear"]) / 2, "kg", decimals=0,
              note="(mass × rear fraction − 2 × unsprung) / 2.")
    put("cg_height_miata_delta", i["cg_height"] - i["cg_height_miata"], "mm")
    put("cg_height_low", i["cg_height"] - i["cg_height_tol"], "mm")
    put("cg_height_high", i["cg_height"] + i["cg_height_tol"], "mm")

    # Front track from hub face and ET
    hf_m = put("front_hub_face_miata", i["front_track_miata"] / 2 + i["et_miata"], "mm", "measure",
               "Donor hub face from CL = half-track + ET.")
    # The model drives the build: the wheel centre comes from the Hardpoint A40 design
    # (content/a40/hardpoint/hardpoints.csv), and the hub face is that plus the wheel offset.
    ht = put("front_half_track", i["hp_front_half_track"], "mm", "engine",
             "Front wheel centre from the centreline, from the A40 design (Hardpoint).", decimals=0)
    hf = put("front_hub_face", ht + i["wheel_et"], "mm", "engine",
             "Build reference plane: model wheel centre + ET.", decimals=0)
    put("front_hub_face_shift", hf_m - hf, "mm", "engine",
        "How far the hub face moved in from the donor's, in the model.", decimals=0)
    # Same arms as the donor, so the corner moves in by what the lower arm pivots do.
    put("front_narrowing", i["front_lca_pivot_miata"] - i["hp_lca_pivot"], "mm", "engine",
        "Front narrowing per side: lower arm pivots in the Miata subframe scan − model.", decimals=0)
    t = put("front_track", 2 * ht, "mm", "locked", "2 × (hub face − ET).", decimals=0)
    tn = put("front_track_nominal", 10 * math.floor(t / 10 + 0.5), "mm", "locked",
             "Front track rounded to 10 mm; used for vehicle-level ratios.")
    put("front_track_change", i["front_track_miata"] - t, "mm", "locked")
    put("half_track_miata", i["front_track_miata"] / 2, "mm", "measure", decimals=0)
    # The rack is cut to a finished length: the model's inner joints, set for zero bump steer.
    rack = put("rack_length", 2 * i["hp_rack_inner"], "mm", "engine",
               "Finished rack, inner ball joint centre to centre, from the A40 design (Hardpoint).", decimals=0)
    cut = put("rack_narrowing", i["rack_length_miata"] - rack, "mm", "measure",
              "Stock rack joint spacing − finished spacing. Re-measure the stock rack before cutting.", decimals=0)
    put("rack_narrowing_side", cut / 2, "mm", "measure", decimals=0)
    put("rack_narrowing_in", cut / 25.4, "in", "measure", decimals=1)

    # Tyres
    od = put("tyre_od", i["wheel_diameter"] * 25.4 + 2 * i["tyre_width"] * i["tyre_aspect"] / 100, "mm", "locked",
             "Rim × 25.4 + 2 × width × aspect.", decimals=1)
    od_m = put("tyre_od_miata", i["wheel_diameter_miata"] * 25.4
               + 2 * i["tyre_width_miata"] * i["tyre_aspect_miata"] / 100, "mm", "locked", decimals=1)
    put("tyre_size", f"{i['tyre_width']:.0f}/{i['tyre_aspect']:.0f}R{i['wheel_diameter']:.0f}", status="locked")
    put("tyre_size_miata", f"{i['tyre_width_miata']:.0f}/{i['tyre_aspect_miata']:.0f}R{i['wheel_diameter_miata']:.0f}",
        status="locked")
    circ = put("tyre_circumference", math.pi * od / 1000, "m", "locked", decimals=3)
    put("hub_z", i["hub_z_miata"] + (od - od_m) / 2, "mm", "working", "Donor hub height + half the OD increase.",
        decimals=2)
    put("hub_z_delta", (od - od_m) / 2, "mm", "working", decimals=2)

    # Fitment
    a40_out = put("a40_stock_outer", i["a40_stock_track"] + i["a40_stock_tyre_width"], "mm", "locked")
    oo = put("tyre_outer_front", tn + i["tyre_width"], "mm", "working", "Nominal track + tyre width.")
    put("tyre_poke", (oo - a40_out) / 2, "mm", "working", "Per side, outside the stock A40 tyres (nominal track).",
        decimals=0)
    put("tyre_poke_exact", (t + i["tyre_width"] - a40_out) / 2, "mm", "working", decimals=0)
    put("tyre_outer_edge", ht + i["tyre_width"] / 2, "mm", "working", decimals=1)
    put("a40_stock_outer_edge", (i["a40_stock_track"] + i["a40_stock_tyre_width"]) / 2, "mm", "locked", decimals=1)
    put("tyre_inner_edge", ht - i["tyre_width"] / 2, "mm", "working", decimals=1)
    put("a40_stock_inner_edge", (i["a40_stock_track"] - i["a40_stock_tyre_width"]) / 2, "mm", "locked", decimals=1)
    put("tyre_outer_gain", oo - a40_out, "mm", "working", "Nominal outer-to-outer minus stock A40.",
        decimals=0, signed=True)
    put("tyre_outer_gain_exact", t + i["tyre_width"] - a40_out, "mm", "working",
        "Exact-track outer-to-outer minus stock A40.", decimals=0, signed=True)
    put("tyre_poke_rounding", abs(t - tn) / 2, "mm", "working",
        "Per-side poke difference between the exact and nominal track.", decimals=0)
    # Fitment table for the narrowing post: track and outer-to-outer gain vs stock for other offsets/widths
    for e in (25, 30, 38, 45):
        put(f"track_et{e}", 2 * (hf - e), "mm", "engine", f"Front track at ET{e} on the model hub face.", decimals=0)
        for w in (175, 185, 195, 205):
            put(f"outer_gain_w{w}_et{e}", 2 * (hf - e) + w - a40_out, "mm", "engine",
                f"{w} mm tyre at ET{e}: outer-to-outer minus stock A40.", decimals=0, signed=True)
    put("tyre_inner_shift", (i["a40_stock_track"] - i["a40_stock_tyre_width"]) / 2 - (ht - i["tyre_width"] / 2),
        "mm", "working", "How much further inboard the inner tyre edge sits than stock.", decimals=0)

    # Wheelbase
    put("wheelbase", i["hp_wheelbase"], "mm", "engine", "From the A40 design (Hardpoint).", decimals=0)

    # Rear
    rht = put("rear_half_track", i["hp_rear_half_track"], "mm", "engine",
              "Rear wheel centre from the centreline, from the A40 design (Hardpoint).", decimals=0)
    put("rear_track", 2 * rht, "mm", "engine", "2 × model rear half track.", decimals=0)
    rhf = put("rear_hub_face", rht + i["wheel_et"], "mm", "engine", "Model wheel centre + ET.", decimals=0)
    rhf_m = put("rear_hub_face_miata", i["rear_track_miata"] / 2 + i["et_miata"], "mm", "measure",
                "Donor rear hub face from CL = half-track + ET.")
    put("rear_narrowing", rhf_m - rhf, "mm", "measure", "Donor rear hub face − build hub face.", decimals=0)
    put("rear_pickup_shift", i["rear_lca_pivot_miata"] - i["hp_rear_lca_pivot"], "mm", "engine",
        "How far each rear inner pickup moved in: lower arm pivots in the Miata subframe scan − model.", decimals=0)

    # Drivetrain: rpm at the reference speed, U-joint angles
    wheel_rpm = put("wheel_rpm_ref", i["reference_speed"] / 3.6 / circ * 60, "rpm", decimals=0)
    for fd_key, fd_tag in (("final_drive", "fd"), ("final_drive_alt1", "alt1"), ("final_drive_alt2", "alt2")):
        for gear in ("5th", "6th"):
            put(f"rpm_{fd_tag}_{gear}", wheel_rpm * i[fd_key] * i[f"gear_{gear}"], "rpm",
                note=f"Engine rpm at {i['reference_speed']:.0f} km/h, {gear} gear, final drive {i[fd_key]}.",
                round_to=10)
    shaft = put("shaft_angle", math.degrees(math.atan2(i["shaft_drop"], i["shaft_length"])), "deg", "working",
                "atan(drop / length).", decimals=1)
    # Joint angles in 3D: the shaft also steps sideways, so the angle is between the shaft and each axis.
    run = (i["shaft_offset"], i["shaft_length"], -i["shaft_drop"])
    put("shaft_angle_3d", math.degrees(math.atan2(math.hypot(i["shaft_offset"], i["shaft_drop"]), i["shaft_length"])),
        "deg", "working", "Shaft angle to the car's centreline, drop and sideways step together.", decimals=1)

    def joint(down_deg, plan_deg):
        a, b = math.radians(down_deg), math.radians(plan_deg)
        ax = (-math.sin(b), math.cos(a), -math.sin(a))
        n = math.sqrt(sum(c * c for c in run) * sum(c * c for c in ax))
        return math.degrees(math.acos(max(-1.0, min(1.0, sum(p * q for p, q in zip(run, ax)) / n))))

    put("ujoint_front", joint(i["engine_angle"], i["engine_plan_angle"]), "deg", "working",
        "Angle between the shaft and the gearbox output, drop and sideways step together.", decimals=1)
    put("ujoint_rear", joint(i["pinion_angle"], i["pinion_plan_angle"]), "deg", "working",
        "Angle between the shaft and the pinion, drop and sideways step together.", decimals=1)

    # Steering
    put("ackermann_knuckle", math.degrees(math.atan2(i["front_track_miata"] / 2, i["wheelbase_miata"])), "deg",
        "locked", "Stock Miata arm angle atan(half-track / wheelbase).", decimals=2)
    return d


class Constants:
    """Attribute access gives the number: C.front_track. C.entry(name) gives the record."""

    def __init__(self, entries, tables):
        self._e = entries
        self._tables = tables

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        try:
            return self._e[name]["value"]
        except KeyError:
            raise AttributeError(f"no A40 constant {name!r}") from None

    def __contains__(self, name):
        return name in self._e

    def entry(self, name):
        return self._e[name]

    def text(self, name, decimals=None):
        return self._e[name].text(decimals)

    def items(self):
        return self._e.items()


def build():
    """Return (entries, tables_spec)."""
    inputs, tables = load_yaml()
    values = {k: e["value"] for k, e in inputs.items()}
    # the model's numbers (Hardpoint) feed the derived track and hub-face values
    if os.path.exists(HARDPOINT_PATH):
        with open(HARDPOINT_PATH, encoding="utf-8") as f:
            values.update({k: v["value"] for k, v in json.load(f)["constants"].items()})
    entries = dict(inputs)
    for k, e in derive(values).items():
        if k in entries:
            raise ValueError(f"derived value {k} clashes with an input")
        entries[k] = e
    return entries, tables


_entries, _tables = build()
C = Constants(_entries, _tables)


# ── Templates (same syntax and modifiers as src/blog/a40Constants.ts) ──
PLACEHOLDER = re.compile(r"\{\{\s*([a-z][a-z0-9_]*)((?::[a-z0-9]+)*)\s*\}\}")


def render_placeholder(entries, name, mods, where):
    if name not in entries:
        raise KeyError(f"{where}: unknown constant {{{{{name}}}}}")
    e = entries[name]
    raw, decimals, round_to = False, None, None
    for m in mods:
        if m == "raw":
            raw = True
        elif m.isdigit():
            decimals = int(m)
        elif re.fullmatch(r"r\d+", m):
            round_to = int(m[1:])
        else:
            raise KeyError(f"{where}: unknown modifier :{m} in {{{{{name}}}}}")
    return e.raw(decimals, round_to) if raw else e.text(decimals, round_to)


def substitute(entries, text, where):
    def rep(m):
        mods = [x for x in m.group(2).split(":") if x]
        return render_placeholder(entries, m.group(1), mods, where)

    return PLACEHOLDER.sub(rep, text)


def first_status(entries, template):
    m = PLACEHOLDER.search(template)
    return entries[m.group(1)]["status"] if m and m.group(1) in entries else ""


class EngineEntry(Entry):
    """A Hardpoint number: shown exactly as snapshots.ts formatted it."""

    def raw(self, decimals=None, round_to=None):
        return self["raw"]

    def text(self, decimals=None, round_to=None):
        return self["text"]


def hardpoint_entries():
    if not os.path.exists(HARDPOINT_PATH):
        return {}
    with open(HARDPOINT_PATH, encoding="utf-8") as f:
        return {k: EngineEntry(v) for k, v in json.load(f)["constants"].items()}


def render_tables(entries, tables):
    entries = {**hardpoint_entries(), **entries}
    out = {}
    for name, rows in tables.items():
        lines = ["| Parameter | Value | Status | Notes |", "|---|---|---|---|"]
        for r in rows:
            where = f"constants.yaml tables.{name} ({r['label']})"
            status = r.get("status") or first_status(entries, r["value"])
            cells = [substitute(entries, str(r[k] or ""), where) for k in ("label", "value")]
            cells += [status, substitute(entries, str(r.get("note") or ""), where)]
            lines.append("| " + " | ".join(c.replace("|", "\\|") for c in cells) + " |")
        out[name] = "\n".join(lines)
    return out


def parts_tables(entries):
    """What's bought and what isn't, from the roadmap's buy jobs: {{table:onhand}} and {{table:tobuy}}."""
    entries = {**hardpoint_entries(), **entries}
    with open(ROADMAP_PATH, encoding="utf-8") as f:
        doc = yaml.safe_load(f)
    jobs = {j["id"]: j for j in doc["jobs"]}
    order = {s["id"]: i for i, s in enumerate(doc["streams"])}
    done = lambda j: j["status"] in ("complete", "decided")
    ref = lambda r: jobs[r if isinstance(r, str) else r["id"]]
    clean = lambda j: substitute(entries, str(j.get("summary") or ""), f"roadmap.yaml {j['id']}").replace("|", "\\|")
    buys = sorted((j for j in jobs.values() if j["type"] == "buy"), key=lambda j: order[j["stream"]])
    have = ["| Part | Details |", "|---|---|"]
    for j in buys:
        if done(j):
            details = re.sub(r", on hand\b", "", clean(j))
            have.append(f"| {j['title']} | {details} |")
    need, n = [], 0
    for i, g in enumerate(doc["buy_order"], 1):
        rows = [j for j in (jobs[id] for id in g["jobs"]) if not done(j)]
        if not rows:
            continue
        need += [f"### {i}. {g['title']}", ""] + ([g["why"], ""] if g.get("why") else []) + ["| # | Part | Details | Waits on |", "|---:|---|---|---|"]
        for j in rows:
            n += 1
            waits = [ref(r)["title"] for r in j.get("needs", []) if not done(ref(r))]
            need.append(f"| {n} | {j['title']} | {clean(j)} | {', '.join(waits) or 'nothing'} |")
        need.append("")
    return {"onhand": "\n".join(have), "tobuy": "\n".join(need)}


# ── Output ───────────────────────────────────────────────────
def source_hash():
    h = hashlib.sha256()
    for p in (YAML_PATH, os.path.abspath(__file__), HARDPOINT_PATH, ROADMAP_PATH):
        h.update(os.path.relpath(p, ROOT).replace(os.sep, "/").encode() + b"\0")
        if os.path.exists(p):
            with open(p, "rb") as f:
                h.update(f.read())
        h.update(b"\0")
    return h.hexdigest()[:16]


def generated_json(entries, tables_spec):
    consts = {}
    for k, e in entries.items():
        rec = {
            "value": e["value"] if isinstance(e["value"], str) else round(float(e["value"]), 6),
            "unit": e["unit"],
            "text": e.text(),
            "raw": e.raw(),
            "suffix": suffix_for(e["unit"]) if not isinstance(e["value"], str) else "",
            "decimals": e["decimals"],
            "status": e["status"],
            "kind": e["kind"],
        }
        for opt in ("round_to", "signed", "label"):
            if e.get(opt):
                rec[opt] = e[opt]
        rec["note"] = e["note"]
        consts[k] = rec
    doc = {
        "_comment": "Generated by scripts/a40_constants.py from content/a40/constants.yaml. Do not edit; run `npm run constants`.",
        "source_hash": source_hash(),
        "constants": consts,
        "tables": {**render_tables(entries, tables_spec), **parts_tables(entries)},
    }
    return json.dumps(doc, indent=1, ensure_ascii=False) + "\n"


def write_generated():
    entries, tables = build()
    run_self_tests()
    text = generated_json(entries, tables)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"wrote {os.path.relpath(OUT_PATH, ROOT)} ({len(entries)} constants)")


# ── Self-tests: the formulas against A40-000 ─────────────────
A40_000_INPUTS = dict(
    hp_mass_total=950, driver_mass=75, hp_mass_front_pct=55, hp_unsprung_front=30, hp_unsprung_rear=33,
    hp_mass_cg=575, cg_height_tol=50, cg_height_miata=460, front_track_miata=1420, et_miata=40,
    wheel_et=38, wheel_diameter=15, tyre_width=205, tyre_aspect=65,
    wheel_diameter_miata=14, tyre_width_miata=185, tyre_aspect_miata=60, hub_z_miata=265,
    a40_stock_track=1232, a40_stock_tyre_width=133, rear_track_miata=1420,
    rear_lca_pivot_miata=249.5, hp_rear_lca_pivot=198, hp_wheelbase=2374,
    final_drive=4.44, final_drive_alt1=4.10, final_drive_alt2=3.91, gear_5th=1.0, gear_6th=0.794,
    reference_speed=100, engine_angle=3, pinion_angle=3, shaft_drop=3.5, shaft_length=37, shaft_offset=0,
    engine_plan_angle=0, pinion_plan_angle=0,
    wheelbase_miata=2265, hp_front_half_track=617, hp_rear_half_track=670,
    front_lca_pivot_miata=330, hp_lca_pivot=254.5, rack_length_miata=661, hp_rack_inner=246,
)


def run_self_tests():
    d = derive(A40_000_INPUTS)
    v = lambda k: d[k]["value"]  # noqa: E731
    checks = [
        ("front track 1234", round(v("front_track")) == 1234),
        ("front track nominal 1230", v("front_track_nominal") == 1230),
        ("hub face 655", v("front_hub_face") == 655),
        ("tyre OD 647.5", abs(v("tyre_od") - 647.5) < 1e-9),
        ("corners 231/181", round(v("corner_mass_front")) == 231 and round(v("corner_mass_rear")) == 181),
        ("curb 875, sprung ~825", v("curb_mass") == 875 and abs(v("sprung_mass") - 825) <= 1),
        ("rpm 2890 in 6th at 4.44", d["rpm_fd_6th"].raw() == "2890"),
        ("rpm table 3640/3360/3200", [d[f"rpm_{t}_5th"].raw() for t in ("fd", "alt1", "alt2")]
         == ["3640", "3360", "3200"]),
        ("rear hub face 708, narrowing 42", v("rear_hub_face") == 708 and v("rear_narrowing") == 42),
        ("wheelbase 2374", v("wheelbase") == 2374),
        ("rear pickups in 51.5", v("rear_pickup_shift") == 51.5),
        ("front narrowing 75.5", v("front_narrowing") == 75.5),
        ("rack 492 finished, 169 cut", v("rack_length") == 492 and v("rack_narrowing") == 169),
        ("shaft 5.4, joints 2.4", d["shaft_angle"].raw() == "5.4" and d["ujoint_front"].raw() == "2.4"),
        ("Ackermann 17.40", d["ackermann_knuckle"].raw() == "17.40"),
        ("poke 35 (37 exact)", v("tyre_poke") == 35 and v("tyre_poke_exact") == 37),
        ("outer +70 (+74 exact), rounding 2, inner shift 35",
         d["tyre_outer_gain"].raw() == "+70" and d["tyre_outer_gain_exact"].raw() == "+74"
         and v("tyre_poke_rounding") == 2 and v("tyre_inner_shift") == 35),
        ("format: half-up, minus sign", format_number(0.125, 2) == "0.13" and format_number(-19.1, 1) == "−19.1"
         and format_number(15.8, 1, signed=True) == "+15.8" and format_number(2886, round_to=10) == "2890"),
    ]
    failed = [name for name, ok in checks if not ok]
    if failed:
        raise AssertionError("a40_constants self-test failed (formulas vs A40-000): " + ", ".join(failed))
    return len(checks)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="exit 1 if the generated JSON is stale")
    ap.add_argument("--test", action="store_true", help="run the self-tests only")
    a = ap.parse_args()
    if a.test:
        print(f"ok: {run_self_tests()} self-tests")
        return
    if a.check:
        entries, tables = build()
        want = generated_json(entries, tables)
        have = open(OUT_PATH, encoding="utf-8").read() if os.path.exists(OUT_PATH) else ""
        if want != have:
            sys.exit(f"STALE: {os.path.relpath(OUT_PATH, ROOT)} does not match the inputs; run `npm run constants`.")
        print("ok: generated constants are up to date")
        return
    write_generated()


if __name__ == "__main__":
    main()
