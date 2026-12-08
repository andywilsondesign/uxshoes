---
name: start
description: Set up a new UXShoes project from five short questions: builds three scenarios with screens, scenes and sensible default conditions, then opens it. Use when someone wants to start their own project.
---

# Start a project

Turn a five-minute conversation into a working project: three scenarios, each with a placeholder screen, a tinted scene and sensible conditions on by default. Suggest; don't prescribe. Every answer can be "skip".

## 0. First, ask which they'd like

The repo has two parts that ship together but are separate: **the template** (`viewer/`, `kit/`, `conditions/`, `screens/`: the engine every project uses) and **the example** (`example/`: one made-up project built on it, to show what it can do). The example is a demonstration, never a starting point to impose.

Ask one question:

> Would you like to **try the example first** (a short tour of what UXShoes does), or **go straight to your own project** with your own research and designs?

- **Try the example:** open `example/index.html` and give a three-line tour: pick a step from the header; hover the scene; press the accessibility button, bottom right, and try rain, glare or One hand free. Say that the example is made up and that their project will be its own folder, leaving `example/` untouched. Then ask whether to start their own project now (go to §1) or stop there.
- **Own project:** go to §1. Don't open or describe the example unless they ask.
- **They already have a prototype or research to bring in:** go to §1 and use what they gave in place of the placeholder screens (`skills/add-variant`, step 3).

Either way, never edit `example/` for their project, and never copy the example's scenarios, people or wording into it.

## 1. Ask, one question at a time

1. **What are you designing, and on which device or devices?** (phone, tablet, watch, laptop, desktop)
2. **Who uses it?** One line per type of person.
3. **Where are they when they use it?**
4. **What are the top three things they're trying to get done?**
5. **Any research to draw on?** Files to read, or "none".

If they say "skip", choose a sensible default and remember to say so at the end. If they point at research files, read them and use their words in the panels. Don't invent findings: label anything you assume as an assumption.

## 2. Make the project folder

- Pick a short folder name from the answers (lower case, hyphens), e.g. `bike-hire/`, at the repo root beside `example/`.
- Copy only `example/index.html` into it (the page that loads the engine) and change its `<title>` (the project name) and its `claude:search` description (one or two plain sentences: what the project is, who it's for, which devices). Keep the `../viewer/`, `../conditions/` paths.
- Create `content.js`, `screens/` and `scenes/` (copy `example/scenes/README.md` and rewrite its table and prompt for the new scenes).

## 3. Build three scenarios

One per thing they're trying to get done (question 4), in the order they'd happen. For each one:

- `device` from question 1 (the one they'd use for that task). `orientation: "landscape"` if they asked for it, or if the device sits sideways for the task (in a dashboard holder, on a counter, a wide table or a signature); otherwise portrait.
- `people` from question 2.
- A scene from question 3: `{ label, tint }` with a muted tint. Images come later (`skills/add-scene`).
- **Default conditions** that fit the place and the person. Pick at most three, from what the answers say:

  | If they… | Turn on |
  |---|---|
  | are driving, riding, walking or on transport | `motion` |
  | are outdoors in daylight | `glare` |
  | are outdoors in bad weather, or the screen gets wet | `rain` |
  | carry something, hold a rail or a child, or use it on the go | `onehand` (phone held upright only) |
  | wear gloves (cold, site work, healthcare) | `gloves` |
  | are rural, underground or in big buildings | `nosignal` |
  | are older, or reading small print matters | `bigtext` |
  | get interrupted a lot (calls, customers) | `interrupt` |

  Leave sight and colour conditions off by default; they're there in the menu for anyone to try.

  - **More than three fit?** Turn on the three that matter most for that moment and name the others in the panel's Steps ("Also try: One hand free").
  - **Interrupted** brings up a call screen a few seconds after opening, which hides the design. Prefer it in Steps over on by default.
  - **Nothing fits** (for example darkness: "Low light" isn't built yet)? Say so in the panel's note and in your report, rather than picking something close.
- A screen, `screens/<scenario-id>-sketch.html`, from the template in `docs/kit.md`: a `k-bar` with the task, a few `k-skel` blocks for what's not designed yet, and one `k-btn` for the main action. Anything that would save goes through `UXSKIT.save()`. Register it as a variant named "First sketch". If they gave you a prototype for this scenario, use it instead (`skills/add-variant`, step 3) and make no sketch.
- A panel: eyebrow (the group), title, people, a lead (what they're trying to do, one line), a note (where they are and why those conditions are on), and a `Steps` collapsible with two or three things to try.

Write `content.js` in the shape of `example/content.js`; fields are in `docs/content.md`.

## 4. Check and show

```bash
python3 tools/check.py <folder>
```

Fix every error. Take a headless screenshot (AGENTS.md §5), look at it, then open `<folder>/index.html` for them.

## 5. Tell them

In a few lines: what you built, **what you assumed** (each skipped or unclear answer, and each default condition and why), and three next steps: replace a placeholder screen (`skills/add-variant`), add scene photos (`skills/add-scene`), try the accessibility button.
