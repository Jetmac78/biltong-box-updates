# biltong-box-updates

Firmware updates for the Smart Biltong Box.

Every box checks `manifest.json` in this repository every 6 hours. When the version
there is newer than the one it is running, its dashboard shows **Update available**
with an **Install update** button, and the box downloads the firmware file named in the
manifest and installs it itself.

## How a release is made

The firmware is built here by GitHub Actions from `firmware/smart-biltong-box.yaml`.
No compiled file is ever uploaded from a computer.

1. Change `firmware/smart-biltong-box.yaml` (and the dashboard in
   `firmware/packages/biltong_dashboard_js.yaml`), and raise `project: version`.
2. Add the version to `CHANGELOG.md`.
3. **Actions** tab > **Build firmware** > **Run workflow** with *publish* off. That is a
   test build; nothing changes for the boxes.
4. When it passes, run it again with *publish* on and a one-line note. It makes the
   GitHub release and updates `manifest.json`. Every box offers the update within 6 hours.

## What is inside the firmware

The product build holds no personal passwords. Its four product defaults live in this
repository's Actions secrets (Settings > Secrets and variables > Actions) and are written
into the build only while it runs:

| Actions secret | Used for |
| --- | --- |
| `PRODUCT_WEB_PASSWORD` | factory login for the box's web page (username `biltong`) |
| `PRODUCT_AP_PASSWORD` | the "Smart Biltong Box Setup" hotspot |
| `PRODUCT_API_KEY` | adding the box to Home Assistant |
| `PRODUCT_LINK_KEY` | the box-to-door-display link (the display must use the same key) |

These are the same on every box and go in the customer manual. Customers can change
the web login on their dashboard (Advanced settings & service > Change login). The door
screen's Settings > press and hold **Reset login** puts the factory login back.
