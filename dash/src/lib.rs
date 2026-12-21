//! Austin A40 digital dash. GPLv3.
//!
//! Ways to run:
//! - Pi, in the car: `--features can`, reads the Haltech broadcast on can0
//!   (`DASH_CAN=vcan0` for the fake bus or a replayed log), shows `DashWindow`.
//! - Desktop: `cargo run` opens `DemoWindow` (screen + controls) fed by the
//!   in-process fake Haltech bus.
//! - Browser: `./build-web.sh` builds the same demo as WebAssembly.
//!
//! The fake bus runs the simulator, encodes real Haltech frames (the whole
//! v2.0 broadcast, every frame at its rate) and decodes them with the same
//! code the car uses, so the decoding is always exercised.

pub mod dash;
pub mod haltech;
pub mod sim;

use std::cell::RefCell;
use std::rc::Rc;

slint::include_modules!();

/// Push one set of values into the UI.
fn show(g: &Gauges, v: &sim::Values) {
    g.set_rpm(v.rpm);
    g.set_oil_psi(v.oil_psi);
    g.set_coolant_c(v.coolant_c);
    g.set_boost_psi(v.boost_psi);
    g.set_fuel(v.fuel);
    g.set_speed(format!("{:.0}", v.speed_kmh).into());
    g.set_gear(haltech::gear_text(v.gear as i32).into());
    g.set_volts(format!("{:.1}", v.volts).into());
    g.set_oil_temp(format!("{:.0}", v.oil_temp_c).into());
    g.set_afr(format!("{:.1}", v.afr).into());
    g.set_iat(format!("{:.0}", v.iat_c).into());
    g.set_turn_l(v.turn_l);
    g.set_turn_r(v.turn_r);
    g.set_beam(v.beam);
    g.set_oil_lamp(v.oil_lamp);
    g.set_temp_lamp(v.temp_lamp);
    g.set_engine_lamp(v.engine_lamp);
}

/// During the key-on sweep every needle goes to the same fraction of its scale.
fn show_sweep(g: &Gauges, p: f32) {
    g.set_rpm(9000.0 * p);
    g.set_oil_psi(100.0 * p);
    g.set_coolant_c(40.0 + 90.0 * p);
    g.set_boost_psi(-15.0 + 45.0 * p);
    g.set_fuel(p);
}

/// Sweep position 0..1 at `t` seconds after key-on (up, hold, down), or None.
pub fn sweep_at(t: f32) -> Option<f32> {
    if !(0.0..1.6).contains(&t) {
        return None;
    }
    Some(if t < 0.6 { t / 0.6 } else if t < 0.9 { 1.0 } else { 1.0 - (t - 0.9) / 0.7 }.clamp(0.0, 1.0))
}

/// In-process fake Haltech bus: simulator -> frames at their real rates -> decoder.
pub struct FakeBus {
    pub sim: sim::Sim,
    tx: haltech::Channels,
    pub rx: haltech::Channels,
    pub received: sim::Values,
    ms: u32,
    pub since_frame_ms: u32,
    pub frames_sent: u64,
}

impl Default for FakeBus {
    fn default() -> Self {
        Self::new()
    }
}

impl FakeBus {
    pub fn new() -> Self {
        Self { sim: sim::Sim::new(), tx: Default::default(), rx: Default::default(), received: sim::Values::default(), ms: 0, since_frame_ms: u32::MAX / 2, frames_sent: 0 }
    }

    /// Advance one display frame. `connected = false` models an unplugged bus.
    pub fn step(&mut self, connected: bool) -> &sim::Values {
        let v = self.sim.step();
        let dt = (sim::DT * 1000.0) as u32;
        let before = self.ms;
        self.ms += dt;
        self.since_frame_ms = self.since_frame_ms.saturating_add(dt);
        if connected {
            dash::write(&v, &mut self.tx);
            for &(id, hz) in haltech::FRAMES {
                let period = 1000 / hz;
                if before / period != self.ms / period {
                    let Some(data) = haltech::encode(id, &self.tx) else { continue };
                    haltech::decode(id, &data, &mut self.rx);
                    self.since_frame_ms = 0;
                    self.frames_sent += 1;
                }
            }
            self.received = dash::read(&self.rx);
        }
        &self.received
    }
}

/// Desktop / browser test bench on the fake bus.
pub fn run_demo() -> Result<(), slint::PlatformError> {
    let ui = DemoWindow::new()?;
    let bus = Rc::new(RefCell::new(FakeBus::new()));
    let key_t = Rc::new(RefCell::new(0.0f32));
    {
        let key_t = key_t.clone();
        ui.on_key_on(move || *key_t.borrow_mut() = 0.0);
    }
    let timer = slint::Timer::default();
    let weak = ui.as_weak();
    let last = RefCell::new(web_time::Instant::now());
    let mut owed = 0.0f32; // simulated time still to catch up (slow frames)
    timer.start(slint::TimerMode::Repeated, std::time::Duration::from_millis(16), move || {
        let Some(ui) = weak.upgrade() else { return };
        let g = ui.global::<Gauges>();
        let now = web_time::Instant::now();
        let dt = (now - *last.borrow()).as_secs_f32().min(0.25);
        *last.borrow_mut() = now;
        let mut bus = bus.borrow_mut();
        owed += dt;
        let mut v = bus.received.clone();
        while owed >= sim::DT {
            v = bus.step(!ui.get_can_lost()).clone();
            owed -= sim::DT;
        }
        let stale = bus.since_frame_ms > 500;
        let mut kt = key_t.borrow_mut();
        *kt += dt;
        if let Some(p) = sweep_at(*kt) {
            show_sweep(&g, p);
            g.set_stale(false);
        } else if ui.get_auto() {
            show(&g, &v);
            g.set_stale(stale);
        } else {
            g.set_stale(false);
        }
    });
    ui.run()
}

/// In the car (or against vcan0): values from the Haltech CAN broadcast.
#[cfg(all(target_os = "linux", feature = "can"))]
pub fn run_can(iface: &str) -> Result<(), Box<dyn std::error::Error>> {
    use socketcan::{CanSocket, EmbeddedFrame, Id, Socket};
    use std::sync::{Arc, Mutex};
    use std::time::{Duration, Instant};

    let state = Arc::new(Mutex::new((haltech::Channels::default(), None::<Instant>)));
    let st = state.clone();
    let sock = CanSocket::open(iface)?;
    std::thread::spawn(move || loop {
        let Ok(f) = sock.read_frame() else { continue };
        let Id::Standard(id) = f.id() else { continue };
        let mut s = st.lock().unwrap();
        if haltech::decode(id.as_raw(), f.data(), &mut s.0) {
            s.1 = Some(Instant::now());
        }
    });

    let ui = DashWindow::new()?;
    let start = Instant::now();
    let timer = slint::Timer::default();
    let weak = ui.as_weak();
    timer.start(slint::TimerMode::Repeated, Duration::from_millis(16), move || {
        let Some(ui) = weak.upgrade() else { return };
        let g = ui.global::<Gauges>();
        if let Some(p) = sweep_at(start.elapsed().as_secs_f32()) {
            show_sweep(&g, p);
            return;
        }
        let s = state.lock().unwrap();
        show(&g, &dash::read(&s.0));
        g.set_stale(s.1.map_or(true, |t| t.elapsed() > Duration::from_millis(500)));
    });
    ui.run()?;
    Ok(())
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(start)]
pub fn wasm_main() {
    console_error_panic_hook::set_once();
    run_demo().unwrap();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fake_bus_tracks_sim_and_goes_stale_when_unplugged() {
        let mut bus = FakeBus::new();
        for _ in 0..(20 * 60) {
            bus.step(true);
        }
        assert!(bus.received.rpm > 500.0, "rpm {}", bus.received.rpm);
        assert!(bus.since_frame_ms < 100);
        for _ in 0..40 {
            bus.step(false);
        }
        assert!(bus.since_frame_ms > 500);
    }
}
