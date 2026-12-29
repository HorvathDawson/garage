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
| Hub face moved in | about {{rear_narrowing}} a side | check on the real knuckles |
| Diff | RX-8 | decided |
| Final drive | {{final_drive}}, 2006 RX-8 6-speed manual | count the turns to confirm |
| Half-shafts | custom, RX-8 splines at the diff to Miata splines at the hub | to order |

The pickup number is solid: I scanned a Miata rear subframe and compared it to my model. The hub-face one comes from the published Miata rear track ({{rear_track_miata}} at ET{{et_miata:raw}}), and the two agree within a couple of mm. I have the diff but still need the rear arms and knuckles, and I'll measure hub face to hub face on those.

## Why I changed it

An independent rear rides and grips better on real roads, and unsprung mass drops from a 100 kg-plus axle to about {{unsprung_rear}} a corner. The diff is on the chassis, so the pinion and U-joint angles don't move with the suspension. The Miata uprights bring their brakes, hubs and parking brake, and front and rear share 4×100 wheels. And it's the same narrowing method and tools as the front.

## Plan

1. Buy the rear arms and knuckles and measure the hub-face width. The inner pickups are done, from the [subframe scan](./geometry-design-reference#checked-against-miata-subframes).
2. Build the pickups onto the frame. A Miata subframe won't fit, even narrowed, because my rails run through where its side boxes go. The brackets tab into two big plates across the frame, one each side of the diff, and get located on the jig ([frame design](./frame-design#layout)). Every pickup moves in the same amount. There are no toe links on this rear: the lower arm cam bolts set toe.
3. Make diff mounts. The RX-8 diff doesn't bolt into an NA subframe, so its mounts are custom and hang off those same two plates, with the pinion at the angle below.
4. With the diff and pickups set, measure flange to hub at ride, full bump and full droop, and order half-shafts with enough plunge for all three. The shafts plug into the RX-8 diff, so the shop needs the spline specs for both ends.
5. Miata NA rear calipers and rotors on the Miata uprights, with their cable parking brake. Gentle bends in the cables and the equalizer reachable from underneath.
6. Set thrust angle and toe on an alignment rack. Rear toe and camber adjust with the lower arm cam bolts.

## Brake balance

It's manual brakes, no booster, with one circuit for the front and one for the rear. The pedals are Tilton's 72-607 set. It has a balance bar between two brake masters, so I can shift braking front to rear without a proportioning valve. A hard 0.9 g stop should take about 110 lb on the pedal.

Miata rear brakes are sized for a 1000 kg car near 50/50. The A40 is about {{operating_mass}} at {{front_weight_fraction:raw}}/{{rear_weight_fraction:raw}}, so I expected to have to turn the rear down. The sums say otherwise. With stock Miata calipers and the same pressure at both ends, about 72 % of the braking is at the front, and at 0.9 g the car wants about 68 %. So the fronts lock first, which is the safe way round, but not by much. BC doesn't want any axle doing more than 70 % ([BC inspection](./bc-inspection#what-the-inspector-checks)), so the balance bar starts a little toward the rear and gets set at shakedown. The pad grip is a guess until then.

## Diff and final drive

The NA Miata diff won't live behind a 300 whp SR20DET, and the RX-8 unit is the usual upgrade on high-power Miata builds. I still have to weigh mine and add it to the [mass table](./build-constants).

The diff is from a 2006 RX-8 6-speed manual, which is {{final_drive}}. I'll count the turns to be sure. Engine speed at {{reference_speed}} on {{tyre_size}} ({{tyre_circumference}} around):

| Final drive | CD009 5th ({{gear_5th}}) | CD009 6th ({{gear_6th}}) |
|---|---|---|
| {{final_drive}} | {{rpm_fd_5th}} | {{rpm_fd_6th}} |
| {{final_drive_alt1}} | {{rpm_alt1_5th}} | {{rpm_alt1_6th}} |
| {{final_drive_alt2}} | {{rpm_alt2_5th}} | {{rpm_alt2_6th}} |

Sixth is an overdrive, so {{final_drive}} cruises at {{rpm_fd_6th}}. Other ratios exist for this diff family; I'd check they fit the RX-8 case before buying.

The 6-speed cars came with a Torsen-type LSD, so this one should have it. It does nothing much with one wheel unloaded, which is fine on the street. A clutch LSD is the upgrade if it turns out to matter.

## Driveshaft and U-joint angles

The engine and box sit {{engine_angle}} tail-down and level side to side. The speed wobble the front joint puts into the shaft gets taken back out by the rear joint, as long as the two angles are close. The usual rules: both joints over about 0.5° so the needle bearings keep rolling, both under 3°, and within 1° of each other. With the diff on the chassis, the angles stay put through suspension travel.

As the diff scan sits in the car, the pinion is about 0.7° nose-down. The front joint would run at 1.5° and the rear at 2.7°, a bit too far apart. The rear ears are rubber bushings on a cross-car bolt line, so the height of the nose mount sets the pinion angle. Lifting the nose 1.5°, about 6 mm at the nose bolt, puts the pinion {{pinion_angle}} nose-up. That evens the joints out to {{ujoint_front}} and {{ujoint_rear}}.

It doesn't have to go all the way to parallel. The shaft drops {{shaft_drop}} over {{shaft_length}} and also steps {{shaft_offset}} sideways, because the gearbox output is 35 mm right of the car's centreline and the pinion 18 mm. Most of each joint angle comes from that sideways step, and tilting the diff doesn't change it.

![Side and top views: gearbox {{engine_angle}} tail-down, pinion {{pinion_angle}} nose-up, shaft dropping {{shaft_drop}} and stepping {{shaft_offset}} sideways over {{shaft_length}}. Front joint {{ujoint_front}}, rear joint {{ujoint_rear}}.](/garage/assets/projects/a40-austin/blog/plots/driveshaft_angles.png "Side and top views: gearbox {{engine_angle}} tail-down, pinion {{pinion_angle}} nose-up, shaft dropping {{shaft_drop}} and stepping {{shaft_offset}} sideways over {{shaft_length}}. Front joint {{ujoint_front}}, rear joint {{ujoint_rear}}.")

U-joint life goes roughly as one over the angle (rated at 3° and 3000 rpm), so both joints are comfortably in the long-life range. Yokes phased in line.

![U-joint life against operating angle at rated load and 3000 rpm. At 6° it would be half what it is at 3°.](/garage/assets/projects/a40-austin/blog/plots/ujoint_life.png "U-joint life against operating angle at rated load and 3000 rpm. At 6° it would be half what it is at 3°.")

When the engine, box and diff are in their final spots on the jig, I'll measure installed length at ride centre to centre and send the shop the gearbox yoke and RX-8 flange specs. The plan is one piece: 2.5 in x 0.083 in steel tube with 1310 joints, a 30-spline CD009 slip yoke at the front and an RX-8 flange yoke on a 96 mm bolt circle at the rear. By my numbers the critical speed is about 15,900 rpm, well over the 9,450 rpm the shaft would see at 7,500 in 6th, but the shop has the last word on that and they balance it. The slip yoke only has to cover engine movement now, not axle travel.

## Left to do

1. Buy the rear arms and knuckles, and measure the hub-face width.
2. Finish the rear shock tops once I have a real top hat to measure.
3. Weigh the diff, check its ratio and LSD.
4. Check the nose mount height sets the pinion angle above.
5. Order half-shafts.
6. Measure and order the driveshaft.
