---
title: "Suspension geometry"
date: 2026-02-16
updated: 2026-12-20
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

I had the front ball joints wrong for a while. I'd estimated them at 194 mm apart and they're actually 229, which put the roll centre down around 40 mm and made the caster look low. I measured the ball centres in the CAD and they agree with my scan of the knuckle within 0.1 mm.

Caster is now {{hp_caster}} (Mazda spec 4.4° ±0.75, from the [miata.net](https://www.miata.net/) alignment specs) and KPI {{hp_kpi}} (the workshop manual says 11⅓°). The KPI is a bit higher because the knuckle sits with more negative camber than factory, and the two move together. Scrub radius is basically zero.

The rear has no ball joints, only bushings, so there was nothing to get wrong in the same way. The rear points match the bushing centres in the CAD and are the same side to side. The rear wheel centre was 25 mm too far out (I'd taken it at the middle of the rotor instead of the hub face), which I've fixed.

## Through the travel

Plotted over {{hp_travel_droop}} of droop and {{hp_travel_bump}} of bump. Camber goes from {{hp_camber_front_droop}} at full droop to {{hp_camber_front_bump}} at full bump. That's more gain than stock, since the narrowed arms are closer to the same length. Fine for how I'll use the car.

![Front camber through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-camber-bump.svg "Front camber through the travel.")

![Front camber in body roll](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-camber-roll.svg "Front camber in roll, both sides.")

I moved the rack 95 mm back to where it sits on a stock Miata relative to the knuckle, and about 7 mm up. That took bump steer to almost nothing and Ackermann from slightly negative to about 36 %. The mount still gets ±15 mm of height adjustment so I can set bump steer on the car.

![Front bump steer](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-bump-steer.svg "Front toe through the travel.")

![Ackermann error across the rack](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-ackermann.svg "Ackermann from lock to lock, stock Miata steering arms, rack in its new spot.")

The roll centre doesn't wander much:

![Front roll centre height through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-rc-height.svg "Front roll centre height through the travel.")

![Front roll centre migration](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-rc-migration.svg "Everywhere the front roll centre goes in heave and roll.")

Spring motion ratio is {{hp_front_mr}} and hardly moves, since the coilover goes straight from the lower arm to the tower. Anti-dive is about {{hp_anti_dive}}.

![Front spring motion ratio through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-motion-ratio.svg "Front spring motion ratio.")

![Front anti-dive through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-anti-dive.svg "Front anti-dive.")

## Rear

Narrowed Miata rear. No ball joints back there, just bushings. I'd put the wheel centre in the middle of the rotor at first, which is 25 mm further out than the wheel actually sits. Fixed that. Roll centre {{hp_rc_rear}}, motion ratio {{hp_rear_mr}}, and camber goes from {{hp_camber_rear_droop}} at full droop to {{hp_camber_rear_bump}} at full bump. The diff and half-shafts are in [rear suspension](./rear-suspension).

![Rear suspension at ride height](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-view.svg "Rear at ride height.")

![Rear camber through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-camber-bump.svg "Rear camber through the travel.")

![Rear bump steer](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-bump-steer.svg "Rear toe through the travel.")

![Rear roll centre migration](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-rc-migration.svg "Where the rear roll centre goes.")

![Rear spring motion ratio through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-motion-ratio.svg "Rear spring motion ratio.")

## Decided so far

Pickups go in to ±1 mm and the upper inner mounts to ±0.5 mm. Left matching right matters more than the absolute numbers. Camber is set with shims at the upper inner mounts and caster with slotted mounts, about ±2° each. Starting alignment is Flyin' Miata's street setting: −1.0° front, −1.5° rear, 1/16" toe-in. Bar mounts go in at both ends, with sizes once the car's been weighed. Steering stops are a must, because the body runs out of room before the rack does.

## Still open

The model is final, so the wheel centres ({{hp_front_half_track}} front, {{hp_rear_half_track}} rear) now set the track everywhere on this site. One thing to check in Onshape before cutting brackets: the lower arm's inner pivots sit about 8 mm further in than on the donor scan, so the arm reads a little longer side to side than the real one. After that, the rolling chassis goes on scales so I can put real weights in Hardpoint and look at roll and bar sizes.
