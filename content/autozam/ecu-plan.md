---
title: "Standalone ECU plan"
date: 2026-12-21
status: planning
category: mod
kind: log
mileage_km:
cost:
parts: [wideband sensor and gauge (bought)]
service: []
tags: [engine, ecu, haltech, sensors, wiring]
summary: Fit and test every sensor on the stock ECU first, then buy the Nexus.
---

The plan is a Haltech Nexus S2 on the F6A. It's the cheap end of Haltech's range but it has what this engine needs: four injector and four ignition outputs, a 4 bar MAP sensor inside the box and a wideband controller built in.

I'm not buying the ECU first. Every sensor goes on the car and gets checked against the stock ECU, a multimeter and a scope while the car still runs the way it does now. When the Nexus goes in, the sensors and the wiring are already known to be good, so if something is wrong it's the ECU or the base map, not a bad sensor.

## What it needs

**Trigger.** The F6A times off a sensor in the distributor, driven by the cam. That's fine for a stock ECU but too sloppy for coil-on-plug. It gets:

- a missing-tooth wheel on the crank pulley (36-1 or 12-1) and a Hall or VR sensor on a bracket off the block
- a cam sync. Either keep the distributor body as a one-pulse-per-cycle sensor, or put a single tooth on a cam pulley with its own sensor. Without one the Nexus can only run wasted spark and batch fire.

**Ignition.** Coil-on-plug coils from a Suzuki K6A, which are the same family of three-cylinder engine. I want the ones with the igniter built in so the Nexus can drive them directly. Part number and fit on the F6A head still to check. Then the plug leads are gone, and if I keep the distributor its only job is the cam signal.

**Fuel.** The stock injectors stay for now. I need their flow and dead times for the map, which means measuring them or finding the data. A fuel pressure sensor on the rail so the ECU and I can see it.

**Air and load.**

- MAP: inside the Nexus. One hose from the plenum to the box.
- Intake air temperature: a fast open-element sensor after the intercooler, close to the throttle.
- Throttle position: the stock sensor if it reads cleanly across its whole sweep, otherwise a new one.
- Idle air: the stock idle valve if the Nexus can drive it, otherwise a cable throttle with a set idle screw.

**Boost.** A three-port boost control solenoid (a MAC valve or similar) between the turbo's compressor outlet and the wastegate actuator. The Nexus runs it closed-loop off MAP.

**Temperatures and pressures.**

- Coolant temperature: a new two-wire sensor for the ECU. The gauge keeps its own.
- Oil pressure and oil temperature, so it can warn me and cut boost.
- Exhaust gas temperature is nice to have, not needed.

**Wideband.** Already bought, not fitted. The bung goes in the downpipe at least a hand's width after the turbo, sensor angled up so condensation runs off it. Until the Nexus is in it runs off its own gauge. After that the Nexus can run the sensor itself.

**Everything else.**

- Flex fuel sensor: only if I want E85. Not planned.
- Speed: the stock speed sensor into a Nexus input so boost and launch can use it.
- Fuel pump and fan relays switched by the ECU.
- A new engine harness, so I'm not trusting thirty-year-old wiring.

## Order

The [new hoses](./seals-and-hoses) go on first, since the engine has to run for most of this.

1. Wideband in, reading on its own gauge.
2. Crank wheel, crank sensor and cam sync fitted. Check the signals on a scope with the engine cranking.
3. IAT, coolant, oil, fuel pressure and TPS fitted. Check each one's reading against a known temperature or pressure.
4. Boost solenoid plumbed in, but left open.
5. Coils on the bench, firing off a test lead.
6. Harness built.
7. Buy the Nexus, base map, start it, then tune it on the dyno or on the road with the wideband.
