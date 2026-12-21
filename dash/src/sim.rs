//! A fake engine and drive cycle, so the dash can be tested with no car:
//! key-on sweep, warm-up, pulls through the gears, cruise, braking, repeat.

pub const DT: f32 = 1.0 / 60.0;

#[derive(Clone, Debug, Default)]
pub struct Values {
    pub rpm: f32,
    pub oil_psi: f32,
    pub coolant_c: f32,
    pub boost_psi: f32,
    pub fuel: f32,
    pub speed_kmh: f32,
    /// Haltech gear enum: 1-10, 0 = N, -1 = R, -2 = P, -4 = D ...
    pub gear: i8,
    pub volts: f32,
    pub oil_temp_c: f32,
    pub afr: f32,
    pub iat_c: f32,
    pub turn_l: bool,
    pub turn_r: bool,
    pub beam: bool,
    pub oil_lamp: bool,
    pub temp_lamp: bool,
    pub engine_lamp: bool,
    pub batt_lamp: bool,
}

const RATIOS: [f32; 5] = [3.32, 1.90, 1.31, 1.00, 0.76]; // CD009-like
const FINAL: f32 = 3.9;
const TYRE_M: f32 = 0.60; // rolling diameter

fn kmh_at(rpm: f32, gear: i8) -> f32 {
    rpm / (RATIOS[gear as usize - 1] * FINAL) * std::f32::consts::PI * TYRE_M * 60.0 / 1000.0
}

pub struct Sim {
    pub t: f32,
    v: Values,
    throttle: f32,
}

impl Default for Sim {
    fn default() -> Self {
        Self::new()
    }
}

impl Sim {
    pub fn new() -> Self {
        Self {
            t: 0.0,
            v: Values { coolant_c: 40.0, oil_temp_c: 30.0, fuel: 0.72, volts: 12.4, afr: 14.7, iat_c: 18.0, ..Default::default() },
            throttle: 0.0,
        }
    }

    pub fn step(&mut self) -> Values {
        self.t += DT;
        let cycle = self.t % 60.0; // 60 s loop
        let v = &mut self.v;
        // drive cycle: idle 0-6 s, pull through 4 gears 6-26 s, cruise 26-44 s, brake 44-52 s, idle
        let (target_speed, throttle) = match cycle {
            c if c < 6.0 => (0.0, 0.0),
            c if c < 26.0 => (200.0, 1.0),
            c if c < 44.0 => (100.0, 0.25),
            c if c < 52.0 => (0.0, 0.0),
            _ => (0.0, 0.0),
        };
        self.throttle += (throttle - self.throttle) * 0.1;
        // speed
        let accel = if v.speed_kmh < target_speed { 18.0 * self.throttle.max(0.1) } else { -22.0 };
        v.speed_kmh = (v.speed_kmh + accel * DT).clamp(0.0, if throttle > 0.5 { 170.0 } else { target_speed.max(0.0).max(v.speed_kmh - 1.0) });
        if cycle >= 26.0 && cycle < 44.0 {
            v.speed_kmh += (100.0 - v.speed_kmh) * 0.02;
        }
        // gear from speed, shifting near 6800 rpm under power
        if v.speed_kmh < 3.0 {
            v.gear = 0;
        } else {
            let shift_at = if self.throttle > 0.5 { 6800.0 } else { 2600.0 };
            let mut g = 1i8;
            while g < 5 && kmh_at(shift_at, g) < v.speed_kmh {
                g += 1;
            }
            v.gear = g;
        }
        let target_rpm = if v.gear == 0 { 900.0 } else { kmh_at(1.0, v.gear).recip() * v.speed_kmh }.max(900.0);
        v.rpm += (target_rpm - v.rpm) * 0.25;
        v.rpm += (self.t * 7.0).sin() * 8.0; // idle wobble
        // engine-ish values
        let load = self.throttle * (v.rpm / 6000.0).min(1.0);
        let boost_target = -11.0 + 31.0 * load.powf(1.4);
        v.boost_psi += (boost_target - v.boost_psi) * 0.06;
        let warm = ((self.t / 90.0).min(1.0)).powf(0.7);
        v.coolant_c = 40.0 + 48.0 * warm + 4.0 * load;
        v.oil_temp_c = 30.0 + 68.0 * warm + 8.0 * load;
        let cold_bonus = 20.0 * (1.0 - warm);
        v.oil_psi = (14.0 + v.rpm / 1000.0 * 9.5 + cold_bonus).min(85.0);
        v.fuel = (0.72 - self.t * 0.0004).max(0.05);
        v.volts = if v.rpm > 600.0 { 14.1 } else { 12.4 };
        v.afr = if v.boost_psi > 2.0 { 11.6 } else if self.throttle < 0.05 && v.speed_kmh > 5.0 { 17.5 } else { 14.7 };
        v.iat_c = 24.0 + 14.0 * load + 6.0 * warm;
        // indicate before the cruise section, like a lane change
        let blink = (self.t * 1.5 % 1.0) < 0.5;
        v.turn_l = (24.0..28.0).contains(&cycle) && blink;
        v.turn_r = (42.0..45.0).contains(&cycle) && blink;
        v.beam = (30.0..40.0).contains(&cycle);
        v.clone()
    }
}
