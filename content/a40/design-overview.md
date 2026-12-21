---
title: "Design overview"
date: 2026-04-12
status: in-progress
epic: design
kind: reference
tags: [design, cad, clearance, planning, integration]
summary: Everything that could hit everything else, before any metal gets cut.
---

This is where everything has to fit together. Each system has its own post; this one is the list of things that could hit each other, which I need to sort out in CAD before cutting any metal.

The engine and gearbox are the big one. It's a long package for a {{wheelbase}} wheelbase, so the firewall, tunnel and floor are drawn around the bellhousing, and the shifter has to be remote because in CAD the CD009's own lever ends up behind my hip.

The sump hangs down near the rack and tie rods, so I'll overlay the engine and rack at their real heights and modify or baffle the sump if they meet. The pedal box is tight too. The firewall is close to the front axle and the brakes are manual, so I'm looking at an engine-bay box, an underfloor one, or one recessed into the bulkhead. The throttle will be drive-by-wire, so it only needs a wire through.

## Exhaust and intake

The downpipe is 3", which needs about 90 to 100 mm with hangers and shielding. With the forward top-mount manifold the turbo sits high and ahead of the head, and the downpipe drops on the driver's side between cylinders 3 and 4, runs under the pedal box and along the driver's rail to a single exit at the back. That path clears every crossmember, so none need notches. I still need to check it against the half-shafts and diff now the rear is independent.

![SR20DET with the forward top-mount turbo and the downpipe dropping down the driver's side](/garage/assets/projects/a40-austin/blog/reference/sr20-downpipe-routing.png "Downpipe route between cylinders 3 and 4.")

Charge piping goes from the turbo on the driver's side, across the front to the intercooler, and back to the intake on the passenger side, on silicone couplers with room left for the clamps. The radiator is a custom aluminium one in the stock spot with a shrouded electric fan, as big as the small grille opening allows.

## Wheels and suspension

The front tyres sit about {{tyre_poke}} a side further out than the stock tyres, and the inner edge sits further in. That's the biggest fitment risk, so I'll check full lock and full bump together against the body scan and the shock bodies. The body runs out of room before the rack does, so the steering stops are mandatory, and I'll check the tie rods against the rail, arm and brackets at full lock ([steering](./steering)).

At the back, the diff and inner half-shafts now sit between the rails, so the half-shafts need checking through full travel against the rails, crossmembers, exhaust, tank and brake lines. The driveshaft angle is fixed because the diff is sprung: {{shaft_drop}} of drop over {{shaft_length}} gives {{shaft_angle}}, about {{ujoint_front}} per joint. The tunnel leaves room for engine movement, and there's a safety loop at a crossmember.

The shocks have to be picked before the frame is final because the front towers lock in early. With Miata at both ends, a Miata coilover kit front and rear is an option now, alongside monotubes in custom sleeves or something fully custom.

## Seating

The MR2 seats sit 50 mm lower than in the CAD. This section through the driver's side of the body scan places a 6 ft driver from the footwell. The heel sits on the floor just behind the toe board, and the slide range runs from a cramped to a stretched knee. A 6 ft passenger sits behind on a bench against the rear bulkhead. Headroom is measured to the outer roof skin, so the real number is a bit less once the headliner is in. The dashed line is the driver's eye line over the top of the scuttle.

![Side section with the seats 50 mm lower, the driver at mid slide and a rear passenger](/garage/assets/projects/a40-austin/blog/scans/a40-seating-section.png "Driver side, seats 50 mm lower, 6 ft driver and 6 ft rear passenger. Faint figures are the slide ends.")

Lowering the seats 50 mm buys headroom and a little CG while keeping a sports-car view of the road. At 100 mm the road would disappear for about 12 m ahead. The steering wheel can come down with the seat. In the back, a 6 ft passenger's knees run into the driver's seat back and their head is into the roof, so rear passengers will just be uncomfortable.

## Everything else

The tank stays under the boot floor if it clears the half-shafts, diff and exhaust, otherwise it's a fuel cell. Brake lines are hard lines along the rails with braided flex at each corner, and the rear flex lines have to take full droop and full bump. The engine harness goes through a bulkhead connector and the body harness runs along the rails, away from the exhaust, with a ground bus on the frame. The ECU is a Haltech Nexus S2 and the dash is a Pi behind the original bezel ([wiring](./wiring-overview), [dash](./digital-dash)).
