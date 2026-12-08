---
name: default-conditions
description: Turn conditions on by default when a UXShoes scenario opens (e.g. rain and one hand for someone walking in the rain).
---

# Set default conditions

`conditions: ["rain", "onehand"]` on a scenario switches those on when it opens. People can turn them off with one tap.

- Ids are in `conditions/conditions.js` (`list`). Run `node -e "global.window={};require('./conditions/conditions.js');console.log(window.CONDITIONS.list.map(c=>c.id+'  '+c.name).join('\n'))"` to see them.
- Choose what the place and person make likely; the table in `skills/start` helps. At most three, or the screen stops being readable; name any others in the panel's Steps.
- **Choose what shows first** in the accessibility menu with `offer: [...]`: the conditions worth trying in this moment. The rest stay one tap away behind "Show more". Without `offer`, the menu shows what suits the device.
- Say why in the panel's `note` ("Pouring with rain, umbrella in one hand. Starts with rain and one hand free.").
- Some conditions only work on certain devices (`only`): `check.py` says so.
- For a link that opens with others on: add `?conditions=glare,motion` to the page address.
- **Check:** `python3 tools/check.py <project>`.
