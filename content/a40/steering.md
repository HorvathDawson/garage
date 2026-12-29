---
title: "Steering"
date: 2024-04-01
status: in-progress
epic: design
kind: reference
tags: [steering, safety, fabrication]
numbers: [hp_trail, hp_caster, hp_kpi]
summary: Collapsible column, narrowed Miata rack, maybe a Prius EPAS column, and where the rack should sit.
---

The stock A40 steering has no assist, and the column is a solid shaft pointed at your chest. The column is changing. Assist is still open.

## Where it stands

| Item | Choice | Status |
|---|---|---|
| Assist | Manual Miata rack, or a Gen 4 Prius (2016–2022) EPAS column | open |
| Assist control | Pi CAN gateway, only with EPAS ([EPAS CAN gateway](./epas-can-gateway)) | only with EPAS |
| Column | Collapsible (the Prius one if EPAS), adapted to the A40 dash. 60 mm left and 80 mm back of where I first drew it, to clear the pedals | required |
| Shaft | Three joints and a support bearing, round the pedals and the downpipe | routed in CAD |
| Rack | Miata NA manual or depowered, cut to {{rack_length}} between inner joints, about {{rack_narrowing}} ({{rack_narrowing_in}}) out | length set, measure the rack before cutting |
| Steering arms | Stock Miata knuckle arms | keeping them |
| Steering stops | Adjustable hard stops | required |

## Manual or EPAS

Manual is a real option. The front axle carries about {{axle_load_front:r10}} ({{operating_mass}} × {{front_weight_ratio}}), a bit more than an NA Miata, and those were sold with manual racks. It'll be heavier than a stock Miata when parking because of the wider {{tyre_size}} tyres and {{hp_caster}} of caster, and the {{hp_trail}} of trail adds a bit of weight on centre. The best test is to drive a manual-rack NA on 205s. A 14 to 15 inch wheel is the main thing I can change.

Going manual drops the column motor, the CAN gateway, its bench tests and a safety-critical failure. I'll leave room for the Prius column so EPAS can go in later if parking is too much. This gets decided before I buy a column.

## EPAS

If I do want assist, the Prius column is the cheapest and simplest way. The motor and torque sensor are on the column, so it doesn't care what rack is underneath, and there's no pump, lines or fluid. Older Prius columns go for $35 to $50 at the wrecker; a Gen 4 will be more.

I'd pick a Gen 4 because openpilot supports every 2016–2022 Prius, so the powertrain CAN messages the column listens to are already decoded in [opendbc](https://github.com/commaai/opendbc) (`toyota_nodsu_pt_generated.dbc`). That gives tested IDs, scaling and checksums instead of guesses from forum posts. Which frames the column actually needs still has to be checked against a donor log on the bench.

How it would be wired:

1. Fused 12 V and ground in heavy cable.
2. The column's ignition wake line wired straight to switched ignition, not left to the gateway.
3. The Pi sends the two frames the column expects, `0x1C4` engine rpm and `0xB4` vehicle speed, and the column gives speed-sensitive assist. IDs, checksums and the safety side are in the [gateway post](./epas-can-gateway).
4. Any fault leaves manual steering, since the column keeps its shaft. I'll check the unpowered column turns freely.
5. What the column does when the gateway stops talking (hold, drop to a fixed level, or latch a fault until a key cycle) I don't know until the bench test. The gateway's own plan for that is in its post.

I'm not counting on assist with the engine off. A Prius steers with the engine stopped, so it probably doesn't need rpm above zero, but it may look at `ENGINE_RUNNING` or something else. That's a bench check too.

Things I looked at and didn't pick:

| Option | Why not |
|---|---|
| Saturn Vue column | Common, usually run with an aftermarket controller. Different connector from the Prius. |
| Kia Soul column | Said to work with no controller. Fewer write-ups than the Prius. |
| Electric-hydraulic pump (MR2 Spyder, Volvo S40/V50) | Still lines and fluid, and some of the pumps are low-flow. |
| EPAS Performance kit | Adjustable and universal, but $1,500 or more. |

## Narrowing the rack

The number that matters is the finished length: {{rack_length}} between the inner tie-rod joints, {{hp_rack_inner}} either side of centre. That's where [Hardpoint](/hardpoint/) puts them for zero bump steer with the measured arms.

How much comes out depends on the stock rack. The best measurement I've found is {{rack_length_miata}} (26.04") between the joints, on a [1997 power rack](https://forums.hybridz.org/topic/123856-modifyed-miata-power-steering-rack-for-240z/), so about {{rack_narrowing}} ({{rack_narrowing_in}}). It fits my subframe scan too: it puts the joints right in line with the lower arm pivots. But [Keith Tanner says 24"](https://grassrootsmotorsports.com/forum/grm/steering-rack-dimensions/109818/page1/), which would only be about 118 mm. So I measure my own rack before I cut it. A stock NA housing is about 578 mm long (to check on the rack).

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

Where the rack sat in my first model it gave a bit of anti-Ackermann. The car's mostly street with some autocross, so I used Hardpoint's optimiser on Ackermann and bump steer together. It put the rack 95 mm further back, about where a stock Miata has it relative to the knuckle. With the caster I added later it ends up about 10 mm higher too. That gives {{hp_ackermann}} Ackermann with the outside wheel at 20°, and almost no bump steer. Moving the rack is a lot easier than custom arms. The catch is that it needs a one-piece rear-sump oil pan and the engine up 20 mm. Inner tie rods stay within about 10° of horizontal. The rack bolts to a bracket on the front cross tube, made of three flat pieces that slot together, and I'll check bump steer on the rolling chassis and shim it if it needs it.

## Lock and turning circle

The body limits lock, not the rack. I expect {{lock_loss_lo:raw}}–{{lock_loss_hi}} less lock than a Miata because the tyre sits further out and further in than the stock A40 one ([narrowing and tyre fit](./narrowing-analysis)). The Miata turns about a {{turning_circle_miata}} circle, so the A40 will need more three-point turns. The stops get set on the jig where the tyre clears the scanned body at full lock and full bump, and then I'll measure the real turning circle.

## Reading

- [GRM: junkyard electric power steering](https://grassrootsmotorsports.com/forum/grm/have-we-talked-about-the-junkyard-electric-power-steering-assist-stuff/257657/page1/), Prius, Vue, Soul and pump installs.
- [ChevyHardcore: EPS on a classic](https://www.chevyhardcore.com/news/add-electronic-power-steering-to-your-classic/).
- [Vintage Mustang: rack and EPAS options](https://www.vintage-mustang.com/threads/rack-and-pinion-plus-epas-options.1183512/).
- [LocostUSA: rack shortening](https://www.locostusa.com/forums/viewtopic.php?t=2773).
