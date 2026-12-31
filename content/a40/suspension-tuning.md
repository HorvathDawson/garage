---
title: "Springs, dampers and alignment"
date: 2026-02-16
updated: 2026-12-31
status: in-progress
epic: narrowing
kind: reference
tags: [suspension, tuning, hardpoint]
numbers: [hp_front_mr, hp_rear_mr, hp_caster]
summary: The springs, dampers and alignment I'm starting with, and what waits on the scales.
---

These are the parts and settings I'm starting with. The geometry behind them is in [suspension geometry](./geometry-design-reference). Wheel rates, roll and frequencies get worked out in [Hardpoint](/hardpoint/), not here.

## Springs

7 kgf/mm front and 8 kgf/mm rear, 2.5" ID coilover springs, picked for the street and some autocross. I started at 12 and 7, but that made the front stiffer than the rear and pitched the car more over bumps. Front motion ratio is {{hp_front_mr}} and rear is {{hp_rear_mr}}, which Hardpoint turns into [wheel rates](/hardpoint/#theory=wheel-rate). With the weights from the [parts list](./build-constants), the [ride frequencies](/hardpoint/#theory=natural-frequency) come out at {{hp_ride_freq_front}} front and {{hp_ride_freq_rear}} rear. The rear being the higher one is what lets the two ends settle together after a bump.

## Dampers

I'm building the coilovers myself, on Bilstein NA/NB Miata dampers: 24-014885 front at about 407 mm ride length, 24-014892 rear at about 321 mm. The shock tops sit 15 mm higher than I first drew them, which leaves room for a longer bump stop. They're Bilstein's B6, so the valving is fixed and changing it means a revalve. I won't know if it suits until the car drives. The A40 has more roll inertia than a Miata, so what works on a Miata might not work here.

## Anti-roll bars

Mounts on both axles, with adjustable end links so nothing binds at full travel. I'm making my own bars, and Hardpoint does the [bar rate](/hardpoint/#theory=roll-bar-rate), [roll stiffness](/hardpoint/#theory=roll-stiffness) and [load transfer](/hardpoint/#theory=lateral-load-transfer). With the weights from the [parts list](./build-constants) and no bars, the car rolls {{hp_roll_gradient_nobars}} with {{hp_lltd_nobars}} of the load transfer on the front. A first pass of {{hp_bar_front}} front and {{hp_bar_rear}} rear, measured on the shock line, brings that to {{hp_roll_gradient}} at {{hp_lltd}} front. Those rates were picked with the old springs. What's drawn now is a straight 1 in solid bar at each end with welded arms, a bit stiffer in front than that first pass, but I haven't settled on it. They matter more now: with these springs and no bars, the rear lets go first.

## Alignment

Starting from [Flyin' Miata](https://help.flyinmiata.com/)'s NA/NB street numbers:

| Setting | Front | Rear |
|---|---:|---:|
| Camber | −1.0° | −1.5° |
| Toe | 1/16" in, total | 1/16" in, total |
| Caster | as built: {{hp_caster}} | |

Lower arm cam bolts set camber and tie-rod ends set toe. Caster comes from the upper mount position, and turning the two front cams opposite ways trims it.

The rear lower arm cams set toe as well as camber, so thrust angle gets set on the alignment rack. I'll still check the rear pickups are symmetric before welding them. A 0.1° skew is about 4 mm over the {{wheelbase}} wheelbase, and that's enough to make it pull.

## Still to do

1. Corner-weigh the rolling chassis, measure the CG and put it in Hardpoint.
2. Size the bars and check ride frequencies.
3. Drive it and see if the dampers need a revalve.
