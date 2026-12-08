---
name: add-device
description: Add a device or change a device's size in a UXShoes project (e.g. a kiosk, a car dashboard, a small phone).
---

# Add or change a device

Devices are merged key by key over the defaults, in `UXS.devices`. Fields: `docs/content.md`.

- **Resize one:** `devices: { phone: { w: 390, h: 844 } }`.
- **Add one** by reusing a frame:

  ```js
  devices: { kiosk: { w: 1080, h: 1920, label: "Kiosk", frame: "tablet", input: "touch", hand: false, kit: "tablet", maxScale: .6 } }
  ```

  Then `device: "kiosk"` on a scenario. Screens use the `kit` body class.
- **A new frame shape** (a dashboard, a terminal) is template work: add `.device.<frame>` styles in `viewer/viewer.css`, and run the tests.
- `input` decides which conditions are offered first; `hand: false` means no thumb.
- **Check:** `python3 tools/check.py <project>`; look at it in and out of full screen.
