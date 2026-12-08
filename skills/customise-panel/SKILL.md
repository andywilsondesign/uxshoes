---
name: customise-panel
description: Write or change the left panel of a UXShoes scenario using panel blocks (title, lead, note, collapsibles, quotes, lists).
---

# Customise the panel

The left panel is a list of blocks, top to bottom: `panel: [ ... ]` on the scenario. Block types and fields: `docs/content.md`.

A good panel:

```js
panel: [
  { type: "eyebrow", text: "Get there" },
  { type: "title", text: "Find the pickup point" },
  { type: "people" },
  { type: "lead", text: "See where to go, and keep the code to hand." },
  { type: "note", text: "Pouring with rain, umbrella in one hand. Starts with rain and one hand free." },
  { type: "collapsible", title: "Steps", blocks: [ { type: "list", items: ["Reach for Call shop, top right", "Add sun glare: can you still read the code?"] } ] },
  { type: "collapsible", title: "What we heard", blocks: [ { type: "quotes", items: [ { q: "I never have a free hand.", src: "Interview 3" } ] } ] }
]
```

- **About 40 words open;** everything else in collapsibles (Steps, Evidence, Open questions…).
- Quotes need a source, and only real ones: never invent research.
- Rename the viewer's own words with `UXS.labels` (`docs/content.md`).
- **Check:** `python3 tools/check.py <project>`.
