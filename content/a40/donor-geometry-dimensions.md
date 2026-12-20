---
title: "Narrowing: Donor Geometry Dimensions"
date: 2026-05-29
status: in-progress
epic: narrowing
kind: reference
tags: [suspension, geometry, dimensions, fabrication]
---

Dimensional source of truth for the donor Miata NA front suspension: scanned pickup and ball-joint coordinates, and the stock-vs-narrowed positions I build the frame to. What the numbers mean for the car is in [suspension geometry](./geometry-design-reference); tyre, ET and fitment are in the [narrowing analysis](./narrowing-analysis).

> [!note] What this page is for
> The measured donor data: the scan of the Miata subframe and knuckle, the photos and the factory drawings. The car itself is now modelled in Onshape, and the ride-height points that [Hardpoint](/hardpoint/) runs are taken from that model. The scan and the model agree: ball-joint centres 228.8 mm apart on the scan, 228.7 mm in the model. Kingpin angle, caster, scrub, trail and motion ratio are worked out by Hardpoint and listed in [suspension geometry](./geometry-design-reference).

---

## Conventions

- **Lateral:** car-frame values are from the vehicle centreline (CL). Ball-joint lateral offsets are measured **inboard from the hub-face plane** (the wheel mounting face). On the donor that plane is {{front_hub_face_miata}} from CL ({{half_track_miata}} half-track + {{et_miata}} ET).
- **Fore-aft:** forward positive. Ball-joint values are from the hub centre (spin axis).
- **Height:** up positive. Ball-joint values are from the hub centre; pivot heights are from the LCA pivot line.

## Measured

The donor front subframe was scanned (Einstar 2) because the forum CAD gave an implausible ~11.5° static caster. **Forum CAD** is the old online/photo-CAD estimate, kept only where the scan measured the same thing.

### Baseline

| Item | Value | Source | Notes |
|---|---|---|---|
| Front track, Miata stock | **{{front_track_miata}}** | published | Published NA figures range 1405-1425. **Unverified: measure the donor hub-face-to-hub-face width.** |
| Wheel offset, Miata stock | {{et_miata}} | published | Hub face {{front_hub_face_miata}} from CL |
| Hub face, A40 | **{{front_hub_face}} from CL** | build | Donor hub face moved {{front_narrowing}} inboard. Locked. |
| Tyre, A40 | **{{tyre_size}}** on 15×6 ET{{wheel_et:raw}} | build | |

### Knuckle

The casting fixes the ball-joint positions relative to the hub, so narrowing doesn't change them.

| Item | Forum CAD | Scanned | Notes |
|---|---|---|---|
| LBJ (in from hub face / fore-aft / z from hub centre) | 74.9 in, 8.8 aft, 93.6 down | **84.25 in, 3.75 aft, 86.0 down** | |
| UBJ (in from hub face / fore-aft / z from hub centre) | 124.7 in, 8.8 aft, 139.4 up | **132.0 in, 17.9 aft, 137.75 up** | UBJ 14.15 mm aft of LBJ |
| Steering arm outer point | 66.0 in, 97.2 fwd, 75.7 down | - | Now taken from the Onshape model. |

### Lower control arm (donor arm reused)

| Item | Forum CAD | Scanned | Notes |
|---|---|---|---|
| Inner pivots from CL, stock | 328.0 mm | **329.5 mm** | Front and rear share this lateral. |
| Pivot fore-aft span | 323.5 mm | **322.5 mm** | c-to-c. BJ 25 mm forward of the front pivot. |
| Pivot height vs LBJ | +25 mm | +25 mm | Pivot line 25 mm above LBJ |
| ARB end link | - | 185 mm outboard of the pivot line, 35 mm fwd of BJ | Estimate. Verify on the arm. |
| Bushing length, front / rear | 73 / 60 mm | 71 / 60 mm | |

### Upper control arm

| Item | Forum CAD | Scanned | Notes |
|---|---|---|---|
| Pivot line in from the hub face | - | **382 mm** | |
| Arm symmetry | asymmetric (+113.5 / −143.5) | **symmetric, ±110 mm from the pivot-line midpoint** | 220 mm c-to-c along the bushing axis |
| Front pivot height above LCA pivot | 192 mm | **181.78 mm** | |
| Rear pivot height above LCA pivot | 170 mm | **168.22 mm** | About 3.5° front-high in side view. |
| Bushing length | 56 mm | **57 mm** | Both pivots |

## Donor reference visuals

<figure style="margin:1rem 0">
  <img src="/garage/assets/projects/a40-austin/blog/reference/lower-control-arm.png" alt="Miata NA lower control arm photo" style="width:100%;border-radius:4px;display:block;margin-bottom:6px" />
  <figcaption>Lower control arm (LCA) - donor photo. Both inner pivots are 329.5 mm from car CL on the donor. BJ is 25 mm forward of the front pivot; rear pivot is 322.5 mm rearward of the front pivot. Coilover lower mount and ARB end-link visible along the rear blade.</figcaption>
</figure>

<figure style="margin:1rem 0">
  <img src="/garage/assets/projects/a40-austin/blog/reference/upper-control-arm.png" alt="Miata NA upper control arm photo" style="width:100%;border-radius:4px;display:block;margin-bottom:6px" />
  <figcaption>Upper control arm (UCA) - donor photo. Symmetric arm: BJ midway between the two inner pivots, +/-110 mm along the bushing axis (220 mm c-to-c). Lateral arm length 250 mm (UBJ to inner pivot line).</figcaption>
</figure>

<figure style="margin:1rem 0">
  <img src="/garage/assets/projects/a40-austin/blog/reference/miata-spindle.jpg" alt="Miata NA front spindle and knuckle photo" style="width:100%;border-radius:4px;display:block;margin-bottom:6px" />
  <figcaption>Front spindle (knuckle) - donor photo. The casting fixes KPI and the ball-joint positions relative to the hub, so narrowing does not change them. Scrub and trail still change with tyre height and wheel ET; Hardpoint works them out (see [suspension geometry](./geometry-design-reference)).</figcaption>
</figure>

## Donor engineering drawings

The two scans below are the published Miata reference drawings (factory documentation, photographed). They were the source of the forum-CAD estimates. Where the scan disagrees, the scan wins (Forum CAD vs Value columns in the tables above).

<figure class="wide" style="margin:1rem 0">
  <img src="/garage/assets/projects/a40-austin/blog/reference/arms-p0.png" alt="Miata front control arm key dimensions technical drawing" style="width:100%;border-radius:4px;display:block;margin-bottom:6px" />
  <figcaption>frontcontrolarms.pdf - Miata NA front control arm key dimensions. Published reference.</figcaption>
</figure>

<figure class="wide" style="margin:1rem 0">
  <img src="/garage/assets/projects/a40-austin/blog/reference/pickups-p0.png" alt="Miata front suspension pickup points technical drawing" style="width:100%;border-radius:4px;display:block;margin-bottom:6px" />
  <figcaption>frontcontrolpickups.pdf - Miata NA front suspension pickup point reference. Published reference, but the donor subframe scan disagreed materially with the UCA pickup positions and the LCA inner-pivot lateral shown here. Treat this drawing as illustrative; the scanned values above override it.</figcaption>
</figure>
