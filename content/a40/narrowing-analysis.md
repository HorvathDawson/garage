---
title: "Narrowing and tyre fit"
date: 2026-02-15
updated: 2026-12-29
status: in-progress
epic: narrowing
kind: tutorial
tags: [suspension, geometry, analysis, miata, research]
numbers: [hp_lca_pivot, hp_uca_pivot, hp_front_half_track]
summary: How far the Miata front comes in, what wheel and tyre go on it, and where the tyre ends up against the A40 body.
---

How far the Miata front comes in, what wheel and tyre go on it, and where that puts the tyre against the A40 body. The geometry that comes out of it is in [suspension geometry](./geometry-design-reference), and the donor coordinates are in [donor dimensions](./donor-geometry-dimensions).

## What's decided

| Item | Value | Status |
|---|---|---|
| Front narrowing | {{front_narrowing}} per side | model against the subframe scan |
| Hub face from centreline | {{front_hub_face_miata:raw}} on the donor, {{front_hub_face}} in the model | the model is what I build to |
| Wheel and tyre | 15×6 ET{{wheel_et:raw}}, 4×100, {{tyre_size}} (OD {{tyre_od}}) | chosen |
| Front track | 2 × ({{front_hub_face:raw}} − {{wheel_et:raw}}) = {{front_track}} (about {{front_track_nominal}}) | follows from hub face and ET |
| Rack | {{rack_length}} between inner joints, about {{rack_narrowing}} cut | see [steering](./steering) |

The CAD model sets the pickups and the hub face, and the narrowing is whatever it does. The lower arm pivots go from {{front_lca_pivot_miata:raw}} mm out on the Miata to {{hp_lca_pivot}}, so the whole corner comes in {{front_narrowing}}. Track is whatever the wheel offset then makes it. An older plan said 95 mm; the model never did that.

The Miata's {{front_track_miata}} track at ET{{et_miata:raw}} puts its hub face at {{front_hub_face_miata}}. The subframe scan plus the measured arms says about 746, so the two agree within 2 mm. I had ET40 and 1420 here before, which made the narrowing look like 80.

## The two cars

| Item | A40 Devon | Miata NA | A40 − Miata |
|---|---|---|---|
| Wheelbase | {{a40_stock_wheelbase}} (mine is {{wheelbase}} in the model) | {{wheelbase_miata}} | +85 mm |
| Front track | {{a40_stock_track}} | {{front_track_miata}} | −173 mm |
| Stock tyre | 5.25-16 ({{a40_stock_tyre_width:raw}} × 646 mm) | {{tyre_size_miata}} ({{tyre_width_miata:raw}} × {{tyre_od_miata}}) | 52 mm narrower, 68 mm taller |
| Outside to outside | {{a40_stock_outer}} | 1590 mm | −225 mm |
| Stock wheel | 16 in steel, no offset | 14×6 ET{{et_miata:raw}} | |
| Bolt pattern | 4-stud | 4×100 | going to 4×100 |
| Mass | about {{curb_mass}} curb, {{operating_mass}} with me and fuel ([build constants](./build-constants)) | | |

A40 numbers from [automobile-catalog](https://www.automobile-catalog.com/car/1950/1767110/austin_a40_deluxe_devon.html) and [classiccarportraits](https://www.classiccarportraits.co.uk/pages/Austin_A40_Devon_4752.htm).

## Wheel and tyre

Same size on all four corners, on a steel wheel so the original hubcaps fit. I went with {{tyre_size}} ({{tyre_od}}) to keep the A40's stock ride height. The whole corner rises with the tyre on the new frame, so the camber curve and KPI don't change; scrub and trail move a little. The other option was 185/60R15 (603 mm), closer to Miata stock, but the car sits low and the wheels look small in the arches.

## Where the tyre sits

The hub face is fixed, so the wheel centre is the hub face minus the offset, and every 10 mm less offset puts each tyre 10 mm further out. This table is how far outside the stock A40 tyres the new ones sit, outside to outside (half of it per side):

| Tyre width | ET25 (T {{track_et25:raw}}) | ET30 (T {{track_et30:raw}}) | ET38 (T {{track_et38:raw}}) | ET45 (T {{track_et45:raw}}) |
|---|---|---|---|---|
| 175 mm | {{outer_gain_w175_et25:raw}} | {{outer_gain_w175_et30:raw}} | {{outer_gain_w175_et38:raw}} | {{outer_gain_w175_et45:raw}} |
| 185 mm | {{outer_gain_w185_et25:raw}} | {{outer_gain_w185_et30:raw}} | {{outer_gain_w185_et38:raw}} | {{outer_gain_w185_et45:raw}} |
| 195 mm | {{outer_gain_w195_et25:raw}} | {{outer_gain_w195_et30:raw}} | {{outer_gain_w195_et38:raw}} | {{outer_gain_w195_et45:raw}} |
| 205 mm (chosen) | {{outer_gain_w205_et25:raw}} | {{outer_gain_w205_et30:raw}} | {{outer_gain_w205_et38:raw}} | {{outer_gain_w205_et45:raw}} |

So the 205s on ET{{wheel_et:raw}} sit about {{tyre_poke}} per side outside the stock tyres ({{tyre_outer_front}} outside to outside against {{a40_stock_outer}}). At the exact {{front_track}} track it's {{tyre_poke_exact}} per side; the {{tyre_poke_rounding}} difference is inside the uncertainty on the donor track. They also reach about {{tyre_inner_shift}} further in than the stock tyre.

This is the main fitment risk. I've checked it in CAD against the body scan ([below](#full-lock-with-full-bump)), and these get checked again on the real car:

1. Put the tyre in the scan at ride height (wheel centre {{hp_front_half_track}} from centreline) and measure sidewall to lip and tread to arch. I want 25 to 50 mm.
2. Full bump, wheels straight: outer shoulder against the lip.
3. Full lock at ride: inner shoulder against the inner arch and the rail.
4. Full lock and full bump together.
5. If it doesn't fit: more offset (check the caliper), then a narrower tyre, then a lip roll or small flare. Narrowing more moves the rack, pickups and roll centre, so that's last.

## Where the pickups land

The narrowed pickups are the ride-height points in the Onshape model, which [Hardpoint](/hardpoint/) runs. Lower arm inner pivots are {{hp_lca_pivot}} from the centreline, upper arm inner pivots {{hp_uca_pivot}}, and the wheel centre {{hp_front_half_track}}.

When I build the brackets:

1. Build to the hub face, not the track. The ball joint offsets are set by the knuckle.
2. Take bracket positions from the Onshape layout, which uses the same points as Hardpoint.
3. Fixture the upper arm brackets off the real arm with a bar through the bushings, so the bushing angle comes along. Getting the centres within 1 mm isn't enough if the angle is off.
4. Check the upper brackets against the valve cover, the exhaust manifold and the inner fender.

## Full lock with full bump

In CAD, against the body scan:

| Wheels | What happens |
|---|---|
| Straight ahead | clears through the full 82 mm of bump |
| Full lock, ride height | 13 to 20 mm to the nearest metal |
| Full lock, over a bump | touches from about 15 mm of bump on the right and 20 mm on the left |

The BC inspection asks for [25 mm at any point in the turn](./bc-inspection#what-the-inspector-checks), so this doesn't pass yet. I want to keep the tyre size and the stock front wings, with no trimming and no lifted body, and cutting steering lock alone doesn't fix it. The body scan and the ride height are each good to a few mm, so I'll decide once the real wheel and knuckle are mocked up against the body.
