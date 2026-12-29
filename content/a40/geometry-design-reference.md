---
title: "Suspension geometry"
date: 2026-02-16
updated: 2026-12-29
status: in-progress
epic: narrowing
kind: reference
tags: [suspension, geometry, hardpoint]
numbers: [hp_rc_front, hp_caster, hp_kpi, hp_scrub, hp_trail, hp_front_mr, hp_anti_dive, hp_rc_rear, hp_rear_mr]
summary: Front and rear geometry from Hardpoint, and what I've decided from it.
---

Both ends are Miata NA double wishbones. The A40 is much narrower than a Miata, so the front inner pickups come in {{front_narrowing}} a side and the rear goes to a {{rear_track}} track. I want the geometry to end up as close to stock Miata as I can get it.

These plots come from [Hardpoint](/hardpoint/), the suspension program I've been writing, run on the ride-height points from my Onshape model. Ride height means the lower arms flat. The points live in this site's repo, and the plots get rebuilt from them every time it's published, so they can't go stale. The numbers on the side link to Hardpoint's explanation of each one.

![Front suspension seen from the front at ride height](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-view.svg "Front at ride height. Roll centre {{hp_rc_front}} up.")

## Ball joints

The front ball joints are 229 mm apart. I measured the ball centres in the CAD and they agree with my scan of the knuckle within about 0.5 mm.

KPI is {{hp_kpi}} (the workshop manual says 11⅓°). It's a bit higher because the knuckle sits with more negative camber than factory, and the two move together. Scrub radius is basically zero.

## More caster

The stock Miata spot gave 4.8° of caster (Mazda spec is 4.4° ±0.75, from the [miata.net](https://www.miata.net/) alignment specs). At full lock that left the outside front tyre with only about −1.2° of camber, which isn't much for autocross. The upper arm mounts are my own plates anyway, so I moved the whole upper arm 8 mm back and the knuckle tips back with it. That puts caster at {{hp_caster}} and trail at {{hp_trail}}, and the outside tyre now gets about −2.5° at lock. Steering gets heavier, which counts for something if I stay [manual](./steering#manual-or-epas). The mounts are fixed holes, not slots.

Tilting the knuckle lifts the outer tie-rod end about 4 mm, so the rack went up another 3 mm to keep bump steer flat. Ackermann barely changed.

## Through the travel

Plotted over {{hp_travel_droop}} of droop and {{hp_travel_bump}} of bump. Camber goes from {{hp_camber_front_droop}} at full droop to {{hp_camber_front_bump}} at full bump. That's the same gain as a stock Miata, since it's the same arms with the pickups moved in. Fine for how I'll use the car.

![Front camber through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-camber-bump.svg "Front camber through the travel.")

![Front camber in body roll](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-camber-roll.svg "Front camber in roll, both sides.")

I moved the rack 95 mm back to where it sits on a stock Miata relative to the knuckle, and about 10 mm up. That took bump steer to almost nothing and Ackermann from slightly negative to {{hp_ackermann}} (outside wheel at 20°). I'll check it on the car and shim the rack if it needs it.

![Front bump steer](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-bump-steer.svg "Front toe through the travel.")

![Ackermann error across the rack](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-ackermann.svg "Ackermann from lock to lock, stock Miata steering arms, rack in its new spot.")

The roll centre comes down as the front compresses, from about 200 mm at full droop to about 50 mm at full bump. It stays in the middle of the car unless the body rolls:

![Front roll centre height through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-rc-height.svg "Front roll centre height through the travel.")

![Front roll centre migration](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-rc-migration.svg "Everywhere the front roll centre goes in heave and roll.")

Spring motion ratio is {{hp_front_mr}} and hardly moves, since the coilover goes straight from the lower arm to the tower. Anti-dive is about {{hp_anti_dive}}.

![Front spring motion ratio through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-motion-ratio.svg "Front spring motion ratio.")

![Front anti-dive through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-anti-dive.svg "Front anti-dive.")

## Rear

Narrowed Miata rear. No ball joints back there, just bushings, and the points match the bushing centres in the CAD. Roll centre {{hp_rc_rear}}, motion ratio {{hp_rear_mr}}, and camber goes from {{hp_camber_rear_droop}} at full droop to {{hp_camber_rear_bump}} at full bump. The diff and half-shafts are in [rear suspension](./rear-suspension).

![Rear suspension at ride height](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-view.svg "Rear at ride height.")

![Rear camber through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-camber-bump.svg "Rear camber through the travel.")

![Rear bump steer](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-bump-steer.svg "Rear toe through the travel.")

![Rear roll centre migration](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-rc-migration.svg "Where the rear roll centre goes.")

![Rear spring motion ratio through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-motion-ratio.svg "Rear spring motion ratio.")

## Checked against Miata subframes

I scanned a Miata front subframe, an NB rear subframe, all four arms and both knuckles, and the pickups are drawn to those scans.

| Arm (scan) | Pivot axis to outer joint | Between bushing centres |
|---|---:|---:|
| Front lower | 332 mm | 321 mm |
| Front upper | 251 mm | 216 mm |
| Rear lower | 392 mm | 324 mm |
| Rear upper | 217 mm | 154 mm |

The gaps between the ear plates follow the front subframe scan, and the rear upper arm mounts sit where the rear subframe has them. The rear upper pivot's distance from the centreline is set so that centred cam bolts give the −1.5° of camber I want, since the cams only have about 1.5° each way.

All the lower arm bolts, front and rear, are eccentric cams in slotted ear plates, so that's where the alignment gets set. At the front, turning both cams the same way sets camber and turning them opposite ways sets caster. At the rear the two cams set camber and toe. The upper arms have no adjustment.

Here are both subframes measured from the scans, so anyone can check their own against them. The rear first. Heights are from the lower arm pivot axis, and fore-aft is from the midpoint of the lower arm pivots.

![Miata rear subframe from the side, arm pivot spacing and ear-plate gaps](/garage/assets/projects/a40-austin/blog/scans/rear-subframe-side.png "Side view. The upper arm pivots are 151.5 mm apart.")

![Miata rear subframe from the front, pivot widths and heights](/garage/assets/projects/a40-austin/blog/scans/rear-subframe-front.png "Front view. Pivot widths across the car and heights above the lower arm axis.")

![Miata rear subframe from above, body-mount hole pattern](/garage/assets/projects/a40-austin/blog/scans/rear-subframe-top.png "Top view. Body-mount holes.")

| Rear subframe (scan) | mm |
|---|---:|
| Lower arm pivots, fore-aft | 321.5 |
| Lower arm pivots, across | 499 |
| Upper arm pivots, fore-aft | 151.5 (second scan: 153) |
| Upper arm pivots, across | 773 |
| Upper arm above lower arm | 185 |
| Upper arm outboard of lower arm | 137 |
| Upper pair offset from lower pair midpoint | 39.5 |
| Ear-plate gaps, lower arm | about 70.5 |
| Ear-plate gaps, upper arm | about 57 |
| Body-mount holes, across | 797 outer, 792 inner |
| Body-mount holes, fore-aft | 375.5 outer, 94.3 inner |
| Body-mount face above lower arm axis | 220.5 |
| Overall | about 886 × 539 × 288 |

And the front. I levelled it on the lower arm cam slots, front and rear at the same height, the same way the lower arm sits in my CAD.

![Miata front subframe from the side, arm pivots, tower walls, rack and body-mount holes](/garage/assets/projects/a40-austin/blog/scans/front-subframe-side.png "Side view. The lower arm cam slots are 322 mm apart.")

![Miata front subframe from the front, pivot widths and heights](/garage/assets/projects/a40-austin/blog/scans/front-subframe-front.png "Front view. Cam slots, upper arm bolts and body mounts.")

![Miata front subframe from above, hole patterns](/garage/assets/projects/a40-austin/blog/scans/front-subframe-top.png "Top view. Body mounts, flange holes and the rack brackets, which aren't centred.")

| Front subframe (scan) | mm |
|---|---:|
| Lower arm pivots, fore-aft | 322 (arm scan: 322.7) |
| Lower arm pivots, across | 660 |
| Lower arm cam slots | 24 × 12 |
| Ear-plate gaps, lower arm | about 71 front / 61 rear |
| Upper arm bolt, across | 752 |
| Upper arm above lower arm | 175 (mine: 177) |
| Upper arm outboard of lower arm | 46 |
| Upper arm tower walls, outside faces | about 158.5 apart, centred 180 ahead of the lower pair's midpoint |
| Upper arm axis | rises about 7 mm toward the front, about 3° (mine: 5.7°) |
| Upper arm bushings (on the arm) | 220 apart |
| Tower-top body-mount holes | 810 across, 70 apart, 219.5 above the lower arm axis |
| Rear body-mount holes | 602 across, 330 behind the lower pair's midpoint |
| Top flange holes | 604 and 547 across |
| Rack bracket holes | 320 across (130 / 189 from the centre), 73 apart fore-aft |
| Engine-mount pads | 3 holes each, 35 apart, lowest pair 347 across |
| Overall | about 900 × 646 × 270 |

The scan also answers whether the rear arms are tilted, which would add anti-squat. They aren't, really: 0.5° on the lower arm and 0.2° on the upper, against the subframe's body-mount faces. That's worth about ±6 % anti-squat, so the A40 keeps them level.

## Decided so far

Pickups go in to ±1 mm and the upper inner mounts to ±0.5 mm. Left matching right matters more than the absolute numbers. Camber is set with the lower arm cam bolts. Caster comes from where the upper mounts sit, and the front cams can trim it. Starting alignment is Flyin' Miata's street setting: −1.0° front, −1.5° rear, 1/16" toe-in. Bar mounts go in at both ends, with sizes once the car's been weighed. Steering stops are a must, because the body runs out of room before the rack does.

## Still open

The rolling chassis goes on scales so I can put real weights in Hardpoint and look at roll and bar sizes ([springs and bars](./suspension-tuning)). Until then the weights come from a parts list ([build constants](./build-constants)).

The front upper arm is tipped up toward the front by about 3° on the Miata, and 5.7° on mine. Matching the Miata would halve the anti-dive and halve how much caster changes over a bump, and in Hardpoint the car would only dive a little more under braking.
