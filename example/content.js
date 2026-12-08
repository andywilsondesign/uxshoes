/* The UXShoes example: a made-up shop, seen through one customer's day, on four devices.
   Content only: the engine reads window.UXS (the format is at the top of ../viewer/viewer.js).
   Copy this folder to start your own project. */
window.UXS = {
  project: {
    title: "UXShoes", subtitle: "example",
    indexTitle: "Buy it, find it, collect it",
    intro: "<p>One customer, four devices, one made-up parcel. Open a step, then try the accessibility button, bottom right. Some steps start with conditions already on.</p>"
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
  scenarios: [
    { id: "order", group: "buy", name: "Order a teapot", device: "desktop", people: ["customer"],
      summary: "Pick a pickup point and buy, in two clicks.",
      variants: [ { name: "Buy now", src: "screens/order.html" } ],
      panel: [
        { type: "eyebrow", text: "Buy" }, { type: "title", text: "Order a teapot" }, { type: "people" },
        { type: "lead", text: "Pick a pickup point and buy, in two clicks." },
        { type: "note", text: "At a desk, at home. Calm, for now." },
        { type: "collapsible", title: "Try", blocks: [ { type: "list", items: ["Slow device, then Buy now", "No signal, then Buy now", "Each colour filter: is the price still clear?"] } ] }
      ] },
    { id: "directions", group: "go", name: "Find the pickup point", device: "phone", people: ["customer"], conditions: ["onehand", "rain"],
      summary: "See where to go, and keep the code to hand.",
      variants: [ { name: "Map and code", src: "screens/directions.html" } ],
      panel: [
        { type: "eyebrow", text: "Get there" }, { type: "title", text: "Find the pickup point" }, { type: "people" },
        { type: "lead", text: "See where to go, and keep the code to hand." },
        { type: "note", text: "Umbrella in one hand, phone in the other. Starts with rain and one hand free." },
        { type: "collapsible", title: "Try", blocks: [ { type: "list", items: ["Reach for Call shop, top right", "Start directions, bottom: easy", "Add glare: can you still read the code?"] } ] }
      ] },
    { id: "walk", group: "go", name: "Walk there", device: "watch", people: ["customer"], conditions: ["motion", "glare"],
      summary: "The next turn at a glance, without getting the phone out.",
      variants: [ { name: "Next turn", src: "screens/walk.html" } ],
      panel: [
        { type: "eyebrow", text: "Get there" }, { type: "title", text: "Walk there" }, { type: "people" },
        { type: "lead", text: "The next turn at a glance, without getting the phone out." },
        { type: "note", text: "The rain has stopped; now the sun is out. Starts on the move, in glare." },
        { type: "collapsible", title: "Try", blocks: [ { type: "list", items: ["Tap the watch for the next step", "Rest the pointer on the arrow: the glare thins", "Glaucoma: is the turn still clear?"] } ] }
      ] },
    { id: "collect", group: "collect", name: "Sign and collect", device: "tablet", orientation: "landscape", people: ["customer", "assistant"],
      summary: "Give the code, sign, and leave with the parcel.",
      variants: [ { name: "Code, then sign", src: "screens/collect.html" } ],
      panel: [
        { type: "eyebrow", text: "Collect" }, { type: "title", text: "Sign and collect" }, { type: "people" },
        { type: "lead", text: "Give the code, sign, and leave with the parcel." },
        { type: "note", text: "At the counter, tablet turned to the customer. Landscape, for room to sign." },
        { type: "collapsible", title: "Try", blocks: [ { type: "list", items: ["Type 4821, then sign", "Imprecise touch on the keypad", "Macular degeneration: find the code boxes"] } ] }
      ] }
  ]
};
