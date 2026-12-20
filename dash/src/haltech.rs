//! Haltech CAN broadcast: encode (for the fake bus) and decode (for the dash).
//!
//! Encoding and decoding share this one table, so the fake bus exercises the
//! same code the car uses. IDs marked VERIFIED match Haltech's broadcast as
//! implemented by rusEFI's Haltech dash emulation; the rest are placeholders
//! to check against Haltech's "CAN Broadcast Protocol" document and the
//! Haltech software's live view (build milestone 5) before trusting them.

use crate::sim::Values;

pub const ATM_KPA: f32 = 101.3;
const PSI_PER_KPA: f32 = 1.0 / 6.895;

fn put(b: &mut [u8; 8], i: usize, v: f32) {
    let r = v.round().clamp(0.0, 65535.0) as u16;
    b[i..i + 2].copy_from_slice(&r.to_be_bytes());
}
fn get(d: &[u8], i: usize) -> Option<f32> {
    d.get(i..i + 2).map(|s| u16::from_be_bytes([s[0], s[1]]) as f32)
}
fn kelvin10(c: f32) -> f32 {
    (c + 273.15) * 10.0
}

/// Every frame the dash reads: (id, send period in ms).
pub const FRAMES: [(u16, u32); 8] = [
    (0x360, 20),  // VERIFIED rpm, MAP, TPS
    (0x361, 20),  // VERIFIED fuel and oil pressure
    (0x368, 50),  // VERIFIED wideband lambda
    (0x370, 50),  // VERIFIED vehicle speed
    (0x372, 100), // unverified: battery voltage
    (0x3E0, 200), // unverified: coolant / air / fuel / oil temperature
    (0x3E2, 500), // unverified: fuel level
    (0x470, 100), // unverified: gear
];

pub fn encode(id: u16, v: &Values) -> [u8; 8] {
    let mut b = [0u8; 8];
    match id {
        0x360 => {
            put(&mut b, 0, v.rpm);                                   // rpm, 1/bit
            put(&mut b, 2, (v.boost_psi / PSI_PER_KPA + ATM_KPA) * 10.0); // MAP kPa abs, 0.1/bit
        }
        0x361 => {
            put(&mut b, 0, (300.0 + ATM_KPA) * 10.0);                // fuel pressure kPa abs, 0.1/bit
            put(&mut b, 2, (v.oil_psi / PSI_PER_KPA + ATM_KPA) * 10.0); // oil pressure kPa abs, 0.1/bit
        }
        0x368 => put(&mut b, 0, v.afr / 14.7 * 1000.0),              // lambda, 0.001/bit
        0x370 => put(&mut b, 0, v.speed_kmh * 10.0),                 // km/h, 0.1/bit
        0x372 => put(&mut b, 0, v.volts * 10.0),                     // V, 0.1/bit
        0x3E0 => {
            put(&mut b, 0, kelvin10(v.coolant_c));                   // K, 0.1/bit
            put(&mut b, 2, kelvin10(v.iat_c));
            put(&mut b, 6, kelvin10(v.oil_temp_c));
        }
        0x3E2 => put(&mut b, 0, v.fuel * 1000.0),                    // %, 0.1/bit
        0x470 => b[7] = v.gear,                                       // 0 = neutral
        _ => {}
    }
    b
}

/// Update `v` from one received frame. Returns false for frames the dash ignores.
pub fn decode(id: u16, d: &[u8], v: &mut Values) -> bool {
    let c = |i| get(d, i).map(|k| k / 10.0 - 273.15);
    match id {
        0x360 => {
            if let Some(r) = get(d, 0) { v.rpm = r; }
            if let Some(m) = get(d, 2) { v.boost_psi = (m / 10.0 - ATM_KPA) * PSI_PER_KPA; }
        }
        0x361 => {
            if let Some(o) = get(d, 2) { v.oil_psi = ((o / 10.0 - ATM_KPA) * PSI_PER_KPA).max(0.0); }
        }
        0x368 => {
            if let Some(l) = get(d, 0) { v.afr = l / 1000.0 * 14.7; }
        }
        0x370 => {
            if let Some(s) = get(d, 0) { v.speed_kmh = s / 10.0; }
        }
        0x372 => {
            if let Some(b) = get(d, 0) { v.volts = b / 10.0; }
        }
        0x3E0 => {
            if let Some(t) = c(0) { v.coolant_c = t; }
            if let Some(t) = c(2) { v.iat_c = t; }
            if let Some(t) = c(6) { v.oil_temp_c = t; }
        }
        0x3E2 => {
            if let Some(f) = get(d, 0) { v.fuel = f / 1000.0; }
        }
        0x470 => {
            if let Some(g) = d.get(7) { v.gear = *g; }
        }
        _ => return false,
    }
    true
}

/// candump -l style line, e.g. "(1700000000.000000) vcan0 360#0384...".
pub fn candump_line(t: f64, iface: &str, id: u16, b: &[u8; 8]) -> String {
    let hex: String = b.iter().map(|x| format!("{x:02X}")).collect();
    format!("({t:.6}) {iface} {id:03X}#{hex}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trip() {
        let v = Values { rpm: 4321.0, oil_psi: 55.0, coolant_c: 88.0, boost_psi: 12.5, fuel: 0.4,
                         speed_kmh: 123.4, gear: 4, volts: 14.1, oil_temp_c: 101.0, afr: 11.8, iat_c: 35.0,
                         ..Default::default() };
        let mut out = Values::default();
        for (id, _) in FRAMES {
            assert!(decode(id, &encode(id, &v), &mut out));
        }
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
    }
}
