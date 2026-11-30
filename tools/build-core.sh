#!/bin/sh
# Build the Rust core to WebAssembly: core/bruhcore.wasm (needs: rustup target add wasm32-unknown-unknown)
set -e
cd "$(dirname "$0")/../core-rs"
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/bruhcore.wasm ../core/bruhcore.wasm
echo "core/bruhcore.wasm: $(wc -c < ../core/bruhcore.wasm) bytes"
