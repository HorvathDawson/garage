---
title: "How it all fits"
date: 2026-04-12
updated: 2026-12-31
status: in-progress
epic: design
kind: reference
tags: [design, cad, clearance, planning, integration]
summary: The places where one system could hit another, and how each one got sorted.
---

Each system has its own post. This one is about where they get in each other's way, which I want sorted in CAD before cutting any metal.

The engine and gearbox are the big one. It's a long package for a {{wheelbase}} wheelbase. In CAD the back of the engine and the front of the gearbox go right through the stock firewall and tunnel, so both get rebuilt ([below](#pedals-and-firewall)). The CD009's own lever ends up behind my hip, so the shifter moves forward with a relocation kit ([seats and seat belts](./seat-belts#room-for-a-seat)).

The steering rack sits 95 mm further back than I first drew it ([steering](./steering#ackermann-and-rack-position)), which puts it right under the front of the engine. The stock SR20 pan won't clear it. So the engine goes up 20 mm and gets a one-piece pan: shallow at the front to pass over the rack, with the sump at the back.

## Pedals and firewall

The new firewall is one flat wall right across the car, set back round the engine and open at the top up to the hood. The gearbox tunnel is rounded and curves into it. The intake comes off with the engine in the car, once the strut bar is out. The engine comes out with the front end still on, but it has to go up 80 mm first.

The pedals are a hanging Tilton 72-607 set with the master cylinders on the engine side, and the brakes are manual. The gas pedal is a 350Z one, so only wires go through for it. Everything is spaced so I can drive in wide shoes, and there's a rest for my left foot in a pocket beside the clutch.

One steel bracket holds the pedals, the gas pedal and the [steering column](./steering). It bolts to the driver's door post and the toe board, and a bar behind the lower dash panel ties it to the passenger's door post so the wheel doesn't shake at idle. It's drawn, but it doesn't get cut until I have the real column and I've picked the rack.

## Dash, heater and AC

![The dash from the seats, in CAD](/garage/assets/projects/a40-austin/blog/dash/dash-cad.webp "The planned dash, in CAD. The colours and the steering wheel are stand-ins.")

It keeps the original dash, gauge plate and glove box. The gauges are a [screen behind the original plate](./digital-dash), and the heater dials, buttons and key go in the holes that are already in the middle.

The heater and AC are one box on the firewall, hidden behind the ledge under the dash. It uses a Miata blower, heater core and AC core, with three round Miata vents, a hidden outlet for the feet and two short hoses up to the original defrost slots. The ledge moves 50 mm towards the seats to cover it. The wipers go electric, with a Miata motor behind the dash.

The AC compressor and condenser don't have a final spot yet, and the compressor decides how big the alternator has to be.

## Exhaust and intake

The turbo is a BorgWarner EFR 6258 and the downpipe is 3". The turbo sits high on the forward top-mount manifold, on the driver's side. The pipe turns straight down off it with a tight elbow, drops through the frame inside the lower tube, and runs beside the oil pan and bellhousing before it heads back under the floor. It's a close fit to the firewall, manifold, gearbox and pan, so I'll check it on the real parts before welding the pipe.

The rest of the exhaust stays on the driver's side, through a Vibrant 1794 resonator and a Borla 40359 muffler, past the diff and out the back under the fuel tank. Exiting ahead of the rear wheel would be simpler and lighter, but I want the look of a pipe out the back.

The intercooler goes behind the grille, in front of the radiator. I first had it under the nose, but there the pipes ran too close to the front tyres and it hung low. It's an off-the-shelf CX Racing one, picked because it's narrow enough to fit and only covers a small part of the radiator. The pipes come forward from the turbo on the driver's side and go back to the intake on the passenger side, on silicone couplers. The radiator is a Civic half-size aluminium one with a 12 in puller fan. One welded frame holds them all, and the inner wings need holes for the pipes.

## Wheels and suspension

The front tyres sit about {{tyre_poke}} a side further out than the stock tyres, and the inner edge sits further in. That's the biggest fitment risk. They clear with the wheels straight but touch near full lock over bigger bumps, so the steering stops are mandatory. The numbers are in [narrowing and tyre fit](./narrowing-analysis#full-lock-with-full-bump).

At the back, the diff and inner half-shafts now sit between the rails, so the half-shafts need checking through full travel against the rails, crossmembers, exhaust, tank and brake lines. The driveshaft angle is fixed because the diff is sprung: the shaft drops {{shaft_drop}} and steps {{shaft_offset}} sideways over {{shaft_length}}, and the joints see {{ujoint_front}} at the front and {{ujoint_rear}} at the rear. The tunnel leaves room for engine movement, and there's a safety loop at a crossmember.

## Everything else

The tank is a new flat one, about 41 L, in the old spare tyre space with a sealed board over it and the exhaust passing underneath with a heat shield between. The lower boot floor gets cut out for it, and the tank comes out downwards. Brake lines are hard lines along the rails with braided flex at each corner, and the rear flex lines have to take full droop and full bump. The engine harness goes through a bulkhead connector and the body harness runs along the rails, away from the exhaust, with a ground bus on the frame. The battery goes in the boot. Where the seats and belts go is in [seats and seat belts](./seat-belts).

## Still to sort

I went through the whole car in CAD looking for parts that touch. The frame parts fit together and the engine clears the frame by at least 16 mm. These are the ones left:

- The toe board sits right on both rails where they bend, and the body should only touch the frame through its rubber mounts.
- On the passenger's side, the new tunnel runs into the inner seat bolt and the seat belt buckle bar, and the seat itself is too close.
- The downpipe is 6 mm from a leftover piece of the old firewall, and the tail pipe is 5 mm from the rear panel.
- The stock rear fenders overlap the tyres, so the [new ones](./rear-fenders) have to be picked.
- The handbrake lever, catch can, fluid reservoirs and all the lines still need a place in the model.
