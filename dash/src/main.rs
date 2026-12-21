fn main() {
    #[cfg(all(target_os = "linux", feature = "can"))]
    {
        let iface = std::env::var("DASH_CAN").unwrap_or_else(|_| "can0".into());
        if std::env::var("DASH_DEMO").is_err() {
            a40_dash::run_can(&iface).unwrap();
            return;
        }
    }
    a40_dash::run_demo().unwrap();
}
