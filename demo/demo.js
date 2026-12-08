/* The live demo: a made-up parcel delivery service, one scenario per device.
   Content only. The engine reads window.UXS (see viewer/viewer.js for the format). */
window.UXS = {
  project: {
    title: "UXShoes", subtitle: "live demo",
    indexTitle: "See it through their shoes",
    intro: "<p>A made-up parcel service, one scenario per device. Open one, then try the accessibility button, bottom right.</p>"
  },
  people: {
    courier: { name: "Courier" },
    customer: { name: "Customer" },
    planner: { name: "Round planner" }
  },
  groups: [ { id: "road", name: "On the road" }, { id: "office", name: "In the office" } ],
  scenarios: [
    { id: "drop", group: "road", name: "Drop a parcel", device: "phone", people: ["courier"], conditions: ["rain"],
      summary: "Record a delivery at the door, fast, in any weather.",
      variants: [ { name: "Test card", src: "kit/demo-conditions.html" } ],
      panel: [
        { type: "eyebrow", text: "On the road" }, { type: "title", text: "Drop a parcel" }, { type: "people" },
        { type: "lead", text: "Record a delivery at the door, fast, in any weather." },
        { type: "note", text: "Rain is on by default here. Try tapping." },
        { type: "collapsible", title: "Try", blocks: [ { type: "list", items: ["Gloves on, then tap the small buttons", "No signal, then Save", "One hand free, then reach the top"] } ] }
      ] },
    { id: "drive", group: "road", name: "Get to the next stop", device: "watch", people: ["courier"], conditions: ["motion"],
      summary: "Glance at the next stop without picking up the phone." },
    { id: "sign", group: "road", name: "Sign for it", device: "tablet", orientation: "landscape", people: ["customer", "courier"],
      summary: "Hand the tablet over to sign, then get it back." },
    { id: "plan", group: "office", name: "Plan tomorrow's rounds", device: "laptop", people: ["planner"],
      summary: "Split tomorrow's parcels into rounds before the vans load." },
    { id: "watch", group: "office", name: "Watch the day", device: "desktop", people: ["planner"], conditions: ["slow"],
      summary: "See which rounds are running late, and why." }
  ]
};
