//! What the dash shows, read from the Haltech channels.
//!
//! Each gauge says which Haltech channel feeds it and what it falls back on
//! when the ECU doesn't send that channel, so the dash works with the Nexus
//! as it comes and gets better as channels are set up in the ECU.

use crate::haltech::{Channels, ATM_KPA, KELVIN};
use crate::sim::Values;

/// A40 tank in litres, for the "Fuel Level" (L) fallback. 43 L is the
/// gross volume of the tank in the CAD, so a real fill reads slightly under
/// full; set this to the measured fill once the tank is built.
pub const TANK_L: f64 = 43.0;
pub const PSI_PER_KPA: f64 = 1.0 / 6.894_76;
pub const STOICH_AFR: f64 = 14.7;
/// Dash-side lamp thresholds (used on top of the ECU's own lights).
pub const OIL_LAMP_PSI: f32 = 7.0;
pub const TEMP_LAMP_C: f32 = 110.0;

/// Channels -> dash values.
pub fn read(c: &Channels) -> Values {
    let f = |name| c.get(name).map(|v| v as f32);
    let temp = |name| c.get(name).map(|k| (k - KELVIN) as f32);
    let baro = c.get("Barometric Pressure").unwrap_or(ATM_KPA);
    let mut v = Values {
        rpm: f("RPM").unwrap_or(0.0),
        oil_psi: c.get("Oil Pressure").map_or(0.0, |k| (k * PSI_PER_KPA).max(0.0) as f32),
        // boost relative to the ECU's baro sensor, so it reads 0 with the engine off at altitude
        boost_psi: c.get("Manifold Pressure").map_or(0.0, |m| ((m - baro) * PSI_PER_KPA) as f32),
        // percentage if the ECU's fuel level is calibrated in %, else litres over the tank size
        fuel: f("Fuel Level Percentage 0")
            .map(|p| p / 100.0)
            .or_else(|| c.get("Fuel Level").map(|l| (l / TANK_L) as f32))
            .unwrap_or(0.0)
            .clamp(0.0, 1.0),
        speed_kmh: f("Vehicle Speed").unwrap_or(0.0),
        // the 0x470 gear channel, else the low byte of Combined Gear (0x370)
        gear: c.get("Gear").or_else(|| c.get("Combined Gear").map(|g| (g as i32 as u16 & 0xFF) as u8 as i8 as f64)).unwrap_or(0.0) as i8,
        volts: f("Battery Voltage").unwrap_or(0.0),
        coolant_c: temp("Coolant Temperature").unwrap_or(0.0),
        oil_temp_c: temp("Oil Temperature").unwrap_or(0.0),
        iat_c: temp("Air Temperature").unwrap_or(0.0),
        afr: (c.get("Wideband Overall").or_else(|| c.get("Wideband Sensor 1")).unwrap_or(0.0) * STOICH_AFR) as f32,
        turn_l: c.on("Left Indicator State"),
        turn_r: c.on("Right Indicator State"),
        beam: c.on("High Beam Light State"),
        ..Default::default()
    };
    let running = v.rpm > 500.0;
    v.oil_lamp = c.on("Oil Pressure Light") || (running && v.oil_psi < OIL_LAMP_PSI);
    v.temp_lamp = c.get("Coolant Temperature").is_some() && v.coolant_c >= TEMP_LAMP_C;
    v.engine_lamp = c.on("Check Engine Light") || c.get("Engine Protection Severity Level").is_some_and(|s| s > 0.0);
    v.batt_lamp = c.on("Battery Light Active");
    v
}

/// Dash values -> channels, for the fake ECU. Sets what a Nexus on this car
/// would send, so `read` sees the same frames as in the car.
pub fn write(v: &Values, c: &mut Channels) {
    let k = |t: f32| t as f64 + KELVIN;
    let gauge_kpa = |psi: f32| psi as f64 / PSI_PER_KPA;
    let b = |x: bool| if x { 1.0 } else { 0.0 };
    c.set("RPM", v.rpm as f64);
    c.set("Barometric Pressure", ATM_KPA);
    c.set("Manifold Pressure", ATM_KPA + gauge_kpa(v.boost_psi));
    c.set("Throttle Position", (v.boost_psi as f64 + 11.0).clamp(0.0, 30.0) / 30.0 * 100.0);
    c.set("Oil Pressure", gauge_kpa(v.oil_psi));
    c.set("Fuel Pressure", 300.0 + gauge_kpa(v.boost_psi.max(0.0)));
    c.set("Coolant Pressure", 0.0);
    c.set("Vehicle Speed", v.speed_kmh as f64);
    c.set("Gear", v.gear as f64);
    c.set("Combined Gear", v.gear as u8 as f64);
    c.set("Battery Voltage", v.volts as f64);
    c.set("Coolant Temperature", k(v.coolant_c));
    c.set("Air Temperature", k(v.iat_c));
    c.set("Oil Temperature", k(v.oil_temp_c));
    c.set("Fuel Temperature", k(25.0));
    c.set("Fuel Level", v.fuel as f64 * TANK_L);
    c.set("Fuel Level Percentage 0", v.fuel as f64 * 100.0);
    c.set("Wideband Sensor 1", v.afr as f64 / STOICH_AFR);
    c.set("Wideband Overall", v.afr as f64 / STOICH_AFR);
    c.set("Ignition Switch", 1.0);
    c.set("Engine State", if v.rpm < 200.0 { 0.0 } else if v.rpm < 600.0 { 1.0 } else { 3.0 });
    c.set("Oil Pressure Light", b(v.oil_lamp));
    c.set("Check Engine Light", b(v.engine_lamp));
    c.set("Battery Light Active", b(v.batt_lamp));
    c.set("Left Indicator State", b(v.turn_l));
    c.set("Right Indicator State", b(v.turn_r));
    c.set("High Beam Light State", b(v.beam));
    c.set("Head Light State", b(v.beam));
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::haltech::{decode, encode, FRAMES};

    #[test]
    fn dash_values_survive_the_bus() {
        let v = Values { rpm: 4321.0, oil_psi: 55.0, coolant_c: 88.0, boost_psi: 12.5, fuel: 0.4,
                         speed_kmh: 123.4, gear: 4, volts: 14.1, oil_temp_c: 101.0, afr: 11.8, iat_c: 35.0,
                         turn_l: true, beam: true, ..Default::default() };
        let mut tx = Channels::default();
        write(&v, &mut tx);
        let mut rx = Channels::default();
        for &(id, _) in FRAMES {
            if let Some(d) = encode(id, &tx) {
                decode(id, &d, &mut rx);
            }
        }
        let out = read(&rx);
        let close = |a: f32, b: f32, tol: f32| assert!((a - b).abs() <= tol, "{a} vs {b}");
        close(out.rpm, v.rpm, 0.5);
        close(out.oil_psi, v.oil_psi, 0.05);
        close(out.coolant_c, v.coolant_c, 0.1);
        close(out.boost_psi, v.boost_psi, 0.05);
        close(out.fuel, v.fuel, 0.001);
        close(out.speed_kmh, v.speed_kmh, 0.05);
        close(out.volts, v.volts, 0.05);
        close(out.oil_temp_c, v.oil_temp_c, 0.1);
        close(out.afr, v.afr, 0.02);
        close(out.iat_c, v.iat_c, 0.1);
        assert_eq!(out.gear, 4);
        assert!(out.turn_l && !out.turn_r && out.beam && !out.oil_lamp && !out.temp_lamp && !out.engine_lamp);
    }

    #[test]
    fn fallbacks_when_the_ecu_sends_less() {
        let mut c = Channels::default();
        c.set("Fuel Level", TANK_L / 2.0); // litres only, no percentage
        c.set("Combined Gear", (0x0400 | 0xFF) as f64); // selector D, gear reverse (-1)
        c.set("RPM", 2000.0);
        c.set("Oil Pressure", 20.0); // ~2.9 psi while running
        c.set("Coolant Temperature", 115.0 + KELVIN);
        let v = read(&c);
        assert!((v.fuel - 0.5).abs() < 1e-6);
        assert_eq!(v.gear, -1);
        assert!(v.oil_lamp && v.temp_lamp);
    }
}
