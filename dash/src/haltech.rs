//! Haltech ECU Broadcast CAN Protocol, document version 2.0 (Haltech, 08/2025),
//! as sent by Nexus (firmware 1.25+) and Elite (3.11+) ECUs.
//!
//! The whole protocol is in [`SIGNALS`]: every channel of every frame, with
//! its bytes or bits, sign and conversion. One table does both directions,
//! so the fake ECU encodes with exactly the code the car decodes with.
//!
//! Bus: 1 Mbit/s, 11-bit IDs, big-endian. Bytes are numbered 0-7 in the
//! frame; bit 7 is the most significant bit of a byte. A bit range such as
//! 6:3-7:0 runs from byte 6 bit 3 down to byte 7 bit 0, inclusive.
//! Conversion: y = x * scale + offset. Haltech sends pressures absolute; the
//! channels marked kPa (not "kPa abs") already have 101.3 kPa taken off, as in
//! the document. Temperatures stay in kelvin here; the dash converts.
//!
//! Notes on the document:
//! - 0x701 lists "Fuel Consumption Instantaneous Mileage" at bytes 5-6, which
//!   overlaps bytes 4-5. It is read from 6-7 here (the only free pair).
//! - Generic sensors (0x3E7-0x3E9) scale by the sensor type set in the ECU,
//!   so they are kept raw. 0x700 is the multiplexed PDM stream, kept raw.
//! - The "Engine Limiting Functions" and "CAN Error Values" tables the
//!   document refers to are not in it; those enums are kept raw.

use std::collections::HashMap;
use std::sync::OnceLock;

pub const ATM_KPA: f64 = 101.3;
pub const KELVIN: f64 = 273.15;

#[derive(Clone, Copy, Debug)]
pub enum Field {
    /// `len` whole bytes from `start`, big-endian.
    Bytes { start: u8, len: u8, signed: bool },
    /// Bits from (hi_byte, hi_bit) down to (lo_byte, lo_bit), inclusive.
    Bits { hi_byte: u8, hi_bit: u8, lo_byte: u8, lo_bit: u8, signed: bool },
}

#[derive(Clone, Copy, Debug)]
pub struct Signal {
    pub id: u16,
    pub name: &'static str,
    pub unit: &'static str,
    pub field: Field,
    pub scale: f64,
    pub offset: f64,
    /// Raw 0 means "no signal / calibrating / timeout", not a value.
    pub zero_is_error: bool,
}

impl Signal {
    const fn err0(mut self) -> Self {
        self.zero_is_error = true;
        self
    }
    /// Bit position (0 = LSB of byte 7) and width.
    fn span(&self) -> (u32, u32, bool) {
        let pos = |byte: u8, bit: u8| (7 - byte as u32) * 8 + bit as u32;
        match self.field {
            Field::Bytes { start, len, signed } => (pos(start + len - 1, 0), len as u32 * 8, signed),
            Field::Bits { hi_byte, hi_bit, lo_byte, lo_bit, signed } => {
                let (a, b) = (pos(hi_byte, hi_bit), pos(lo_byte, lo_bit));
                (a.min(b), a.max(b) - a.min(b) + 1, signed)
            }
        }
    }
    fn last_byte(&self) -> usize {
        match self.field {
            Field::Bytes { start, len, .. } => (start + len - 1) as usize,
            Field::Bits { hi_byte, lo_byte, .. } => hi_byte.max(lo_byte) as usize,
        }
    }
    /// Converted value from one frame's data, or None if the frame is too
    /// short or the channel reports an error.
    pub fn read(&self, d: &[u8]) -> Option<f64> {
        if d.len() <= self.last_byte() {
            return None;
        }
        let mut w = [0u8; 8];
        w[..d.len().min(8)].copy_from_slice(&d[..d.len().min(8)]);
        let (lo, width, signed) = self.span();
        let mask = if width >= 64 { u64::MAX } else { (1u64 << width) - 1 };
        let raw = (u64::from_be_bytes(w) >> lo) & mask;
        if self.zero_is_error && raw == 0 {
            return None;
        }
        let x = if signed && width < 64 && raw >> (width - 1) == 1 { raw as i64 - (1i64 << width) } else { raw as i64 };
        Some(x as f64 * self.scale + self.offset)
    }
    /// Write a converted value into a frame (rounded, clamped to the field).
    pub fn write(&self, b: &mut [u8; 8], y: f64) {
        let (lo, width, signed) = self.span();
        let x = ((y - self.offset) / self.scale).round();
        let (min, max) = if signed {
            (-(1i64 << (width - 1)) as f64, ((1i64 << (width - 1)) - 1) as f64)
        } else {
            (0.0, ((1u64 << width) - 1) as f64)
        };
        let x = x.clamp(min, max) as i64;
        let mask = ((1u64 << width) - 1) << lo;
        let mut w = u64::from_be_bytes(*b) & !mask;
        w |= ((x as u64) << lo) & mask;
        *b = w.to_be_bytes();
    }
}

const fn sig(id: u16, name: &'static str, unit: &'static str, field: Field, scale: f64, offset: f64) -> Signal {
    Signal { id, name, unit, field, scale, offset, zero_is_error: false }
}
/// Unsigned 16-bit at bytes `s`..`s+1`.
const fn u(id: u16, s: u8, name: &'static str, unit: &'static str, scale: f64, offset: f64) -> Signal {
    sig(id, name, unit, Field::Bytes { start: s, len: 2, signed: false }, scale, offset)
}
/// Signed 16-bit at bytes `s`..`s+1`.
const fn i(id: u16, s: u8, name: &'static str, unit: &'static str, scale: f64, offset: f64) -> Signal {
    sig(id, name, unit, Field::Bytes { start: s, len: 2, signed: true }, scale, offset)
}
/// Whole byte (or `len` bytes), raw.
const fn by(id: u16, s: u8, len: u8, signed: bool, name: &'static str, unit: &'static str) -> Signal {
    sig(id, name, unit, Field::Bytes { start: s, len, signed }, 1.0, 0.0)
}
/// One bit flag.
const fn bit(id: u16, byte: u8, b: u8, name: &'static str) -> Signal {
    sig(id, name, "bool", Field::Bits { hi_byte: byte, hi_bit: b, lo_byte: byte, lo_bit: b, signed: false }, 1.0, 0.0)
}
/// Bit range, raw enum.
const fn bits(id: u16, hb: u8, hi: u8, lb: u8, lo: u8, name: &'static str) -> Signal {
    sig(id, name, "enum", Field::Bits { hi_byte: hb, hi_bit: hi, lo_byte: lb, lo_bit: lo, signed: false }, 1.0, 0.0)
}

const P: f64 = -ATM_KPA; // gauge-pressure offset
const NOS: f64 = 11.0 / 50.0; // NOS / brake sensor scale (saturates at 14316.4 kPa)

/// Every channel in the Haltech ECU Broadcast CAN Protocol v2.0.
#[rustfmt::skip]
pub const SIGNALS: &[Signal] = &[
    // 0x360, 50 Hz
    u(0x360, 0, "RPM", "rpm", 1.0, 0.0),
    u(0x360, 2, "Manifold Pressure", "kPa abs", 0.1, 0.0),
    u(0x360, 4, "Throttle Position", "%", 0.1, 0.0),
    u(0x360, 6, "Coolant Pressure", "kPa", 0.1, P),
    // 0x361, 50 Hz
    u(0x361, 0, "Fuel Pressure", "kPa", 0.1, P),
    u(0x361, 2, "Oil Pressure", "kPa", 0.1, P),
    u(0x361, 4, "Engine Demand", "%", 0.1, 0.0),
    u(0x361, 6, "Wastegate Pressure", "kPa", 0.1, P),
    // 0x362, 50 Hz
    u(0x362, 0, "Injection Stage 1 Duty Cycle", "%", 0.1, 0.0),
    u(0x362, 2, "Injection Stage 2 Duty Cycle", "%", 0.1, 0.0),
    i(0x362, 4, "Ignition Angle (Leading)", "deg", 0.1, 0.0),
    // 0x363, 20 Hz
    i(0x363, 0, "Wheel Slip", "km/h", 0.1, 0.0),
    i(0x363, 2, "Wheel Diff", "km/h", 0.1, 0.0),
    u(0x363, 6, "Launch Control End RPM", "rpm", 1.0, 0.0),
    // 0x364, 50 Hz
    u(0x364, 0, "Injection Stage 1 Average Injection Time", "ms", 0.001, 0.0),
    u(0x364, 2, "Injection Stage 2 Average Injection Time", "ms", 0.001, 0.0),
    u(0x364, 4, "Injection Stage 3 Average Injection Time", "ms", 0.001, 0.0),
    u(0x364, 6, "Injection Stage 4 Average Injection Time", "ms", 0.001, 0.0),
    // 0x368, 20 Hz
    u(0x368, 0, "Wideband Sensor 1", "lambda", 0.001, 0.0),
    u(0x368, 2, "Wideband Sensor 2", "lambda", 0.001, 0.0),
    u(0x368, 4, "Wideband Sensor 3", "lambda", 0.001, 0.0),
    u(0x368, 6, "Wideband Sensor 4", "lambda", 0.001, 0.0),
    // 0x369, 20 Hz
    u(0x369, 0, "Trigger System Error Count", "raw", 1.0, 0.0),
    u(0x369, 2, "Trigger Counter", "raw", 1.0, 0.0),
    u(0x369, 6, "Trigger Sync Level", "raw", 1.0, 0.0),
    // 0x36A, 20 Hz
    u(0x36A, 0, "Knock Level 1", "dB", 0.01, 0.0),
    u(0x36A, 2, "Knock Level 2", "dB", 0.01, 0.0),
    // 0x36B, 20 Hz
    u(0x36B, 0, "Brake Pressure Front", "kPa", 1.0, P),
    u(0x36B, 2, "NOS Pressure Sensor 1", "kPa", NOS, P),
    u(0x36B, 4, "Turbo Speed Sensor 1", "rpm", 10.0, 0.0),
    i(0x36B, 6, "Lateral G", "m/s2", 0.1, 0.0),
    // 0x36C, 20 Hz
    u(0x36C, 0, "Wheel Speed Front Left", "km/h", 0.1, 0.0),
    u(0x36C, 2, "Wheel Speed Front Right", "km/h", 0.1, 0.0),
    u(0x36C, 4, "Wheel Speed Rear Left", "km/h", 0.1, 0.0),
    u(0x36C, 6, "Wheel Speed Rear Right", "km/h", 0.1, 0.0),
    // 0x36D, 20 Hz
    i(0x36D, 4, "Exhaust Cam Angle 1", "deg", 0.1, 0.0),
    i(0x36D, 6, "Exhaust Cam Angle 2", "deg", 0.1, 0.0),
    // 0x36E, 20 Hz
    u(0x36E, 0, "Engine Limiting Active", "bool", 1.0, 0.0),
    i(0x36E, 2, "Launch Control Ignition Retard", "deg", 0.1, 0.0),
    i(0x36E, 4, "Launch Control Fuel Enrich", "%", 0.1, 0.0),
    i(0x36E, 6, "Longitudinal G", "m/s2", 0.1, 0.0),
    // 0x36F, 20 Hz
    u(0x36F, 0, "Generic Output 1 Duty Cycle", "%", 0.1, 0.0),
    u(0x36F, 2, "Boost Control Output", "%", 0.1, 0.0),
    // 0x370, 20 Hz. Combined Gear: low byte gear, high byte selector.
    u(0x370, 0, "Vehicle Speed", "km/h", 0.1, 0.0),
    i(0x370, 2, "Combined Gear", "enum", 1.0, 0.0),
    i(0x370, 4, "Intake Cam Angle 1", "deg", 0.1, 0.0),
    i(0x370, 6, "Intake Cam Angle 2", "deg", 0.1, 0.0),
    // 0x371, 10 Hz
    u(0x371, 0, "Fuel Flow", "cc/min", 1.0, 0.0),
    u(0x371, 2, "Fuel Flow Return", "cc/min", 1.0, 0.0),
    // 0x372, 10 Hz
    u(0x372, 0, "Battery Voltage", "V", 0.1, 0.0),
    u(0x372, 4, "Target Boost Level", "kPa", 0.1, 0.0),
    u(0x372, 6, "Barometric Pressure", "kPa abs", 0.1, 0.0),
    // 0x373-0x375, 10 Hz
    u(0x373, 0, "EGT Sensor 1", "K", 0.1, 0.0),
    u(0x373, 2, "EGT Sensor 2", "K", 0.1, 0.0),
    u(0x373, 4, "EGT Sensor 3", "K", 0.1, 0.0),
    u(0x373, 6, "EGT Sensor 4", "K", 0.1, 0.0),
    u(0x374, 0, "EGT Sensor 5", "K", 0.1, 0.0),
    u(0x374, 2, "EGT Sensor 6", "K", 0.1, 0.0),
    u(0x374, 4, "EGT Sensor 7", "K", 0.1, 0.0),
    u(0x374, 6, "EGT Sensor 8", "K", 0.1, 0.0),
    u(0x375, 0, "EGT Sensor 9", "K", 0.1, 0.0),
    u(0x375, 2, "EGT Sensor 10", "K", 0.1, 0.0),
    u(0x375, 4, "EGT Sensor 11", "K", 0.1, 0.0),
    u(0x375, 6, "EGT Sensor 12", "K", 0.1, 0.0),
    // 0x376, 10 Hz
    u(0x376, 0, "Ambient Air Temperature", "K", 0.1, 0.0),
    i(0x376, 2, "Relative Humidity", "%", 0.1, 0.0),
    u(0x376, 4, "Specific Humidity", "ppm", 100.0, 0.0),
    u(0x376, 6, "Absolute Humidity", "g/m3", 0.1, 0.0),
    // 0x377, 50 Hz
    u(0x377, 0, "Boost Pressure Pre Intercooler", "kPa", 0.1, 0.0),
    // 0x380, 10 Hz
    u(0x380, 0, "Generic Output 1 Value", "raw", 1.0, 0.0),
    u(0x380, 2, "Generic Output 2 Value", "raw", 1.0, 0.0),
    u(0x380, 4, "Generic Output 3 Value", "raw", 1.0, 0.0),
    u(0x380, 6, "Generic Output 4 Value", "raw", 1.0, 0.0),
    // 0x3E0, 5 Hz
    u(0x3E0, 0, "Coolant Temperature", "K", 0.1, 0.0),
    u(0x3E0, 2, "Air Temperature", "K", 0.1, 0.0),
    u(0x3E0, 4, "Fuel Temperature", "K", 0.1, 0.0),
    u(0x3E0, 6, "Oil Temperature", "K", 0.1, 0.0),
    // 0x3E1, 5 Hz
    u(0x3E1, 0, "Gearbox Oil Temperature", "K", 0.1, 0.0),
    u(0x3E1, 2, "Diff Oil Temperature", "K", 0.1, 0.0),
    u(0x3E1, 4, "Fuel Composition", "%", 0.1, 0.0),
    u(0x3E1, 6, "Air Temperature Pre Intercooler", "K", 0.1, 0.0),
    // 0x3E2, 5 Hz
    u(0x3E2, 0, "Fuel Level", "L", 0.1, 0.0),
    i(0x3E2, 2, "Fuel Volume Estimated Flow", "cc/min", 0.1, 0.0),
    u(0x3E2, 4, "Average Fuel Consumption Mileage", "km/L", 0.1, 0.0),
    u(0x3E2, 6, "Fuel Level (2)", "L", 0.1, 0.0),
    // 0x3E3, 5 Hz
    i(0x3E3, 0, "Fuel Trim Short Term Bank 1", "%", 0.1, 0.0),
    i(0x3E3, 2, "Fuel Trim Short Term Bank 2", "%", 0.1, 0.0),
    i(0x3E3, 4, "Fuel Trim Long Term Bank 1", "%", 0.1, 0.0),
    i(0x3E3, 6, "Fuel Trim Long Term Bank 2", "%", 0.1, 0.0),
    // 0x3E4, 5 Hz: switches and lights
    bit(0x3E4, 1, 7, "Neutral Switch"),
    bit(0x3E4, 1, 6, "Reverse Switch"),
    bit(0x3E4, 1, 5, "Gear Switch"),
    bit(0x3E4, 1, 4, "Decel Cut Active"),
    bit(0x3E4, 1, 3, "Transient Throttle Active"),
    bit(0x3E4, 1, 2, "Brake Pedal Switch"),
    bit(0x3E4, 1, 1, "Clutch Switch"),
    bit(0x3E4, 1, 0, "Oil Pressure Light"),
    bit(0x3E4, 2, 7, "Launch Control Active"),
    bit(0x3E4, 2, 6, "Launch Control Switch"),
    bit(0x3E4, 2, 5, "Aux RPM Limiter Active"),
    bit(0x3E4, 2, 4, "Brake Fluid Level Switch"),
    bit(0x3E4, 2, 3, "Flat Shift Switch"),
    bit(0x3E4, 2, 2, "Clutch Pressure Sensor"),
    bit(0x3E4, 2, 1, "Torque Reduction Active"),
    bit(0x3E4, 3, 7, "Traction Control Enabled"),
    bit(0x3E4, 3, 6, "Traction Control Active"),
    bit(0x3E4, 3, 5, "Air Con Request"),
    bit(0x3E4, 3, 4, "Air Con Output"),
    bit(0x3E4, 3, 3, "Thermo-fan 4 On"),
    bit(0x3E4, 3, 2, "Thermo-fan 3 On"),
    bit(0x3E4, 3, 1, "Thermo-fan 2 On"),
    bit(0x3E4, 3, 0, "Thermo-fan 1 On"),
    by(0x3E4, 4, 1, true, "Rotary Trim Pot 1", "raw"),
    by(0x3E4, 5, 1, true, "Rotary Trim Pot 2", "raw"),
    by(0x3E4, 6, 1, true, "Rotary Trim Pot 3", "raw"),
    bit(0x3E4, 7, 7, "Check Engine Light"),
    bit(0x3E4, 7, 6, "Battery Light Active"),
    bit(0x3E4, 7, 1, "Hand Brake State"),
    bit(0x3E4, 7, 0, "Traction Control Light"),
    // 0x3E5, 50 Hz
    by(0x3E5, 0, 1, false, "Ignition Switch", "bool"),
    by(0x3E5, 1, 1, false, "Turbo Timer - Time Remaining", "s"),
    by(0x3E5, 2, 1, false, "Turbo Timer - Engine Time Remaining", "s"),
    bit(0x3E5, 3, 6, "Pit Lane Speed Limiter Error"),
    bit(0x3E5, 3, 5, "Pit Lane Speed Limiter Active"),
    bit(0x3E5, 3, 4, "Pit Lane Speed Limiter Switch State"),
    bit(0x3E5, 3, 2, "ABS Error"),
    bit(0x3E5, 3, 1, "ABS Active"),
    bit(0x3E5, 3, 0, "ABS Armed"),
    i(0x3E5, 4, "Steering Wheel Angle", "deg", 0.1, 0.0),
    u(0x3E5, 6, "Driveshaft RPM", "rpm", 1.0, 0.0),
    // 0x3E6, 20 Hz
    u(0x3E6, 0, "NOS Pressure Sensor 2", "kPa", NOS, P),
    u(0x3E6, 2, "NOS Pressure Sensor 3", "kPa", NOS, P),
    u(0x3E6, 4, "NOS Pressure Sensor 4", "kPa", NOS, P),
    u(0x3E6, 6, "Turbo Speed Sensor 2", "rpm", 10.0, 0.0),
    // 0x3E7-0x3E9, 20 Hz. Generic sensors: scaling depends on the sensor type set in the ECU.
    u(0x3E7, 0, "Generic Sensor 1", "raw", 1.0, 0.0),
    u(0x3E7, 2, "Generic Sensor 2", "raw", 1.0, 0.0),
    u(0x3E7, 4, "Generic Sensor 3", "raw", 1.0, 0.0),
    u(0x3E7, 6, "Generic Sensor 4", "raw", 1.0, 0.0),
    u(0x3E8, 0, "Generic Sensor 5", "raw", 1.0, 0.0),
    u(0x3E8, 2, "Generic Sensor 6", "raw", 1.0, 0.0),
    u(0x3E8, 4, "Generic Sensor 7", "raw", 1.0, 0.0),
    u(0x3E8, 6, "Generic Sensor 8", "raw", 1.0, 0.0),
    u(0x3E9, 0, "Generic Sensor 9", "raw", 1.0, 0.0),
    u(0x3E9, 2, "Generic Sensor 10", "raw", 1.0, 0.0),
    u(0x3E9, 4, "Target Lambda", "lambda", 0.001, 0.0),
    bit(0x3E9, 6, 7, "Nitrous Stage 1 Output State"),
    bit(0x3E9, 6, 6, "Nitrous Stage 2 Output State"),
    bit(0x3E9, 6, 5, "Nitrous Stage 3 Output State"),
    bit(0x3E9, 6, 4, "Nitrous Stage 4 Output State"),
    bit(0x3E9, 6, 3, "Nitrous Stage 5 Output State"),
    bit(0x3E9, 6, 2, "Nitrous Stage 6 Output State"),
    bit(0x3E9, 6, 1, "Water Injection Advanced Output State"),
    by(0x3E9, 7, 1, true, "Torque Management Knob", "raw"),
    // 0x3EA, 50 Hz
    u(0x3EA, 0, "Gearbox Line Pressure", "kPa", 0.1, P),
    u(0x3EA, 2, "Injection Stage 3 Duty Cycle", "%", 0.1, 0.0),
    u(0x3EA, 4, "Injection Stage 4 Duty Cycle", "%", 0.1, 0.0),
    u(0x3EA, 6, "Crank Case Pressure", "kPa", 0.1, P),
    // 0x3EB, 50 Hz
    by(0x3EB, 0, 4, false, "Race Timer", "ms"),
    i(0x3EB, 4, "Ignition Angle Bank 1", "deg", 0.1, 0.0),
    i(0x3EB, 6, "Ignition Angle Bank 2", "deg", 0.1, 0.0),
    // 0x3EC, 50 Hz
    i(0x3EC, 0, "Torque Management Driveshaft RPM Target", "rpm", 1.0, 0.0),
    i(0x3EC, 2, "Torque Management Driveshaft RPM Target Error", "rpm", 1.0, 0.0),
    i(0x3EC, 4, "Torque Management Driveshaft RPM Target Error Ignition Correction", "deg", 0.1, 0.0),
    i(0x3EC, 6, "Torque Management Driveshaft RPM Timed Ignition Correction", "deg", 0.1, 0.0),
    // 0x3ED, 50 Hz
    i(0x3ED, 0, "Torque Management Combined Ignition Correction", "deg", 0.1, 0.0),
    // 0x3EE-0x3EF, 20 Hz
    u(0x3EE, 0, "Wideband Sensor 5", "lambda", 0.001, 0.0),
    u(0x3EE, 2, "Wideband Sensor 6", "lambda", 0.001, 0.0),
    u(0x3EE, 4, "Wideband Sensor 7", "lambda", 0.001, 0.0),
    u(0x3EE, 6, "Wideband Sensor 8", "lambda", 0.001, 0.0),
    u(0x3EF, 0, "Wideband Sensor 9", "lambda", 0.001, 0.0),
    u(0x3EF, 2, "Wideband Sensor 10", "lambda", 0.001, 0.0),
    u(0x3EF, 4, "Wideband Sensor 11", "lambda", 0.001, 0.0),
    u(0x3EF, 6, "Wideband Sensor 12", "lambda", 0.001, 0.0),
    // 0x3F0-0x3F1, 50 Hz
    u(0x3F0, 0, "Shock Travel Sensor Front Left (Uncalibrated)", "mm", 0.1, 0.0),
    u(0x3F0, 2, "Shock Travel Sensor Front Right (Uncalibrated)", "mm", 0.1, 0.0),
    u(0x3F0, 4, "Shock Travel Sensor Rear Left (Uncalibrated)", "mm", 0.1, 0.0),
    u(0x3F0, 6, "Shock Travel Sensor Rear Right (Uncalibrated)", "mm", 0.1, 0.0),
    i(0x3F1, 0, "Shock Travel Sensor Front Left", "mm", 0.1, 0.0),
    i(0x3F1, 2, "Shock Travel Sensor Front Right", "mm", 0.1, 0.0),
    i(0x3F1, 4, "Shock Travel Sensor Rear Left", "mm", 0.1, 0.0),
    i(0x3F1, 6, "Shock Travel Sensor Rear Right", "mm", 0.1, 0.0),
    // 0x3F2-0x3F3, 20 Hz. 0 = error.
    i(0x3F2, 0, "Ride Height Sensor Front", "mm", 0.1, 0.0).err0(),
    i(0x3F2, 2, "Ride Height Sensor Front Uncalibrated", "mm", 0.1, 0.0).err0(),
    i(0x3F2, 4, "Ride Height Sensor Front Derivative", "mm/s", 0.1, 0.0).err0(),
    i(0x3F3, 0, "Ride Height Sensor Rear", "mm", 0.1, 0.0).err0(),
    i(0x3F3, 2, "Ride Height Sensor Rear Uncalibrated", "mm", 0.1, 0.0).err0(),
    i(0x3F3, 4, "Ride Height Sensor Rear Derivative", "mm/s", 0.1, 0.0).err0(),
    // 0x469, 5 Hz
    u(0x469, 0, "ECU Temperature", "K", 0.1, 0.0),
    u(0x469, 4, "Oil Level Percentage", "%", 0.1, 0.0),
    // 0x470, 20 Hz. Gear enums: 1-10 gears, 0 N, -1 R, -2 P, -3 unknown, -4 D, -5 S, -6 M, -7 L, -8 OD.
    u(0x470, 0, "Wideband Overall", "lambda", 0.001, 0.0),
    u(0x470, 2, "Wideband Bank 1", "lambda", 0.001, 0.0),
    u(0x470, 4, "Wideband Bank 2", "lambda", 0.001, 0.0),
    by(0x470, 6, 1, true, "Gear Selector Position", "enum"),
    by(0x470, 7, 1, true, "Gear", "enum"),
    // 0x471, 50 Hz
    i(0x471, 0, "Injector Pressure Differential", "kPa", 0.1, 0.0),
    u(0x471, 2, "Accelerator Pedal Position", "%", 0.1, 0.0),
    u(0x471, 4, "Exhaust Manifold Pressure", "kPa", 0.1, 0.0),
    // 0x472, 20 Hz
    u(0x472, 0, "Cruise Control Target Speed", "km/h", 0.1, 0.0),
    u(0x472, 2, "Cruise Control Last Target Speed", "km/h", 0.1, 0.0),
    i(0x472, 4, "Cruise Control Speed Error", "km/h", 0.1, 0.0),
    bits(0x472, 6, 7, 6, 4, "Cruise Control Controller State"),
    bits(0x472, 6, 3, 7, 0, "Cruise Control Input State"),
    // 0x473, 10 Hz
    by(0x473, 0, 4, false, "Total Fuel Used", "cc"),
    bit(0x473, 4, 7, "Rolling Antilag Switch State"),
    bit(0x473, 4, 6, "Antilag Switch State"),
    bit(0x473, 4, 5, "Antilag Output State"),
    bit(0x473, 4, 4, "Traction Control Switch State"),
    bit(0x473, 4, 3, "Primary Fuel Pump Output State"),
    bit(0x473, 4, 2, "Aux 1 Fuel Pump Output State"),
    bit(0x473, 4, 1, "Aux 2 Fuel Pump Output State"),
    bit(0x473, 4, 0, "Aux 3 Fuel Pump Output State"),
    bit(0x473, 5, 7, "Nitrous Enable 1 Switch State"),
    bit(0x473, 5, 6, "Nitrous Enable 1 Output State"),
    bit(0x473, 5, 5, "Nitrous Enable 2 Switch State"),
    bit(0x473, 5, 4, "Nitrous Enable 2 Output State"),
    bit(0x473, 5, 3, "Nitrous Enable 3 Switch State"),
    bit(0x473, 5, 2, "Nitrous Enable 3 Output State"),
    bit(0x473, 5, 1, "Nitrous Enable 4 Switch State"),
    bit(0x473, 5, 0, "Nitrous Enable 4 Output State"),
    bit(0x473, 6, 7, "Nitrous Override 1 Switch State"),
    bit(0x473, 6, 6, "Nitrous Override 1 Output State"),
    bit(0x473, 6, 5, "Nitrous Override 2 Switch State"),
    bit(0x473, 6, 4, "Nitrous Override 2 Output State"),
    bit(0x473, 6, 3, "Nitrous Override 3 Switch State"),
    bit(0x473, 6, 2, "Nitrous Override 3 Output State"),
    bit(0x473, 6, 1, "Nitrous Override 4 Switch State"),
    bit(0x473, 6, 0, "Nitrous Override 4 Output State"),
    bit(0x473, 7, 7, "Water Injection Advanced Enable Switch State"),
    bit(0x473, 7, 6, "Water Injection Advanced Enable Output State"),
    bit(0x473, 7, 5, "Water Injection Advanced Override Switch State"),
    bit(0x473, 7, 4, "Water Injection Advanced Override Output State"),
    bits(0x473, 7, 3, 7, 0, "Cut Percentage Method"),
    // 0x474, 20 Hz
    i(0x474, 0, "Vertical G", "m/s2", 0.1, 0.0),
    i(0x474, 2, "Pitch Rate", "deg/s", 0.1, 0.0),
    i(0x474, 4, "Roll Rate", "deg/s", 0.1, 0.0),
    i(0x474, 6, "Yaw Rate", "deg/s", 0.1, 0.0),
    // 0x475, 5 Hz
    u(0x475, 0, "Primary Fuel Pump Duty Cycle", "%", 0.1, 0.0),
    u(0x475, 2, "Aux 1 Fuel Pump Duty Cycle", "%", 0.1, 0.0),
    u(0x475, 4, "Aux 2 Fuel Pump Duty Cycle", "%", 0.1, 0.0),
    u(0x475, 6, "Aux 3 Fuel Pump Duty Cycle", "%", 0.1, 0.0),
    // 0x476, 20 Hz
    u(0x476, 0, "Brake Pressure Rear", "kPa", 1.0, P),
    u(0x476, 2, "Brake Pressure Front Ratio", "%", 0.1, 0.0),
    u(0x476, 4, "Brake Pressure Rear Ratio", "%", 0.1, 0.0),
    i(0x476, 6, "Brake Pressure Difference (Front minus Rear)", "kPa", 1.0, 0.0),
    // 0x477, 10 Hz
    u(0x477, 0, "Engine Limiter Max RPM", "rpm", 1.0, 0.0),
    u(0x477, 2, "Cut Percentage", "%", 0.1, 0.0),
    by(0x477, 4, 1, false, "Engine Limiter Function", "enum"),
    by(0x477, 5, 1, false, "RPM Limiter Function", "enum"),
    by(0x477, 6, 1, false, "Cut Percentage Function", "enum"),
    bits(0x477, 7, 7, 7, 4, "Engine Limiter Method"),
    bits(0x477, 7, 3, 7, 0, "RPM Limiter Method"),
    // 0x6F0-0x6F2, 5 Hz: tyre sensors. 0 = error.
    u(0x6F0, 0, "Front Left Tyre Pressure", "kPa", 0.1, P).err0(),
    u(0x6F0, 2, "Front Right Tyre Pressure", "kPa", 0.1, P).err0(),
    u(0x6F0, 4, "Rear Left Tyre Pressure", "kPa", 0.1, P).err0(),
    u(0x6F0, 6, "Rear Right Tyre Pressure", "kPa", 0.1, P).err0(),
    u(0x6F1, 0, "Front Left Tyre Temperature", "K", 0.1, 0.0).err0(),
    u(0x6F1, 2, "Front Right Tyre Temperature", "K", 0.1, 0.0).err0(),
    u(0x6F1, 4, "Rear Left Tyre Temperature", "K", 0.1, 0.0).err0(),
    u(0x6F1, 6, "Rear Right Tyre Temperature", "K", 0.1, 0.0).err0(),
    u(0x6F2, 0, "Front Left Tyre Sensor Battery Voltage", "V", 0.001, 0.0).err0(),
    u(0x6F2, 2, "Front Right Tyre Sensor Battery Voltage", "V", 0.001, 0.0).err0(),
    u(0x6F2, 4, "Rear Left Tyre Sensor Battery Voltage", "V", 0.001, 0.0).err0(),
    u(0x6F2, 6, "Rear Right Tyre Sensor Battery Voltage", "V", 0.001, 0.0).err0(),
    // 0x6F3, 5 Hz
    u(0x6F3, 0, "Front Tyre Recommended Pressure", "kPa", 0.1, P),
    u(0x6F3, 2, "Rear Tyre Recommended Pressure", "kPa", 0.1, P),
    bit(0x6F3, 4, 3, "Rear Right Tyre Air Leak Detected"),
    bit(0x6F3, 4, 2, "Rear Left Tyre Air Leak Detected"),
    bit(0x6F3, 4, 1, "Front Right Tyre Air Leak Detected"),
    bit(0x6F3, 4, 0, "Front Left Tyre Air Leak Detected"),
    by(0x6F3, 5, 1, false, "Engine Protection Severity Level", "enum"),
    by(0x6F3, 6, 2, false, "Engine Protection Reason", "dtc"),
    // 0x6F4, 100 Hz: body lights and engine state
    bit(0x6F4, 0, 0, "Park Light State"),
    bit(0x6F4, 0, 1, "Head Light State"),
    bit(0x6F4, 0, 2, "High Beam Light State"),
    bit(0x6F4, 0, 3, "Left Indicator State"),
    bit(0x6F4, 0, 4, "Right Indicator State"),
    bits(0x6F4, 1, 3, 1, 0, "Engine State"),
    // 0x6F6, 5 Hz
    by(0x6F6, 0, 4, true, "Total Fuel Used Since Trip 1 Reset", "cc"),
    by(0x6F6, 4, 4, true, "Trip Meter 1", "m"),
    // 0x6F7, 10 Hz. Bit X = generic output X+1.
    by(0x6F7, 0, 4, false, "Generic Output 1-20 States", "bits"),
    u(0x6F7, 4, "Calculated Air Temperature", "K", 0.1, 0.0),
    u(0x6F7, 6, "Water Injection Advanced Solenoid Duty Cycle", "%", 0.1, 0.0),
    // 0x6F8, 5 Hz. Motor states: -1 input error, 0 disabled, 1 closed, 2 opening, 3 open, 4 closing, 5 paused.
    by(0x6F8, 0, 1, true, "Exhaust Cutout State", "enum"),
    by(0x6F8, 1, 1, true, "Nitrous Bottle Opener State", "enum"),
    by(0x6F8, 2, 1, true, "Generic Open Loop Motor Control 1 State", "enum"),
    by(0x6F8, 3, 1, true, "Generic Open Loop Motor Control 2 State", "enum"),
    by(0x6F8, 4, 1, true, "Generic Open Loop Motor Control 3 State", "enum"),
    u(0x6F8, 6, "Fuel Level Percentage 0", "%", 0.1, 0.0),
    // 0x6F9, 5 Hz
    u(0x6F9, 0, "Fuel Level Percentage 1", "%", 0.1, 0.0),
    // 0x6FF, 20 Hz. 0 = error.
    i(0x6FF, 0, "Torque Converter Pressure", "kPa", 0.1, P).err0(),
    i(0x6FF, 2, "Transfer Case Pressure", "kPa", 0.1, P).err0(),
    i(0x6FF, 4, "Air Conditioner Pressure", "kPa", 0.1, P).err0(),
    i(0x6FF, 6, "Power Steering Pressure", "kPa", 0.01, P).err0(),
    // 0x700, 50 Hz: internal R5 PDM, multiplexed (see Haltech's PD16 protocol). Raw.
    u(0x700, 0, "PDM Word 0", "raw", 1.0, 0.0),
    u(0x700, 2, "PDM Word 1", "raw", 1.0, 0.0),
    u(0x700, 4, "PDM Word 2", "raw", 1.0, 0.0),
    u(0x700, 6, "PDM Word 3", "raw", 1.0, 0.0),
    // 0x701, 20 Hz
    u(0x701, 0, "Fuel Consumption Average Economy", "L/100km", 0.1, 0.0),
    u(0x701, 2, "Fuel Consumption Instantaneous Economy", "L/100km", 0.1, 0.0),
    i(0x701, 4, "Air Conditioner Temperature", "K", 0.1, 0.0),
    u(0x701, 6, "Fuel Consumption Instantaneous Mileage", "km/L", 0.1, 0.0),
];

/// Every frame in the protocol and its nominal rate in Hz ("not guaranteed").
pub const FRAMES: &[(u16, u32)] = &[
    (0x360, 50), (0x361, 50), (0x362, 50), (0x363, 20), (0x364, 50), (0x368, 20),
    (0x369, 20), (0x36A, 20), (0x36B, 20), (0x36C, 20), (0x36D, 20), (0x36E, 20),
    (0x36F, 20), (0x370, 20), (0x371, 10), (0x372, 10), (0x373, 10), (0x374, 10),
    (0x375, 10), (0x376, 10), (0x377, 50), (0x380, 10), (0x3E0, 5), (0x3E1, 5),
    (0x3E2, 5), (0x3E3, 5), (0x3E4, 5), (0x3E5, 50), (0x3E6, 20), (0x3E7, 20),
    (0x3E8, 20), (0x3E9, 20), (0x3EA, 50), (0x3EB, 50), (0x3EC, 50), (0x3ED, 50),
    (0x3EE, 20), (0x3EF, 20), (0x3F0, 50), (0x3F1, 50), (0x3F2, 20), (0x3F3, 20),
    (0x469, 5), (0x470, 20), (0x471, 50), (0x472, 20), (0x473, 10), (0x474, 20),
    (0x475, 5), (0x476, 20), (0x477, 10), (0x6F0, 5), (0x6F1, 5), (0x6F2, 5),
    (0x6F3, 5), (0x6F4, 100), (0x6F6, 5), (0x6F7, 10), (0x6F8, 5), (0x6F9, 5),
    (0x6FF, 20), (0x700, 50), (0x701, 20),
];

/// Send period in ms for a frame.
pub fn period_ms(id: u16) -> Option<u32> {
    FRAMES.iter().find(|f| f.0 == id).map(|f| 1000 / f.1)
}

struct Index {
    by_id: HashMap<u16, Vec<usize>>,
    by_name: HashMap<&'static str, usize>,
}

fn index() -> &'static Index {
    static I: OnceLock<Index> = OnceLock::new();
    I.get_or_init(|| {
        let mut by_id: HashMap<u16, Vec<usize>> = HashMap::new();
        let mut by_name = HashMap::new();
        for (n, s) in SIGNALS.iter().enumerate() {
            by_id.entry(s.id).or_default().push(n);
            by_name.insert(s.name, n);
        }
        Index { by_id, by_name }
    })
}

/// Index of a channel by its name in the document. Panics on a typo, so a
/// misspelt channel fails the tests instead of silently reading nothing.
pub fn ch(name: &str) -> usize {
    *index().by_name.get(name).unwrap_or_else(|| panic!("no Haltech channel named {name:?}"))
}

/// The latest value of every channel; None until it has been received
/// (or while the channel reports an error).
#[derive(Clone, Debug)]
pub struct Channels(pub Vec<Option<f64>>);

impl Default for Channels {
    fn default() -> Self {
        Self(vec![None; SIGNALS.len()])
    }
}

impl Channels {
    pub fn get(&self, name: &str) -> Option<f64> {
        self.0[ch(name)]
    }
    pub fn set(&mut self, name: &str, v: f64) {
        self.0[ch(name)] = Some(v);
    }
    /// Is a flag channel on (false if never received).
    pub fn on(&self, name: &str) -> bool {
        self.get(name).is_some_and(|v| v != 0.0)
    }
    /// Every channel received so far, in table order.
    pub fn iter(&self) -> impl Iterator<Item = (&'static Signal, f64)> + '_ {
        SIGNALS.iter().zip(&self.0).filter_map(|(s, v)| v.map(|v| (s, v)))
    }
}

/// Update `ch` from one received frame. Returns false for IDs that are not
/// in the protocol.
pub fn decode(id: u16, d: &[u8], ch: &mut Channels) -> bool {
    let Some(list) = index().by_id.get(&id) else { return false };
    for &n in list {
        ch.0[n] = SIGNALS[n].read(d);
    }
    true
}

/// Build one frame from the channels (unset channels send raw 0). None if
/// no channel of the frame is set: like a real ECU, the fake one only sends
/// the frames it has data for.
pub fn encode(id: u16, ch: &Channels) -> Option<[u8; 8]> {
    let list = index().by_id.get(&id)?;
    let mut b = [0u8; 8];
    let mut any = false;
    for &n in list {
        if let Some(v) = ch.0[n] {
            SIGNALS[n].write(&mut b, v);
            any = true;
        }
    }
    any.then_some(b)
}

/// Engine Protection Reason as an OBD-II code: top 2 bits pick P/B/C/U,
/// the other 14 are the number in hex (0x2A00 = P2A00).
pub fn dtc(raw: u16) -> String {
    let letter = ['P', 'B', 'C', 'U'][(raw >> 14) as usize];
    format!("{letter}{:04X}", raw & 0x3FFF)
}

/// Gear or selector enum as the dash shows it.
pub fn gear_text(g: i32) -> String {
    match g {
        1..=10 => g.to_string(),
        0 => "N".into(),
        -1 => "R".into(),
        -2 => "P".into(),
        -4 => "D".into(),
        -5 => "S".into(),
        -6 => "M".into(),
        -7 => "L".into(),
        -8 => "OD".into(),
        _ => "-".into(),
    }
}

/// candump -l style line, e.g. "(1700000000.000000) vcan0 360#0384...".
pub fn candump_line(t: f64, iface: &str, id: u16, b: &[u8]) -> String {
    let hex: String = b.iter().map(|x| format!("{x:02X}")).collect();
    format!("({t:.6}) {iface} {id:03X}#{hex}")
}

/// Parse a candump line: the `-l` log format ("(t) can0 360#0BB8...") or the
/// default screen format ("can0  360   [8]  0B B8 ..."). Returns (id, data).
pub fn parse_candump(line: &str) -> Option<(u16, Vec<u8>)> {
    let hex = |t: &str| u8::from_str_radix(t, 16).ok();
    let tok: Vec<&str> = line.split_whitespace().collect();
    if let Some(frame) = tok.iter().find(|w| w.contains('#')) {
        let (id, data) = frame.split_once('#')?;
        let data = (0..data.len() / 2).map(|i| hex(data.get(2 * i..2 * i + 2)?)).collect::<Option<_>>()?;
        return Some((u16::from_str_radix(id, 16).ok()?, data));
    }
    let k = tok.iter().position(|t| t.starts_with('['))?;
    let dlc: usize = tok[k].trim_matches(['[', ']']).parse().ok()?;
    let data: Vec<u8> = tok.get(k + 1..k + 1 + dlc)?.iter().map(|t| hex(t)).collect::<Option<_>>()?;
    Some((u16::from_str_radix(tok.get(k.checked_sub(1)?)?, 16).ok()?, data))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn table_is_consistent() {
        let mut names = std::collections::HashSet::new();
        for s in SIGNALS {
            assert!(names.insert(s.name), "duplicate {}", s.name);
            assert!(period_ms(s.id).is_some(), "{} 0x{:X} has no rate", s.name, s.id);
            assert!(s.last_byte() < 8);
        }
        // no two channels of a frame share a bit
        for &(id, _) in FRAMES {
            let mut used = 0u64;
            for s in SIGNALS.iter().filter(|s| s.id == id) {
                let (lo, w, _) = s.span();
                let m = if w == 64 { u64::MAX } else { ((1u64 << w) - 1) << lo };
                assert_eq!(used & m, 0, "{} overlaps in 0x{id:X}", s.name);
                used |= m;
            }
            assert!(used != 0, "0x{id:X} has no channels");
        }
    }

    #[test]
    fn document_example_and_known_frames() {
        // 0x360: 3000 rpm, 101.3 kPa abs
        let mut c = Channels::default();
        decode(0x360, &[0x0B, 0xB8, 0x03, 0xF5, 0, 0, 0, 0], &mut c);
        assert_eq!(c.get("RPM"), Some(3000.0));
        assert!((c.get("Manifold Pressure").unwrap() - 101.3).abs() < 1e-9);
        // oil pressure raw 4013 = 300 kPa gauge
        decode(0x361, &[0, 0, 0x0F, 0xAD, 0, 0, 0, 0], &mut c);
        assert!((c.get("Oil Pressure").unwrap() - 300.0).abs() < 1e-9);
        // signed gear -1 = reverse, combined gear selector high byte
        decode(0x470, &[0, 0, 0, 0, 0, 0, 0xFC, 0xFF], &mut c);
        assert_eq!(c.get("Gear"), Some(-1.0));
        assert_eq!(c.get("Gear Selector Position"), Some(-4.0));
        // bit flags: oil light 1:0, CEL 7:7
        decode(0x3E4, &[0, 0x01, 0, 0, 0, 0, 0, 0x80], &mut c);
        assert!(c.on("Oil Pressure Light") && c.on("Check Engine Light") && !c.on("Battery Light Active"));
        // bit range: cruise input state 6:3-7:0 (12 bits)
        decode(0x472, &[0, 0, 0, 0, 0, 0, 0x20, 0xA8], &mut c);
        assert_eq!(c.get("Cruise Control Input State"), Some(168.0)); // Set/Accel/+
        assert_eq!(c.get("Cruise Control Controller State"), Some(2.0)); // cruising
        // 0 = error on tyre pressure
        decode(0x6F0, &[0; 8], &mut c);
        assert_eq!(c.get("Front Left Tyre Pressure"), None);
        // short frame: channels past the end are not read
        decode(0x372, &[0, 141], &mut c);
        assert!((c.get("Battery Voltage").unwrap() - 14.1).abs() < 1e-9);
        assert_eq!(c.get("Barometric Pressure"), None);
        assert_eq!(dtc(0x2A00), "P2A00");
        assert_eq!(dtc(0x4123), "B0123");
    }

    #[test]
    fn every_channel_round_trips() {
        let mut a = Channels::default();
        for (n, s) in SIGNALS.iter().enumerate() {
            // a value inside every field: 1 raw step above zero, or -1 for signed
            let (_, w, signed) = s.span();
            let raw = if signed { -1.0 } else { ((n % 200) as f64 + 1.0).min(((1u64 << w) - 1) as f64) };
            a.0[n] = Some(raw * s.scale + s.offset);
        }
        let mut b = Channels::default();
        for &(id, _) in FRAMES {
            assert!(decode(id, &encode(id, &a).unwrap(), &mut b));
        }
        for (n, s) in SIGNALS.iter().enumerate() {
            let (x, y) = (a.0[n].unwrap(), b.0[n].unwrap_or(f64::NAN));
            assert!((x - y).abs() < 1e-6, "{}: {x} vs {y}", s.name);
        }
    }

    #[test]
    fn candump_formats() {
        assert_eq!(parse_candump("(1700000000.000000) vcan0 360#0BB803F5"), Some((0x360, vec![0x0B, 0xB8, 0x03, 0xF5])));
        assert_eq!(parse_candump("  can0  3E4   [8]  00 01 00 00 00 00 00 80"), Some((0x3E4, vec![0, 1, 0, 0, 0, 0, 0, 0x80])));
    }
}
