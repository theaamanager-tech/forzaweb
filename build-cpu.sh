set -eu
clang --target=wasm32 -fuse-ld="$(command -v wasm-ld-18 || command -v wasm-ld)" \
  -nostdlib -ffast-math -mbulk-memory -O3 -Wall -Wextra \
  -Wl,--no-entry,--strip-all,--export-dynamic,--export-memory -o media/raster.wasm src/raster.c
