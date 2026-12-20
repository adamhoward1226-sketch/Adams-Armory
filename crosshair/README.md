# CrossHair – Android hunting app

Ballistic calculator plus an offline backroads map of British Columbia and Alberta. Everything runs with no cell signal once the map pack is on the phone.

## Install on your phone
1. On your phone, open **github.com/adamhoward1226-sketch/Adams-Armory/releases/tag/crosshair-apk** and tap **CrossHair.apk**.
2. Open the file. If Android asks, allow your browser to **Install unknown apps**, then tap **Install** (Play Protect: **More details ▸ Install anyway**).
3. Open CrossHair ▸ **Map** ▸ **Get the map pack** while on Wi-Fi (about 1 GB, one time). Android keeps downloading if you leave the app.

## Ballistics
- Calibers: .308 Win, .223 Rem, .22 LR, 7.62x39, .30-06, .300 Win Mag, each with common factory bullet weights.
- Barrel 16, 20 or 24 inches (factory velocity is adjusted per inch), zero at 50, 100, 150 or 200 m, target 50–1000 m.
- Tells you to **dial up** or **dial down** in MOA and clicks, plus drop, velocity, energy and a full range card.
- Optional: scope click value, scope height, temperature, elevation, wind and shot angle.
- The solver is the same point-mass solver as Adam's Armory (`www/ballistics.js`); loads are in `www/loads.js`.

## Map
- GPS position with UTM and lat/lon, accuracy and elevation. GPS needs no internet.
- Tap any point for its distance and bearing from you, and send that distance to the calculator.
- Waypoints ("Mark here" for the truck), and trail recording to find your way back.
- Map data: OpenStreetMap (roads incl. forest service roads and tracks, trails, rivers, lakes, peaks, campsites, parks). FSRs show in orange, dirt tracks dashed brown, trails dashed red.

## How it is built
- `www/` is the app (HTML/JS, MapLibre + PMTiles bundled, no internet needed). `android/` is the Capacitor shell; `MapPackPlugin.java` downloads and reads the map file.
- **Build CrossHair APK** workflow runs on every push that changes `crosshair/` and updates the `crosshair-apk` release.
- **Build CrossHair map pack** workflow (run it by hand from the Actions tab) builds `bcab.pmtiles` from the latest OpenStreetMap data with planetiler and `maps/schema.yml`, and puts it on the `crosshair-maps` release. Re-run it any time for fresher roads, then use **Update map pack** in the app.

Map data © OpenStreetMap contributors, ODbL.
