---
title: "Donor dimensions"
date: 2026-05-29
status: in-progress
epic: narrowing
kind: reference
tags: [suspension, geometry, dimensions, fabrication]
summary: The Miata front end numbers the CAD is built on, measured from scans of the real parts.
---

The Miata front end numbers my CAD is built on, measured from scans of the real parts. What they mean for the car is in [suspension geometry](./geometry-design-reference), and tyre and offset are in [narrowing and tyre fit](./narrowing-analysis). The mounting points on the subframe are in [the scan tables](./geometry-design-reference#checked-against-miata-subframes).

I started from numbers and drawings I found online. They gave about 11.5° of caster, mostly because they had the upper arm about 33 mm too far back, so I scanned the parts and took the online numbers out. If you find a set of Miata pickup drawings, check them against a real car first.

## How it's measured

The ball joints are measured inboard from the hub face, which on the donor is {{front_hub_face_miata}} from the car's centreline ({{half_track_miata:1}} half track plus {{et_miata}} offset). Fore and aft, and heights, are from the hub centre.

## Baseline

| Item | Value | Where from |
|---|---|---|
| Miata front track | {{front_track_miata}} | published (1405 to 1425 depending on source; this one fits the scan) |
| Miata wheel offset | {{et_miata}} | published, hub face {{front_hub_face_miata}} from centreline |
| A40 hub face | {{front_hub_face}} from centreline | from the model, {{front_hub_face_shift}} in from the donor |
| A40 tyre | {{tyre_size}} on 15×6 ET{{wheel_et:raw}} | chosen |

## Knuckle

The casting sets the ball joints relative to the hub, so narrowing doesn't change them.

| Point | In from hub face | Fore-aft | Height |
|---|---:|---:|---:|
| Lower ball joint | 84.25 mm | 3.75 mm back | 86 mm down |
| Upper ball joint | 132 mm | 17.9 mm back | 137.75 mm up |

That puts them 229 mm apart, the same as the CAD.

## Arms

| Item | Lower arm | Upper arm |
|---|---:|---:|
| Pivot line to ball joint | 332 mm | 250.5 mm |
| Bushing centres apart | 320.7 mm | 215.5 mm |
| Bushing sleeve length | 70.4 front, 53.5 rear | 56.5 mm |

The anti-roll bar end link is about 185 mm out from the lower arm's pivot line (check on the arm).

## Photos

![The donor lower arm. The dimensions on it are from an early sketch, so use the table.](/garage/assets/projects/a40-austin/blog/reference/lower-control-arm.png "The donor lower arm. The dimensions on it are from an early sketch, so use the table.")

![The upper arm. The ball joint sits about halfway between the two pivots.](/garage/assets/projects/a40-austin/blog/reference/upper-control-arm.png "The upper arm. The ball joint sits about halfway between the two pivots.")

![The knuckle. It sets the kingpin angle and ball joint positions, so narrowing doesn't touch them.](/garage/assets/projects/a40-austin/blog/reference/miata-spindle.jpg "The knuckle. It sets the kingpin angle and ball joint positions, so narrowing doesn't touch them.")
