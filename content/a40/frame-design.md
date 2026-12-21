---
title: "Ladder frame design"
date: 2026-02-20
status: in-progress
epic: design
kind: log
tags: [frame, cad, fabrication]
summary: Rails, crossmembers and towers, laid out around the pickups.
---

The frame is a ladder: two main rails and a set of crossmembers, drawn from scratch in CAD around the suspension and drivetrain mounting points. Why I didn't just splice subframes into the old A40 chassis is in [front suspension options](./suspension-options).

## What it has to fit

| | |
|---|---|
| Wheelbase | {{wheelbase}} (stock A40 is {{a40_stock_wheelbase}}) |
| Front track | about {{front_track_nominal}}, hub face {{front_hub_face}} from the centreline |
| Rear track | {{rear_track}}, hub face {{rear_hub_face}} from the centreline |
| Front inner pivots | lower arm {{hp_lca_pivot}}, upper arm {{hp_uca_pivot}} from the centreline, from the Onshape ride-height points |
| Rear inner pivots | lower arm {{hp_rear_lca_pivot}} from the centreline. Every Miata rear pickup moves in about {{rear_pickup_shift}} a side |
| Engine and gearbox | SR20DET, CD009 or Z32, sitting {{engine_angle}} tail-down |
| Diff | RX-8, pinion parallel to the gearbox |
| Rack | narrowed Miata, 95 mm further back than first drawn, mounted with ±15 mm of height adjustment for bump steer |
| Body mounts | measured off the old A40 frame |

## Layout

The rails run full length, parallel and at the same height through the middle so the body sits flat. Going front to back, the crossmembers are: one behind the bumper for the radiator support and front body mounts; the front suspension crossmember carrying the arm brackets and the bottom of the shock towers; a bolt-in gearbox crossmember, so the box drops out from underneath without lifting the body; a mid-floor member for body support and stiffness; the cross tubes over the diff, between the rear pickups; and one at the very back for the rear body mounts and bumper.

The rear rails have to leave room for the diff, the half-shafts through full travel, and the rear coilover towers.

The front shock towers are part of the frame, not bolted-on plates. The same tower plates are welded to the rail and hold the upper arm, so the upper arm and the shock load the same structure.

The CG sits higher than a Miata's (about {{cg_height}} against {{cg_height_miata}}), so there's more weight transfer, and the upper arm mounts, tower tops and rear pickups see the most of it. Hardpoint puts {{hp_pitch_braking}} of pitch per g of braking on it with the weights from the parts list, and that gets checked again once the car's been weighed. Tube sizes are in the cut list in [design finalization](./design-finalization).

## Rear pickups

The rear pickups get built straight onto my frame. A Miata rear subframe won't work, even narrowed, because my rails run through where its side boxes go. Each lower and upper arm pivot gets its own bracket welded to the rail, located on the jig, and the diff hangs from the frame too, so it can drop out from below. I'm still drawing the brackets.

## Still open

How the body mounts: welded, rubber or a mix, so the rails have to take either. Where the upper steering column mounts. The gearbox choice only moves the crossmember and the shifter hole, since the tunnel fits either box.

Body-to-frame clearance gets checked against the laser scan of the shell. The rest of the clearance list is in the [design overview](./design-overview).
