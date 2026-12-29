---
title: "Motor selection"
date: 2023-09-08
status: complete
epic: research
updated: 2026-12-29
kind: log
tags: [motor, sr20det]
summary: Why the SR20DET, and what it needs before it goes in.
---

It's an SR20DET, the S13 version with the high-port head. The other engine I seriously looked at was the KA24DE. A Honda K-series was on the list for a while, but it needs a RWD gearbox adapter and custom mounts, and none of that comes in a box.

Why the SR20DET: it's turbo from the factory, about 200 to 220 hp stock, and the bottom end takes a lot more with the right supporting parts. I'm aiming for about 300 whp, with injectors and fuel sized for 350. Everything for it (ECUs, turbos, intercoolers) is out there and well documented from decades of Silvias and 240SXs. And it's compact enough to fit the A40's bay with room for the exhaust.

The gearbox plan has changed since I first wrote this. I was going to use the SR20's own 5-speed, but its third gear doesn't hold up to real boost. Now it's a CD009 6-speed on an adapter, which I've already bought.

It'll run a standalone ECU, a Haltech Nexus S2, from the start (see [wiring](./wiring-overview)), so there's no splicing into a Nissan harness.

## What's changing on it

- **Turbo:** a BorgWarner EFR 6258, twin-scroll, on a top-mount manifold.
- **Intake:** the stock one doesn't fit, because it runs into the right shock tower. I'm welding one in aluminium from bought bends and tube. Its exact shape is still changing.
- **Injectors:** top-feed, on a bought rail. The stock ones are side-feed.
- **Throttle:** drive-by-wire, a Bosch 74 mm run by the Nexus.
- **Oil filter:** moved somewhere it's easy to change.
- **Catch can** for the crankcase breather.

## Before it goes in

1. Basic rebuild: gaskets throughout, check the bores (hone or bore as needed), new head and main bolts.
2. The "dual guide" mod from my old notes. Each rocker sits on a guide at one valve and a plain shim at the other, and the mod swaps the shim for a second guide so the rocker is less likely to fall off at high rpm. I still have to decide if this head needs it.
3. A wideband O2 bung welded into the downpipe.
4. Silicone coolant hoses for all the rubber lines.
5. Standalone ECU and a new engine harness.

Cooling is a Civic half-size aluminium radiator behind the grille, because the A40's opening is small, with a 12 in electric puller fan.
