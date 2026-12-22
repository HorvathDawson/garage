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

| Item | Value |
|---|---|
| Wheelbase | {{wheelbase}} (stock A40 is {{a40_stock_wheelbase}}) |
| Front track | about {{front_track_nominal}}, hub face {{front_hub_face}} from the centreline |
| Rear track | {{rear_track}}, hub face {{rear_hub_face}} from the centreline |
| Front inner pivots | lower arm {{hp_lca_pivot}}, upper arm {{hp_uca_pivot}} from the centreline, from the Onshape ride-height points |
| Rear inner pivots | lower arm {{hp_rear_lca_pivot}} from the centreline. Every Miata rear pickup moves in about {{rear_pickup_shift}} a side |
| Engine and gearbox | SR20DET and CD009, sitting {{engine_angle}} tail-down |
| Diff | RX-8, pinion parallel to the gearbox |
| Rack | narrowed Miata, 95 mm further back than first drawn, on a bracket welded to the front cross tube |
| Body mounts | measured off the old A40 frame |

## Layout

You can turn it round and take it apart on the [3D page](/garage/a40/3d?show=frame). It's all still CAD.

The rails run full length, parallel and at the same height through the middle so the body sits flat. Front to back, this is what joins them:

- **Nose:** a bolt-on cross tube ahead of the front wheels, under the radiator and intercooler.
- **Front suspension:** one big folded 3/8 in sheet a side, with two tower plates tabbed into it. It's the shock top and the tower wall in one piece. Together they hold the upper arm, the lower arm and the shock. One straight box tube ties the two sides together and carries the rack. A strut bar bolts across the top and a skid plate bolts on underneath.
- **Gearbox:** a crossmember made of two straight tubes with short angled ties out to the rails. It bolts to the rails from outside and drops straight down once the exhaust is off, with the driveshaft still in. It also stops the frame racking into a diamond, a job I'd first given to an X between the rails.
- **Rear suspension:** two big plates across the car, one ahead of the diff and one behind it, with a round tube between the rails above. The arm brackets tab into the plates and the diff hangs from them.
- **Back:** a bar behind the fuel tank.

I went through a lot of versions of these. The big plates won because there are fewer pieces to cut and line up, and no sheets lapped over each other to trap water and rust.

The CG sits higher than a Miata's (about {{cg_height}} against {{cg_height_miata}}), so there's more weight transfer, and the upper arm mounts, tower tops and rear pickups see the most of it. Hardpoint puts {{hp_pitch_braking}} of pitch per g of braking on it with the weights from the parts list, and that gets checked again once the car's been weighed. Tube sizes are in the cut list in [design finalization](./design-finalization).

## Rear pickups

The rear pickups get built straight onto my frame. A Miata rear subframe won't work, even narrowed, because my rails run through where its side boxes go. The arm brackets tab into the two big plates, everything gets located on the jig, and the diff drops out from below.

## Still open

The rear shock tops, and the plates and strut bar on the front ones, wait until I have the real shocks to measure. The radiator and intercooler mount and the engine mounts are still being drawn. I haven't decided how the body mounts: welded, rubber or a mix, so the rails have to take either. The upper steering column mount isn't drawn either.

Body-to-frame clearance gets checked against the laser scan of the shell. The rest of the clearance list is in the [design overview](./design-overview).
