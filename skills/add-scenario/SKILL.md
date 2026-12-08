---
name: add-scenario
description: Add a scenario (a moment: who, where, which device, which conditions) to a UXShoes project.
---

# Add a scenario

A scenario is one moment someone is in. It becomes one screen-tall section with its own panel, device and scene.

1. **Ask, or decide and say so:** what they're trying to do, who, where, which device, landscape or not, which conditions fit.
2. **Add the scene** if the place is new: `scenes: { "<id>": { label, tint } }` in `content.js`.
3. **Add the scenario** to `UXS.scenarios`, where it falls in the sequence:

   ```js
   { id: "return", group: "after", name: "Send them back", device: "phone", people: ["customer"],
     scenes: ["doorstep"], conditions: ["onehand"],
     summary: "Print nothing: show a code at the drop-off.",
     variants: [ { name: "Code on screen", src: "screens/return.html" } ],
     panel: [ ... ] }
   ```

   Fields: `docs/content.md`. If `group` or a person is new, add it to `groups` or `people`.
4. **Add a screen** (`skills/add-variant`), or leave `variants` empty to show a placeholder.
5. **Write the panel** (`skills/customise-panel`).
6. **Check:** `python3 tools/check.py <project>`, then look at it.
