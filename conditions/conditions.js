/* Conditions: situations and impairments a prototype can be seen through.
   Reusable: nothing project-specific in this folder. See README.md.

   Each condition:
     id, name (2–3 words), group, devices (which device types it applies to),
     layer: "viewer" (changes how the screen looks; works on any page)
            "kit"    (changes how taps land or text sizes; needs the prototype kit)
            "viewer+kit" (both),
     need:  the one-line design need it argues for (shown as the caption),
     approx: true when it's an approximation of a human condition (caption says so),
     status: "ready" (in the menu) or "backlog" (listed, not built yet). */
window.CONDITIONS = {
  groups: [
    { id: "vision",   name: "Vision" },
    { id: "colour",   name: "Colour",            only: true },   /* one at a time */
    { id: "around",   name: "Surroundings" },
    { id: "touch",    name: "Hands and touch" },
    { id: "device",   name: "Device" }
  ],
  list: [
    { id: "blur",     name: "Blurred vision",  group: "vision", devices: ["phone", "laptop"], layer: "viewer", approx: true, status: "ready",
      need: "Glasses left in the car: text needs size and clear hierarchy." },
    { id: "cataract", name: "Cataracts",       group: "vision", devices: ["phone", "laptop"], layer: "viewer", approx: true, status: "ready",
      need: "Hazy, yellowed, low contrast: strong contrast and large text carry the screen." },

    { id: "protan",   name: "Red-weak",        group: "colour", devices: ["phone", "laptop"], layer: "viewer", approx: true, status: "ready",
      need: "Red and green look alike: never let colour alone carry meaning." },
    { id: "deutan",   name: "Green-weak",      group: "colour", devices: ["phone", "laptop"], layer: "viewer", approx: true, status: "ready",
      need: "The commonest colour deficiency: pair every colour with a word or shape." },
    { id: "tritan",   name: "Blue-weak",       group: "colour", devices: ["phone", "laptop"], layer: "viewer", approx: true, status: "ready",
      need: "Blue and yellow blur together: check status colours still differ." },
    { id: "mono",     name: "No colour",       group: "colour", devices: ["phone", "laptop"], layer: "viewer", approx: true, status: "ready",
      need: "Only light and dark remain: does the screen still make sense?" },

    { id: "glare",    name: "Sun glare",       group: "around", devices: ["phone", "laptop"], layer: "viewer", status: "ready",
      need: "Bright sun washes out the screen: contrast must be strong, not pale grey." },
    { id: "rain",     name: "Rain on screen",  group: "around", devices: ["phone"],           layer: "viewer+kit", status: "ready",
      need: "Wet glass misreads touches and presses things by itself: every action needs an easy undo." },
    { id: "motion",   name: "In a vehicle",    group: "around", devices: ["phone"],           layer: "viewer", status: "ready",
      need: "The screen won't keep still: targets must be big, nothing needs precision." },

    { id: "fat",      name: "Imprecise touch", group: "touch",  devices: ["phone"], layer: "kit", status: "ready",
      need: "A fingertip is a blob, not a point: bigger targets, more space between them." },
    { id: "gloves",   name: "Gloves on",       group: "touch",  devices: ["phone"], layer: "kit", status: "ready",
      need: "Some taps don't register: show at once that a tap was received." },
    { id: "onehand",  name: "One hand free",   group: "touch",  devices: ["phone"], layer: "viewer+kit", status: "ready",
      need: "The other hand holds the box: key actions within thumb reach; the far top corner costs a regrip." },

    { id: "small",    name: "Small phone",     group: "device", devices: ["phone"], layer: "viewer", status: "ready", size: { w: 320, h: 568 },
      need: "A small, older screen: less fits, so every word and target must earn its place." },
    { id: "slow",     name: "Slow phone",      group: "device", devices: ["phone", "laptop"], layer: "kit", status: "ready",
      need: "Taps answer late: instant feedback, and no harm from tapping twice." },
    { id: "nosignal", name: "No signal",       group: "device", devices: ["phone", "laptop"], layer: "viewer+kit", status: "ready",
      need: "Saving can fail: work is never lost, and the screen says what's waiting." },
    { id: "bigtext",  name: "Large text",      group: "device", devices: ["phone", "laptop"], layer: "kit", status: "ready",
      need: "Text set to 200%: layouts must reflow, not cut off." },
    { id: "interrupt",name: "Interrupted",     group: "device", devices: ["phone"], layer: "viewer", status: "ready",
      need: "A call cuts in and the app may restart: work resumes where it stopped." }
  ]
};
