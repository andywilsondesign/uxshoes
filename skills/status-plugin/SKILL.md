---
name: status-plugin
description: Show a coloured status dot on UXShoes variants (e.g. confidence, review state) with a status function.
---

# Add a status plugin

Each variant has a dot by its name: grey unless you say otherwise.

- **By hand:** `{ name: "Code on screen", src: "…", status: "green" }`. Use `red`, `amber`, `green` or `grey`.
- **Computed:** a function in `content.js`, or in its own script loaded before `viewer.js`:

  ```js
  UXS.status = function (variant) {
    var r = (window.REVIEWS || {})[variant.src];
    return !r ? "grey" : r.ok ? "green" : r.issues > 2 ? "red" : "amber";
  };
  ```

  Variants can carry your own fields (e.g. `decisions: ["D-001"]`) for the function to read; `check.py` lets `decisions` through and warns about other unknown fields.
- Say what the colours mean in the index `intro` or a panel collapsible.
- **Check:** `python3 tools/check.py <project>`.
