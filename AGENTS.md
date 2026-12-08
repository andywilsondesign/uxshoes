# AGENTS.md: working in UXShoes

For any AI agent (Claude Code, Codex, Cursor) working in this repo. CLAUDE.md points here.

UXShoes shows a prototype on a device, over a photo of where it's used, through conditions such as rain, glare or sight loss. Everything opens by double-click (`file://`): no server, no build step, no packages.

## 1. Folder map

```
uxshoes/
├── viewer/          the engine: viewer.js, viewer.css           (template)
├── kit/             proto-kit.js, .css: loaded by every screen  (template)
├── conditions/      conditions.js (the list), conditions-viewer.js, conditions.css, README, tests/ (template)
├── screens/         placeholder.html, reference.html            (template)
├── example/         a worked example project: copy it to start  (content)
│   ├── index.html   loads content.js, then the engine
│   ├── content.js   window.UXS = { ... }: everything the viewer shows
│   ├── screens/     one HTML page per variant
│   └── scenes/      <scene-id>.jpg backgrounds, README with the image spec and prompt
├── skills/          one SKILL.md per task (start here for any change)
├── docs/            content.md (every field), kit.md (every call and message), images/
└── tools/           check.py (validator), leak_check.py, sync.py, install_hooks.sh
```

## 2. Template versus content

- **Template:** `viewer/`, `kit/`, `conditions/`, `screens/`. It never names a project, a person or a place. Change it only when a project needs something every project could use. Then run the tests (§5).
- **The example** (`example/`) is a made-up demonstration built on the template. It ships with the repo but is not a starting point to impose: don't edit it for someone's project, and don't carry its scenarios or wording into theirs.
- **Content:** a project folder (like `example/`) holding `index.html`, `content.js`, `screens/` and `scenes/`. All the words, people, scenarios and designs live here.
- **A new project** is a copy of `example/` beside it at the repo root (e.g. `my-project/`), so its `../viewer/` paths keep working. For a project kept elsewhere, run `python3 tools/sync.py <folder>`. It copies the engine into `<folder>/uxshoes/`; change the paths in its index.html to `uxshoes/viewer/…` and so on. Never edit a synced copy: change the template and sync again.

## 3. How to make each change

Follow the skill; each one ends with a check.

| Task | Skill |
|---|---|
| Set up a project from a short interview | [skills/start](skills/start/SKILL.md) |
| Add a scenario (a moment: who, where, which device) | [skills/add-scenario](skills/add-scenario/SKILL.md) |
| Add a design for a scenario | [skills/add-variant](skills/add-variant/SKILL.md) |
| Turn conditions on when a scenario opens | [skills/default-conditions](skills/default-conditions/SKILL.md) |
| Write or change the left panel | [skills/customise-panel](skills/customise-panel/SKILL.md) |
| Add a scene (background photo) | [skills/add-scene](skills/add-scene/SKILL.md) |
| Add a new condition | [skills/add-condition](skills/add-condition/SKILL.md) |
| Add or resize a device | [skills/add-device](skills/add-device/SKILL.md) |
| Show a status dot on variants | [skills/status-plugin](skills/status-plugin/SKILL.md) |
| Pull template updates into a project | [skills/pull-updates](skills/pull-updates/SKILL.md) |

Field-by-field detail: [docs/content.md](docs/content.md). Prototype calls: [docs/kit.md](docs/kit.md). Conditions: [conditions/README.md](conditions/README.md).

## 4. Rules

1. **No real people's data.** Screens use made-up names, addresses and numbers. Scenes show made-up people and places, with no readable text, logos or number plates.
2. **No client content in the template,** and none in any commit to the public repo: no client names, people, places, screenshots or internal IDs. `tools/leak_check.py` checks generic patterns; a project's own list of private terms stays outside the repo (`UXSHOES_LEAK_TERMS=/path/terms.txt`).
3. **Keep visible text short.** Panels hold about 40 words; detail goes in collapsibles.
4. **Conditions are approximations.** Never describe one as what a person "sees". Say what design need it argues for. Keep the README's "what this is, and what it isn't" section.
5. **Assume sensibly, and say so.** Where the user hasn't said something and you can't ask, use a sensible default and list what you assumed when you report back.
6. **Write in the user's language;** this repo is written in UK English.

## 5. Check before you finish

Run these, and fix every error before saying you're done:

```bash
python3 tools/check.py <project-folder>        # the content: ids, people, devices, scenes, conditions, files, panel blocks
python3 conditions/tests/run_tests.py           # only if you changed viewer/, kit/ or conditions/: every line must pass
python3 tools/leak_check.py                     # before any commit or push
```

Then open the project's `index.html` and look at it, or take a headless screenshot:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --allow-file-access-from-files \
  --hide-scrollbars --window-size=1440,900 --virtual-time-budget=5000 --screenshot=shot.png "file:///…/my-project/index.html"
```

To screenshot one scenario, add `?only=<scenario-id>` to the address (a `#scenario-id` address can come out blank in headless Chrome). Conditions can be added the same way: `?only=pay&conditions=glare`. Look at the screenshot before you say it works.

## 6. Agent task tests

`tests/agent-tasks/` holds written requests with the result the validator expects. To test the docs and skills, give a fresh agent one request, then run `python3 tools/check.py <its project> --expect tests/agent-tasks/<task>.json`.
