---
title: "How it all fits"
date: 2026-04-12
updated: 2026-12-29
status: in-progress
epic: design
kind: reference
tags: [design, cad, clearance, planning, integration]
summary: The places where one system could hit another, and how each one got sorted.
---

Each system has its own post. This one is about where they get in each other's way, which I want sorted in CAD before cutting any metal.

The engine and gearbox are the big one. It's a long package for a {{wheelbase}} wheelbase. In CAD the back of the engine and the front of the gearbox go right through the stock firewall and tunnel, so the firewall gets a recess and the tunnel gets bigger. The recess is still being drawn. It has to leave enough room to take the intake off with the engine in the car, and to get the engine in and out. The CD009's own lever ends up behind my hip, so the shifter moves forward with a relocation kit ([seats and seat belts](./seat-belts#room-for-a-seat)).

The steering rack sits 95 mm further back than I first drew it ([steering](./steering#ackermann-and-rack-position)), which puts it right under the front of the engine. The stock SR20 pan won't clear it. So the engine goes up 20 mm and gets a one-piece pan: shallow at the front to pass over the rack, with the sump at the back.

The pedal box is tight too. The firewall is close to the front axle. The brakes are manual, with hanging Tilton pedals and the masters on the engine side. The steering column moves 60 mm left and 80 mm back to make room, and the shaft gets past the pedals and the downpipe with three joints and a support bearing. The toe board needs a dish for full pedal travel. The throttle will be drive-by-wire, so it only needs a wire through.

## Exhaust and intake

The turbo is a BorgWarner EFR 6258 and the downpipe is 3". The turbo sits high on the forward top-mount manifold, on the driver's side. The pipe turns straight down off it with a tight elbow, drops through the frame inside the lower tube, and runs beside the oil pan and bellhousing before it heads back under the floor. It's a close fit to the firewall, manifold, gearbox and pan, so I'll check it on the real parts before welding the pipe.

The rest of the exhaust stays on the driver's side, past the diff and out the back under the fuel tank. Exiting ahead of the rear wheel would be simpler and lighter, but I want the look of a pipe out the back.

The intercooler goes behind the grille, in front of the radiator. I first had it under the nose, but there the pipes ran too close to the front tyres and it hung low. It's an off-the-shelf CX Racing one, picked because it's narrow enough to fit and only covers a small part of the radiator. The pipes come forward from the turbo on the driver's side and go back to the intake on the passenger side, on silicone couplers. The radiator is a Civic half-size aluminium one with a 12 in puller fan. One welded frame holds them all, and the inner wings need holes for the pipes.

## Wheels and suspension

The front tyres sit about {{tyre_poke}} a side further out than the stock tyres, and the inner edge sits further in. That's the biggest fitment risk. They clear with the wheels straight but touch near full lock over bigger bumps, so the steering stops are mandatory. The numbers are in [narrowing and tyre fit](./narrowing-analysis#full-lock-with-full-bump).

At the back, the diff and inner half-shafts now sit between the rails, so the half-shafts need checking through full travel against the rails, crossmembers, exhaust, tank and brake lines. The driveshaft angle is fixed because the diff is sprung: the shaft drops {{shaft_drop}} and steps {{shaft_offset}} sideways over {{shaft_length}}, and the joints see {{ujoint_front}} at the front and {{ujoint_rear}} at the rear. The tunnel leaves room for engine movement, and there's a safety loop at a crossmember.

## Everything else

The tank is a new flat one, about 41 L, in the old spare tyre space with a sealed board over it and the exhaust passing underneath with a heat shield between. The lower boot floor gets cut out for it, and the tank comes out downwards. Brake lines are hard lines along the rails with braided flex at each corner, and the rear flex lines have to take full droop and full bump. The engine harness goes through a bulkhead connector and the body harness runs along the rails, away from the exhaust, with a ground bus on the frame. The old heater comes out and gets replaced with a new one, and the wipers go electric. Whether there's room for AC depends on finding a spot for an electric compressor. Where the seats and belts go is in [seats and seat belts](./seat-belts).
