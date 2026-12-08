# Skills

One folder per task, each with a `SKILL.md` an agent (or a person) can follow. Each ends with a check.

| Skill | What it does |
|---|---|
| [start](start/SKILL.md) | Set up a new UXShoes project from five short questions: builds three scenarios with screens, scenes and sensible default conditions, then opens it. Use when someone wants to start their own project. |
| [add-scenario](add-scenario/SKILL.md) | Add a scenario (a moment: who, where, which device, which conditions) to a UXShoes project. |
| [add-variant](add-variant/SKILL.md) | Add a design (variant) for a UXShoes scenario: a prototype page drawn with the kit, registered in content.js. |
| [default-conditions](default-conditions/SKILL.md) | Turn conditions on by default when a UXShoes scenario opens (e.g. rain and one hand for someone walking in the rain). |
| [customise-panel](customise-panel/SKILL.md) | Write or change the left panel of a UXShoes scenario using panel blocks (title, lead, note, collapsibles, quotes, lists). |
| [add-scene](add-scene/SKILL.md) | Add a background scene (a photo of where a UXShoes scenario happens), with the image spec and a prompt for an image model. |
| [add-condition](add-condition/SKILL.md) | Add a new condition (a situation or impairment a prototype can be seen through) to UXShoes, in the viewer layer, the kit layer or both. |
| [add-device](add-device/SKILL.md) | Add a device or change a device's size in a UXShoes project (e.g. a kiosk, a car dashboard, a small phone). |
| [status-plugin](status-plugin/SKILL.md) | Show a coloured status dot on UXShoes variants (e.g. confidence, review state) with a status function. |
| [pull-updates](pull-updates/SKILL.md) | Bring a UXShoes project up to date with the latest template (in a fork, or a copy synced elsewhere). |

Claude Code finds them through `.claude/skills` (a link to this folder). For Codex or Cursor, point the agent at the file.
