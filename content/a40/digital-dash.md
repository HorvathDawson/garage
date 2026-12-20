---
title: "Digital Dash"
date: 2026-04-16
status: in-progress
epic: fabrication
kind: tutorial
tags: [electronics, dash, raspberry-pi, haltech, can-bus]
---

The original A40 cluster is coming out. In its place, a Raspberry Pi 5 behind the original bezel runs a Slint dashboard that reads the Haltech Nexus S2 CAN broadcast. If EPAS is fitted, the same Pi also runs the [EPAS CAN gateway](./epas-can-gateway). Sensor wiring is covered in the [wiring overview](./wiring-overview).

<figure>
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-reference.jpeg" alt="A40 Austin Devon dash bezel with dimension reference" />
  <figcaption>A40 dash bezel opening. The 12.3" panel's active area (at least 10.5" × 3.5") has to fill it behind the original trim ring.</figcaption>
</figure>

## Bill of materials

| Component | Part | Notes |
|---|---|---|
| ECU | Haltech Nexus S2 | CAN broadcast source (`can0`, 1 Mbit/s) |
| Computer | Raspberry Pi 5, **4 GB** | Official Active Cooler is required: it throttles fast in a closed dash pod |
| Storage | Freenove M.2 adapter V2 + Crucial 256 GB NVMe | Boots from NVMe |
| CAN | [PiCAN FD Duo Isolated (non-SMPS)](https://copperhilltech.com/pican-fd-duo-board-with-real-time-clock-for-raspberry-pi/) | `can0` Haltech 1 Mbit/s, `can1` Prius EPAS 500 kbit/s (only if EPAS is fitted). Two isolated channels on SPI0 CE0/CE1 |
| Power manager / 5 V supply | Mini-Box DCDC-USB | Ignition-aware shutdown, V(out) jumpered to **5 V** (default is 12 V). Only 5 V source: Pi + display ([manual](/garage/assets/projects/a40-austin/blog/dash/PWR-DCDC-USB-manual.pdf)) |
| Display | [Waveshare 12.3-DSI-TOUCH-A](https://www.waveshare.com/wiki/12.3-DSI-TOUCH-A), 1920×720 | DSI ribbon; 5 V ≥ 1 A input |
| Bench PSU | Official Pi 5 27 W USB-C | Desk testing only |

## Power and CAN wiring

The DCDC-USB has **one** regulated output, V(out), which is set by jumper (12 V, 5 V and others). It also has an unregulated switched **Vaux** (unused). Its mini-USB port is a **configuration interface, not a power output**. V(out) is jumpered to **5 V** and feeds both the Pi 5 and the display directly.

Power budget at 5 V: Pi 5 at 5 A (25 W) + display ~1-1.5 A (~5-7.5 W) ≈ **33 W**. The manual rates the DCDC-USB at 100 W max (limited by its 10 A input fuse), with forced air needed above 40 W, so 33 W is inside the no-fan rating. Regulation is ±2.5%, so the output can sit as low as ~4.9 V, which is why the 5 V leads are short and heavy.

| Run | From → to | Wire / fuse |
|---|---|---|
| Supply | Fuse box **constant** +12 V → DCDC-USB V(in) | **5 A fuse at the source**, 18-14 AWG |
| Ignition sense | Ignition-switched fused circuit → DCDC-USB IGN | Sense line, any gauge |
| Ground | DCDC-USB GND → chassis stud | Same gauge as the supply |
| Pi | DCDC-USB V(out) 5 V → Pi 5 USB-C (pigtail rated for 5 A) | 18 AWG, ≤30 cm |
| Display | DCDC-USB V(out) 5 V → display 5 V/GND (separate pair) | 18-20 AWG, short. **This is the display's only feed.** Not also from the Pi GPIO 5 V pins, and not 12 V. |
| Shutdown | DCDC-USB PSW → Pi 5 **J2** power-button header | 2-wire, verify polarity |
| `can0` | HAT ch0 → Haltech CAN (H, L, CAN ground) | Twisted pair. HAT terminator **off** (the bus already has two) |
| `can1` (if EPAS) | HAT ch1 → Prius column (H, L, ground) | Twisted pair, ~1-1.5 m, 120 Ω **at each end** |

Rules:

- **V(in) must be constant 12 V.** If V(in) is ignition-switched, power vanishes with the key and there's no delayed shutdown.
- **Nothing from the 12 V side goes into the HAT.** The FD Duo's logic side is powered from the Pi header. Its bus sides are isolated and referenced only to their own bus.
- **Fuse check:** 33 W at 5 V is about 3 A drawn from 12 V (≈3.3 A at 11.2 V with conversion losses). The 5 A source fuse covers that with margin, and the board's own 10 A fuse is never the limit. The 5 A fuse stays.
- **Ventilation:** 33 W is under the 40 W forced-air threshold, but mount the DCDC-USB where air can move (open side of the dash, not sealed in a pocket behind it). The manual also requires forced air if the unit runs above 65 °C.
- The Pi sees the DCDC-USB as a non-PD supply, so set `usb_max_current_enable=1` in `config.txt` or `PSU_MAX_CURRENT=5000` in the bootloader EEPROM (provisioning step below). Without it, USB is capped at 600 mA and the Pi warns about the supply.

**Shutdown timing.** DCDC-USB in **Automotive mode**, timing preset **OFFDELAY 1 min + HARDOFF 1 min**:
1. Key off.
2. 1 min later, PSW pulses J2 and the Pi starts a clean shutdown (logind handles the power key).
3. 1 min after the pulse, the DCDC-USB cuts power.

A short key-off (a fuel stop) inside the first minute doesn't reboot the dash. Below 11.2 V the DCDC-USB cuts power early to protect the battery. **Bench-test the key-on pulse:** if it arrives after the Pi has already booted and shuts it down, ignore the power key for the first ~30 s after boot.

**Fallback:** if the Pi still reports undervoltage (`vcgencmd get_throttled` non-zero, or the low-voltage warning) with short heavy leads, jumper V(out) back to 12 V and add an automotive 12 → 5.1 V / 5 A buck for the Pi and display.

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-wiring.svg" alt="Dash wiring: constant 12 V with 5 A fuse and ignition sense into the Mini-Box DCDC-USB, its V(out) jumpered to 5 V feeding the Raspberry Pi 5 USB-C and, on a separate pair, the Waveshare display, PSW to the Pi 5 J2 header, PiCAN FD Duo Isolated with can0 to the Haltech Nexus S2 and can1 to the Prius EPAS column" />
  <figcaption>Dash + gateway wiring. Source: <a href="https://github.com/HorvathDawson/portfolio-website/blob/master/scripts/a40-dash-wiring.py">scripts/a40-dash-wiring.py</a> (WireViz).</figcaption>
</figure>

## Hardware assembly

**Phase 1: bench** (official PSU)

1. Fit the NVMe to the Freenove adapter.
2. Fit the Active Cooler (pads on the SoC + PMIC, spring pins, fan lead to the 4-pin JST).
3. Stack the Pi on the adapter with the standoffs. Check that the cooler clears the PCIe ribbon.
4. Connect the PCIe FPC ribbon. Contacts usually face inward, but check the Freenove manual. Seat it flush before closing the latch.
5. Connect the DSI ribbon to the Pi's CAM/DISP 1 connector (verify which one on the board silk).
6. Power the display. On the bench it's fine to use Waveshare's GPIO-pin cable (5 V/GND). In the car it moves to the DCDC-USB 5 V output, so it has one feed only.
7. Power on with the 27 W PSU.

**Phase 2: car**

1. Seat the FD Duo Isolated on the GPIO header.
2. Wire the power and CAN runs from the table above.
3. Set the DCDC-USB jumpers: Automotive mode, **V(out) 5 V** (the default is 12 V), OFFDELAY 1 min / HARDOFF 1 min. Power-cycle the DCDC-USB after changing jumpers so the setting takes effect.
4. **Before connecting the Pi, measure V(out) with a meter: it must read ~5 V.** 12 V on the Pi's 5 V input kills it.
5. Connect the Pi and display, run it under load (e.g. `stress-ng --cpu 4` with the dash up) and measure at the Pi end of the lead: **≥5.0 V**. Check `vcgencmd get_throttled` reports `0x0`. If not, shorten/thicken the leads or use the fallback above.
6. With everything powered off, measure CAN_H-CAN_L on each bus: ~60 Ω.

## Flash the OS (Mac)

1. Raspberry Pi Imager → **Raspberry Pi OS Lite (64-bit, Trixie)**. Trixie (Debian 13) replaced Bookworm in Oct 2025; Bookworm is now the legacy image.
2. OS customisation: hostname `dash`, user `sr20`, Wi-Fi (set the **country code**, or the Wi-Fi stays disabled), SSH on.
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

**Never `dd` the running SD card**: it's a mounted, changing filesystem and the copy can come out corrupt. Use one of these instead:

- **Clone the live system safely** with `rpi-clone`, which rsyncs a mounted root (use a fork that supports the Pi 5 and NVMe, for example geerlingguy/rpi-clone, **verify** it's current): `sudo rpi-clone nvme0n1`.
- **Or flash the NVMe directly** from the Mac (Imager + USB-M.2 adapter), then rerun the provisioning script.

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

The bezel has five openings: a large centre hole and two equal small holes on each side. The small ones are **composite gauges**: an analog dial plus a digital window. This table matches what the generator script draws:

| Slot | Bezel hole | Analog | Digital window | Bands |
|---|---|---|---|---|
| 1 | Far left | Oil pressure, 0-100 psi | Battery V | **Red 0-15 psi** (low pressure is what kills the engine) |
| 2 | Inner left | Coolant, 40-130 °C | Oil temp | Blue 40-60, red 110-130 |
| 3 | Centre | Tach, 0-9000 rpm | km/h + gear | Red from 7500 |
| 4 | Inner right | Boost, −15 to +30 psi | AFR (wideband) | Blue vacuum, red 25-30 psi |
| 5 | Far right | Fuel, E-F | **IAT** | Amber below 10 % |

Warning icons sit as an overlay above the gauges: indicators, high beam, CEL, low oil pressure, overheat and high IAT.

**Oil pressure warning.** Use an rpm-dependent threshold, not a fixed number. The rule of thumb is about 10 psi per 1000 rpm. Set the curve from this engine's measured warm baseline and mirror it in the Haltech engine protection.

**Boost scale.** The scale is linear psi gauge pressure, with no inHg/psi mix: `psi = MAP_kPa_abs / 6.895 − baro_psi` (baro from the ECU, or 14.7). The red band sits above the expected ~18-22 psi target for ~350 whp. Move it to the Haltech overboost cut once the turbo and target are chosen (verify).

**Wideband (LSU 4.9) mounting:**
- Post-turbo, pre-cat.
- Tip down, **at least 10° above horizontal**, so condensate can't pool on the element.
- Exhaust gas at the sensor within the LSU 4.9 limit (**about 930 °C**).
- Heater powered whenever the engine runs.

## Generate gauge assets

[scripts/a40-gauge-placeholders.py](https://github.com/HorvathDawson/portfolio-website/blob/master/scripts/a40-gauge-placeholders.py) draws the dial faces, the needles, a preview and `gauges_manifest.json` (pivots, sweeps, formulas, window anchors, panel placement), and prints the numbers used in the Slint code below.

```bash
pip install pillow ezdxf
python3 scripts/a40-gauge-placeholders.py
# → public/assets/projects/a40-austin/blog/dash/gauges/
```

It runs on any machine: the fonts are bundled in `scripts/fonts` (Jost Medium for the Futura-style numerals, DejaVu Sans Mono for the Menlo-style readouts), so the output is the same everywhere.

> **Art status:** the gauge PNGs and `gauges_manifest.json` were regenerated with the bundled fonts (Oct 2026) and match the layout table above: oil band at the low end, boost −15 to +30 psi, IAT in slot 5. The bezel fit-check below still shows the previous art revision.

<figure class="wide">
  <img src="/garage/assets/projects/a40-austin/blog/dash/gauges/dashboard_preview.png" alt="Mockup of the A40 digital cluster: centre tach flanked by four pill gauges" />
  <figcaption>Cluster mockup with demo values (current art).</figcaption>
</figure>

<figure>
  <img src="/garage/assets/projects/a40-austin/blog/dash/dash-gauge-layout.jpg" alt="Generated cluster artwork overlaid on the scanned A40 dash bezel for fit-check" />
  <figcaption>Fit-check: generated artwork on the scanned bezel mesh (previous art revision).</figcaption>
</figure>

## Build the UI in Slint

**Project** (Rust, on the Mac first):

```bash
cargo new a40-dash && cd a40-dash
cargo add slint socketcan
cargo add --build slint-build
mkdir ui && cp -r <repo>/public/assets/projects/a40-austin/blog/dash/gauges ui/
```

```rust title="build.rs"
fn main() { slint_build::compile("ui/dash.slint").unwrap(); }
```

**One gauge component.** Each dial is its face image plus a needle image turned about the dial pivot. `s` is the gauge's scale on the 1920×720 screen; the hinge is the needle's pivot inside its own PNG (the script prints it as a negative offset).

```slint title="ui/gauge.slint"
export component Gauge {
    in property <image> face;
    in property <image> needle;
    in property <float> s: 1.0;
    in property <length> pivot-x;   // dial pivot in the face PNG
    in property <length> pivot-y;
    in property <length> hinge-x;   // needle hinge in the needle PNG
    in property <length> hinge-y;
    in property <angle> angle;      // 0 = up, clockwise positive
    in property <bool> stale;       // no CAN data: grey the needle
    width: face.width * 1px * s;
    height: face.height * 1px * s;

    Image { source: face; width: parent.width; height: parent.height; }
    Image {
        source: needle;
        x: (pivot-x - hinge-x) * s;
        y: (pivot-y - hinge-y) * s;
        width: needle.width * 1px * s;
        height: needle.height * 1px * s;
        rotation-origin-x: hinge-x * s;
        rotation-origin-y: hinge-y * s;
        rotation-angle: angle;
        opacity: stale ? 0.3 : 1.0;
        animate rotation-angle { duration: 60ms; easing: ease-out; }
    }
}
```

**Numbers from the script:**

| Gauge | Face | Pivot (in face) | Needle | Hinge (in needle) |
|---|---|---|---|---|
| Tach | center_tach.png 1200×1320 | (600, 660) | needle_long.png | (40, 561) |
| Oil, Boost (side = right) | pill_*.png 520×900 | (130.4, 450) | needle_short.png | (16, 243) |
| Coolant, Fuel (side = left) | pill_*.png 520×900 | (389.6, 450) | needle_short.png | (16, 243) |

Angles, where `t = (v − min) / (max − min)`:
- Tach: `-135 + 270 * (rpm / 9000)`
- Oil, Boost: `108 - 66 * t`
- Coolant, Fuel: `-108 + 66 * t`

**Main window.** Top-left positions and scales on the 1920×720 screen:

| Gauge | Position | Scale |
|---|---|---|
| Oil | (−54.5, 18) | 0.760 |
| Coolant | (306.5, 18) | 0.760 |
| Tach | (676.5, 48) | 0.472 |
| Boost | (1218.5, 18) | 0.760 |
| Fuel | (1579.5, 18) | 0.760 |

```slint title="ui/dash.slint (tach shown; the four pills follow the same pattern)"
import { Gauge } from "gauge.slint";

export component Dash inherits Window {
    width: 1920px; height: 720px;
    background: black;
    in property <float> rpm;
    in property <bool> stale;

    Gauge {
        x: 676.5px; y: 48px; s: 0.472;
        face: @image-url("gauges/center_tach.png");
        needle: @image-url("gauges/needle_long.png");
        pivot-x: 600px; pivot-y: 660px; hinge-x: 40px; hinge-y: 561px;
        angle: (-135 + 270 * rpm / 9000) * 1deg;
        stale: root.stale;
    }
}
```

Check the image names against `gauges_manifest.json`. The key-on sweep is a `Timer` (or a state with `animate`) that drives `rpm` 0 → 9000 → 0 before live data takes over.

**Reading CAN.** A thread reads `can0` with the `socketcan` crate into shared state, and a 60 Hz Slint `Timer` copies it into the window. If no frame has arrived for 500 ms, `stale` greys the needles.

```rust title="src/main.rs (sketch: rpm only)"
use socketcan::{CanSocket, EmbeddedFrame, Id, Socket};
use std::{sync::{Arc, Mutex}, time::{Duration, Instant}};
slint::include_modules!();

#[derive(Default)]
struct State { rpm: f32, last: Option<Instant> }

fn main() {
    let state = Arc::new(Mutex::new(State::default()));
    let iface = std::env::var("DASH_CAN").unwrap_or("can0".into());   // vcan0 for replays
    let st = state.clone();
    std::thread::spawn(move || {
        let sock = CanSocket::open(&iface).expect("open CAN");
        loop {
            let Ok(f) = sock.read_frame() else { continue };
            if let Id::Standard(id) = f.id() {
                let d = f.data();
                let mut s = st.lock().unwrap();
                match id.as_raw() {
                    0x360 => s.rpm = u16::from_be_bytes([d[0], d[1]]) as f32, // 1 rpm/bit
                    // 0x370 speed (0.1 km/h), MAP, temps... per the Haltech CAN protocol doc
                    _ => {}
                }
                s.last = Some(Instant::now());
            }
        }
    });

    let dash = Dash::new().unwrap();
    let weak = dash.as_weak();
    let timer = slint::Timer::default();
    timer.start(slint::TimerMode::Repeated, Duration::from_millis(16), move || {
        let (Some(d), s) = (weak.upgrade(), state.lock().unwrap()) else { return };
        d.set_rpm(s.rpm);
        d.set_stale(s.last.map_or(true, |t| t.elapsed() > Duration::from_millis(500)));
    });
    dash.run().unwrap();
}
```

On the Mac, `cargo run` opens a 1920×720 window. Replay a log into `vcan0` on the Pi with `canplayer` and run with `DASH_CAN=vcan0`.

## Build on the Pi + autostart

1. Install Rust and the KMS backend's libraries, then build on the Pi (a few minutes on a Pi 5). `Cargo.lock` pins every crate version:

```bash
sudo apt-get install -y libgbm-dev libinput-dev libudev-dev libxkbcommon-dev libfontconfig-dev
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
scp -r a40-dash sr20@dash.local:~      # from the Mac
cd ~/a40-dash
cargo build --release --features slint/backend-linuxkms-libinput,slint/renderer-femtovg
sudo usermod -aG video,render,input sr20
```

`backend-linuxkms-libinput` runs without a seat manager, so the user only needs the `video`, `render` and `input` groups. `renderer-femtovg` draws with the GPU through OpenGL ES.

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
ExecStart=/home/sr20/a40-dash/target/release/a40-dash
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

**1. Generate the splash (Mac).** [scripts/a40-splash-generator.py](https://github.com/HorvathDawson/portfolio-website/blob/master/scripts/a40-splash-generator.py) writes two files:

- `scripts/output/a40-dash/a40-boot-splash-portrait.png` (720×1920, pre-rotated for Plymouth)
- the 1920×720 blog copy below

```bash
python3 scripts/a40-splash-generator.py      # --rotate 270 if it boots upside down
```

<figure>
  <img src="/garage/assets/projects/a40-austin/blog/dash/a40-boot-splash-landscape.png" alt="Generated Austin A40 boot splash crest with diagonal band and gold lettering" />
  <figcaption>Boot splash (landscape copy; the Pi gets the pre-rotated portrait file).</figcaption>
</figure>

**2. Quiet the kernel.** In `/boot/firmware/cmdline.txt` (it must stay **one line**), change `console=tty1` to `console=tty3`, then append:

```text
quiet splash plymouth.ignore-serial-consoles loglevel=3 logo.nologo vt.global_cursor_default=0
```

**3. Install Plymouth and the splash:**

```bash
sudo apt-get install -y plymouth plymouth-themes pix-plym-splash
# from the Mac: scp scripts/output/a40-dash/a40-boot-splash-portrait.png sr20@dash.local:~
sudo cp /usr/share/plymouth/themes/pix/splash.png /usr/share/plymouth/themes/pix/splash.png.bak   # first time
sudo cp ~/a40-boot-splash-portrait.png /usr/share/plymouth/themes/pix/splash.png
sudo plymouth-set-default-theme -R pix     # 1-2 min
sudo reboot
```

Expected boot: black → A40 crest → Plymouth quits → dash needle sweep. To change the splash later, repeat step 3 with the new portrait PNG.

## Hardening for the car (Dec 2026 review)

An independent review of this post found the items below. The bring-up steps above already include the quick fixes (can1 interrupt on GPIO5, Trixie, `RequiredForOnline=no`, `--retain-splash`, and the move from Godot + sway to Slint on KMS, below). These are the bigger ones, in priority order:

1. **Read-only root.** A master-switch cut, a cranking brown-out or the DCDC-USB's 11.2 V cut-off all drop power with no shutdown. Turn on raspi-config → Performance → **Overlay File System** once the dash works, and keep logs on a separate rw partition or in RAM.
2. **Freeze the software.** A routine Mesa 26.2 update on 4 Dec 2026 stopped Godot 4.7.2 starting on Pi 5s ([forum thread](https://forum.godotengine.org/t/godot-4-7-2-stopped-working-on-raspberry-pi-5-after-standard-pi-software-updates/148084)), and Slint's GPU renderer uses the same Mesa. Commit `Cargo.lock`, `apt-mark hold` the Mesa packages, never `apt upgrade` in the car, and test updates on the bench against a backup image.
3. **Know the real key state.** If the key comes back on between the shutdown pulse and the halt, the Pi halts anyway and the dash stays dark until the next key cycle. Wire IGN to a GPIO through an opto, set `HandlePowerKey=ignore` in logind, and have a small service shut down only when IGN is off (and reboot instead if it came back on). This also covers the "ignore the power key for 30 s after boot" case.
4. **Stale-data indicator.** If no Haltech frame arrives for 500 ms, grey the needles so a dead bus can't look like a dead engine.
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
