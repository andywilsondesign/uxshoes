# Content reference

Everything the viewer shows comes from one object, `window.UXS`, set in a project's `content.js`. It's a `.js` file rather than JSON because a page opened by double-click can't read JSON files. Run `python3 tools/check.py <project>` after any change.

```js
window.UXS = {
  project:   { ... },
  people:    { ... },      // optional
  groups:    [ ... ],      // optional
  scenes:    { ... },
  scenarios: [ ... ],
  devices:   { ... },      // optional
  references: { ... },     // optional
  status:    function (variant) { ... },  // optional
  labels:    { ... },      // optional
  credit:    true          // optional
};
```

## project

| Field | What it is |
|---|---|
| `title` | Shown top left. **Required** |
| `subtitle` | Smaller, after the title |
| `indexTitle` | The heading of the home page |
| `intro` | A short paragraph on the home page; simple HTML allowed |

## people (optional)

Who scenarios are for. Keys are short ids; the index can be filtered by person.

```js
people: { rider: { name: "Rider", note: "Delivers by e-bike" } }
```

## groups (optional)

Headings that group scenarios on the index, in order: `[ { id: "plan", name: "Plan" } ]`.

## scenes

Background photos, one per place. The image is `scenes/<id>.jpg` (change with `sceneFile`). Until it exists, the tint shows, so nothing breaks.

```js
scenes: { "wet-street": { label: "A wet street", tint: "#56606b" } }
sceneFile: function (id) { return "scenes/" + id + ".jpg"; }   // optional
```

Image spec and a prompt for an image model: `example/scenes/README.md`.

## scenarios

One moment someone is in: who, where, on which device, under which conditions. Each is one screen tall, in this order.

| Field | What it is |
|---|---|
| `id` | Lower-case letters, digits and hyphens. **Required**, unique |
| `name` | 2–5 words. **Required** |
| `group` | A group id |
| `summary` | One line: what they're trying to do. Shown on the index |
| `people` | List of people keys |
| `device` | `phone` (default), `tablet`, `watch`, `laptop`, `desktop`, or one of your own |
| `orientation` | `portrait` (default) or `landscape`; only phones and tablets turn |
| `scenes` | List of scene ids; the first shows first, arrows switch |
| `conditions` | Condition ids switched on when the scenario opens, e.g. `["rain", "onehand"]`. Ids are in `conditions/conditions.js` |
| `offer` | Condition ids shown in the accessibility menu without "Show more", e.g. `["rain", "glare", "onehand", "blur"]`. Without it, the menu shows what suits the device. Default conditions always show |
| `variants` | The designs, below |
| `panel` | The left panel, below. Without one, a short panel is built from group, name, people and summary |

### variants

```js
variants: [
  { name: "Map and code", src: "screens/directions.html" },
  { name: "Name kept private", src: "screens/collect.html?private=1", orientation: "landscape" }
]
```

| Field | What it is |
|---|---|
| `name` | 2–5 neutral words. **Required** |
| `src` | A page in the project (or a web address). **Required**. A query string lets one page show two variants |
| `orientation` | Overrides the scenario's |
| `status` | `red`, `amber`, `green` or `grey`: the dot by its name (or use a status plugin) |

With no variants, a placeholder screen shows the scenario's name and summary.

### panel blocks

A list, shown top to bottom.

| `type` | Fields | Shows |
|---|---|---|
| `eyebrow` | `text` | A small label above the title |
| `title` | `text` | The heading |
| `people` | `items` (optional) | Chips for the scenario's people; a click filters the index |
| `lead` | `text` | The main line |
| `note` | `text` | The moment, in italics |
| `text` | `text` | A paragraph |
| `heading` | `text` | A small heading |
| `list` | `items`: strings, or `{ text, note }` (or `{ html, note }`) | A bulleted list; `note` shows small beneath |
| `quotes` | `items`: `{ q, src }` | Quotations with their source |
| `html` | `html` | Anything else |
| `collapsible` | `title`, `blocks`, `open`, `count` | A section with a chevron, closed unless `open: true`; holds more blocks. Shows how many items it holds unless `count` says otherwise |

Keep the open part to about 40 words; put the rest in collapsibles.

## devices (optional)

Merged over the defaults key by key, so you can resize one or add your own.

| Field | Meaning |
|---|---|
| `w`, `h` | Native screen size in CSS px (portrait) |
| `label` | Name shown |
| `frame` | Which drawn frame: `phone`, `tablet`, `watch`, `laptop`, `desktop` |
| `input` | `touch` or `pointer`: decides which conditions are offered first |
| `hand` | `true` if held in the hand (one-handed reach) |
| `kit` | Body class for density: `phone`, `tablet`, `watch`, `web` |
| `maxScale` | Largest zoom when fitting |
| `base` | Draw a stand or keyboard |
| `fullBleed` | In full screen, fill the window with no frame |
| `rotates` | Can turn to landscape |

Defaults: phone 360 × 760, tablet 820 × 1180, watch 198 × 242, laptop 1280 × 800, desktop 1440 × 900.

## references (optional)

Images of how something works today, shown as a last variant called "Today".

```js
referenceBase: "today/",
references: { "directions": [ { img: "map.png", cap: "Today's map", masks: [[10, 20, 30, 5]] } ] }
```

`masks` are boxes (left %, top %, width %, height %) blurred over personal details.

## status (optional)

`status: function (variant) { return "green"; }` colours the dot by each variant. See `skills/status-plugin`.

## labels (optional)

Every word the viewer shows, so you can rename or translate them: `labels: { home: "Start", reference: "Now" }`. The keys are at the top of `viewer/viewer.js`.

## credit (optional)

`credit: false` removes the "Made with UXShoes by Andy Wilson Design" link. The licence allows it, but we'd love you to keep it.
