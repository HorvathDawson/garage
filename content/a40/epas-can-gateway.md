---
title: "EPAS CAN gateway"
date: 2026-05-18
updated: 2026-12-31
status: in-progress
epic: design
kind: reference
tags: [electronics, can-bus, epas, steering, raspberry-pi, safety]
summary: How the dash Pi will feed the BRZ steering column the engine and road speed it needs, and how it fails safe.
---

The steering column is a 2013 on Subaru BRZ one with electric assist ([steering](./steering)). In a BRZ its computer reads engine and road speed off the car's CAN bus. With no messages it's reported to fall back to one fixed, light level, the assist it gives at 62 mph. To get more help when parking and less on the highway, it has to see the messages a BRZ would send. The dash Pi reads the Haltech broadcast and sends them on a second, isolated bus.

None of this has been tried on a bare column yet.

The dash is a UI and the gateway is part of the steering, so they share a Pi and a power supply but nothing else.

| Item | Dash | Gateway |
|---|---|---|
| Failure mode | Black screen | Change in steering assist |
| Stack | Slint (linuxkms), Plymouth | Small C/Python service, systemd, SocketCAN |
| Buses | `can0` read-only | `can0` in, `can1` out |

## Architecture

| Bus | Bitrate | Node(s) | Pi role | Termination |
|---|---|---|---|---|
| `can0` | 1 Mbit/s | Haltech Nexus S2 (+ any Haltech devices) | Listen: rpm (0x360), vehicle speed (0x370) | The Haltech bus already has two terminators. Don't add a third: HAT ch0 jumper off, ~60 Ω measured across CAN_H/L with power off. |
| `can1` | 500 kbit/s | BRZ steering computer only | Transmit: engine and road speed (below). Listen: 0x370 | 120 Ω at the HAT (ch1 jumper on; solder a 2-pin header to JP2 first, the board ships without one) and 120 Ω at the column, unless its ECU already has one. Measure: ~60 Ω total with power off. |

Hardware: a PiCAN FD Duo Isolated (non-SMPS), with two MCP2518FD controllers on SPI0 CE0/CE1, each channel galvanically isolated. Power and the wiring diagram are in the [digital dash post](./digital-dash).

Why isolation? A non-isolated transceiver tolerates a few volts of common-mode offset, so a few hundred mV of ground difference won't damage it. Isolation is there for these reasons:
- It stops ground-loop current and alternator/motor noise between the Pi supply, the Haltech ground and the column ground.
- It keeps a wiring fault on one bus from reaching the Pi or the other bus.

This only works if each isolated side is referenced to its own bus. Never wire the DCDC 12 V or the Pi supply ground into the HAT's bus-side terminals, because that bypasses the isolation.

## What the column wants

These come from other people's work, listed at the end of this section. IDs are 11-bit, bytes count from 0, and the low byte comes first.

| ID | Every | What it carries | From Haltech |
|---|---|---|---|
| 0x140 | 10 ms | Engine speed: the low 14 bits of bytes 2 and 3, 1 rpm/bit | 0x360 bytes 0–1, 1 rpm/bit |
| 0x141 | 10 ms | Engine torque, and engine speed again | rpm, torque fixed |
| 0x142 | 10 ms | Engine torque and throttle | fixed |
| 0x018 | 10 ms | Steering angle | fixed at centre |
| 0x0D1 | 20 ms | Road speed: bytes 0 and 1, 0.0565 km/h per bit | 0x370 bytes 0–1, 0.1 km/h per bit |
| 0x0D4 | 20 ms | Four wheel speeds, same scale | road speed, four times |

- **The first four rows** are all that one published [Arduino sketch](https://github.com/omowanai/2016-FRS-CANBUS-STEERING-) sends, described as switching on the steering in a 2016 FR-S. It went in through the car's OBD plug, so the car's other computers may have been helping.
- **Road speed isn't in that sketch.** It should be what changes the assist, but I found no test of it on a bare column.
- **The column answers on 0x370.** In recordings of a 2019 BRZ, bytes 2 and 3 read `23 01` with the engine off and `00 00` about 0.4 s after engine speed passes 500 rpm. I read that as "ready to assist", so it's the thing to watch on the bench.
- **If four messages aren't enough,** 0x361 is next. It carries an engine running flag that changes at about the same time.
- **The steering angle sensor** is a separate part on these cars. I don't know yet if the computer needs a real angle to give assist, or if a fixed one will do.

One builder replayed 18 recorded messages at a bare column and saw no change, and I found no fix posted. So this gets proven on the bench before the car depends on it.

Sources: the sketch above, [raw logs from a 2019 BRZ](https://github.com/entitledosprey/brz-canbus), [timurrrr's ID list](https://github.com/timurrrr/RaceChronoDiyBleDevice/blob/master/can_db/ft86.md) and a [Pro-Touring thread](https://www.pro-touring.com/threads/130064-Toyota-FRS-Electric-Power-Steering-in-an-A-Body), which also has the plug wiring: A15 pin 1 is CAN high, pin 7 CAN low and pin 6 switched 12 V. A14 is battery power and ground.

## Safety requirements

These come before writing any code.

1. The ignition wake is hard-wired. The steering computer has its own switched 12 V pin. Feed it from an ignition-switched fused circuit ([wiring overview](./wiring-overview)).
2. Speed comes from a wheel or driveshaft speed sensor into the Nexus (→ 0x370). GPS is not acceptable. A GPS dropout reads 0 km/h, which gives parking-level assist at speed.
3. Loss policy (gateway side):
   - If the Haltech speed is stale (for example more than 200 ms), hold the last speed.
   - If it stays stale, ramp toward a high-speed, low-assist value.
   - Never ramp toward 0.
   - Rate-limit the speed sent to the column to what the car can physically do (for example 1 g, about 35 km/h per second).
4. Every fault fails to manual steering: the column keeps its mechanical shaft; the motor only adds torque through a worm gear. Losing 12 V, CAN, the gateway or the column ECU leaves unassisted steering through the same shaft, heavier but connected. Bench check: with the column unpowered, turn the input shaft by hand and confirm it turns freely through the motor gear with no binding.
5. Column behaviour when frames stop is unknown: it may hold, fall back to fixed assist, drop assist, or latch a DTC until a key cycle. Bench-test pulling `can1` and `can0` at different simulated speeds before the car moves.
6. Keep the service alive:
   - `restart-ms` (or the networkd `RestartSec`) on `can0` and `can1`, so bus-off recovers on its own.
   - systemd unit with `Restart=always`, `RestartSec=200ms`, `StartLimitIntervalSec=0` (never gives up), and `WatchdogSec=` with `sd_notify` from the main loop.
   - Hardware watchdog: `RuntimeWatchdogSec=` in `/etc/systemd/system.conf`, so a hung kernel reboots.
   - Start early in boot: depend only on the CAN interfaces, not on the dash, network-online or the user session.
   - Keep it off the dash's CPU: reserve core 3 with `isolcpus=3` in `cmdline.txt`, and in the unit set `CPUAffinity=3`, `CPUSchedulingPolicy=fifo`, `CPUSchedulingPriority=50`. The dash and everything else run on cores 0-2.
7. **The gateway stays on the Pi** (owner decision, Dec 2026): the FD Duo's two channels cover it. For the 10-20 s after key-on while the Pi boots, the column sees no frames and gives its fixed assist. A small dual-CAN microcontroller (Teensy 4.x, STM32) is the fallback only if the bench shows the column latching a DTC when frames arrive late.

## Status

| Item | State |
|---|---|
| Architecture (dual bus, isolated HAT) | Locked |
| Hardware (PiCAN FD Duo Isolated, DCDC-USB with V(out) jumpered to 5 V, Pi 5) | On hand / specified |
| Message IDs and scaling | Found online for the BRZ and FR-S. Not tested on a bare column |
| Column | Not bought |
| Code | Not written |
| Bench rig | Not built |
| In car | Not done |

Bench test plan:
1. FD Duo on the Pi, with a replayed Haltech log on `can0`.
2. The column and its steering computer on `can1`, with their own 12 V supply, motor fuse and ignition feed.
3. Measure the termination on both buses.
4. With no messages, turn the shaft and feel for the fixed assist. Log 0x370.
5. Send the four engine and angle messages and watch for 0x370 to change. If it doesn't, add 0x361.
6. Add road speed and check that the assist changes with it.
7. Run the loss tests from item 5 above.
