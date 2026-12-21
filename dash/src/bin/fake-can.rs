//! Fake Haltech ECU: runs the drive-cycle simulator and sends the Haltech
//! broadcast frames at their real rates.
//!
//!   fake-can --log drive.log [--seconds 60]   write a candump -l log (any OS),
//!                                             replay with `canplayer -I drive.log`
//!   fake-can vcan0                            send live on a SocketCAN interface
//!                                             (Linux, build with --features can)

use a40_dash::{dash, haltech, sim};

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let arg = |name: &str| args.iter().position(|a| a == name).and_then(|i| args.get(i + 1)).cloned();
    if let Some(path) = arg("--log") {
        let secs: f32 = arg("--seconds").and_then(|s| s.parse().ok()).unwrap_or(60.0);
        write_log(&path, secs, &arg("--iface").unwrap_or_else(|| "vcan0".into()));
        return;
    }
    let iface = args.first().cloned().unwrap_or_else(|| "vcan0".into());
    send_live(&iface);
}

/// Frames due between two times, each at its rate in the Haltech protocol.
fn frames_for(ms_before: u32, ms: u32) -> impl Iterator<Item = u16> {
    haltech::FRAMES.iter().filter(move |(_, hz)| ms_before / (1000 / hz) != ms / (1000 / hz)).map(|&(id, _)| id)
}

fn write_log(path: &str, secs: f32, iface: &str) {
    use std::io::Write;
    let mut f = std::io::BufWriter::new(std::fs::File::create(path).expect("create log"));
    let mut s = sim::Sim::new();
    let mut ch = haltech::Channels::default();
    let dt = (sim::DT * 1000.0) as u32;
    let (mut ms, t0) = (0u32, 1_700_000_000.0f64);
    let mut n = 0;
    while (ms as f32) < secs * 1000.0 {
        dash::write(&s.step(), &mut ch);
        let before = ms;
        ms += dt;
        for id in frames_for(before, ms) {
            let Some(data) = haltech::encode(id, &ch) else { continue };
            writeln!(f, "{}", haltech::candump_line(t0 + ms as f64 / 1000.0, iface, id, &data)).unwrap();
            n += 1;
        }
    }
    eprintln!("wrote {n} frames ({secs} s) to {path}");
}

#[cfg(all(target_os = "linux", feature = "can"))]
fn send_live(iface: &str) {
    use socketcan::{CanFrame, CanSocket, EmbeddedFrame, Socket, StandardId};
    let sock = CanSocket::open(iface).expect("open CAN interface (run dash/tools/vcan-up.sh?)");
    let mut s = sim::Sim::new();
    let mut ch = haltech::Channels::default();
    let dt = (sim::DT * 1000.0) as u32;
    let mut ms = 0u32;
    eprintln!("fake Haltech on {iface}, Ctrl-C to stop");
    loop {
        dash::write(&s.step(), &mut ch);
        let before = ms;
        ms += dt;
        for id in frames_for(before, ms) {
            let Some(data) = haltech::encode(id, &ch) else { continue };
            let frame = CanFrame::new(StandardId::new(id).unwrap(), &data).unwrap();
            let _ = sock.write_frame(&frame);
        }
        std::thread::sleep(std::time::Duration::from_millis(dt as u64));
    }
}

#[cfg(not(all(target_os = "linux", feature = "can")))]
fn send_live(_iface: &str) {
    eprintln!("live sending needs Linux SocketCAN: cargo run --features can --bin fake-can -- vcan0\n\
               (on a Mac use `cargo run` for the built-in fake bus, or --log to write a candump file)");
    std::process::exit(2);
}
