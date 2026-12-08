/* The UXShoes example: a made-up shop, seen through one customer's day, on four devices.
   Content only: the engine reads window.UXS (the format is at the top of ../viewer/viewer.js).
   Copy this folder to start your own project. Scene images go in scenes/ (see scenes/README.md). */
window.UXS = {
  project: {
    title: "UXShoes", subtitle: "example",
    indexTitle: "Buy it, find it, collect it",
    intro: "<p>One customer, four devices, one made-up pair of shoes. Open a step, hover the scene around the device, then try the accessibility button, bottom right. Some steps start with conditions already on.</p>"
  },
  people: {
    customer: { name: "Customer" },
    assistant: { name: "Shop assistant" }
  },
  groups: [
    { id: "buy", name: "Buy" },
    { id: "go", name: "Get there" },
    { id: "collect", name: "Collect" }
  ],
  /* scene ids: an image in scenes/<id>.jpg; until it exists, the tint shows */
  scenes: {
    "home-desk":       { label: "At a desk, at home",        tint: "#8a7a64" },
    "wet-street":      { label: "A wet street, to the e-bike", tint: "#56606b" },
    "bike-traffic":    { label: "On a bike, in traffic",     tint: "#7b7f86" },
    "shopping-centre": { label: "A busy shopping centre",    tint: "#8c7b6a" }
  },
  scenarios: [
    { id: "order", group: "buy", name: "Order the shoes", device: "desktop", people: ["customer"], scenes: ["home-desk"],
      summary: "Pick a pickup point and buy, in two clicks.",
      variants: [ { name: "Buy now", src: "screens/order.html" } ],
      panel: [
        { type: "eyebrow", text: "Buy" }, { type: "title", text: "Order the shoes" }, { type: "people" },
        { type: "lead", text: "Pick a pickup point and buy, in two clicks." },
        { type: "note", text: "At a desk, at home. Calm, for now." },
        { type: "collapsible", title: "Steps", blocks: [ { type: "list", items: ["Turn on Slow device, then Buy now: what shows while you wait?", "Try each colour filter: is the price still clear?"] } ] }
      ] },
    { id: "directions", group: "go", name: "Find the pickup point", device: "phone", people: ["customer"], scenes: ["wet-street"], conditions: ["onehand", "rain"],
      /* the accessibility menu shows these first; the rest wait behind "Show more" */
      offer: ["rain", "onehand", "glare", "gloves", "blur", "bigtext"],
      summary: "See where to go, and keep the code to hand.",
      variants: [ { name: "Map and code", src: "screens/directions.html" } ],
      panel: [
        { type: "eyebrow", text: "Get there" }, { type: "title", text: "Find the pickup point" }, { type: "people" },
        { type: "lead", text: "See where to go, and keep the code to hand." },
        { type: "note", text: "Pouring with rain, umbrella in one hand, heading for an e-bike. Starts with rain and one hand free." },
        { type: "collapsible", title: "Steps", blocks: [ { type: "list", items: ["Reach for Call shop, top right", "Tap Start directions, bottom: easy", "Add sun glare: can you still read the code?"] } ] }
      ] },
    { id: "ride", group: "go", name: "Ride there", device: "watch", people: ["customer"], scenes: ["bike-traffic"], conditions: ["motion", "glare"],
      summary: "The next turn at a glance, hands on the bars.",
      variants: [ { name: "Next turn", src: "screens/ride.html" } ],
      panel: [
        { type: "eyebrow", text: "Get there" }, { type: "title", text: "Ride there" }, { type: "people" },
        { type: "lead", text: "The next turn at a glance, hands on the bars." },
        { type: "note", text: "The rain has stopped; low sun on a wet road, traffic all round. Starts on the move, in glare." },
        { type: "collapsible", title: "Steps", blocks: [ { type: "list", items: ["Tap the watch for the next turn", "Rest the pointer on the arrow: the glare thins", "Turn on Glaucoma: is the turn still clear?"] } ] }
      ] },
    { id: "collect", group: "collect", name: "Sign and collect", device: "tablet", orientation: "landscape", people: ["customer", "assistant"], scenes: ["shopping-centre"],
      summary: "Give the code and your name, sign, and leave with the shoes.",
      /* two variants of the same step: compare them with the header's variant menu, or ← → */
      variants: [
        { name: "Name in full", src: "screens/collect.html" },
        { name: "Name kept private", src: "screens/collect.html?private=1" }
      ],
      panel: [
        { type: "eyebrow", text: "Collect" }, { type: "title", text: "Sign and collect" }, { type: "people" },
        { type: "lead", text: "Give the code and your name, sign, and leave with the shoes." },
        { type: "note", text: "A busy counter, a queue behind you. Two variants: your full name shown, or kept private." },
        { type: "collapsible", title: "Steps", blocks: [ { type: "list", items: ["Type any four digits, then your name, then sign", "Switch variant (← →): who else can read your name, or see your signature?", "Turn on Macular degeneration: find the code boxes"] } ] }
      ] }
  ]
};
