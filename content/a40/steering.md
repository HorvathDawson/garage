---
title: "Steering"
date: 2024-04-01
updated: 2026-12-31
status: in-progress
epic: design
kind: reference
tags: [steering, safety, fabrication]
numbers: [hp_trail, hp_caster, hp_kpi]
summary: An electric column from a BRZ, a shaft with three joints, a narrowed rack, and where the rack should sit.
---

The stock A40 steering has no assist, and the column is a solid shaft pointed at your chest. It's getting an electric power steering column and a rack.

## Where it stands

| Item | Choice | Status |
|---|---|---|
| Assist | Electric, on the column | decided |
| Column | 2013 on Subaru BRZ (the Scion FR-S and Toyota 86 share it), leaning 25° | picked, not bought |
| Assist control | The dash Pi sends it engine and road speed ([EPAS CAN gateway](./epas-can-gateway)) | not built |
| Shaft | Three joints and a support bearing | routed in CAD |
| Wheel | Short BRZ hub and a spacer, on a common bolt pattern | hub not picked |
| Rack | My manual Mustang II rack or a Miata one, cut to {{rack_length}} between inner joints | open until mine is scanned |
| Steering arms | Stock Miata knuckle arms | keeping them |
| Steering stops | Adjustable hard stops | required |

The next job is a 3D scan of the Mustang II rack at both locks. That decides the rack, and the rack sets the last joint, the shaft lengths and the bracket on the front cross tube.

## The column

The motor and torque sensor are on the column, so it doesn't care what rack is underneath, and there's no pump, lines or fluid. If the assist dies it's still a shaft from the wheel to the rack, only heavier.

I was planning on a Gen 4 Prius column. The BRZ one is about 45 mm shorter in CAD, and I already had a model of it. There are also ready-made wheel hubs for it, and people have published the messages it sees in a running car.

- **Buy it as a set.** The column, steering computer, plugs and steering angle sensor should all come from the same car. The centre position is stored in the computer.
- **Bench test it first.** I found nobody who got speed-sensitive assist out of a bare BRZ column with their own messages. With none at all it's reported to give a fixed, light assist.
- **Measure it.** The bolt holes are 111 mm apart and it's 456 mm long in my model. The bracket doesn't get cut until I've checked that on a real one.

It bolts to one bracket that also carries the brake and clutch pedals and the gas pedal ([how it all fits](./design-overview#pedals-and-firewall)). The motor sits up under the dash, and a 3D printed cover hides the rest.

## The shaft

The shaft has to get past the brake pedal, the shock tower, the downpipe and the left engine mount, so it takes three joints and a bearing on the frame rail. The middle joint sits inside the cabin, so only the plain round shaft goes through the firewall, with a rubber race car boot on it. The boot gets picked after the rack scan.

Three joints at different angles can make the steering go light and heavy as it turns. In CAD it stays within about 0.4 %, if the yokes are set to the right angles to each other. Joints 5 mm out of place bring it to about 1.6 %, so I'll measure them on the car and set the yokes to match.

## The wheel

A short hub and a spacer of about 60 mm put a flat wheel where I want it. The A40's own wheel gets converted to the same bolt pattern, with its horn and signal wires through the hub if I can make that work. There's no quick release for now, but one could replace the spacer later.

## Narrowing the rack

The number that matters is the finished length: {{rack_length}} between the inner tie-rod joints, {{hp_rack_inner}} either side of centre. That's where [Hardpoint](/hardpoint/) puts them for zero bump steer with the measured arms.

How much comes out depends on which rack it is. A new manual Mustang II rack is listed at 24.5" (622 mm) between the joints, so about 130 mm would come out of mine if it's the same. It would also need its own bracket and longer tie rods than the Miata one. What I can't look up is where its input shaft sits, and that decides whether the steering shaft still clears the engine mount.

For a Miata rack, the best measurement I've found is {{rack_length_miata}} (26.04") between the joints, on a [1997 power rack](https://forums.hybridz.org/topic/123856-modifyed-miata-power-steering-rack-for-240z/), so about {{rack_narrowing}} ({{rack_narrowing_in}}). It fits my subframe scan too: it puts the joints right in line with the lower arm pivots. But [Keith Tanner says 24"](https://grassrootsmotorsports.com/forum/grm/steering-rack-dimensions/109818/page1/), which would only be about 118 mm. So I measure the rack before I cut it, whichever one it is. A stock NA housing is about 578 mm long (to check on the rack).

From builder numbers on [LocostUSA](https://www.locostusa.com/forums/viewtopic.php?t=2773), under 6" (152 mm) is routine, 6 to 8" is moderate and 10 to 11" is about the limit, so {{rack_narrowing}} is moderate.

![Rack narrowing needed against front track, from a {{rack_length_miata}} stock rack. The build needs about {{rack_narrowing}}. Matching the stock A40 tyre width would need about 273 mm, right at the limit.](/garage/assets/projects/a40-austin/blog/plots/rack_narrowing.png "Rack narrowing needed against front track, from a {{rack_length_miata}} stock rack. The build needs about {{rack_narrowing}}. Matching the stock A40 tyre width would need about 273 mm, right at the limit.")

How I'll do it, leaving the toothed part of the bar alone:

1. Measure the stock rack: housing, bar, lock-to-lock travel, inner tie-rod thread.
2. Mark the pinion centre and keep the toothed section and its travel intact.
3. Subtract {{rack_length}} from the measured joint spacing. That's the cut. Take half off each end to keep the pinion where it is, or all of it off one end, which moves the pinion about {{rack_narrowing_side}} sideways (check the column route first).
4. Shorten the plain end of the bar and re-cut the tie-rod thread.
5. Shorten the housing the same amount at the same end, welded or sleeved in a V-block so it stays straight.
6. Clamp a copper heat sink along the bar if welding anywhere near it. A bent bar binds.
7. Check travel and smoothness lock to lock before fitting.

A new bar from billet is the fallback if the stock one won't shorten cleanly.

## Ackermann and rack position

I'm keeping the stock Miata steering arms on the A40's narrower track and longer wheelbase. [Hardpoint](/hardpoint/) solves the real linkage from the Onshape points ([Ackermann](/hardpoint/#theory=ackermann-turn-radius)):

![Ackermann across the steering range, from Hardpoint](/garage/assets/projects/a40-austin/blog/plots/hardpoint/front-ackermann.svg "Ackermann across the steering range, from Hardpoint")

Where the rack sat in my first model it gave a bit of anti-Ackermann. The car's mostly street with some autocross, so I used Hardpoint's optimiser on Ackermann and bump steer together. It put the rack 95 mm further back, about where a stock Miata has it relative to the knuckle. With the caster I added later it ends up about 10 mm higher too. That gives {{hp_ackermann}} Ackermann with the outside wheel at 20°, and almost no bump steer. Moving the rack is a lot easier than custom arms. The catch is that it needs a one-piece rear-sump oil pan and the engine up 20 mm. Inner tie rods stay within about 10° of horizontal. The rack bolts to a bracket on the front cross tube, drawn for the Miata rack as three flat pieces that slot together, and I'll check bump steer on the rolling chassis and shim it if it needs it.

## Lock and turning circle

The body limits lock, not the rack. I expect {{lock_loss_lo:raw}}–{{lock_loss_hi}} less lock than a Miata because the tyre sits further out and further in than the stock A40 one ([narrowing and tyre fit](./narrowing-analysis)). The Miata turns about a {{turning_circle_miata}} circle, so the A40 will need more three-point turns. The stops get set on the jig where the tyre clears the scanned body at full lock and full bump, and then I'll measure the real turning circle.

## Reading

- [Pro-Touring: FR-S electric steering in an A-body](https://www.pro-touring.com/threads/130064-Toyota-FRS-Electric-Power-Steering-in-an-A-Body), the best write-up I found on this column.
- [GRM: junkyard electric power steering](https://grassrootsmotorsports.com/forum/grm/have-we-talked-about-the-junkyard-electric-power-steering-assist-stuff/257657/page1/), other columns and pumps.
- [LocostUSA: rack shortening](https://www.locostusa.com/forums/viewtopic.php?t=2773).
