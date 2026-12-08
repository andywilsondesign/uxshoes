# The prototype kit

Every screen loads the kit. It frames the page when opened on its own, gives you plain building blocks, and lets the viewer's conditions reach inside the screen.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Find the pickup point · Map and code</title>
<link rel="stylesheet" href="../../kit/proto-kit.css">
<script src="../../kit/proto-kit.js"></script>
</head>
<body class="phone">   <!-- phone, tablet, watch or web (laptop and desktop) -->
  <div class="k-bar">Your parcel</div>
  <div class="k-body"> … </div>
</body>
</html>
```

Draw only the screen, at its native size. The viewer draws the device and the scene.

Load the kit first in `<head>`, before your own styles, so yours win. A landscape design opened on its own needs `UXSKIT.orientation("landscape")` (in the viewer, the variant's `orientation` does it).

## Building blocks

| Class | What it is |
|---|---|
| `k-bar` | The top bar |
| `k-body` | The scrolling content |
| `k-row` | A row with a gap |
| `k-btn`, `k-ghost` | Buttons: filled and outlined |
| `k-chip` | A small label |
| `k-banner` | A message across the screen |
| `k-skel` | A grey placeholder block, for parts you haven't designed |
| `k-empty` | An empty state |
| `k-peek` | The see-through area (see `UXSKIT.peek`) |

Keep every variant at the same plain fidelity, so people judge the experience rather than the polish.

## Calls

| Call | Effect |
|---|---|
| `UXSKIT.scene("wet-street")` | Change the background scene, e.g. as the person moves on. The id must be in `UXS.scenes` |
| `UXSKIT.orientation("landscape")` | Turn a phone or tablet when the design needs it; `"portrait"` turns it back. There's no rotate button |
| `UXSKIT.peek(true)` | Make `.k-peek` areas clear, so the scene shows through sharp (scanning a code, taking a photo). Give every other element its own background |
| `UXSKIT.save()` | Use for anything that would go to a server. A promise: "No signal" rejects it after a wait; "Slow device" makes it take seconds |
| `UXSKIT.online` | `false` while "No signal" is on |
| `UXSKIT.conditions()` | The ids of the conditions that are on |
| `UXSKIT.addCondition(id, fn)` | Your own in-screen effect: `fn(on, device)` runs whenever conditions change |
| `UXSKIT.alone` | `true` when the page is opened on its own |

Event: `document.addEventListener("uxskit:conditions", e => e.detail)` gives the list of conditions that are on.

## Messages (for engine work)

The viewer and screens talk through `postMessage`, because a double-clicked page can't reach into its iframes.

| Message | From → to | Meaning |
|---|---|---|
| `uxs:scene` `{ scene }` | screen → viewer | Change the scene |
| `uxs:orientation` `{ orientation }` | screen → viewer | Turn the device |
| `uxs:peek` `{ on }` | screen → viewer | See-through on or off |
| `cond:hello` | screen → viewer | The kit has loaded; send the conditions |
| `cond:set` `{ on, device }` | viewer → screen | The conditions that are on, and the device's input and hand |
| `cond:look` `{ x, y }` or `{ out: true }` | screen → viewer | Where the pointer is, for gaze-following conditions (glare, macular degeneration, glaucoma, retinopathy) |
| `cond:thumb` `{ left, top, height, angle, zone }` or `{ off: true }` | screen → viewer | One hand: where the thumb is, so the viewer draws it above the overlays |
| `cond:regrip` | screen → viewer | One hand: the phone slides in the hand to reach the far corner |
| `uxs:markup` `{ on }` | viewer → screen | Outline elements with `data-decision` |

## The layering rule

A condition changes the screen in one of two layers, or both:

- **viewer:** how the screen looks (blur, colour, glare, rain on the glass, motion, size). It works on any page, even an image.
- **kit:** how the screen behaves (where taps land, stray taps, text size, saving). Only pages that load the kit get it.

Put a new effect in the viewer if it only changes how things look; in the kit if it changes what a tap does. See `conditions/README.md`.
