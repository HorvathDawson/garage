---
title: "Cut list and build order"
date: 2026-03-05
status: planning
epic: design
kind: log
tags: [frame, planning, materials]
summary: What has to be settled before I cut metal, what the frame is made of, and the order it goes together.
---

This is the last pass before I cut metal. The rail tube and its bends are already bought; the bracket plate isn't. It follows the [frame design](./frame-design) and the [design overview](./design-overview). The frame goes together on the [jig](./frame-jig).

The cut list is the parts list. Each line gets the section and wall, the cut length with weld and mitre allowance, the quantity, and the CAD number for the notch.

## Still open before I cut

| Input | Where it stands |
|---|---|
| Front and rear geometry: roll centres, camber curve, motion ratios, anti-dive and anti-squat | in Hardpoint, see [suspension geometry](./geometry-design-reference) |
| Front pickups checked on the real parts, not only the scan | in progress |
| Rear hub-face width on the real knuckles | to do once I have them, see [rear suspension](./rear-suspension) |
| Front and rear brackets | drawn, except the parts that bolt to the shocks. Those wait for the real shocks. |
| Gearbox crossmember | drawn |
| Radiator and intercooler mount | still being drawn |
| Frame and brackets checked for strength | done in FEA for the whole frame, potholes and kerbs included. Going over it once more before I order. |
| RX-8 diff in hand for the mounts | to buy |
| Body mounting: welded, rubber or both | open |
| Rear fenders | new wider ones, no tubs, see [rear fender options](./rear-fenders) |

## Materials

| Part | Material |
|---|---|
| Main rails | Mild-steel rectangular tube, 2 × 3 in with a 3/16 in wall. The bends are the same size and wall, bought ready-made and welded in between the straights. |
| Crossmembers | The same 2 × 3 in tube at the gearbox and nose, with smaller tube for the gearbox crossmember's ties. The one at the front suspension has a 1/4 in wall. 2 in round tube over the diff. All straight pieces. |
| Suspension and diff brackets | Laser cut plate, some of it bent, notched to fit the rails and welded on. The main front plates are 3/8 in and the rest is mostly 3/16 to 1/4. It has to be 50 ksi steel (A572 grade 50), because plain mild steel doesn't leave enough margin with a shock bottomed out. |
| Shock towers | Part of the front brackets, welded to the rail. The same plates hold the upper arm. |
| Body mount tabs | At the stock body mount positions. Type waits on the body mounting decision. |

## Engine, gearbox and diff mounts

The SR20 sits on two frame mounts, which aren't final yet. The gearbox crossmember bolts in and is drawn around the CD009. The engine and box sit {{engine_angle}} tail-down and the nose mount sets the RX-8 pinion {{pinion_angle}} nose-up, so the joints see {{ujoint_front}} at the front and {{ujoint_rear}} at the rear. More on that in [rear suspension](./rear-suspension#driveshaft-and-u-joint-angles).

## Build order

1. Sign off the cut list, get the rail tube's mill certificate and order the bracket plate. The strength check assumes the lower of the two yield figures the tube shop lists.
2. Cut and notch the tubes.
3. Set the rails in the jig and tack them.
4. Tack the crossmembers in. Check the diagonals and flatness before going further.
5. Bolt the real parts in (arms, knuckles, rear arms and uprights, diff, rack) and tack their brackets. Pickups within 1 mm side to side, UCA inner mounts within 0.5 mm.
6. Weld it out on the jig in short stitches, alternating left and right, top and bottom, and let it cool in between. Re-check pickups and diagonals after each round.
7. Scan the frame and compare it to the CAD before it comes off the jig.

Photos, the real cut list and anything that changed from the CAD will go here as it happens.
