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
| Narrowing per side | about {{rear_narrowing_lo:raw}}–{{rear_narrowing_hi}} | measure the donor |
| Diff | RX-8 | decided |
| Final drive | about {{final_drive}}, stock RX-8 6-speed | check on the unit |
| Half-shafts | custom, RX-8 flanges to Miata hubs | to order |

The narrowing depends on which offset the published Miata rear track ({{rear_track_miata}}) was quoted at: {{rear_narrowing_lo}} per side at ET{{rear_et_miata_lo:raw}}, {{rear_narrowing_hi}} at ET{{rear_et_miata_hi:raw}}. I'll measure hub face to hub face on the donor rather than trust either.

## Why I changed it

An independent rear rides and grips better on real roads, and unsprung mass drops from a 100 kg-plus axle to about {{unsprung_rear}} a corner. The diff is on the chassis, so the pinion and U-joint angles don't move with the suspension. The Miata uprights bring their brakes, hubs and parking brake, and front and rear share 4×100 wheels. And it's the same narrowing method and tools as the front.

## Plan

1. Measure the donor rear: hub-face width, every inner pickup (upper arm, lower arm, toe link, shock top) from the subframe centreline, and shock travel against wheel travel.
2. Decide whether to section the NA subframe or build the pickups into the frame. Either way every inner pickup moves in the same amount, toe links too, so bump steer doesn't change.
3. Make diff mounts. The RX-8 diff doesn't bolt into an NA subframe, so the front and rear mounts are custom, centred on the car, with the pinion at the angle below.
4. With the diff and pickups set, measure flange to hub at ride, full bump and full droop, and order half-shafts with enough plunge for all three. The shop needs the RX-8 output flange and Miata hub spline specs.
5. Miata NA rear calipers and rotors on the Miata uprights, with their cable parking brake. Gentle bends in the cables and the equalizer reachable from underneath.
6. Set thrust angle and toe on an alignment rack. Rear toe and camber adjust on the Miata arms.

## Brake split (open)

So far it's manual brakes, no booster, dual circuit. A diagonal split has no rear-only circuit, so one rear proportioning valve can't work with it. My options:

| Split | What it needs |
|---|---|
| Front/rear with one adjustable rear valve | Nothing else. Simplest, and what I'll probably do. |
| Diagonal with two valves | One valve in each circuit's rear line, set the same, and near-zero scrub radius so a failed circuit doesn't pull the car. The front scrub radius is {{hp_scrub}}. |

Miata rear brakes are sized for a 1000 kg car near 50/50. The A40 is about {{operating_mass}} at {{front_weight_fraction:raw}}/{{rear_weight_fraction:raw}}, so I expect to turn the rear down at shakedown.

## Diff and final drive

The NA Miata diff won't live behind a 300 whp SR20DET, and the RX-8 unit is the usual upgrade on high-power Miata builds. I'll weigh it when it arrives and add it to the [mass table](./build-constants).

The stock RX-8 6-speed ratio is about {{final_drive}} (to be checked on the unit). Engine speed at {{reference_speed}} on {{tyre_size}} ({{tyre_circumference}} around):

| Final drive | CD009 5th ({{gear_5th}}) | CD009 6th ({{gear_6th}}) | Z32 5th ({{gear_z32_top}}, check) |
|---|---|---|---|
| {{final_drive}} | {{rpm_fd_5th}} | {{rpm_fd_6th}} | {{rpm_fd_z32_top}} |
| {{final_drive_alt1}} | {{rpm_alt1_5th}} | {{rpm_alt1_6th}} | {{rpm_alt1_z32_top}} |
| {{final_drive_alt2}} | {{rpm_alt2_5th}} | {{rpm_alt2_6th}} | {{rpm_alt2_z32_top}} |

Both boxes have an overdrive top gear, so {{final_drive}} cruises at {{rpm_fd_z32_top:raw}}–{{rpm_fd_6th}} either way. Other ratios exist for this diff family; I'd check they fit the RX-8 case before buying.

Some RX-8 trims came with a Torsen-type LSD (check on the unit). It does nothing much with one wheel unloaded, which is fine on the street. A clutch LSD is the upgrade if it turns out to matter.

## Driveshaft and U-joint angles

The engine and box sit {{engine_angle}} tail-down and level side to side. The pinion has to be parallel to them, at {{pinion_angle}} nose-up. With both ends parallel, the speed wobble the front joint puts into the shaft, the rear joint takes back out. With the diff on the chassis, that holds through suspension travel.

In the CAD the diff sits about 3° nose-down, the wrong way. Left like that, the rear joint would run at about 6° and the front at 2°, and they wouldn't cancel. The diff mounts fix it. The rear ears are rubber bushings on a cross-car axis, so the height of the nose mount sets the pinion angle. Tipping the diff about 5° nose-up, about its output shafts, makes the pinion parallel without moving the half-shafts. The model also has it turned 1.5° in plan (one ear 11 mm behind the other), so it gets squared up at the same time: both ears end up level and at the same spot along the car, about 4 mm lower, and the nose mount comes up about 15 mm. On top of that, the whole diff sits 15 mm higher than in the CAD. That gives 15 mm more ground clearance under the nose bracket, one of the lowest parts back there. The nose hangs from the cross tube above it on one adjustable link, so turning the link sets the pinion angle. Because the engine is tail-down, raising the pinion brings it slightly further off the gearbox line, so the joint angles go up a little, not down.

The shaft then drops {{shaft_drop}} over {{shaft_length}}, which is {{shaft_angle}} in side view. It also steps {{shaft_offset}} sideways, because the engine sits 34 mm right of the car's centreline. The diff sits 6 mm right too: its two rear ears are different lengths, and that spot leaves the same 11 mm between each ear and its rail for the bracket. Taken together the shaft is {{shaft_angle_3d}} off the car's centreline, and each joint sees {{ujoint_front}}. The usual rules are met: both joints over about 0.5°, so the needle bearings keep rolling, under 3°, and within 1° of each other.

![Side and top views: gearbox {{engine_angle}} tail-down, pinion {{pinion_angle}} nose-up, shaft dropping {{shaft_drop}} and stepping {{shaft_offset}} sideways over {{shaft_length}}. Both joints at {{ujoint_front}}.](/garage/assets/projects/a40-austin/blog/plots/driveshaft_angles.png "Side and top views: gearbox {{engine_angle}} tail-down, pinion {{pinion_angle}} nose-up, shaft dropping {{shaft_drop}} and stepping {{shaft_offset}} sideways over {{shaft_length}}. Both joints at {{ujoint_front}}.")

U-joint life goes roughly as one over the angle (rated at 3° and 3000 rpm), so {{ujoint_front}} is comfortably in the long-life range. Yokes phased in line.

![U-joint life against operating angle at rated load and 3000 rpm. At 6° it would be half what it is at 3°.](/garage/assets/projects/a40-austin/blog/plots/ujoint_life.png "U-joint life against operating angle at rated load and 3000 rpm. At 6° it would be half what it is at 3°.")

When the engine, box and diff are in their final spots on the jig, I'll measure installed length at ride centre to centre and send the shop the gearbox yoke and RX-8 flange specs. 1330 joints are typical at this power; tube size is the shop's call for critical speed, and they balance it. The slip yoke only has to cover engine movement now, not axle travel.

## Left to do

1. Measure the donor rear.
2. Section the subframe or build pickups into the frame.
3. Buy and weigh the diff, check its ratio and LSD.
4. Design the diff mounts, with the nose mount height setting the pinion parallel to the gearbox.
5. Order half-shafts.
6. Pick the brake split.
7. Measure and order the driveshaft.
