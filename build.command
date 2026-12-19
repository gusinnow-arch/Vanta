#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export MACOSX_DEPLOYMENT_TARGET=10.13
mkdir -p build
out="$(mktemp -d "$PWD/build/compile.XXXXXX")"
app="$out/Vanta.app"
ditto Vanta.app "$app"
icons="$out/AppIcon.iconset"
mkdir -p "$icons"
res="$app/Contents/Resources"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" "$res/Vanta.png" --out "$icons/icon_${size}x${size}.png" >/dev/null
  sips -z "$((size*2))" "$((size*2))" "$res/Vanta.png" --out "$icons/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$icons" -o "$res/AppIcon.icns"
iconutil -c iconset "$res/AppIcon.icns" -o "$out/check.iconset"
for icon in "$icons"/*.png; do
  test -s "$out/check.iconset/$(basename "$icon")"
done
bin="$app/Contents/MacOS/Vanta"
rm "$bin"
xcrun --sdk macosx swiftc -swift-version 5 -O -target x86_64-apple-macosx10.13 -sdk "$(xcrun --sdk macosx --show-sdk-path)" -framework Cocoa -framework JavaScriptCore -Xlinker -rpath -Xlinker /usr/lib/swift -Xlinker -rpath -Xlinker @executable_path/../Frameworks Sources/main.swift -o "$bin"
runtime="$(dirname "$(xcrun -f swiftc)")/../lib/swift-5.0/macosx"
fw="$app/Contents/Frameworks"
mkdir -p "$fw"
if [[ ! -f "$runtime/libswiftCore.dylib" ]]; then
 echo "Не найдены библиотеки Swift для High Sierra. Выбери Xcode 16.4."
 exit 1
fi
# Copy the transitive Swift dependencies needed before macOS 10.14.4.
copy_swift() {
 local name src
 while read -r name; do
   [[ -n "$name" && ! -f "$fw/$name" ]] || continue
   src="$runtime/$name"
   if [[ ! -f "$src" ]]; then echo "Missing $src"; exit 1; fi
   cp "$src" "$fw/$name"
   codesign --force -s - "$fw/$name"
   copy_swift "$fw/$name"
 done < <(otool -L "$1" | awk '/^[[:space:]]+@rpath\/libswift/{sub("@rpath/","",$1);print $1}')
}
copy_swift "$bin"
test -f "$fw/libswiftCore.dylib"
codesign --force -s - "$app"
codesign --verify --deep --strict "$app"
lipo "$bin" -verify_arch x86_64
otool -l "$bin" | grep -E '(^[[:space:]]*(minos|version) 10\.13(\.0)?$)'
ditto -c -k --keepParent "$app" build/Vanta-Intel.zip
echo "$app"
if [[ "${CI:-}" != true ]]; then open -R "$app"; fi
