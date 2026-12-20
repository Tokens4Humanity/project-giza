#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
[ -f twin/node_modules/three/examples/jsm/libs/ammo.wasm.js ] || { echo 'Install locked dependencies in twin first.'; exit 1; }
app=native/build/GIZA.app
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.igmarinelli.giza.field</string>
<key>CFBundleExecutable</key><string>GIZA</string>
<key>CFBundleName</key><string>GIZA</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
command -v node > "$app/Contents/Resources/node-path"
xcrun swiftc -O -swift-version 5 -framework SceneKit -framework AppKit native/main.swift native/Command.swift native/Ascent.swift native/Timelapse.swift native/Film.swift -o "$app/Contents/MacOS/GIZA"
codesign -fs - "$app"
