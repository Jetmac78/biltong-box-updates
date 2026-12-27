# Changelog

Firmware for the biltong box (ESP32 controller, `biltong-box`) and its door display
(ESP32-S3 touchscreen, `biltong-display`). Newest first. Each version carries the
changes before it. Only the box updates itself from this repository; the display is
installed from ESPHome Device Builder.

## Box v3.5 — product build (not published yet)
- Built by GitHub Actions from `firmware/smart-biltong-box.yaml`; no personal passwords inside.
- Dry rooms: when the box air is more than 8% drier than the humidity target, the exhaust fan drops
  from its 15% floor to 5% so the box keeps the meat's own moisture (circulation keeps running).
- New Droewors program (texture 3): 6 h surface stage for the casing, 72 F, humidity 55% then 50%,
  steady airflow, done at 58% weight loss (snapping dry), 86 F over-temperature cutoff. "Start Droewors"
  on the dashboard and a fourth button on the door screen (display v3.5). Biltong starts now reset the cutoff to 95 F.
- Customers can change the web login (dashboard: Advanced settings & service > Change login).
  It is stored on the box. Door screen Settings > press and hold Reset login restores the factory login
  (needs display v3.5).
- Name everywhere: Smart Biltong Box. Setup hotspot: "Smart Biltong Box Setup".
- Sends the drying rate to the display for "Amper daar! about N h to go".
- Time left follows the drying curve: the drying rate is smoothed over the last 4 h, and the box fits how
  fast that rate is falling over the last 12 h to work out when the target will be reached (new "Time Left"
  and "Time Left Mode" sensors, sent to the door screen and dashboard). Says "slowing" when the target may
  not be reached at the current settings. On the test batch: about 3 h off on average, against about 7 h for the
  old straight-line estimate, which was always too early.
- Humidity adjusts the heat ("Humidity Adjusts Heat", on by default): when the box is more than 5% under its
  humidity target, the thermostat steps down 0.9 F every 15 min, up to 5.4 F cooler and never below 68 F; when it is
  more than 5% over, it steps up, up to 3.6 F warmer (kept under 79 F and 4 C below the cutoff). Within 5% of the
  target it holds. The temperature you pick stays the starting point: any change from the door screen, Home
  Assistant or a new batch resets the correction. New sensors "Humidity Heat Offset" and "Chosen Temperature".
- Dashboard v1.5: time left from the box; temperature and humidity lines on the history chart smoothed (2 h average); shows when the box is running cooler or warmer than the temperature you picked.
- Firmware upload from a computer now goes through the box's own page (behind the login),
  not ESPHome's network push.
- Dashboard 1.4: Smart Biltong Box name, badge and tab icon; Amper daar / Lekker! Klaar messages;
  Change login form; only offers an update that is newer than the running version.

## Box v3.4 — 24 Dec 2026 (installed on box 1 by hand)
- Drying-cycle log every 15 minutes, kept through power cuts: `/log.json`, `/log.csv`.
- Batch history (last 10 batches). Dashboard 1.3 adds the "This batch" chart and CSV download.
- Not published here: that build held personal passwords.

## Box v3.3 — 24 Dec 2026 (installed on box 1)
- Web dashboard is now the box's main page (`web_server: local: false`, `js_url: /0.js`,
  `js_include: packages/biltong_dashboard_js.yaml`). Works without internet.
- New buttons: Start Wet, Start Medium, Start Dry (same program as the door screen).
- Self-update: `project: jetmac78.biltong-box` version 3.3; reads `manifest.json` here
  every 6 hours and installs when someone taps **Install update**.
- No Wi-Fi name or password inside the firmware; the box uses the network saved through
  the setup hotspot or web.esphome.io.
- Includes the v3.2 drying program and the v3.2.1 changes below.

## Dashboard script 1.2 — 24 Dec 2026
- Runs as the page itself. **Service page** loads ESPHome's own page from oi.esphome.io
  (needs internet).
- 1.1 (23 Dec): Update available card. 1.0 (23 Dec): first version.

## Display v3.3.1 — 24 Dec 2026 (installed)
- Faults screen: tap FAULT › to see each active fault and what to check.
- Includes v3.3: Wet / Medium / Dry start screen, phase and day in the header.

## Box v3.2.1 — 22 Dec 2026 (rolled into v3.3)
- Scale calibration: `multiply` after `calibrate_linear` (raw_1l 0.53900, raw_1r 0.53252,
  raw_2l 0.53890, raw_2r 0.52364).
- Back-rod HX711 pins swapped to match plugs J32/J33 (raw_2l GPIO35/13, raw_2r GPIO34/23).
- Sends `fault_heat_slow` and `overtemp` to the display for its Faults screen.

## Box v3.2 — 20 Dec 2026 (rolled into v3.3)
- One-tap drying program: Texture Wet 50 % / Medium 55 % / Dry 62 % weight loss;
  phases Surface, Drying, Finishing, Done; no heat when idle or done; Tare ends the batch.

## Earlier — 20 Dec 2026
- Box v3.1: cutoff and probe spread in °F for Home Assistant.
- Box v3: Settings-screen commands from the display; self-test button.
- Display v3.2: temperatures in °F. Display v3 / v3.1: colour main screen, Settings screen,
  single file, ESP-IDF pinned to 5.5.5.

## Releasing an update
1. Raise `version` under `project:` in biltong-box.yaml and build.
2. Device Builder → Install → Advanced options → Download firmware binary → OTA update.
3. Add the `.ota.bin` here and set `version`, `path`, `md5` and `summary` in `manifest.json`.
4. Add an entry at the top of this file.
