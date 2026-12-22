---
title: "Rear suspension, diff and driveshaft"
date: 2026-03-26
status: in-progress
epic: fabrication
kind: log
tags: [suspension, rear, miata, rx-8, driveshaft]
numbers: [hp_rc_rear, hp_rear_mr, hp_rear_half_track]
summary: A narrowed Miata rear with an RX-8 diff, custom half-shafts, and the driveshaft angles.
---

In October I dropped the Ford 9" four-link plan. The rear is now a narrowed NA Miata independent rear with an RX-8 diff and custom half-shafts, and the 9" is surplus.

It's the same idea as the front: keep the Miata geometry and move every inner pickup in by the same amount. Moving everything sideways leaves the side-view geometry (anti-squat, anti-lift, toe curve) as Mazda had it. It only changes track, roll centre height and roll stiffness. Hardpoint puts the rear roll centre at {{hp_rc_rear}} and the spring motion ratio at {{hp_rear_mr}} ([suspension geometry](./geometry-design-reference)).

## Numbers

| Item | Value | Status |
|---|---|---|
| Rear track | {{rear_track}} | from the model |
| Hub face from centreline | {{rear_hub_face}} ({{rear_half_track:raw}} half track + ET{{wheel_et:raw}}) | from the model |
| Inner pickups moved in | about {{rear_pickup_shift}} a side | model against the subframe scan |
| Hub face moved in | about {{rear_narrowing_lo:raw}}–{{rear_narrowing_hi}} a side | check on the real knuckles |
| Diff | RX-8 | decided |
| Final drive | {{final_drive}}, 2006 RX-8 6-speed manual | count the turns to confirm |
| Half-shafts | custom, RX-8 flanges to Miata hubs | to order |

The pickup number is solid: I scanned a Miata rear subframe and compared it to my model. The hub-face one depends on which offset the published Miata rear track ({{rear_track_miata}}) was quoted at: {{rear_narrowing_lo}} per side at ET{{rear_et_miata_lo:raw}}, {{rear_narrowing_hi}} at ET{{rear_et_miata_hi:raw}}. I still need to buy the rear arms and knuckles, and I'll measure hub face to hub face on those.

## Why I changed it

An independent rear rides and grips better on real roads, and unsprung mass drops from a 100 kg-plus axle to about {{unsprung_rear}} a corner. The diff is on the chassis, so the pinion and U-joint angles don't move with the suspension. The Miata uprights bring their brakes, hubs and parking brake, and front and rear share 4×100 wheels. And it's the same narrowing method and tools as the front.

## Plan

1. Buy the rear arms and knuckles and measure the hub-face width. The inner pickups are done, from the [subframe scan](./geometry-design-reference#checked-against-miata-subframes).
2. Build the pickups onto the frame. A Miata subframe won't fit, even narrowed, because my rails run through where its side boxes go. Each arm pivot gets its own bracket, located on the jig and welded to the rail. Every pickup moves in the same amount. There are no toe links on this rear: the lower arm cam bolts set toe.
3. Make diff mounts. The RX-8 diff doesn't bolt into an NA subframe, so the front and rear mounts are custom, centred on the car, with the pinion at the angle below.
4. With the diff and pickups set, measure flange to hub at ride, full bump and full droop, and order half-shafts with enough plunge for all three. The shop needs the RX-8 output flange and Miata hub spline specs.
5. Miata NA rear calipers and rotors on the Miata uprights, with their cable parking brake. Gentle bends in the cables and the equalizer reachable from underneath.
6. Set thrust angle and toe on an alignment rack. Rear toe and camber adjust with the lower arm cam bolts.

## Brake split (open)

It's manual brakes, no booster, dual circuit. A hard 0.9 g stop should take about 91 lb on the pedal, and a normal 0.5 g one about 51 lb. A diagonal split has no rear-only circuit, so one rear proportioning valve can't work with it. My options:

| Split | What it needs |
|---|---|
| Front/rear with one adjustable rear valve | Nothing else. Simplest, and what I'll probably do. |
| Diagonal with two valves | One valve in each circuit's rear line, set the same, and near-zero scrub radius so a failed circuit doesn't pull the car. The front scrub radius is {{hp_scrub}}. |

Miata rear brakes are sized for a 1000 kg car near 50/50. The A40 is about {{operating_mass}} at {{front_weight_fraction:raw}}/{{rear_weight_fraction:raw}}, so I expected to have to turn the rear down. The sums say otherwise. With stock Miata calipers and no valve, about 72 % of the braking is at the front, and at 0.9 g the car wants about 69 %. So the fronts lock first, which is the safe way round, but not by much. A rear valve can only take rear brake away, so it starts wide open and only comes in if the rears lock early at shakedown. The pad grip is a guess until then.

## Diff and final drive

The NA Miata diff won't live behind a 300 whp SR20DET, and the RX-8 unit is the usual upgrade on high-power Miata builds. I'll weigh it when it arrives and add it to the [mass table](./build-constants).

The diff is from a 2006 RX-8 6-speed manual, which is {{final_drive}}. I'll count the turns to be sure. Engine speed at {{reference_speed}} on {{tyre_size}} ({{tyre_circumference}} around):

| Final drive | CD009 5th ({{gear_5th}}) | CD009 6th ({{gear_6th}}) |
|---|---|---|
| {{final_drive}} | {{rpm_fd_5th}} | {{rpm_fd_6th}} |
| {{final_drive_alt1}} | {{rpm_alt1_5th}} | {{rpm_alt1_6th}} |
| {{final_drive_alt2}} | {{rpm_alt2_5th}} | {{rpm_alt2_6th}} |

Sixth is an overdrive, so {{final_drive}} cruises at {{rpm_fd_6th}}. Other ratios exist for this diff family; I'd check they fit the RX-8 case before buying.

The 6-speed cars came with a Torsen-type LSD, so this one should have it. It does nothing much with one wheel unloaded, which is fine on the street. A clutch LSD is the upgrade if it turns out to matter.

## Driveshaft and U-joint angles

The engine and box sit {{engine_angle}} tail-down and the pinion is parallel at {{pinion_angle}} nose-up. The shaft drops {{shaft_drop}} over {{shaft_length}}, so it runs at {{shaft_angle}} and each joint sees {{ujoint_front}}. Equal and opposite angles in the same plane cancel the speed wobble, and with the diff on the chassis they stay put through travel.

![Side view: gearbox {{engine_angle}} tail-down, shaft {{shaft_angle}} down over {{shaft_length}}, pinion {{pinion_angle}} nose-up. Both joints at {{ujoint_front}}.](/garage/assets/projects/a40-austin/blog/plots/driveshaft_angles.png "Side view: gearbox {{engine_angle}} tail-down, shaft {{shaft_angle}} down over {{shaft_length}}, pinion {{pinion_angle}} nose-up. Both joints at {{ujoint_front}}.")

U-joint life goes roughly as one over the angle (rated at 3° and 3000 rpm), so {{ujoint_front}} is comfortably in the long-life range. Yokes phased in line.

![U-joint life against operating angle at rated load and 3000 rpm. At 6° it would be half what it is at 3°.](/garage/assets/projects/a40-austin/blog/plots/ujoint_life.png "U-joint life against operating angle at rated load and 3000 rpm. At 6° it would be half what it is at 3°.")

When the engine, box and diff are in their final spots on the jig, I'll measure installed length at ride centre to centre and send the shop the gearbox yoke and RX-8 flange specs. 1330 joints are typical at this power; tube size is the shop's call for critical speed, and they balance it. The slip yoke only has to cover engine movement now, not axle travel.

## Left to do

1. Buy the rear arms and knuckles, and measure the hub-face width.
2. Finish the pickup brackets.
3. Buy and weigh the diff, check its ratio and LSD.
4. Design the diff mounts.
5. Order half-shafts.
6. Pick the brake split.
7. Measure and order the driveshaft.
