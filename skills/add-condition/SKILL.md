---
name: add-condition
description: Add a new condition (a situation or impairment a prototype can be seen through) to UXShoes, in the viewer layer, the kit layer or both.
---

# Add a condition

Read `conditions/README.md` first: how conditions work, the two layers, and how combinations behave.

1. **Decide the layer:** how the screen looks → viewer; what a tap does → kit (the layering rule, `docs/kit.md`).
2. **For one project only,** add it in a script loaded after `conditions.js` and before `viewer.js`:

   ```js
   CONDITIONS.add({ id: "fog", name: "Fogged screen", group: "around", suits: "any",
     need: "Steam on the glass: key actions need contrast.",
     viewer: function (ctx, on) { ctx.layer("fog").style.display = on ? "block" : "none"; } });
   ```

   A kit effect goes in the screen: `UXSKIT.addCondition("fog", function (on, device) { … })`.
3. **For everyone,** add it to `conditions/conditions.js` and its effect to `conditions-viewer.js` / `conditions.css` (or the kit). Then add sources and limits to `conditions/README.md`.
4. **Write the `need`** as the design need it argues for, not what a person "sees". Mark `approx: true` if it stands in for a human condition.
5. **Check:** `python3 conditions/tests/run_tests.py` (new conditions are tested alone, in pairs and on every device automatically), then look at it on two devices.
6. **Keep the thread:** if it's for everyone, open a pull request with your sources (CONTRIBUTING.md).
