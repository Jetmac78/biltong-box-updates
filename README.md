# biltong-box-updates

Firmware updates for the biltong box.

The box checks `manifest.json` in this repository every few hours. When the
version there is newer than the one it is running, its dashboard shows
**Update available** with an **Install** button, and the box downloads the
`.ota.bin` file named in the manifest and installs it itself.

To release an update, follow the steps at the end of `CHANGELOG.md`.
Only change this repository when you mean every box to update.
