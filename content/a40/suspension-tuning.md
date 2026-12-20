---
title: "Springs, Bars, Dampers & Alignment"
date: 2026-02-16
status: in-progress
epic: narrowing
kind: reference
tags: [suspension, tuning, hardpoint]
---

The parts and settings chosen for the suspension, and what is still waiting on the scales. The geometry behind them is in [suspension geometry](./geometry-design-reference). Rates, roll and frequencies are worked out in [Hardpoint](/hardpoint/), not here.

## Springs

**12 kgf/mm front, 7 kgf/mm rear**, 2.5" ID coilover springs, 6" front and 7" rear. This is a casual-track starting point on the proposed Bilstein coilovers. Front spring motion ratio is {{hp_front_mr}}, rear {{hp_rear_mr}}. Hardpoint turns those into wheel rates ([wheel rate](/hardpoint/#theory=wheel-rate)). Ride frequencies ([natural frequency](/hardpoint/#theory=natural-frequency)) wait for real corner weights.

## Dampers

Proposed: Bilstein NA/NB Miata dampers, 24-014885 front at 400 mm ride length and 24-014892 rear at 305 mm. They're adjustable, which matters because valving can't be finalised until the car drives. The A40 carries more roll inertia than a Miata, so valving gets set on this car, not copied from Miata settings.

## Anti-roll bars

Mounts go on both axles, with adjustable end links so nothing binds at full travel. Bar sizes wait for the weighed CG. Hardpoint sizes them ([roll-bar rate](/hardpoint/#theory=roll-bar-rate), [roll stiffness](/hardpoint/#theory=roll-stiffness), [load transfer](/hardpoint/#theory=lateral-load-transfer)) once the weights are in the file. Expect something like a Miata front bar plus a rear bar.

## Alignment

[Flyin' Miata](https://help.flyinmiata.com/)'s NA/NB street settings as the start:

| | Front | Rear |
|---|---:|---:|
| Camber | −1.0° | −1.5° |
| Toe | 1/16" in, total | 1/16" in, total |
| Caster | as built: {{hp_caster}} | — |

Adjustment is built into the frame: shims at the upper inner mounts for camber, slotted upper mounts for caster, tie-rod ends for toe.

**Squaring the rear.** The rear is toe-adjustable, so the thrust angle gets set on the alignment rig. Still, check the rear pickups are symmetric about the centreline before welding them: measure each one from the centreline and check the diagonals. A 0.1° skew is about 4 mm over the {{wheelbase}} wheelbase, and it makes the car pull.

## Still to do

1. Corner-weigh the rolling chassis and measure the CG, then put the numbers into Hardpoint.
2. Size the bars and check ride frequencies there.
3. Set damper valving on the road.
