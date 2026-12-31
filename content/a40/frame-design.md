---
title: "Ladder frame"
date: 2026-02-20
updated: 2026-12-31
status: in-progress
epic: design
kind: log
tags: [frame, cad, fabrication, materials]
summary: The rails, the brackets that carry the suspension, what it's all made of, and the order it goes together.
---

The frame is a ladder: two main rails with crossmembers between them, drawn from scratch in CAD around the suspension and drivetrain mounting points. Why I didn't just splice subframes into the old A40 chassis is in [front suspension options](./suspension-options). It's all still CAD, and you can turn it round and take it apart on the [3D page](/garage/a40/3d?show=frame).

## What it has to fit

| Item | Value |
|---|---|
| Wheelbase | {{wheelbase}} (stock A40 is {{a40_stock_wheelbase}}) |
| Front track | about {{front_track_nominal}}, hub face {{front_hub_face}} from the centreline |
| Rear track | {{rear_track}}, hub face {{rear_hub_face}} from the centreline |
| Front inner pivots | lower arm {{hp_lca_pivot}}, upper arm {{hp_uca_pivot}} from the centreline |
| Rear inner pivots | lower arm {{hp_rear_lca_pivot}} from the centreline. Every Miata rear pickup moves in about {{rear_pickup_shift}} a side |
| Engine and gearbox | SR20DET and CD009, sitting {{engine_angle}} tail-down |
| Diff | RX-8, pinion {{pinion_angle}} nose-up |
| Body mounts | measured off the old A40 frame |

## Layout

The rails run full length, parallel and at the same height through the middle so the body sits flat. Front to back, this is what joins them:

- **Nose:** the welded frame that holds the radiator and intercooler bolts between the rails.
- **Front suspension:** flat plates that slot together, on each side. Two 3/8 in tower plates and a side sheet hold both arms and the shock, and a 3/8 in shock plate bolts on top. That top plate is part of the strength, not a cover. One straight box tube across the car ties the two sides together and carries the steering rack. A strut bar bolts across the top and a skid plate bolts on underneath.
- **Gearbox:** a crossmember that bolts to the rails from outside and drops straight down once the exhaust is off, with the driveshaft still in. It also stops the frame racking into a diamond.
- **Rear suspension:** two big plates across the car, one ahead of the diff and one behind it, with a round tube between the rails above. The arm brackets tab into the plates and the diff hangs from them. A Miata rear subframe won't work, even narrowed, because my rails run through where its side boxes go.
- **Back:** a bar behind the fuel tank.

Nothing in the front or rear brackets is bent, so every plate is cut flat and the slots line it up.

The body sits on rubber mounts, with one extra rubber pad a side on top of the rail over the rear axle. Those pads are there for the rear belts: in a crash the back passengers push the floor down, and without the pads that load folds the rails behind the axle.

## Materials

| Part | Material |
|---|---|
| Main rails | Mild-steel rectangular tube, 2 × 3 in with a 3/16 in wall. The bends are ready-made in the same size and get welded in between the straights |
| Front cross tube | 2 × 3 in with a 1/4 in wall |
| Rear cross tube | 2 in round DOM with a 1/4 in wall |
| Suspension and diff brackets | Mild steel plate (A36), laser cut flat: 3/8 in for the towers, arm brackets and shock plates, 1/4 in and 3/16 in for the rest |
| Body pads over the rear axle | 1/4 in neoprene, 40 × 100 mm |

A36 because it welds to the rails with no preheat. What's bought and what isn't is in [parts and materials](./parts-and-materials).

## Strength

The whole frame has been through FEA. The aim was 1.5 times the worst driving load, potholes, kerbs and a bottomed-out shock included, and the lowest case comes out at about 1.6. For the belts, 1.0 means it just holds the anchor test load. All four belts at once hold about 1.3 times.

That uses the higher of two yield figures for the rail tube. With the lower one, driving drops to about 1.45 and all four belts to just under 1.1, so I want the mill certificate before I order plate.

## Build order

1. Get the rail tube's mill certificate, measure the parts the plates wait on, and order the plate.
2. Cut and notch the tubes.
3. Set the rails on the [jig](./frame-jig), tack them, check the diagonals, and weld them out.
4. Put the brackets on the finished rails. The front ones have to go on before anything blocks them.
5. Bolt the real parts in (arms, knuckles, uprights, diff, rack) and tack. Pickups within 1 mm side to side, upper arm mounts within 0.5 mm.
6. Weld in short stitches, alternating left and right, top and bottom, and let it cool in between. Re-check pickups and diagonals after each round.
7. Fit the gearbox crossmember with the engine and gearbox in place.
8. Scan the frame and compare it to the CAD before it comes off the jig.

## Still open

- The shock tops, front and rear, need one real top hat to measure.
- The gearbox shelf waits on the real rubber mount, and the rack bracket on [which rack it is](./steering).
- The engine mounts are drawn. The block bolt holes come from a model, so I'll check a template on the real block before cutting them.
- The radiator frame is drawn and waits for the real intercooler and radiator.
- The rear hub-face width gets measured once I have the rear knuckles ([rear suspension](./rear-suspension)).
- Anti-roll bar mounts are drawn but not settled.
- Handbrake mounts and clips for the brake and fuel lines aren't drawn. They're easiest to weld on before paint.

Photos and anything that changed from the CAD will go here as it happens.
