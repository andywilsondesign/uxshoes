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
3. **Bringing in a prototype someone already made?**
   - Copy it into `screens/<scenario>-<short-name>.html`. Leave their original untouched.
   - Add the kit's two lines at the **top** of its `<head>`, before its own styles, so its own styles win. Set the body class.
   - If it was designed for landscape, add `<script>if (UXSKIT.alone) UXSKIT.orientation("landscape")</script>` after the kit, so it also opens sideways on its own (in the viewer, the variant's `orientation` does it).
   - **Saves:** route the action that would reach a server (pay, send, save) through `UXSKIT.save()`, so No signal and Slow device act on it, and show a short waiting and failure message. Change nothing else, and tell them exactly what you changed.
   - Anything with real people's data in it: replace it with made-up data and say so.
   - A prototype on the web can be a `src` address, but kit conditions won't reach it.
4. **Check:** `python3 tools/check.py <project>`; open the page on its own and in the viewer; try two conditions on it.
