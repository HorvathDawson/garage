---
title: "Donor dimensions"
date: 2026-05-29
status: in-progress
epic: narrowing
kind: reference
tags: [suspension, geometry, dimensions, fabrication]
summary: The reference numbers for the Miata front end that led to the CAD model: online numbers, my scan, photos and drawings.
---

The reference numbers I had for the Miata front end before the CAD model was finished. What it means for the car is in [suspension geometry](./geometry-design-reference), and tyre and offset are in [narrowing and tyre fit](./narrowing-analysis).

The car itself is modelled in Onshape now, and [Hardpoint](/hardpoint/) runs the ride-height points from that model. The CAD is the source of truth now: its arms, knuckles and pivots were checked against the real parts. This page keeps the older numbers and where they came from. They agree with the CAD on the ball joints (229.2 mm apart against 228.7 mm); where they differ, the CAD wins.

## How it's measured

Side to side is from the car's centreline. The ball joints are measured inboard from the hub face, which on the donor is {{front_hub_face_miata}} from the centreline ({{half_track_miata}} half track plus {{et_miata}} offset). Fore and aft is from the hub centre, forward positive. Heights are from the hub centre for the ball joints and from the lower arm pivot line for the pivots.

The "forum CAD" column is an early online model built from photos; it gave about 11.5° of caster, which can't be right. That came from the pickup drawing at the bottom of this page. It puts the middle of the upper arm's pivots about 40 mm behind the lower ball joint, which is about 10° on the real knuckle. My subframe scan has the upper arm about 33 mm further forward than that. The knuckle table below doesn't show it, because that model had both ball joints at the same fore-aft spot, which is no caster at all. The "old measurements" column is what replaced it, from my earlier CAD model and measurements published online. Then I scanned the donor parts, and the scan is what corrected those numbers into the current 3D model. The model is the final word now; these tables are history.

## Baseline

| Item | Value | Where from |
|---|---|---|
| Miata front track | {{front_track_miata}} | published (1405 to 1425 depending on source; this one fits the scan) |
| Miata wheel offset | {{et_miata}} | published, hub face {{front_hub_face_miata}} from centreline |
| A40 hub face | {{front_hub_face}} from centreline | from the model, {{front_hub_face_shift}} in from the donor |
| A40 tyre | {{tyre_size}} on 15×6 ET{{wheel_et:raw}} | chosen |

## Knuckle

The casting sets the ball joints relative to the hub, so narrowing doesn't change them.

| Point | Forum CAD | Old measurements |
|---|---|---|
| Lower ball joint (in from hub face, fore-aft, height) | 74.9 in, 8.8 aft, 93.6 down | 84.25 in, 3.75 aft, 86.0 down |
| Upper ball joint | 124.7 in, 8.8 aft, 139.4 up | 132.0 in, 17.9 aft, 137.75 up |
| Steering arm outer point | 66.0 in, 97.2 fwd, 75.7 down | from the Onshape model now |

The upper joint sits 14.15 mm behind the lower one.

## Lower arm (donor arm, reused)

| Item | Forum CAD | Old measurements |
|---|---|---|
| Inner pivots from centreline, stock | 328.0 mm | 329.5 mm, front and rear |
| Pivot span, front to rear | 323.5 mm | 322.5 mm; ball joint 25 mm ahead of the front pivot |
| Pivot height above the ball joint | 25 mm | 25 mm |
| Anti-roll bar end link | | about 185 mm out from the pivot line, 35 mm ahead of the ball joint (check on the arm) |
| Bushing length, front and rear | 73 and 60 mm | 71 and 60 mm |

## Upper arm

| Item | Forum CAD | Old measurements |
|---|---|---|
| Pivot line in from the hub face | | 382 mm |
| Shape | uneven (+113.5 / −143.5) | even, ±110 mm from the middle, 220 mm centre to centre |
| Front pivot above the lower pivot line | 192 mm | 181.78 mm |
| Rear pivot above the lower pivot line | 170 mm | 168.22 mm, so about 3.5° front-high from the side |
| Bushing length | 56 mm | 57 mm |

## Photos

![The donor lower arm. Both inner pivots 329.5 mm from the centreline, ball joint 25 mm ahead of the front pivot.](/garage/assets/projects/a40-austin/blog/reference/lower-control-arm.png "The donor lower arm. Both inner pivots 329.5 mm from the centreline, ball joint 25 mm ahead of the front pivot.")

![The upper arm. The ball joint sits halfway between the two pivots, 250 mm out from the pivot line.](/garage/assets/projects/a40-austin/blog/reference/upper-control-arm.png "The upper arm. The ball joint sits halfway between the two pivots, 250 mm out from the pivot line.")

![The knuckle. It sets the kingpin angle and ball joint positions, so narrowing doesn't touch them.](/garage/assets/projects/a40-austin/blog/reference/miata-spindle.jpg "The knuckle. It sets the kingpin angle and ball joint positions, so narrowing doesn't touch them.")

## Factory drawings

These are the published Miata drawings the forum CAD came from. The later numbers disagreed with the upper arm pickups and the lower pivot width on the second one, so I treat it as a picture, not a dimension source.

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/reference/arms-p0.png" alt="Miata NA front control arm drawing" />
  <figcaption>Front control arm dimensions.</figcaption>
</figure>

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/reference/pickups-p0.png" alt="Miata NA front pickup point drawing" />
  <figcaption>Front pickup points. The CAD overrides this.</figcaption>
</figure>
