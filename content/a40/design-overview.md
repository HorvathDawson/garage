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

The engine and gearbox are the big one. It's a long package for a {{wheelbase}} wheelbase. In CAD the back of the engine and the front of the gearbox go right through the stock firewall and tunnel, so the firewall gets a recess and the tunnel gets bigger. The CD009's own lever ends up behind my hip, so the shifter moves forward with a relocation kit ([seats and seat belts](./seat-belts#room-for-a-seat)).

The steering rack sits 95 mm further back than I first drew it ([steering](./steering#ackermann-and-rack-position)), which puts it right under the front of the engine. The stock SR20 pan won't clear it. So the engine goes up 20 mm and gets a one-piece pan: shallow at the front to pass over the rack, with the sump at the back.

The pedal box is tight too. The firewall is close to the front axle. The brakes are manual, with hanging Tilton pedals and the masters on the engine side. The steering column moves 60 mm left and 80 mm back to make room, and the shaft gets past the pedals and the downpipe with three joints and a support bearing. The toe board needs a dish for full pedal travel. The throttle will be drive-by-wire, so it only needs a wire through.

## Exhaust and intake

The downpipe is 3". The turbo sits high on the forward top-mount manifold, on the driver's side. The pipe turns straight down off it with a tight elbow, drops through the frame inside the lower tube, and runs beside the oil pan and bellhousing before it heads back under the floor. It's a close fit to the firewall, manifold, gearbox and pan, so I'll check it on the real parts before welding the pipe.

The rest of the exhaust stays on the driver's side, past the diff and out the back under the fuel tank. Exiting ahead of the rear wheel would be simpler and lighter, but I want the look of a pipe out the back.

The intercooler goes behind the grille, in front of the radiator. I first had it under the nose, but there the pipes ran too close to the front tyres and it hung low. It's an off-the-shelf CX Racing one, picked because it's narrow enough to fit and only covers a small part of the radiator. The pipes come forward from the turbo on the driver's side and go back to the intake on the passenger side, on silicone couplers. The radiator is a Civic half-size aluminium one with a 12 in puller fan. The mount that holds them all is still being drawn, and the inner wings need holes for the pipes.

## Wheels and suspension

The front tyres sit about {{tyre_poke}} a side further out than the stock tyres, and the inner edge sits further in. That's the biggest fitment risk, so I'll check full lock and full bump together against the body scan and the shock bodies. The body runs out of room before the rack does, so the steering stops are mandatory, and I'll check the tie rods against the rail, arm and brackets at full lock ([steering](./steering)).

At the back, the diff and inner half-shafts now sit between the rails, so the half-shafts need checking through full travel against the rails, crossmembers, exhaust, tank and brake lines. The driveshaft angle is fixed because the diff is sprung: the shaft drops {{shaft_drop}} and steps {{shaft_offset}} sideways over {{shaft_length}}, and the joints see {{ujoint_front}} at the front and {{ujoint_rear}} at the rear. The tunnel leaves room for engine movement, and there's a safety loop at a crossmember.

The shocks are picked: Bilstein Miata coilovers front and rear ([springs and dampers](./suspension-tuning)). The tower heights come from their ride length.

## Seating

The MR2 seats sit 50 mm lower than in the CAD. That fits a 6 ft driver with room overhead and a clear view over the hood, but rear passengers will just be uncomfortable. The seat position, the room around it and the belt mounting are in [seats and seat belts](./seat-belts).

## Everything else

The tank is a new flat one, about 42 L, in the old spare tyre space with a sealed board over it and the exhaust passing underneath with a heat shield between. The lower boot floor gets cut out for it. Brake lines are hard lines along the rails with braided flex at each corner, and the rear flex lines have to take full droop and full bump. The engine harness goes through a bulkhead connector and the body harness runs along the rails, away from the exhaust, with a ground bus on the frame. The ECU is a Haltech Nexus S2 and the dash is a Pi behind the original bezel ([wiring](./wiring-overview), [dash](./digital-dash)).
