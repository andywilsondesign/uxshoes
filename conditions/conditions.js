/* Conditions: situations and impairments a prototype can be seen through.
   Reusable: nothing project-specific in this folder. See README.md.

   Each condition:
     id, name (2–3 words), group,
     suits: where it is offered by default: "any", "touch", "pointer", "handheld", or device names ("phone", "watch").
            Everything else is one tap away under "Show all", so any condition can be tried on any device.
     only:  (rare) device names it can't work without, e.g. "Small phone" swaps the phone's size.
     layer: "viewer" (changes how the screen looks; works on any page)
            "kit"    (changes how taps land or text sizes; needs the prototype kit)
            "viewer+kit" (both),
     need:  the one-line design need it argues for (shown as the caption),
     approx: true when it's an approximation of a human condition (caption says so),
     status: "ready" (in the menu) or "backlog" (listed, not built yet).

   Adding your own: CONDITIONS.add({ id, name, group, suits, need, status: "ready",
     viewer: function (ctx, on) { ... } })   before the viewer loads. ctx gives stage, screen, frame, device, input, hand,
   and ctx.layer(name) for an overlay inside the screen. For effects inside the prototype, register a kit hook in the
   prototype: UXSKIT.addCondition(id, function (on, device) { ... }). See README.md. */
window.CONDITIONS = {
  groups: [
    { id: "vision",   name: "Vision" },
    { id: "colour",   name: "Colour",            only: true },   /* one at a time */
    { id: "around",   name: "Surroundings" },
    { id: "touch",    name: "Hands and touch" },
    { id: "device",   name: "Device" }
  ],
  list: [
    { id: "blur",     name: "Blurred vision",  group: "vision", suits: ["any"], layer: "viewer", approx: true, status: "ready",
      need: "Glasses left in the car: text needs size and clear hierarchy." },
    { id: "cataract", name: "Cataracts",       group: "vision", suits: ["any"], layer: "viewer", approx: true, status: "ready",
      need: "Hazy, yellowed, low contrast: strong contrast and large text carry the screen." },
    { id: "amd",      name: "Macular degeneration", group: "vision", suits: ["any"], layer: "viewer", approx: true, status: "ready", gaze: true,
      need: "A blur where you look, sides still clear: big text, and key things not only in one spot." },
    { id: "glaucoma", name: "Glaucoma",        group: "vision", suits: ["any"], layer: "viewer", approx: true, status: "ready", gaze: true,
      need: "Side vision fades: keep related things close, and don't rely on the edges of the screen." },
    { id: "retino",   name: "Diabetic retinopathy", group: "vision", suits: ["any"], layer: "viewer", approx: true, status: "ready", gaze: true,
      need: "Patchy spots and blur: say things twice (word and icon), and give text room." },

    { id: "protan",   name: "Red-weak",        group: "colour", suits: ["any"], layer: "viewer", approx: true, status: "ready",
      need: "Red and green look alike: never let colour alone carry meaning." },
    { id: "deutan",   name: "Green-weak",      group: "colour", suits: ["any"], layer: "viewer", approx: true, status: "ready",
      need: "The commonest colour deficiency: pair every colour with a word or shape." },
    { id: "tritan",   name: "Blue-weak",       group: "colour", suits: ["any"], layer: "viewer", approx: true, status: "ready",
      need: "Blue and yellow blur together: check status colours still differ." },
    { id: "mono",     name: "No colour",       group: "colour", suits: ["any"], layer: "viewer", approx: true, status: "ready",
      need: "Only light and dark remain: does the screen still make sense?" },

    { id: "glare",    name: "Sun glare",       group: "around", suits: ["any"], layer: "viewer", status: "ready",
      need: "Bright sun washes out the screen: contrast must be strong, not pale grey." },
    { id: "rain",     name: "Rain on screen",  group: "around", suits: ["touch"],           layer: "viewer+kit", status: "ready",
      need: "Wet glass misreads touches and presses things by itself: every action needs an easy undo." },
    { id: "motion",   name: "On the move",     group: "around", suits: ["phone", "tablet", "watch"],           layer: "viewer", status: "ready",
      need: "Walking, running or in a vehicle, the screen won't keep still: targets must be big, nothing needs precision." },

    { id: "fat",      name: "Imprecise touch", group: "touch",  suits: ["touch"], layer: "kit", status: "ready",
      need: "A fingertip is a blob, not a point: bigger targets, more space between them." },
    { id: "gloves",   name: "Gloves on",       group: "touch",  suits: ["touch"], layer: "kit", status: "ready",
      need: "Some taps don't register: show at once that a tap was received." },
    { id: "onehand",  name: "One hand free",   group: "touch",  suits: ["phone"], only: ["phone"], layer: "viewer+kit", status: "ready",
      need: "One hand holds the phone: key actions within thumb reach; the far top corner needs the other hand." },

    { id: "small",    name: "Small phone",     group: "device", suits: ["phone"], only: ["phone"], layer: "viewer", status: "ready", size: { w: 320, h: 568 },
      need: "A small, older screen: less fits, so every word and target must earn its place." },
    { id: "slow",     name: "Slow device",     group: "device", suits: ["any"], layer: "kit", status: "ready",
      need: "Taps answer late: instant feedback, and no harm from tapping twice." },
    { id: "nosignal", name: "No signal",       group: "device", suits: ["any"], layer: "viewer+kit", status: "ready",
      need: "Saving can fail: work is never lost, and the screen says what's waiting." },
    { id: "bigtext",  name: "Large text",      group: "device", suits: ["any"], layer: "kit", status: "ready",
      need: "Text set to 200%: layouts must reflow, not cut off." },
    { id: "interrupt",name: "Interrupted",     group: "device", suits: ["phone", "tablet", "watch"], layer: "viewer", status: "ready",
      need: "A call cuts in and the app may restart: work resumes where it stopped." }
  ]
};
/* Register a condition from another file (load it after this one and before the viewer). */
window.CONDITIONS.add = function (c) {
  c.status = c.status || "ready"; c.suits = [].concat(c.suits || "any"); if (c.only) c.only = [].concat(c.only);
  /* group by id or by its shown name ("around" or "Surroundings"); unknown groups get their own heading */
  var G = window.CONDITIONS.groups, g = G.filter(function (x) { return x.id === c.group || x.name === c.group; })[0];
  if (g) c.group = g.id; else { c.group = c.group || "other"; if (!G.some(function (x) { return x.id === c.group; })) G.push({ id: c.group, name: c.group === "other" ? "Other" : c.group }); }
  var i = window.CONDITIONS.list.map(function (x) { return x.id; }).indexOf(c.id);
  if (i > -1) window.CONDITIONS.list[i] = c; else window.CONDITIONS.list.push(c);
};
