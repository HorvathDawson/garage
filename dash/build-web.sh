#!/bin/sh
# Build the browser demo and copy it into the garage site.
#   rustup target add wasm32-unknown-unknown && cargo install wasm-pack
set -e
cd "$(dirname "$0")"
wasm-pack build --release --target web --out-dir pkg --no-typescript
OUT=../public/assets/projects/a40-austin/blog/dash/demo
mkdir -p "$OUT"
cp pkg/a40_dash.js pkg/a40_dash_bg.wasm web/index.html "$OUT"/
cp ../public/assets/projects/a40-austin/blog/dash/dash-option-plus.jpg "$OUT"/poster.jpg
echo "demo -> $OUT"
