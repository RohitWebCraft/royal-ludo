#!/bin/sh
# Run after "npx cap add android": installs the app icon and splash screen.
set -e
R=android/app/src/main/res
cp -r android-res/res/. "$R/"
find "$R" -name splash.png -exec cp android-res/splash.png {} \;
