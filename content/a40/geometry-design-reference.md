---
title: "Suspension Geometry"
date: 2026-02-16
status: in-progress
epic: narrowing
kind: reference
tags: [suspension, geometry, hardpoint]
---

Both ends are narrowed NA Miata double wishbones: front pickups {{front_narrowing}}/side inboard, rear at a {{rear_track}} track. Every plot and number on this sheet comes from [Hardpoint](/hardpoint/), my suspension app, running the A40's hardpoints at ride height. Each heading links to Hardpoint's theory page for that quantity, so the maths lives in one place. Change a hardpoint, run `npm run snapshots`, and this sheet redraws.

> [!note] Where the points come from
> Front: measured from the Onshape model, lower arm about level at ride height. The ball-joint centres are the ball spheres in the STEP, 228.7 mm apart, which matches the donor scan to 0.1 mm. Coilovers are the proposed Bilstein NA/NB units. Rear: the Miata rear corner from the same model, with the proposed rear Bilsteins. Corner weights and CG are placeholders until the rolling chassis is weighed, so this sheet shows geometry only: no roll, load transfer or ride-frequency plots yet.

## Front at a glance

![Front suspension seen from the front at ride height, with instant-centre lines and the roll centre](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-view.svg "Front view at ride height. Hardpoint's front view of the same points.")

| | Value | Theory |
|---|---:|---|
| Roll centre height | {{hp_rc_front}} | [roll centre](/hardpoint/#theory=roll-center-kinematic) |
| Caster | {{hp_caster}} | [caster](/hardpoint/#theory=caster) |
| Kingpin inclination | {{hp_kpi}} | [KPI](/hardpoint/#theory=kingpin-inclination) |
| Scrub radius | {{hp_scrub}} | [scrub radius](/hardpoint/#theory=scrub-radius) |
| Mechanical trail | {{hp_trail}} | [trail](/hardpoint/#theory=caster-trail) |
| Spring motion ratio | {{hp_front_mr}} | [motion ratio](/hardpoint/#theory=motion-ratio) |
| Anti-dive | {{hp_anti_dive}} | [anti-dive](/hardpoint/#theory=anti-dive) |

## Front through the travel

Plotted over {{hp_travel_droop}} droop to {{hp_travel_bump}} bump.

[Camber](/hardpoint/#theory=camber) goes from {{hp_camber_front_droop}} at full droop to {{hp_camber_front_bump}} at full bump.

![Front camber through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-camber-bump.svg "Front camber through wheel travel")

![Front camber in body roll](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-camber-roll.svg "Front camber in body roll, both sides")

[Bump steer](/hardpoint/#theory=toe-bump-steer):

![Front bump steer](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-bump-steer.svg "Front toe through wheel travel")

[Roll centre](/hardpoint/#theory=roll-center-kinematic):

![Front roll centre height through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-rc-height.svg "Front roll centre height through wheel travel")

![Front roll centre migration](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-rc-migration.svg "Where the front roll centre can go: every heave and roll pose, with the heave, roll and steer paths")

[Motion ratio](/hardpoint/#theory=motion-ratio): the coilover runs from the lower arm to a top hat on the tower, so the ratio barely changes.

![Front spring motion ratio through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-motion-ratio.svg "Front spring motion ratio through wheel travel")

[Anti-dive](/hardpoint/#theory=anti-dive):

![Front anti-dive through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-anti-dive.svg "Front anti-dive through wheel travel")

[Ackermann](/hardpoint/#theory=ackermann-turn-radius): the Miata steering arms on the shorter A40 track. More in [steering](./steering).

![Ackermann error across the rack](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-ackermann.svg "Ackermann error from lock to lock")

## Rear

Roll centre {{hp_rc_rear}}, spring motion ratio {{hp_rear_mr}}. Camber goes from {{hp_camber_rear_droop}} at full droop to {{hp_camber_rear_bump}} at full bump. The rear is covered by Hardpoint's [independent rear](/hardpoint/#theory=independent-rear) page. Diff, half-shafts and brakes are in [rear suspension](./rear-suspension).

![Rear suspension at ride height](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-view.svg "Rear view at ride height")

![Rear camber through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-camber-bump.svg "Rear camber through wheel travel")

![Rear bump steer](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-bump-steer.svg "Rear toe through wheel travel")

![Rear roll centre height through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-rc-height.svg "Rear roll centre height through wheel travel")

![Rear roll centre migration](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-rc-migration.svg "Where the rear roll centre can go")

![Rear spring motion ratio through wheel travel](/garage/assets/projects/a40-austin/blog/plots/hardpoint/rear-motion-ratio.svg "Rear spring motion ratio through wheel travel")

## Build decisions

- **Pickups:** ±1 mm, upper inner mounts ±0.5 mm. Left-right symmetry matters more than absolute position.
- **Alignment:** camber by shims at the upper inner mounts (±2°), caster by slotted upper mounts (±2°), toe at the tie-rod ends, bump steer by a rack mount with ±15 mm of height adjustment.
- **Anti-roll bars:** mounts on both axles. Bar sizes wait for the weighed CG; Hardpoint sizes them once real weights are in the file.
- **Steering stops:** mandatory. Body clearance limits lock before the rack does.
- **Clearance checks on the tacked frame:** tyre to body at full lock and full bump together, lower arm to rail, coilover to rail, rack to engine, steering shaft U-joints at full lock, exhaust, brake lines.

## Still to do

1. Weigh the rolling chassis and measure the CG, put them in Hardpoint, then add roll, load-transfer and bar-sizing plots here.
2. Move the ground to the loaded tyre radius (decided; Hardpoint is adding it). The plots use the free radius until then.
3. Settle the front track: the model's wheel centre is {{hp_front_half_track}} from the centreline, the locked hub face gives {{front_half_track}}. Rear: {{hp_rear_half_track}} vs {{rear_half_track}}.
4. Optimise the rack position for Ackermann and bump steer together.
