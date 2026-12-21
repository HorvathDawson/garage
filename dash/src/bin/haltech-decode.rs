//! Decode a Haltech broadcast with the dash's own decoder and print every
//! channel. For checking the real ECU (build milestone 5):
//!
//!   candump can0 | haltech-decode          live, table refreshes each second
//!   haltech-decode drive.log               a candump -l log, table at the end
//!
//! IDs that are not in the Haltech protocol are counted, so another device
//! on the bus (or a wrong bitrate) shows up straight away.

use a40_dash::haltech::{self, Channels};
use std::collections::BTreeMap;
use std::io::{BufRead, Write};
use std::time::{Duration, Instant};

fn main() {
    let path = std::env::args().nth(1);
    let input: Box<dyn BufRead> = match &path {
        Some(p) => Box::new(std::io::BufReader::new(std::fs::File::open(p).expect("open log"))),
        None => Box::new(std::io::stdin().lock()),
    };
    let live = path.is_none();
    let mut ch = Channels::default();
    let mut seen: BTreeMap<u16, u64> = BTreeMap::new();
    let mut other: BTreeMap<u16, u64> = BTreeMap::new();
    let mut last = Instant::now();
    for line in input.lines().map_while(Result::ok) {
        let Some((id, data)) = haltech::parse_candump(&line) else { continue };
        if haltech::decode(id, &data, &mut ch) {
            *seen.entry(id).or_default() += 1;
        } else {
            *other.entry(id).or_default() += 1;
        }
        if live && last.elapsed() > Duration::from_secs(1) {
            last = Instant::now();
            print!("\x1b[2J\x1b[H");
            table(&ch, &seen, &other);
        }
    }
    table(&ch, &seen, &other);
}

fn table(ch: &Channels, seen: &BTreeMap<u16, u64>, other: &BTreeMap<u16, u64>) {
    let mut out = std::io::stdout().lock();
    let mut id = 0;
    for (s, v) in ch.iter() {
        if s.id != id {
            id = s.id;
            let _ = writeln!(out, "0x{id:03X}  ({} frames)", seen.get(&id).unwrap_or(&0));
        }
        let shown = match s.unit {
            "K" => format!("{:.1} °C", v - haltech::KELVIN),
            "dtc" => haltech::dtc(v as u16),
            "bool" => (if v != 0.0 { "on" } else { "off" }).to_string(),
            u => format!("{v:.3} {u}").replace(".000 ", " "),
        };
        let _ = writeln!(out, "    {:<58} {shown}", s.name);
    }
    if !other.is_empty() {
        let ids: Vec<String> = other.iter().map(|(i, n)| format!("0x{i:03X} x{n}")).collect();
        let _ = writeln!(out, "not in the Haltech protocol: {}", ids.join(", "));
    }
}
