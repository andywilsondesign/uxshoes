---
name: add-variant
description: Add a design (variant) for a UXShoes scenario: a prototype page drawn with the kit, registered in content.js.
---

# Add a variant

A variant is one design for a scenario. Several variants of the same moment can be compared with ← →.

1. **Make the page** `screens/<scenario>-<short-name>.html` from the template in `docs/kit.md`.
   - Draw only the screen, at native size; `body` class `phone`, `tablet`, `watch` or `web`.
   - Use kit classes and plain styling, the same fidelity as the other variants.
   - Made-up data only.
   - Anything that saves goes through `UXSKIT.save()`, and the screen shows what happens while it waits or fails.
   - If the design needs landscape: `orientation: "landscape"` on the variant, or `UXSKIT.orientation("landscape")` at the moment it's needed.
2. **Register it** in the scenario's `variants`: `{ name: "Code on screen", src: "screens/return-code.html" }`. 2–5 neutral words; no "recommended".
   - Two variants can share a page with a query string: `screens/collect.html?private=1`, read with `new URLSearchParams(location.search)`.
3. **Already have a prototype elsewhere?** Copy its HTML into `screens/`, add the kit's two lines to its `<head>`, and set the body class. A prototype on the web can be a `src` address, but kit conditions won't reach it.
4. **Check:** `python3 tools/check.py <project>`; open the page on its own and in the viewer; try two conditions on it.
