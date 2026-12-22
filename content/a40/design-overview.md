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

The engine and gearbox are the big one. It's a long package for a {{wheelbase}} wheelbase. In CAD the back of the engine and the front of the gearbox go right through the stock firewall and tunnel, so the firewall gets a recess and the tunnel gets bigger. The shifter has to be remote because the CD009's own lever ends up behind my hip.

The steering rack sits 95 mm further back than I first drew it ([steering](./steering#ackermann-and-rack-position)), which puts it right under the front of the engine. The stock SR20 pan won't clear it. So the engine goes up 20 mm and gets a one-piece pan: shallow at the front to pass over the rack, with the sump at the back.

The pedal box is tight too. The firewall is close to the front axle and the brakes are manual, so I'm looking at an engine-bay box, an underfloor one, or one recessed into the bulkhead. The throttle will be drive-by-wire, so it only needs a wire through.

## Exhaust and intake

The downpipe is 3". The turbo sits high on the forward top-mount manifold, on the driver's side. The pipe turns straight down off it with a tight elbow, drops through the frame inside the lower tube, and runs beside the oil pan and bellhousing before it heads back under the floor. To make room, the X diagonals in the front of the frame come out and a straight cross tube goes in. It's a close fit: about 4 mm to the scanned firewall, 6 to the manifold and 10 to the gearbox and pan. I'll check those on the real parts before welding the pipe.

The rest of the exhaust stays on the driver's side, past the diff to an exit at the back. That half isn't final until the tank position is.

Charge piping goes from the turbo on the driver's side, down to the intercooler under the nose, and back up to the intake on the passenger side, on silicone couplers with room left for the clamps. The radiator is a Civic half-size aluminium one behind the grille, with a shrouded 12 in puller fan.

## Wheels and suspension

The front tyres sit about {{tyre_poke}} a side further out than the stock tyres, and the inner edge sits further in. That's the biggest fitment risk, so I'll check full lock and full bump together against the body scan and the shock bodies. The body runs out of room before the rack does, so the steering stops are mandatory, and I'll check the tie rods against the rail, arm and brackets at full lock ([steering](./steering)).

At the back, the diff and inner half-shafts now sit between the rails, so the half-shafts need checking through full travel against the rails, crossmembers, exhaust, tank and brake lines. The driveshaft angle is fixed because the diff is sprung: {{shaft_drop}} of drop over {{shaft_length}} gives {{shaft_angle}}, about {{ujoint_front}} per joint. The tunnel leaves room for engine movement, and there's a safety loop at a crossmember.

The shocks are picked: Bilstein Miata coilovers front and rear ([springs and dampers](./suspension-tuning)). The tower heights come from their ride length.

## Seating

The MR2 seats sit 50 mm lower than in the CAD. This section through the driver's side of the body scan places a 6 ft driver from the footwell. The heel sits on the floor just behind the toe board, and the slide range runs from a cramped to a stretched knee. A 6 ft passenger sits behind on a bench against the rear bulkhead. Headroom is measured to the outer roof skin, so the real number is a bit less once the headliner is in. The dashed line is the driver's eye line over the scuttle, and the hood sits just under it.

![Side section with the seats 50 mm lower, the driver at mid slide and a rear passenger](/garage/assets/projects/a40-austin/blog/scans/a40-seating-section.png "Driver side, seats 50 mm lower, 6 ft driver and 6 ft rear passenger. Faint figures are the slide ends.")

Lowering the seats 50 mm buys headroom and a little CG while keeping a sports-car view of the road. At 100 mm the road would disappear for about 13 m ahead. The steering wheel can come down with the seat. In the back, a 6 ft passenger's knees run into the driver's seat back and their head is into the roof, so rear passengers will just be uncomfortable. How the belts mount is in [seat belt options](./seat-belts).

## Everything else

The tank stays under the boot floor if it clears the half-shafts, diff and exhaust, otherwise it's a fuel cell. Brake lines are hard lines along the rails with braided flex at each corner, and the rear flex lines have to take full droop and full bump. The engine harness goes through a bulkhead connector and the body harness runs along the rails, away from the exhaust, with a ground bus on the frame. The ECU is a Haltech Nexus S2 and the dash is a Pi behind the original bezel ([wiring](./wiring-overview), [dash](./digital-dash)).
