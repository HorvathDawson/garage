---
title: "Cut list and build order"
date: 2026-03-05
status: planning
epic: design
kind: log
tags: [frame, planning, materials]
summary: What has to be settled before I buy metal, what the frame is made of, and the order it goes together.
---

This is the last pass before I buy metal. It follows the [frame design](./frame-design) and the [design overview](./design-overview). The frame goes together on the [jig](./frame-jig).

The cut list is the parts list. Each line gets the section and wall, the cut length with weld and mitre allowance, the quantity, and the CAD number for the notch.

## Still open before I order

| Input | Where it stands |
|---|---|
| Front and rear geometry: roll centres, camber curve, motion ratios, anti-dive and anti-squat | in Hardpoint, see [suspension geometry](./geometry-design-reference) |
| Front pickups checked on the real parts, not only the scan | in progress |
| Rear hub-face width on the real knuckles | to do once I have them, see [rear suspension](./rear-suspension) |
| Rear pickups | built onto the frame, no subframe. Brackets still being drawn. |
| Frame and brackets checked for strength | done, on the computer model |
| RX-8 diff in hand for the mounts | to buy |
| Gearbox | CD009 or Z32, whichever turns up first. Only the crossmember moves. |
| Body mounting: welded, rubber or both | open |
| Rear fenders | new wider ones, no tubs, see [rear fender options](./rear-fenders) |

## Materials

| Part | Material |
|---|---|
| Main rails | Mild-steel rectangular tube (A500 or A513), 51 × 76 × 3 mm in the CAD. Final once the bracket loads are checked. |
| Crossmembers | Round DOM or rectangular tube. Round where it has to bend around the tunnel. |
| Suspension and diff brackets | 3/16 in plate, laser cut and bent, notched to fit the rails and welded on. The plates need 50 ksi steel or 4130, front and rear: the strength check peaks around 340 MPa in the front shock tower and 270 at the diff nose mount, and plain mild steel yields at about 250. The front also gets a brace tube and a corner gusset on each side, and the rear rail gets a 1/4 in web where it kicks up over the axle. |
| Shock towers | Same plate as the front brackets, welded to the rail. The same plates hold the upper arm. No bolted joints in the main load path. |
| Body mount tabs | At the stock body mount positions. Type waits on the body mounting decision. |

## Engine, gearbox and diff mounts

The SR20 sits on its stock mounts on frame pads. The gearbox crossmember bolts in and is sized for the CD009. The engine and box sit {{engine_angle}} tail-down and the RX-8 pinion is set parallel at {{pinion_angle}} nose-up, so the shaft runs at {{shaft_angle}} and both joints see {{ujoint_front}}. More on that in [rear suspension](./rear-suspension#driveshaft-and-u-joint-angles).

## Build order

1. Sign off the cut list and order metal.
2. Cut and notch the tubes.
3. Set the rails in the jig and tack them.
4. Tack the crossmembers in. Check the diagonals and flatness before going further.
5. Bolt the real parts in (arms, knuckles, rear arms and uprights, diff, rack) and tack their brackets. Pickups within 1 mm side to side, UCA inner mounts within 0.5 mm.
6. Weld it out on the jig in short stitches, alternating left and right, top and bottom, and let it cool in between. Re-check pickups and diagonals after each round.
7. Scan the frame and compare it to the CAD before it comes off the jig.

Photos, the real cut list and anything that changed from the CAD will go here as it happens.
