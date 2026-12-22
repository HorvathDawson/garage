---
title: "Digital dash"
date: 2026-04-16
status: in-progress
epic: fabrication
kind: tutorial
tags: [electronics, dash, raspberry-pi, haltech, can-bus]
summary: A Raspberry Pi 5 dash on a 1920×720 screen: power, boot, the Slint gauges and the splash.
---

The original A40 cluster is coming out. In its place, a Raspberry Pi 5 behind the original bezel runs a Slint dashboard that reads the Haltech Nexus S2 CAN broadcast. If EPAS is fitted, the same Pi also runs the [EPAS CAN gateway](./epas-can-gateway). Sensor wiring is covered in the [wiring overview](./wiring-overview).

## Try it: the dash simulator

This is the real dash app (Slint, compiled to WebAssembly) running on a fake Haltech CAN bus. Turn the key and it boots like the car: the boot logo you picked (the Flying A by default, behind the panel as Plymouth shows it), then the dash app with its needle sweep. A simulated engine then drives a 60 s loop: warm-up, a pull through the gears, cruise with an indicator, braking. Each value goes through the same Haltech frame encoding and decoding as in the car. Untick **Drive cycle** to set values with the sliders, tick **Unplug CAN** to see the needles fade after 0.5 s, and press **Key on** for the needle sweep.

<figure class="wide">
  <iframe src="/garage/assets/projects/a40-austin/blog/dash/demo/index.html" title="A40 dash simulator" loading="lazy" style="width:100%;aspect-ratio:1920/890;border:0;display:block;background:#15130f"></iframe>
  <figcaption>Live dash simulator: turn the key to boot it (about 8 MB). On a phone it shows the dash alone; the corner button goes full screen. The wood panel is the Plus option; it's an overlay in the simulator only, the car has the printed panel instead.</figcaption>
</figure>

The same app runs on a desktop with no hardware:

```bash
cd dash
cargo run                  # Mac / Linux / Windows: dash + controls on the built-in fake Haltech bus
cargo test                 # every Haltech channel round trip, dash mapping, CAN-lost detection
cargo run --bin fake-can -- --log drive.log --seconds 60   # candump log of a drive cycle
./build-web.sh             # rebuild the simulator above
```

On Linux, the real CAN path runs against a fake ECU on a virtual bus:

```bash
./tools/vcan-up.sh                                              # creates vcan0
cargo run --release --features can --bin fake-can -- vcan0 &    # fake Haltech sending live
DASH_CAN=vcan0 cargo run --release --features can               # the dash, exactly as in the car
candump vcan0                                                   # watch the frames
canplayer -I drive.log                                          # or replay a log instead
```

The dash reads the whole Haltech ECU Broadcast CAN Protocol (document v2.0, Nexus firmware 1.25 or later): all 63 frames and every channel in them, in one table in `dash/src/haltech.rs` that both the fake ECU and the dash use. The fake ECU sends what a Nexus on this car would, each frame at its rate in the document.

What the dash takes from it, and what it falls back on if a channel isn't set up in the ECU:

| On the dash | Haltech channel | Fallback |
|---|---|---|
| Tach, speed | RPM (0x360), Vehicle Speed (0x370) | |
| Oil, volts | Oil Pressure (0x361), Battery Voltage (0x372) | |
| Water, oil temp, air temp | Coolant, Oil and Air Temperature (0x3E0) | |
| Boost | Manifold Pressure (0x360) minus Barometric Pressure (0x372) | 101.3 kPa if no baro |
| A/F | Wideband Overall (0x470) × 14.7 | Wideband Sensor 1 (0x368) |
| Fuel | Fuel Level Percentage 0 (0x6F8) | Fuel Level in litres (0x3E2) over the tank size (`TANK_L` in `dash/src/dash.rs`, 43 L until the real tank is measured) |
| Gear | Gear (0x470): 1-10, N, R, P, D | Low byte of Combined Gear (0x370) |
| Oil lamp | Oil Pressure Light (0x3E4) | Also on below 7 psi with the engine running |
| Temp lamp | | Water at 110 °C or more |
| Engine lamp | Check Engine Light (0x3E4), or engine protection active (0x6F3) | |
| Indicators, high beam | Left/Right Indicator and High Beam Light State (0x6F4) | |

The indicator and beam lamps only work if those switches are wired into the Nexus as inputs; otherwise they need a GPIO input on the Pi.

To check the real ECU at milestone 5, decode the bus with the dash's own decoder. It prints every channel, and lists any ID that isn't Haltech's, which catches another device on the bus or a wrong bitrate:

```bash
candump can0 | cargo run --release --bin haltech-decode     # live table, refreshes each second
cargo run --bin haltech-decode -- drive.log                 # or a candump -l log
```

## Bill of materials

<figure>
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-reference.jpeg" alt="A40 Austin Devon dash bezel with dimension reference" />
  <figcaption>A40 dash bezel opening. The 12.3" panel's active area (at least 10.5" × 3.5") has to fill it behind the original trim ring.</figcaption>
</figure>

| Component | Part | Notes |
|---|---|---|
| ECU | Haltech Nexus S2 | CAN broadcast source (`can0`, 1 Mbit/s) |
| Computer | Raspberry Pi 5, 4 GB | Official Active Cooler is required: it throttles fast in a closed dash pod |
| Storage | Freenove M.2 adapter V2 + Crucial 256 GB NVMe | Boots from NVMe |
| CAN | [PiCAN FD Duo Isolated (non-SMPS)](https://copperhilltech.com/pican-fd-duo-board-with-real-time-clock-for-raspberry-pi/) | `can0` Haltech 1 Mbit/s, `can1` Prius EPAS 500 kbit/s (only if EPAS is fitted). Two isolated channels on SPI0 CE0/CE1 |
| Power manager / 5 V supply | Mini-Box DCDC-USB | Ignition-aware shutdown, V(out) jumpered to 5 V (default is 12 V). Only 5 V source: Pi + display ([manual](/garage/assets/projects/a40-austin/blog/dash/PWR-DCDC-USB-manual.pdf)) |
| Display | [Waveshare 12.3-DSI-TOUCH-A](https://www.waveshare.com/wiki/12.3-DSI-TOUCH-A), 1920×720 | DSI ribbon; 5 V ≥ 1 A input |
| Bench PSU | Official Pi 5 27 W USB-C | Desk testing only |

## Power and CAN wiring

The DCDC-USB has one regulated output, V(out), which is set by jumper (12 V, 5 V and others). It also has an unregulated switched Vaux (unused). Its mini-USB port is a configuration interface, not a power output. V(out) is jumpered to 5 V and feeds both the Pi 5 and the display directly.

Power budget at 5 V: Pi 5 at 5 A (25 W) + display ~1-1.5 A (~5-7.5 W) ≈ 33 W. The manual rates the DCDC-USB at 100 W max (limited by its 10 A input fuse), with forced air needed above 40 W, so 33 W is inside the no-fan rating. Regulation is ±2.5%, so the output can sit as low as ~4.9 V, which is why the 5 V leads are short and heavy.

| Run | From → to | Wire / fuse |
|---|---|---|
| Supply | Fuse box constant +12 V → DCDC-USB V(in) | 5 A fuse at the source, 18-14 AWG |
| Ignition sense | Ignition-switched fused circuit → DCDC-USB IGN | Sense line, any gauge |
| Ground | DCDC-USB GND → chassis stud | Same gauge as the supply |
| Pi | DCDC-USB V(out) 5 V → Pi 5 USB-C (pigtail rated for 5 A) | 18 AWG, ≤30 cm |
| Display | DCDC-USB V(out) 5 V → display 5 V/GND (separate pair) | 18-20 AWG, short. This is the display's only feed. Not also from the Pi GPIO 5 V pins, and not 12 V. |
| Shutdown | DCDC-USB PSW → Pi 5 J2 power-button header | 2-wire, verify polarity |
| `can0` | HAT ch0 → Haltech CAN (H, L, CAN ground) | Twisted pair. HAT terminator off (the bus already has two) |
| `can1` (if EPAS) | HAT ch1 → Prius column (H, L, ground) | Twisted pair, ~1-1.5 m, 120 Ω at each end |

Rules:

- V(in) must be constant 12 V: if V(in) is ignition-switched, power vanishes with the key and there's no delayed shutdown.
- Nothing from the 12 V side goes into the HAT: the FD Duo's logic side is powered from the Pi header. Its bus sides are isolated and referenced only to their own bus.
- Fuse check: 33 W at 5 V is about 3 A drawn from 12 V (≈3.3 A at 11.2 V with conversion losses). The 5 A source fuse covers that with margin, and the board's own 10 A fuse is never the limit. The 5 A fuse stays.
- Ventilation: 33 W is under the 40 W forced-air threshold, but mount the DCDC-USB where air can move (open side of the dash, not sealed in a pocket behind it). The manual also requires forced air if the unit runs above 65 °C.
- The Pi sees the DCDC-USB as a non-PD supply, so set `usb_max_current_enable=1` in `config.txt` or `PSU_MAX_CURRENT=5000` in the bootloader EEPROM (provisioning step below). Without it, USB is capped at 600 mA and the Pi warns about the supply.

Shutdown timing: DCDC-USB in Automotive mode, timing preset OFFDELAY 1 min + HARDOFF 1 min:
1. Key off.
2. 1 min later, PSW pulses J2 and the Pi starts a clean shutdown (logind handles the power key).
3. 1 min after the pulse, the DCDC-USB cuts power.

A short key-off (a fuel stop) inside the first minute doesn't reboot the dash. Below 11.2 V the DCDC-USB cuts power early to protect the battery. Bench-test the key-on pulse: if it arrives after the Pi has already booted and shuts it down, ignore the power key for the first ~30 s after boot.

Fallback: if the Pi still reports undervoltage (`vcgencmd get_throttled` non-zero, or the low-voltage warning) with short heavy leads, jumper V(out) back to 12 V and add an automotive 12 → 5.1 V / 5 A buck for the Pi and display.

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-wiring.svg" alt="Dash wiring: constant 12 V with 5 A fuse and ignition sense into the Mini-Box DCDC-USB, its V(out) jumpered to 5 V feeding the Raspberry Pi 5 USB-C and, on a separate pair, the Waveshare display, PSW to the Pi 5 J2 header, PiCAN FD Duo Isolated with can0 to the Haltech Nexus S2 and can1 to the Prius EPAS column" />
  <figcaption>Dash + gateway wiring. Source: <a href="https://github.com/HorvathDawson/garage/blob/main/scripts/a40-dash-wiring.py">scripts/a40-dash-wiring.py</a> (plain Python → SVG).</figcaption>
</figure>

## Hardware assembly

Phase 1, on the bench (official PSU):

1. Fit the NVMe to the Freenove adapter.
2. Fit the Active Cooler (pads on the SoC + PMIC, spring pins, fan lead to the 4-pin JST).
3. Stack the Pi on the adapter with the standoffs. Check that the cooler clears the PCIe ribbon.
4. Connect the PCIe FPC ribbon. Contacts usually face inward, but check the Freenove manual. Seat it flush before closing the latch.
5. Connect the DSI ribbon to the Pi's CAM/DISP 1 connector (verify which one on the board silk).
6. Power the display. On the bench it's fine to use Waveshare's GPIO-pin cable (5 V/GND). In the car it moves to the DCDC-USB 5 V output, so it has one feed only.
7. Power on with the 27 W PSU.

Phase 2, in the car:

1. Seat the FD Duo Isolated on the GPIO header.
2. Wire the power and CAN runs from the table above.
3. Set the DCDC-USB jumpers: Automotive mode, V(out) 5 V (the default is 12 V), OFFDELAY 1 min / HARDOFF 1 min. Power-cycle the DCDC-USB after changing jumpers so the setting takes effect.
4. Before connecting the Pi, measure V(out) with a meter: it must read ~5 V: 12 V on the Pi's 5 V input kills it.
5. Connect the Pi and display, run it under load (e.g. `stress-ng --cpu 4` with the dash up) and measure at the Pi end of the lead: ≥5.0 V. Check `vcgencmd get_throttled` reports `0x0`. If not, shorten/thicken the leads or use the fallback above.
6. With everything powered off, measure CAN_H-CAN_L on each bus: ~60 Ω.

## Flash the OS (Mac)

1. Raspberry Pi Imager → Raspberry Pi OS Lite (64-bit, Trixie). Trixie (Debian 13) replaced Bookworm in Oct 2025; Bookworm is now the legacy image.
2. OS customisation: hostname `dash`, user `sr20`, Wi-Fi (set the country code, or the Wi-Fi stays disabled), SSH on.
3. Flash a microSD, boot, and wait ~90 s.

## Provisioning script (Mac → Pi)

This sets up the overlays, CAN with automatic bus-off restart, a persistent `vcan0` for mock data, and the 5 A supply flag. Pi OS (Bookworm and Trixie) uses NetworkManager and ships without `ifupdown`, so `/etc/network/interfaces.d` is ignored. The CAN interfaces are configured with systemd-networkd instead (NetworkManager leaves CAN alone).

```bash
#!/bin/bash
# setup_dash.sh: run on the Mac
PI="sr20@dash.local"

cat << 'EOF' > payload.sh
#!/bin/bash
set -e
sudo apt-get update
sudo apt-get -y install can-utils

# Overlays: DSI panel, NVMe, PiCAN FD Duo (SPI0 CE0 = can0 IRQ GPIO25, CE1 = can1 IRQ GPIO5, per the Copperhill FD Duo ISO user guide)
CFG=/boot/firmware/config.txt
sudo cp $CFG $CFG.bak
for line in \
  'dtoverlay=vc4-kms-dsi-waveshare-panel-v2,12_3_inch_a_4lane' \
  'dtparam=pciex1' \
  'dtparam=nvme' \
  'dtparam=spi=on' \
  'dtoverlay=mcp251xfd,spi0-0,interrupt=25' \
  'dtoverlay=mcp251xfd,spi0-1,interrupt=5' \
  'usb_max_current_enable=1'
do
  sudo grep -qxF "$line" $CFG || echo "$line" | sudo tee -a $CFG
done

# CAN via systemd-networkd: bitrate + automatic restart after bus-off
sudo tee /etc/systemd/network/80-can0.network > /dev/null << 'NET'
[Match]
Name=can0
[Link]
RequiredForOnline=no
[CAN]
BitRate=1000000
RestartSec=100ms
NET
sudo tee /etc/systemd/network/80-can1.network > /dev/null << 'NET'
[Match]
Name=can1
[Link]
RequiredForOnline=no
[CAN]
BitRate=500000
RestartSec=100ms
NET

# vcan0 for mock data (equivalent of: ip link add dev vcan0 type vcan)
sudo tee /etc/systemd/network/80-vcan0.netdev > /dev/null << 'NET'
[NetDev]
Name=vcan0
Kind=vcan
NET
sudo tee /etc/systemd/network/80-vcan0.network > /dev/null << 'NET'
[Match]
Name=vcan0
[Link]
RequiredForOnline=no
NET

sudo systemctl enable systemd-networkd
sudo reboot
EOF

scp payload.sh $PI:~/payload.sh
ssh -t $PI "chmod +x payload.sh && ./payload.sh"
rm payload.sh
```

After the reboot, check:

```bash
ip -details link show can0          # bitrate 1000000, restart-ms 100
ip -details link show can1          # bitrate 500000, restart-ms 100
candump can0                        # Haltech frames once connected
```

For a one-off `vcan0` without the networkd files: `sudo modprobe vcan && sudo ip link add dev vcan0 type vcan && sudo ip link set vcan0 up`.

`PSU_MAX_CURRENT=5000` (set with `sudo rpi-eeprom-config --edit`) does the same job as `usb_max_current_enable=1` from the EEPROM side. One of the two is enough.

## Move the OS to NVMe

Never `dd` the running SD card: it's a mounted, changing filesystem and the copy can come out corrupt. Use one of these instead:

- Clone the live system safely: with `rpi-clone`, which rsyncs a mounted root (use a fork that supports the Pi 5 and NVMe, for example geerlingguy/rpi-clone, verify it's current): `sudo rpi-clone nvme0n1`.
- Or flash the NVMe directly: from the Mac (Imager + USB-M.2 adapter), then rerun the provisioning script.

Then:

1. `sudo raspi-config` → Advanced → Boot Order → NVMe/USB.
2. Shut down.
3. Remove the SD card.
4. Boot.

## Screen check (framebuffer)

Lite has no desktop, so write pixels straight to the framebuffer:

```bash
cat /dev/urandom > /dev/fb0   # colour snow
cat /dev/zero    > /dev/fb0   # back to black
```

`No space left on device` is the expected result: the stream filled the framebuffer.

## UI framework: Slint

The target is an OEM-style cluster at 60 FPS, with eased needles, a key-on sweep, warning lights and shaded bezels. I compared three stacks:

- **Qt/QML:** the industry standard, but custom shaders and animation are a steep learning curve for one person.
- **Godot:** a 2D game engine with easy tweens and glow, but it needs a Wayland compositor (sway or cage) on the Pi, has no SocketCAN API, and a routine Mesa update in Dec 2026 stopped it starting on Pi 5s.
- **Slint:** a declarative UI toolkit built for embedded dashboards. Its `linuxkms` backend draws straight to the display through DRM/KMS, so there's **no compositor**, and the app is one Rust binary that reads `can0` itself.

Slint it is. It's open source ([GitHub](https://github.com/slint-ui/slint)) and the dash code will be too, so it uses Slint under **GPLv3** (free; the dash source is published alongside). The free Individual licence ([pricing](https://slint.dev/pricing)) would be the option for closed code.

What makes the graphics easy:

- The gauge script's PNG dials and needles drop straight in as `Image` elements; the needle turns with `rotation-angle`, and a one-line `animate` gives the easing.
- The VS Code extension shows a **live preview** of the `.slint` file as you edit.
- The same code runs on the Mac in a normal window (fed from a replay or a slider), and on the Pi full-screen through KMS.

The trade-off: there are no custom shaders, so glows and soft shading are drawn into the PNGs (or use Slint's built-in drop shadows).

The dash only reads `can0`. Steering traffic stays in the separate [gateway service](./epas-can-gateway), a different process, so a dash crash never touches the assist.

## Gauge layout

The panel has five openings: a large centre one and two equal barrel-shaped ones each side. Each side gauge is an analog dial plus a drum-style number window. This table matches what the render script draws:

| Slot | Opening | Analog | Number window | Bands |
|---|---|---|---|---|
| 1 | Far left | Oil pressure, 0-100 psi | Battery volts | Red 0-15 psi (low pressure is what kills the engine) |
| 2 | Inner left | Water, 40-130 °C | Oil temp | Red 110-130 |
| 3 | Centre | Tach, 0-9000 rpm | km/h, and gear above the hub | Red from 7500 |
| 4 | Inner right | Boost, −15 to +30 psi | Air/fuel ratio (wideband) | Red 25-30 psi |
| 5 | Far right | Fuel, E-F | Intake air temp | Amber below 10 % |

Warning lamps are lenses printed on the centre face: indicator arrows either side of the hub, as on the original, and a row of four below the speed (high beam, oil, temperature, engine). The app lights them by drawing the lit lamp sprite over the lens.

Oil pressure warning: use an rpm-dependent threshold, not a fixed number. The rule of thumb is about 10 psi per 1000 rpm. Set the curve from this engine's measured warm baseline and mirror it in the Haltech engine protection.

Boost scale: the scale is linear psi gauge pressure, with no inHg/psi mix: `psi = MAP_kPa_abs / 6.895 − baro_psi` (baro from the ECU, or 14.7). The red band sits above the expected ~18-22 psi target for ~350 whp. Move it to the Haltech overboost cut once the turbo and target are chosen (verify).

Wideband (LSU 4.9) mounting:
- Post-turbo, pre-cat.
- Tip down, at least 10° above horizontal, so condensate can't pool on the element.
- Exhaust gas at the sensor within the LSU 4.9 limit (about 930 °C).
- Heater powered whenever the engine runs.

## Generate gauge art

[scripts/a40-dash-render.py](https://github.com/HorvathDawson/garage/blob/main/scripts/a40-dash-render.py) draws the whole screen in the style of the original A40 instruments: cream faces with printed scales, a squared-off centre dial like the original speedometer, barrel-shaped side gauges with the needle hub at the edge, drum-style number windows like the odometer, and black pressed-steel needles.

```bash
pip install pillow numpy
python3 scripts/a40-dash-render.py          # all three panel options
python3 scripts/a40-dash-render.py plus     # one
# → public/assets/projects/a40-austin/blog/dash/gauges/<layout>/
```

Everything is drawn in screen pixels, in layers, so the Slint app only moves needles and writes numbers:

| File | What it is |
|---|---|
| `faces.png` | 1920×720 static layer: all five faces, scales, number windows, unlit warning lenses. The shadow the panel edge throws onto the faces is baked in. Black outside the openings. |
| `needle_large.png`, `needle_small.png` | Needles pointing up. `manifest.json` gives the hinge point. |
| `shadow_large.png`, `shadow_small.png` | Soft needle shadows, drawn under the needle offset by `shadow_offset`, so the needle looks raised off the face. |
| `cap_large.png`, `cap_small.png` | Hub caps. They don't rotate, so their highlight stays put. |
| `lamp_*.png` | Lit warning lamps (indicators, high beam, oil, temperature, engine) drawn over the lenses. |
| `glass.png` | Faint glass sheen, the top layer. |
| `manifest.json` | Pivots, hinges, needle angles, number-window boxes and lamp positions, all in screen pixels. |

The fonts are bundled in `scripts/fonts` (Jost Medium, a Futura-style face), so the output is the same on any machine. The repo keeps the Plus layout's set (the chosen panel); run the script to regenerate it or render the others.

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/dash/gauges/plus/preview.png" alt="The 1920 by 720 dash screen with demo values: cream period-style faces visible through five openings, black elsewhere" />
  <figcaption>What the screen shows (Plus panel, demo values). Everything outside the openings is hidden by the panel.</figcaption>
</figure>

## Panel options: bigger gauges, same look

The original openings are small: the side gauges are 23 × 39 mm, and their numbers come out about 2.6 mm tall. The screen's active area (292.5 × 109.7 mm) is bigger than the hole group, so a printed copy of the panel can open the holes up and keep the original shape and layout. The panel's outside stays the same size, so it fits the dash the same way.

| Option | Centre opening | Side openings | Side numerals | Centre numerals | Readout digits |
|---|---|---|---|---|---|
| **Stock** (original panel and trim) | 74 × 80 mm | 23 × 39 mm | 2.6 mm | 7.8 mm | 3.1 mm |
| **Plus** (printed panel, ~30 % bigger openings) | 88 × 92 mm (+37 % area) | 31 × 52 mm (+80 %) | 3.6 mm | 9.2 mm | 4.2 mm |
| **Max** (printed panel, openings as big as the screen allows) | 94 × 100 mm (+59 %) | 40 × 66 mm (+194 %) | 4.6 mm | 9.9 mm | 5.3 mm |

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-option-stock.jpg" alt="Mock-up: stock A40 openings, wood panel and chrome trim loop, with the new gauge art behind" />
  <figcaption>Stock: the original panel and chrome trim. Most original look, smallest gauges.</figcaption>
</figure>

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-option-plus.jpg" alt="Mock-up: printed panel with openings about 30 percent larger, same layout and trim shape" />
  <figcaption>Plus: same layout and proportions with about 30 % bigger openings. Still reads as the original at a glance.</figcaption>
</figure>

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-option-max.jpg" alt="Mock-up: printed panel with the largest openings the screen allows, thin webs between gauges" />
  <figcaption>Max: biggest gauges. The wood between the openings drops to about 7 mm, so it reads more like a modern cluster.</figcaption>
</figure>

**Decision (Dec 2026): Plus.** A printed panel with the original layout and about 30 % bigger openings, and a new chrome trim loop. The mock-ups' wood and chrome are rendered and only give a sense of proportion. Making the printed panel:

- **Material:** ASA, or PETG at the least. PLA softens at about 55-60 °C, and a dash top in the sun gets hotter than that.
- **Wood finish:** real wood veneer glued over the print looks most like the original. Hand-grained paint with a clear coat is the cheaper option.
- **Chrome trim:** Stock reuses the original trim. Plus and Max need a new trim loop, because its shape follows the openings. The most period-correct option is polished stainless or aluminium half-round bead bent around a printed former. A printed trim with chrome-effect paint, or a vacuum-metallizing service, also works.
- **Fit to the screen:** the panel's back face should sit within about 1 mm of the screen glass. The baked edge shadow assumes the panel lip sits right over the face, and a bigger gap shows parallax at the edges of the openings.
- **Mounting:** a printed cradle clamps the screen to the back of the panel, so the openings and the art can't drift apart. The art is drawn from the same outlines as the panel CAD, so print the panel from the layout the script used.

## The dash code

The app is in [`dash/`](https://github.com/HorvathDawson/garage/tree/main/dash) in this repo (Rust + Slint, GPLv3):

| File | What it does |
|---|---|
| `ui/layout.slint` | The screen: `faces.png`, five needles, number windows, lamps, glass. Generated from the art's `manifest.json` by `tools/gen_layout.py`, so it always lines up with the art. |
| `ui/needle.slint` | One needle: shadow, needle, hub cap, turned about the pivot with a short ease. Fades when CAN data is stale. |
| `ui/app.slint` | `DashWindow` (the car: just the 1920×720 screen) and `DemoWindow` (screen + test controls). |
| `src/haltech.rs` | The whole Haltech broadcast protocol v2.0: every channel of every frame, encode and decode from one table, with tests. |
| `src/dash.rs` | Which Haltech channel feeds each gauge and lamp, and the fallbacks. |
| `src/sim.rs` | The fake engine and drive cycle. |
| `src/lib.rs` | Fake bus, key-on sweep, the CAN reader thread (`--features can`), and the 60 Hz timer that copies values into the UI. |
| `src/bin/fake-can.rs` | Fake ECU: live on `vcan0`, or a candump log file. |
| `src/bin/haltech-decode.rs` | Prints every Haltech channel from `candump` or a log, for checking the real ECU. |

After changing the art, rerun `python3 scripts/a40-dash-render.py plus` and `python3 dash/tools/gen_layout.py`.

## Build on the Pi + autostart

1. Install Rust and the KMS backend's libraries, copy the code and the art across, and build on the Pi (a few minutes on a Pi 5). `Cargo.lock` pins every crate version:

```bash
sudo apt-get install -y libgbm-dev libinput-dev libudev-dev libxkbcommon-dev libfontconfig-dev
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
# from the Mac, in the garage repo: the code plus the art it points at
rsync -aR --exclude target dash public/assets/projects/a40-austin/blog/dash/gauges/plus sr20@dash.local:~/garage/
cd ~/garage/dash
cargo build --release --features can,slint/backend-linuxkms-libinput,slint/renderer-femtovg
sudo usermod -aG video,render,input sr20
```

`backend-linuxkms-libinput` runs without a seat manager, so the user only needs the `video`, `render` and `input` groups. `renderer-femtovg` draws with the GPU through OpenGL ES. `can` turns on the SocketCAN reader; without it the binary runs the simulator.

2. Create `/etc/systemd/system/dash.service`:

```ini title="/etc/systemd/system/dash.service"
[Unit]
Description=A40 Digital Dash
After=systemd-udev-settle.service plymouth-start.service
Conflicts=getty@tty1.service

[Service]
User=sr20
Environment=SLINT_BACKEND=linuxkms-femtovg
Environment=SLINT_KMS_ROTATION=270
ExecStartPre=+-/usr/bin/plymouth quit --retain-splash
ExecStart=/home/sr20/garage/dash/target/release/a40-dash
Restart=always
RestartSec=1

[Install]
WantedBy=multi-user.target
```

- `SLINT_KMS_ROTATION=270` turns the portrait-native panel to landscape. If it comes out upside down, use `90`. Touch, if ever used, needs a `LIBINPUT_CALIBRATION_MATRIX` udev rule to match.
- `plymouth quit --retain-splash` hands the display over and keeps the crest up until the dash draws, so there's no black flash. `+` runs it as root, and `-` ignores the exit code if Plymouth has already gone.
- A crash or a panic restarts the service after 1 s. Over SSH, `sudo chvt 2` recovers the console if the app was killed with `SIGKILL`.

3. `sudo systemctl daemon-reload && sudo systemctl enable --now dash.service`

## Silent boot with the A40 splash

1. Generate the splash (Mac): [scripts/a40-splash-generator.py](https://github.com/HorvathDawson/garage/blob/main/scripts/a40-splash-generator.py) writes two files:

- `scripts/output/a40-dash/a40-boot-splash-portrait.png` (720×1920, pre-rotated for Plymouth)
- the 1920×720 blog copy below

```bash
python3 scripts/a40-splash-generator.py      # the grille badge; --rotate 270 if it boots upside down
```

<figure>
  <img src="/garage/assets/projects/a40-austin/blog/dash/a40-boot-splash-landscape.png" alt="Boot splash: the A40 Devon grille badge, red 40 fields, blue band and chrome Austin script in a chrome rim" />
  <figcaption>Option: the Devon grille badge (landscape copy; the Pi gets the pre-rotated portrait file).</figcaption>
</figure>

Two more options are in [scripts/a40-boot-emblems/](https://github.com/HorvathDawson/garage/tree/main/scripts/a40-boot-emblems):

- **Spinning Flying A.** Drawn as a vector outline (`flying_a.py`, saved as `flying-a.svg`): a few anchor points read off the bonnet scan (`extract.py` cuts the mascot out of it) joined by smooth curves, sharp only at the wing tips, feet and notch. Then it's made like the casting: extruded 3 mm each side of the centre plane, faces crowned 1.1 mm, every edge rounded 2.4 mm. The finish is a plated casting rather than a perfect mirror: a slow waviness in the surface, a fine plating texture and a thin parting seam round the edges where the die halves met (all in the shader, so they stay on the part as it turns). `render.mjs` renders a 120-frame turn with three.js (supersampled, in a soft-edged studio so the reflections sweep smoothly), and `package.py` turns that into a Plymouth script theme that spins it while the Pi boots.
- **Classic Austin emblem.** The outline is the reference picture's, redrawn as smooth curves (`austin.py`, saved as `austin.svg`). Everything on its face is modelled: layered feathers, the steering-wheel ring and spoke, the rod and collar, the domed base with two scrolls, and a round-profile script. Then it's rendered the same way, as a still.

Both are built as rounded solids from the vector outline (`vector.py`: signed distance field, then marching cubes), so the edges are true curves, with no pixel steps or scan lumps. In the car the screen sits behind the Plus panel, so only the centre opening shows a splash. `package.py` scales both to fit it (500 × 540 px).

```bash
python3 scripts/a40-boot-emblems/flying_a.py && python3 scripts/a40-boot-emblems/austin.py
node scripts/a40-boot-emblems/render.mjs flying-a 120         # one full turn, 50 fps
node scripts/a40-boot-emblems/render.mjs austin 1 200 0        # a still, face on
python3 scripts/a40-boot-emblems/package.py                   # Plymouth theme + blog copies
```

<figure>
  <img src="/garage/assets/projects/a40-austin/blog/dash/a40-boot-flying-a.webp" alt="Boot option: the chrome Flying A mascot spinning, drawn from the bonnet scan" />
  <figcaption>Default splash (Dec 2026): the Flying A, spinning (one turn in 2.4 s, 50 fps).</figcaption>
</figure>

<figure>
  <img src="/garage/assets/projects/a40-austin/blog/dash/a40-boot-splash-austin.png" alt="Boot option: the classic Austin winged wheel and script in chrome" />
  <figcaption>Option: the classic Austin emblem.</figcaption>
</figure>

Step 3 installs the spinning Flying A, the default. For a still instead (the grille badge, or the Austin emblem from `scripts/output/a40-dash/a40-boot-splash-portrait-austin.png`), use step 3's still option.

2. Quiet the kernel: in `/boot/firmware/cmdline.txt` (it must stay one line), change `console=tty1` to `console=tty3`, then append:

```text
quiet splash plymouth.ignore-serial-consoles loglevel=3 logo.nologo vt.global_cursor_default=0
```

3. Install Plymouth and the splash:

```bash
sudo apt-get install -y plymouth plymouth-themes pix-plym-splash
# default, the spinning Flying A. From the Mac: scp -r scripts/output/a40-dash/plymouth/a40-flying-a sr20@dash.local:~
sudo cp -r ~/a40-flying-a /usr/share/plymouth/themes/
sudo plymouth-set-default-theme -R a40-flying-a     # rebuilds the initramfs (~4 MB of frames, 1-2 min)
sudo reboot
```

Still option: copy a portrait PNG (for example `scripts/output/a40-dash/a40-boot-splash-portrait.png`) over the pix theme's splash instead:

```bash
sudo cp /usr/share/plymouth/themes/pix/splash.png /usr/share/plymouth/themes/pix/splash.png.bak   # first time
sudo cp ~/a40-boot-splash-portrait.png /usr/share/plymouth/themes/pix/splash.png
sudo plymouth-set-default-theme -R pix
```

Expected boot: black → spinning Flying A → Plymouth quits → dash needle sweep. To change the splash later, repeat step 3.

## Build milestones and tests

Each milestone ends with a test that has to pass before the next one starts, so a fault shows up where it was introduced, not in the car.

| # | Milestone | Test that has to pass |
|---|---|---|
| 0 | **Dash on the Mac.** `cargo run` in `dash/`, or the simulator above. | Every needle hits min, max and each printed number exactly. The key-on sweep runs. Stale data fades the needles. |
| 1 | **Pi boots the screen.** Trixie on NVMe, panel overlay, `dash.service`. | Splash → needles in under 15 s, measured with a stopwatch from power-on. `systemd-analyze critical-chain` saved for later comparison. Kill the app 5 times (`kill -9`): it's back within 2 s each time. |
| 2 | **CAN on the bench.** FD Duo fitted, `can0`/`can1` up. | Wire `can0` to `can1` with both HAT terminators on (both set to 500 kbit/s for this test) and send in both directions with `cansend`/`candump`: no errors in `ip -s -d link`. Replay a Haltech log into `vcan0`: the dash matches the log values. |
| 3 | **Bench power.** DCDC-USB on a 12 V bench supply, a toggle switch as the ignition. | 5.0-5.25 V at the Pi under `stress-ng`, `vcgencmd get_throttled` = `0x0`. Key off → clean shutdown after 1 min → power cut 1 min later. Key off then on within the first minute: the dash stays up. Drop the supply to 9 V for 1 s (cranking): no reboot, or a clean recovery. |
| 4 | **Read-only root.** Overlay file system on. | Pull the 12 V feed mid-run 20 times: it boots clean every time and no logs are lost from the rw partition. |
| 5 | **Haltech on the bench.** Nexus S2 on a bench harness, CAN broadcast on. | `candump can0 | haltech-decode` shows every channel the ECU sends, and every value on the dash matches the Haltech software's live view (rpm, oil pressure, coolant, MAP, AFR, IAT, battery, speed, fuel, gear, lamps). Unplug `can0`: needles fade within 0.5 s, and recover when it's plugged back in. |
| 6 | **Gateway on the bench** (if EPAS). Column on its own 12 V supply and IG wake. | Assist changes with spoofed speed. With no frames for the first 20 s after IG on, the column gives fixed assist and logs no latched fault. Pull `can1` at simulated speed: no latched fault, and it fails to manual. |
| 7 | **In the car, parked.** Panel and screen fitted, harness connected. | 50 key cycles, including short ones: dash up every time. Daylight: readable at noon with the sun on the dash. Night: dims with the headlight switch. Lamps match the real indicators and beam. |
| 8 | **Driving.** | Speed within 2 % of a phone GPS at a steady 50 and 100 km/h. Oil pressure warning curve checked against the warm baseline. 1 h in summer sun: no thermal throttling (`vcgencmd get_throttled`), panel and DCDC-USB under their limits. |

## Hardening for the car (Dec 2026 review)

An independent review of this post found the items below. The bring-up steps above already include the quick fixes (can1 interrupt on GPIO5, Trixie, `RequiredForOnline=no`, `--retain-splash`, and the move from Godot + sway to Slint on KMS, below). These are the bigger ones, in priority order:

1. **Read-only root.** A master-switch cut, a cranking brown-out or the DCDC-USB's 11.2 V cut-off all drop power with no shutdown. Turn on raspi-config → Performance → **Overlay File System** once the dash works, and keep logs on a separate rw partition or in RAM.
2. **Freeze the software.** A routine Mesa 26.2 update on 4 Dec 2026 stopped Godot 4.7.2 starting on Pi 5s ([forum thread](https://forum.godotengine.org/t/godot-4-7-2-stopped-working-on-raspberry-pi-5-after-standard-pi-software-updates/148084)), and Slint's GPU renderer uses the same Mesa. Commit `Cargo.lock`, `apt-mark hold` the Mesa packages, never `apt upgrade` in the car, and test updates on the bench against a backup image.
3. **Know the real key state.** If the key comes back on between the shutdown pulse and the halt, the Pi halts anyway and the dash stays dark until the next key cycle. Wire IGN to a GPIO through an opto, set `HandlePowerKey=ignore` in logind, and have a small service shut down only when IGN is off (and reboot instead if it came back on). This also covers the "ignore the power key for 30 s after boot" case.
4. **Stale-data indicator.** Done in the app: if no Haltech frame arrives for 500 ms, the needles go grey, so a dead bus can't look like a dead engine.
5. **Heat and light.** The panel is rated 0-60 °C and the DCDC-USB wants to stay under 65 °C; a sunny dash pod exceeds both. Vent the pod, log `vcgencmd measure_temp` and the throttle flags, and soak-test at 50 °C. Waveshare gives no brightness figure, so check daylight readability in the bezel, and dim at night from the headlight switch or a light sensor via `/sys/class/backlight/*`.
6. **Supply margin.** ±2.5 % regulation means "5 V" can be 4.875 V before cable drop. The DCDC-USB output can be set over USB in 0.25 V steps: set **5.25 V** (the top of the display's 4.75-5.25 V range) and confirm ≥5.0 V at the Pi under load.
7. **Logging.** `candump -l` (or the sidecar) to the rw partition with rotation, plus a battery on the Pi 5's RTC header (J5) so log timestamps are right.
8. **Boot time.** NVMe-first `BOOT_ORDER=0xf416`, `disable_splash=1`, disable cloud-init and the wait-online services, Wi-Fi off in the car. Measure with `systemd-analyze critical-chain`.
9. **Steering gateway stays on the Pi.** The FD Duo's second channel is all it needs. The Pi takes 10-20 s to boot, so the column sees no frames for that long after key-on: with no frames it gives fixed assist, which is fine at parking speed. Bench-test that it doesn't latch a fault. Keep the gateway out of the dash's way: its own service started early, a CPU core to itself and real-time priority (see the [gateway post](./epas-can-gateway)).

## Software stack options (same hardware)

| Stack | Boot to needles | Effort for one person | Notes |
|---|---|---|---|
| Pi OS Lite + sway + Godot (previous plan) | ~10-15 s | Lowest: tweens, glow, mock data on the Mac | Needs a compositor and a CAN sidecar; Mesa updates have broken it. |
| Pi OS Lite + cage + Godot | ~same | Same | cage is a single-app kiosk compositor: simpler than sway. |
| Pi OS Lite + Qt Quick on eglfs | ~5-8 s | Steeper (QML, shaders) | Draws straight to DRM/KMS with no compositor. What many production clusters use. LGPL. |
| **Pi OS Lite + Slint (linuxkms)** (chosen) | ~5-8 s | Medium (Rust, declarative UI with live preview) | Direct KMS, one binary that reads CAN itself, built for embedded dashboards. Free under GPLv3 (the dash is open source). |
| Buildroot / Yocto image + any of the above | ~3-5 s | High | Only worth it if boot time still matters after the steps above. |

Boot times are rough estimates, not measured on this Pi.

**Decision (Dec 2026):** Slint on linuxkms, with the EPAS gateway kept on the Pi as its own service, on Raspberry Pi OS Lite (64-bit, Trixie) made read-only. The dash code is open source under GPLv3.
