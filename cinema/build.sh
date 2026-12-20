#!/bin/sh
set -eu
clang++ -std=c++17 -O3 -fobjc-arc -framework Metal -framework AppKit -framework CoreMedia -framework CoreVideo -framework AVFoundation -framework QuartzCore render.mm -o ../.local/cinema/render
