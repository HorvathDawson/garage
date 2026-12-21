#!/bin/sh
# Build the browser demo and copy it into the garage site.
#   rustup target add wasm32-unknown-unknown && cargo install wasm-pack
set -e
cd "$(dirname "$0")"
wasm-pack build --release --target web --out-dir pkg --no-typescript
OUT=../public/assets/projects/a40-austin/blog/dash/demo
mkdir -p "$OUT"
cp pkg/a40_dash.js pkg/a40_dash_bg.wasm web/index.html "$OUT"/
cp web/poster.jpg "$OUT"/   # the dash with its screen off: gauges/plus/panel.png over black
echo "demo -> $OUT"
