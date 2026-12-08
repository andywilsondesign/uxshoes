# Conditions: seeing a prototype through someone else's situation

Part of UXShoes. Reusable on its own: nothing project-specific lives in this folder.

**Aim:** help people who haven't lived these situations feel why a screen needs bigger targets, stronger contrast or an undo. Each effect shows a design need, not just a difficulty.

## How it works

- An accessibility button sits bottom-right on the stage. It opens a stack of chips grouped as Vision, Colour, Surroundings, Hands and touch, and Device.
- Several conditions can be on at once; Colour is one at a time. Hover a chip to read its design need.
- **Turning a condition on shows a toast** (top-left, about 6 seconds) naming the design need, then it fades. The button's badge counts what's on.
- **Every condition works on every device.** Each device shows the ones that suit it first. "Show all" reveals the rest, dashed.
- **Defaults per scenario:** a scenario's `conditions: ["motion"]` turns those on when it opens (marked with a dot). The URL can do the same: `?conditions=glare,rain`.

| Group | Conditions | Suits |
|---|---|---|
| Vision | Blurred vision, Cataracts, Macular degeneration, Glaucoma, Diabetic retinopathy | Any device |
| Colour | Red-weak, Green-weak, Blue-weak, No colour | Any device |
| Surroundings | Sun glare | Any device |
| | Rain on screen (drops land, trickle and dry, lensing what's under them; stray presses) | Touch devices |
| | On the move (walking, running, in a vehicle) | Phone, tablet, watch |
| Hands and touch | Imprecise touch, Gloves on | Touch devices |
| | One hand free (thumb reach) | Phone, held upright |
| Device | Slow device (taps, typing and drawing lag), Large text | Any device |
| | Small phone | Phone only |

On a pointer device (laptop, desktop), rain draws drops but sends no stray presses, and there is no thumb.

## Adding a condition

```js
CONDITIONS.add({ id: "fog", name: "Fogged screen", group: "Surroundings", suits: "any",
  need: "Steam on the glass: key actions need contrast.",
  viewer: function (ctx, on) { ctx.layer("fog").style.display = on ? "block" : "none"; } });
```

- `group`: a group id (`vision`, `colour`, `around`, `touch`, `device`) or its name; a new name makes a new heading.
- `suits`: `"any"`, or a list of `"touch"`, `"pointer"`, `"handheld"` or device names. `only` hides it elsewhere entirely.
- `viewer(ctx, on)` changes how the screen looks. `ctx.layer(name)` gives an overlay on the screen.
- To change how taps behave, the prototype adds `UXSKIT.addCondition("fog", function (on, device) { … })`.

**Two layers:**

| Layer | What it changes | Where it lives | Works on |
|---|---|---|---|
| `viewer` | How the screen looks; device motion and size; the call; the no-signal pill | `conditions-viewer.js`, `conditions.css` | Any page, including reference screenshots |
| `kit` | Where taps land, ignored and late taps, stray presses, text size, saving | `../kit/proto-kit.js` and `.css` | Prototypes that load the kit (all of ours) |

The split exists because a page opened by double-click can't reach inside its iframe. The viewer can change how the screen looks, but only the prototype's own kit can change where a tap lands. Every prototype loads the kit, so each one gets touch effects without extra work.

**For prototype authors:** send anything that would go to a server through `UXSKIT.save()`. It returns a promise. "Slow device" makes it take seconds, so the design has to show what happens. On a slow device, typing and drawing on a canvas (a signature) also lag, with no set-up. The `uxskit:conditions` event is there too.

**No signal and Interrupted** were removed from the template on 8 December 2026: one only showed a label, the other covered the design. A project that needs them can add its own with `CONDITIONS.add` (below).

### How combinations behave

Effects are layered in the order light reaches the brain, so combinations behave like the real thing:

1. **The world on the screen:** glare and rain.
2. **The eye's optics:** blurred vision and cataracts. These are a filter on the screen.
3. **The retina:** colour vision. This is a filter on the frame around the screen.

So colour deficiency acts on what a cataract has already done. "No colour" removes a cataract's yellow tint, as it would, but its blur and lost contrast stay. Blurred vision and cataracts together combine into one stronger blur. Nothing cancels anything else out: the regression test checks this.

Touch conditions combine the same way. Gloves take priority over imprecise touch, because a glove is the bigger blob. Slow device delays wherever the tap lands, and rain's stray presses carry on underneath.

## Sun glare: working around it

Glare is something you work around, not just put up with.

- **Drifts:** a bright hotspot wanders slowly over the screen.
- **Where you rest the pointer**, which stands for where you're trying to read, the glare thins after about a second. You get a partial view, never a fully clear one, and the hotspot slides away, as if you'd tilted the phone. So it lands somewhere else you'll need later.
- **Moving fast** loses the view again.
- **A mild flat loss of contrast** stays over the whole screen. Tilting can't remove that part.
- **How it's built:** the pointer is tracked over the frame by the viewer, and over the prototype by the kit (`cond:look` messages). It's drawn by `glareEngine` in `conditions-viewer.js`.

## Tests

`tests/run_tests.py` uses only the standard library, Google Chrome and macOS `sips`. It takes about 5 seconds and writes `tests/last-run.md` and `tests/last-run.png`.

```bash
python3 "Design/Solution Explorations/conditions/tests/run_tests.py"
```

- **Kit and device** (`tests/kit.html`): 27 scripted checks on the test card (`../kit/demo-conditions.html`). They cover:
  - tap accuracy: on the last run, a 26 px target was hit 75% of the time with imprecise touch and about 30% with gloves, while the big button was hit 99% or more;
  - ignored and late taps, double taps, a failed save, 200% text, the small phone, stray presses, the call followed by an app restart, and thumb reach with regrip, and a pointer device getting no stray presses or thumb;
  - kit conditions combined.
- **Visual combinations** (`tests/combinations.html`): every visual condition alone and in every pair, with animations frozen. A pair fails if either condition keeps less than 25% of the change it makes on its own. Interactions that are meant to happen are listed in `EXPECTED`, with the reason and a floor they must stay above:
  - Cataract with no colour: the tint goes, the blur stays.

Run it after any change to the conditions, the kit or the viewer.

## Reuse in another project

Copy this folder and the kit's conditions code, then:

1. Load `conditions.css`, `conditions.js` and `conditions-viewer.js`.
2. Call `CONDITIONS_UI.attach(stageElement, { device: "phone", input: "touch", hand: true, defaults: [], screen: ".screen", frame: ".frame", resize: fn })` for each stage. The viewer does this for you.
   - `screen` takes the optics filters and overlays.
   - `frame` takes the colour filter and the vehicle motion.
   - `resize(size or null)` redraws the screen for "Small phone".

Nothing in the folder names this project. Keep it that way.

## Which sight conditions, and why (8 December 2026)

The Vision group covers the leading causes of sight loss named by the WHO and RNIB:

- **WHO** (fact sheet, 10 February 2026) lists them in this order: refractive errors, cataract, diabetic retinopathy, glaucoma, and age-related macular degeneration.
- **RNIB** names AMD, glaucoma and diabetic eye disease as the main long-term causes in the UK, alongside uncorrected refractive error and cataract.

| Condition | What it shows (after the National Eye Institute's descriptions) |
|---|---|
| Blurred vision | Uncorrected refractive error: everything soft |
| Cataracts | Cloudy, yellowed, low contrast, dazzle |
| Macular degeneration | A blurred, greyed patch where you look; the sides stay clearer |
| Glaucoma | Side vision fades and darkens; a clearer tunnel where you look |
| Diabetic retinopathy | An advanced case: near-opaque dark patches (blood in the eye) that hide what is behind them, cobweb-like floaters and a faint reddish haze, all moving with the eye. NEI: dark floating spots or streaks like cobwebs; Mayo Clinic: a large bleed can block vision completely; NHS: blurred or patchy vision. Earlier stages often have no symptoms, so this is deliberately at the severe end |

The last three follow the eye. The pointer stands in for where you're looking; with no pointer, the eye rests on the middle of the screen. All of them are approximations: real sight loss varies widely from person to person. Not yet covered: retinitis pigmentosa (similar to glaucoma's tunnel here), and conditions that don't fit a screen filter, such as double vision or light sensitivity beyond glare.

Sources:
- WHO, [Blindness and vision impairment](https://www.who.int/news-room/fact-sheets/detail/blindness-and-visual-impairment)
- RNIB, [Key information and statistics on sight loss](https://www.rnib.org.uk/professionals/knowledge-and-research-hub/key-information-and-statistics)
- National Eye Institute, [See What I See](https://www.nei.nih.gov/learn-about-eye-health/outreach-campaigns-and-resources/see-what-i-see-virtual-reality-eye-disease-experience) and its [archived simulations](https://webarchive.library.unt.edu/eot2008/20090113173826/http://www.nei.nih.gov/health/examples/)

## Performance

- Animated effects (rain, glare, the vision effects that follow the eye, motion) run only for the section on screen.
- Rain keeps at most 16 lens drops at a time. Streaks are plain gradients, and resting drops aren't redrawn.

## Framing (from the reference check)

- **Situations first.** Rain, glare, gloves and a moving car are things anyone has felt. Microsoft's Inclusive Design toolkit links permanent, temporary and situational limits on one spectrum: design for one, extend to many.
- **Every effect is paired with its design need.** Research on disability simulations (Nario-Redmond and colleagues, 2017) found short simulations raised distress and pity but didn't improve attitudes or willingness to help. So the toasts point at what to design, not at how hard life is.
- **Vision and colour effects say "An approximation".** They are not "what it's like".
- **Short looks only.** The effects are made to be uncomfortable, and looking at them for long tires the eyes. The menu says so under its chips. The README's "Look after your eyes" note covers showing them to others.
- **Shelved (8 December 2026):** long- and short-sighted, which tied blur to the zoom, are shelved. Trying to focus through them strained the eyes more than the other effects do. They're kept outside the public repo.

## References checked (7 December 2026)

Design references, not research evidence. They go into the external register only if one becomes evidence for a design decision.

| Reference | What we use it for | Checked |
|---|---|---|
| W3C, WCAG 2.2 Understanding 2.5.8 Target Size (Minimum): 24 × 24 CSS px at AA; 2.5.5 Target Size (Enhanced): 44 × 44 at AAA | The 26 px test targets; touch captions | Read via search summary of the W3C page; WCAG 2.2 published 5 Oct 2023 |
| Microsoft Inclusive Design toolkit: persona spectrum (permanent, temporary, situational) | The situations-first framing | Read via search summary of Microsoft's own pages |
| Machado, Oliveira and Fernandes (2009), *A physiologically-based model for simulation of color vision deficiency*, IEEE TVCG 15(6) | Colour filters | Matrices for severity 1.0 copied from the colour-science library source (`colour/blindness/datasets/machado2010.py`). Applied in linear RGB, the usual practice, which the source doesn't state. Approximations |
| Nario-Redmond, Gospodinov and Cobb (2017), *Crip for a day*, Rehabilitation Psychology 62(3) | The caution above | Read via search summaries of the publisher's release and commentaries |
| Steven Hoober: how people hold and touch phones | Thumb reach zones | **Not verified:** secondary sources only, and they disagree (three grips or six). Read *Touch Design for Mobile Interfaces* before relying on it |

Touch numbers (blob size, spread, the 35% of glove taps that don't register, the delays) are tunable starting values chosen to make the point. They are not measurements.

## Backlog

Decided against: a strength setting, ordering by relevance, and an undersized-target overlay (more a helper than a condition).

| Item | Layer | Notes |
|---|---|---|
| Hearing: alerts in a noisy street | — | Needs sound or vibration cues in prototypes first |
| Low light or night | viewer | If a job needs it |

### One hand free: how the thumb works

The aim is to make reach felt as effort, not drawn as a crude hand or a heat map. (Jointed and fully drawn hands were tried on 8 Dec and dropped: the more real they looked, the stranger they felt.)

- **Phone only, held upright.** Sideways, or on a tablet, people use both hands, so the condition isn't offered there.
- **A thumb, not a hand:** one rounded shape with a nail, solid white with a black outline. It comes in from the lower-right edge, where a right hand grips, and hides what's under it, as a real thumb does. The kit works it out inside the prototype, because only the prototype knows where the pointer is; the viewer draws it in front of the whole device (above rain, glare and the other overlays, and over the bezel, running off the edge), because a thumb is nearer the eye than the phone.
- **It follows the pointer,** pivoting from its base and stretching towards wherever you point.
- **Reach has three zones:**
  - **easy:** taps land normally;
  - **stretch:** taps land less accurately;
  - **out of reach** (the far top corner): the thumb stops short. A tap there makes the phone slide down in the hand and settle, which takes about 0.65 s, then the tap lands.

  People feel the cost of a top-corner button as time and wobble, without being told.
- **Numbers are assumptions, not measurements.** The pivot sits just off the lower-right edge, at 82% of the screen height. Easy reach is up to 0.85 × the screen width, stretch up to 1.15 ×. Check them against Hoober's work before relying on them.
- **Later, if useful:** a left-hand switch, and a faint reach arc.
