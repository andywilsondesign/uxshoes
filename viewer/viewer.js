/* UXShoes viewer. Renders a project's content (window.UXS) as one full-screen section per scenario:
   a content panel on the left, the prototype in a device over a scene on the right, navigation in the header.
   It never names a project or a scenario itself. The content format, in short:

   UXS.project   { title, subtitle, indexTitle, intro }        intro may hold simple HTML
   UXS.people    { key: { name, note } }                        optional: who scenarios are for
   UXS.groups    [ { id, name } ]                               optional: headings on the index
   UXS.scenarios [ { id, group, name, summary, people: [keys], device, orientation, scenes: [ids], conditions: [ids], offer: [ids],
                     variants: [ { name, src, status, orientation } ], panel: [blocks] } ]
   UXS.scenes    { id: { label, tint } }    UXS.sceneFile(id) -> image path
   UXS.devices   { phone: { w, h, label }, ... }
   UXS.references { scenarioId: [ { img, cap, masks } ] }  + UXS.referenceBase: how it works today, as images
   UXS.status(variant) -> "red" | "amber" | "green" | "grey"   optional status dot
   UXS.labels    { ... }                                        every word the viewer shows

   Panel blocks: { type: "eyebrow" | "title" | "lead" | "note" | "text" | "heading" | "people" | "list" | "quotes" | "html" | "collapsible" }
   (see block() below). Without a panel, a minimal one is built from the scenario's group, name, people and summary. */
(function () {
  "use strict";
  var F = window.UXS || {}, S = F.scenarios || [];
  var QUERY = location.search;   /* read before the address changes as you move between scenarios */
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var h = function (tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var num = function (i) { return (i < 9 ? "0" : "") + (i + 1); };
  /* where the engine lives, so screens resolve wherever a project keeps its copy */
  var ENGINE = (document.currentScript && document.currentScript.src || "").replace(/viewer\/viewer\.js(\?.*)?$/, "");
  var abs = function (u) { try { return new URL(u, document.baseURI).href; } catch (_) { return u; } };

  var L = {
    home: "Home", allScenarios: "All scenarios", scenario: "Scenario", variant: "Variant",
    prevScenario: "Previous scenario (↑)", nextScenario: "Next scenario (↓)",
    prevVariant: "Previous variant (←)", nextVariant: "Next variant (→)",
    showFor: "Show scenarios for", everyone: "Everyone",
    colScenario: "Scenario", colWho: "Who", colDesigns: "Designs", noneYet: "None yet",
    newDesign: "New design", notStarted: "not started", reference: "Today", referenceNote: "Reference",
    zoomOut: "Zoom out", fit: "Fit", zoomIn: "Zoom in", sceneHide: "Hide the scene", sceneShow: "Show the scene",
    panelHide: "Hide the panel", panelShow: "Show the panel", fullOpen: "Full screen", fullClose: "Close full screen (Esc)", prevScene: "Previous scene", nextScene: "Next scene"
  };
  for (var lk in (F.labels || {})) L[lk] = F.labels[lk];
  var P = F.project || {}, PEOPLE = F.people || {}, GROUPS = F.groups || [], REFS = F.references || {};
  /* UXShoes devices. A project can override any of these, or add its own, in UXS.devices (merged key by key).
     w, h      native screen size in CSS px (the prototype is drawn at this size)
     frame     which drawn frame to use (CSS class .device.<frame>): phone, tablet, watch, laptop, desktop
     base      true draws a stand or keyboard base under the screen
     input     "touch" or "pointer": decides which conditions are offered by default and how they behave
     hand      true for devices held in the hand (one-handed reach, the phone sliding in the hand)
     kit       the body class prototypes use for density: phone, tablet, watch or web
     maxScale  largest zoom when fitting (handhelds are shown no bigger than life; the watch a little bigger)
     fullBleed in full screen, the screen fills the window with no frame
     rotates   can be turned to landscape (see orientation below) */
  var DEVICE_DEFAULTS = {
    phone:   { w: 360,  h: 760,  label: "Phone",   frame: "phone",   input: "touch",   hand: true,  kit: "phone",  maxScale: 1, rotates: true },
    tablet:  { w: 820,  h: 1180, label: "Tablet",  frame: "tablet",  input: "touch",   hand: true,  kit: "tablet", maxScale: 1, rotates: true },
    watch:   { w: 198,  h: 242,  label: "Watch",   frame: "watch",   input: "touch",   hand: false, kit: "watch",  maxScale: 1.8 },
    laptop:  { w: 1280, h: 800,  label: "Laptop",  frame: "laptop",  input: "pointer", hand: false, kit: "web",    base: true, fullBleed: true },
    desktop: { w: 1440, h: 900,  label: "Desktop", frame: "desktop", input: "pointer", hand: false, kit: "web",    base: true, fullBleed: true }
  };
  /* devices: the defaults above, with the project's entries merged over them key by key */
  var DEVICES = {}, DEF = DEVICE_DEFAULTS;
  Object.keys(DEF).concat(Object.keys(F.devices || {})).forEach(function (k) {
    var d = {}, a = DEF[k] || {}, b = (F.devices || {})[k] || {}, x;
    for (x in a) d[x] = a[x]; for (x in b) d[x] = b[x];
    d.frame = d.frame || k; d.input = d.input || "touch"; d.kit = d.kit || (d.input === "pointer" ? "web" : "phone");
    DEVICES[k] = d;
  });
  /* orientation: "portrait" (default) or "landscape", on the scenario, on a variant, or asked for by the
     prototype (UXSKIT.orientation). There's no rotate button: a design turns the device only when it needs to.
     Only devices with rotates: true turn (phone, tablet). */
  var orient = function (s) {
    var o = s.opts && s.opts[s.k]; return s.orientNow || (o && o.orientation) || s.orientation || "portrait";
  };
  var turned = function (s, d) { return orient(s) === "landscape" && d.rotates; };
  var swap = function (z) { return { w: z.h, h: z.w }; };
  var dev = function (s) {
    var d = DEVICES[s.device] || DEVICES.phone;
    if (!turned(s, d)) return d;
    var t = {}, x; for (x in d) t[x] = d[x]; t.w = d.h; t.h = d.w; return t;
  };
  var sceneFile = F.sceneFile || function (id) { return "scenes/" + id + ".jpg"; };
  var byId = {}; S.forEach(function (s, i) { s.n = i; byId[s.id] = s; s.people = s.people || []; s.scenes = s.scenes || []; s.device = s.device || "phone"; });

  /* ---------- icons (24 px, stroke) ---------- */
  var I = function (d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var ICON = {
    home: I('<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
    left: I('<path d="m15 6-6 6 6 6"/>'), right: I('<path d="m9 6 6 6-6 6"/>'),
    up: I('<path d="m6 15 6-6 6 6"/>'), down: I('<path d="m6 9 6 6 6-6"/>'),
    left: I('<path d="m15 6-6 6 6 6"/>'), right: I('<path d="m9 6 6 6-6 6"/>'),
    minus: I('<path d="M6 12h12"/>'), plus: I('<path d="M12 6v12M6 12h12"/>'),
    fit: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    eye: I('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
    eyeOff: I('<path d="M2.5 12S6 5.5 12 5.5c2 0 3.7.7 5.1 1.7M21.5 12s-1.3 2.4-3.7 4.3M14.1 18.2c-.7.2-1.4.3-2.1.3-6 0-9.5-6.5-9.5-6.5s1-1.9 2.9-3.6"/><path d="M3.5 3.5l17 17"/>'),
    expand: I('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>'),
    collapse: I('<path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/>')
  };

  /* ---------- the screens a scenario can show ---------- */
  var status = function (v) { return F.status ? F.status(v) || "grey" : (v && v.status) || "grey"; };
  function placeholder(s) {
    return ENGINE + "screens/placeholder.html?device=" + s.device + "&kit=" + dev(s).kit + "&title=" + encodeURIComponent(s.name) +
      "&statement=" + encodeURIComponent(s.summary || "");
  }
  function options(s) {
    var o = (s.variants || []).map(function (v) { return { name: v.name, src: v.src, dot: status(v) }; });
    if (REFS[s.id]) {
      if (!o.length) o.push({ name: L.newDesign, note: L.notStarted, src: placeholder(s), dot: "grey" });
      var items = REFS[s.id].map(function (it) { return { img: abs((F.referenceBase || "") + it.img), cap: it.cap, masks: it.masks || [] }; });
      o.push({ name: L.reference, ref: true, src: ENGINE + "screens/reference.html?device=" + s.device + "&kit=" + dev(s).kit + "#" +
        encodeURIComponent(JSON.stringify({ label: L.reference, note: L.referenceNote, items: items })) });
    }
    if (!o.length) o.push({ name: L.newDesign, note: L.notStarted, src: placeholder(s), dot: "grey" });
    return o;
  }
  var groupName = {}; GROUPS.forEach(function (g) { groupName[g.id] = g.name; });
  var personName = function (k) { return (PEOPLE[k] && PEOPLE[k].name) || k; };

  /* ---------- page skeleton: made here unless the project's index.html already has it ---------- */
  var head = $("header.vh") || document.body.insertBefore(h("header", { class: "vh" }), document.body.firstChild);
  head.innerHTML =
    '<a class="brand" href="#" data-go="index">' + esc(P.title || "UXShoes") + (P.subtitle ? " <span>· " + esc(P.subtitle) + "</span>" : "") + "</a>" +
    '<nav class="nav" aria-label="Scenarios and variants">' +
      '<button class="ib" id="home" title="' + esc(L.home) + ' (Home)" aria-label="' + esc(L.home) + '">' + ICON.home + "</button>" +
      '<span class="sep"></span>' +
      '<select id="jump" aria-label="' + esc(L.scenario) + '"></select>' +
      '<span class="pair"><button class="ib" id="prev" title="' + esc(L.prevScenario) + '" aria-label="' + esc(L.prevScenario) + '">' + ICON.up + "</button>" +
      '<button class="ib" id="next" title="' + esc(L.nextScenario) + '" aria-label="' + esc(L.nextScenario) + '">' + ICON.down + "</button></span>" +
      '<span class="sep"></span>' +
      '<span class="vwrap"><span class="dot none" id="vdot"></span><select id="variant" aria-label="' + esc(L.variant) + '" disabled></select></span>' +
      '<span class="pair"><button class="ib" id="vprev" title="' + esc(L.prevVariant) + '" aria-label="' + esc(L.prevVariant) + '" disabled>' + ICON.left + "</button>" +
      '<button class="ib" id="vnext" title="' + esc(L.nextVariant) + '" aria-label="' + esc(L.nextVariant) + '" disabled>' + ICON.right + "</button></span>" +
    "</nav>";
  var idx = $("#index") || document.body.insertBefore(h("div", { class: "index", id: "index" }), head.nextSibling);
  var main = $("#sections") || document.body.insertBefore(h("main", { id: "sections" }), idx.nextSibling);
  if (P.title) document.title = P.title + (P.subtitle ? " · " + P.subtitle : "");
  /* a quiet credit: at the foot of each left panel and at the end of the index, never over content.
     UXS.credit = false removes it (MIT allows that), but we'd love you to keep it. */
  var CREDIT = F.credit === false ? "" : '<a class="uxs-credit" href="https://andywilsondesign.com" target="_blank" rel="noopener">Made with UXShoes <span>by Andy Wilson Design</span></a>';

  var sel = $("#jump"), vsel = $("#variant");
  sel.appendChild(h("option", { value: "index" }, esc(L.allScenarios)));
  S.forEach(function (s, i) { sel.appendChild(h("option", { value: s.id }, num(i) + "  " + esc(s.name))); });
  sel.addEventListener("change", function () { go(sel.value); });
  $("#prev").addEventListener("click", function () { step(-1); });
  $("#next").addEventListener("click", function () { step(1); });
  $("#home").addEventListener("click", function () { go("index"); });
  head.querySelector(".brand").addEventListener("click", function (e) { e.preventDefault(); go("index"); });
  vsel.addEventListener("change", function () { if (current > -1) setOption(S[current], +vsel.value); });
  $("#vprev").addEventListener("click", function () { stepVariant(-1); });
  $("#vnext").addEventListener("click", function () { stepVariant(1); });

  /* ---------- index: title, intro, optional people filter, the scenarios ---------- */
  idx.innerHTML = "<h1>" + esc(P.indexTitle || L.allScenarios) + "</h1>" + (P.intro ? '<div class="lede">' + P.intro + "</div>" : "");
  var used = {}; S.forEach(function (s) { s.people.forEach(function (k) { used[k] = true; }); });
  var fsel = null;
  if (Object.keys(used).length) {
    var filter = h("label", { class: "filter" }, '<span class="flabel">' + esc(L.showFor) + "</span>");
    fsel = h("select", { "aria-label": L.showFor });
    fsel.appendChild(h("option", { value: "" }, esc(L.everyone)));
    Object.keys(PEOPLE).concat(Object.keys(used).filter(function (k) { return !PEOPLE[k]; }))
      .forEach(function (k) { if (used[k]) fsel.appendChild(h("option", { value: k }, esc(personName(k)))); });
    filter.appendChild(fsel);
    idx.appendChild(filter);
  }
  var table = h("table", { class: "jobs" });
  table.innerHTML = "<thead><tr><th></th><th>" + esc(L.colScenario) + "</th><th>" + esc(L.colWho) + "</th><th>" + esc(L.colDesigns) + "</th></tr></thead>";
  var tbody = h("tbody");
  GROUPS.concat([{ id: null }]).forEach(function (g) {
    var secs = S.filter(function (s) { return g.id === null ? !groupName[s.group] : s.group === g.id; });
    if (!secs.length) return;
    if (g.id !== null) tbody.appendChild(h("tr", { class: "stage", "data-stage": g.id }, '<td colspan="4">' + esc(g.name) + "</td>"));
    secs.forEach(function (s) {
      var n = (s.variants || []).length;
      var tr = h("tr", { class: "job", "data-people": " " + s.people.join(" ") + " ", "data-stage": g.id || "" },
        '<td class="num">' + num(s.n) + "</td>" +
        '<td><a href="#' + s.id + '">' + esc(s.name) + "</a>" + (s.summary ? '<div class="stmt">' + esc(s.summary) + "</div>" : "") + "</td>" +
        '<td class="who">' + s.people.map(function (k) { return esc(personName(k)); }).join("<br>") + "</td>" +
        '<td class="des">' + (n ? s.variants.map(function (v) { return '<span class="dot ' + status(v) + '"></span>'; }).join("") + " " + n : '<span class="none">' + esc(L.noneYet) + "</span>") + "</td>");
      tr.addEventListener("click", function (e) { if (e.target.tagName !== "A") go(s.id); });
      tbody.appendChild(tr);
    });
  });
  table.appendChild(tbody);
  idx.appendChild(table);
  if (CREDIT) idx.insertAdjacentHTML("beforeend", '<div class="index-foot">' + CREDIT + "</div>");
  function filterBy(k) {
    if (!fsel) return;
    fsel.value = k; var shown = {};
    tbody.querySelectorAll("tr.job").forEach(function (tr) {
      var on = !k || tr.getAttribute("data-people").indexOf(" " + k + " ") > -1;
      tr.style.display = on ? "" : "none";
      if (on) shown[tr.getAttribute("data-stage")] = true;
    });
    tbody.querySelectorAll("tr.stage").forEach(function (tr) { tr.style.display = shown[tr.getAttribute("data-stage")] ? "" : "none"; });
  }
  if (fsel) fsel.addEventListener("change", function () { filterBy(fsel.value); });

  /* ---------- the left panel, from content blocks ---------- */
  var cur = null;   /* the scenario being drawn: a people block without items uses its people */
  function block(b) {
    if (typeof b === "string") return "<p>" + esc(b) + "</p>";
    var items = b.items || (b.type === "people" && cur ? cur.people : []);
    switch (b.type) {
      case "eyebrow": return '<div class="eyebrow">' + esc(b.text) + "</div>";
      case "title": return "<h2>" + esc(b.text) + "</h2>";
      case "lead": return '<p class="statement">' + esc(b.text) + "</p>";
      case "note": return '<p class="moment">' + esc(b.text) + "</p>";
      case "text": return "<p>" + esc(b.text) + "</p>";
      case "heading": return "<h5>" + esc(b.text) + "</h5>";
      case "html": return b.html || "";
      case "people": return '<div class="who-line">' + items.map(function (k) {
          var p = PEOPLE[k] || { name: k };
          return '<button type="button" class="person" data-person="' + esc(k) + '" title="' + esc(p.note || "") + '">' + esc(p.name) + "</button>";
        }).join("") + "</div>";
      case "list": return "<ul>" + items.map(function (it) {
          return typeof it === "string" ? "<li>" + esc(it) + "</li>" : "<li>" + (it.html || esc(it.text)) + (it.note ? '<span class="src">' + esc(it.note) + "</span>" : "") + "</li>";
        }).join("") + "</ul>";
      case "quotes": return "<ul>" + items.map(function (it) { return "<li><q>" + esc(it.q) + "</q>" + (it.src ? '<span class="src">' + esc(it.src) + "</span>" : "") + "</li>"; }).join("") + "</ul>";
      case "collapsible":
        var count = b.count != null ? b.count : (b.blocks || []).reduce(function (n, x) { return n + ((x.items || []).length); }, 0);
        return "<details" + (b.open ? " open" : "") + "><summary>" + esc(b.title) + (count ? '<span class="n">' + count + "</span>" : "") + "</summary>" +
          (b.blocks || []).map(block).join("") + "</details>";
      default: return "";
    }
  }
  function defaultPanel(s) {
    var p = [];
    if (groupName[s.group]) p.push({ type: "eyebrow", text: groupName[s.group] });
    p.push({ type: "title", text: s.name });
    if (s.people.length) p.push({ type: "people", items: s.people });
    if (s.summary) p.push({ type: "lead", text: s.summary });
    return p;
  }

  /* ---------- sections ---------- */
  S.forEach(function (s) {
    cur = s;
    var opts = options(s), d = dev(s);
    var sec = h("section", { class: "sec", id: s.id });
    var many = s.scenes.length > 1;
    sec.innerHTML =
      '<div class="left"><div class="left-body">' + (s.panel || defaultPanel(s)).map(block).join("") + "</div>" + CREDIT + "</div>" +
      '<div class="stage' + (s.scenes.length ? "" : " noscene noscenes") + '">' +
        '<div class="scene"></div>' +
        '<button class="lip" type="button"></button>' +
        '<div class="controls">' +
          '<button class="ib" data-a="out" title="' + esc(L.zoomOut) + '" aria-label="' + esc(L.zoomOut) + '">' + ICON.minus + "</button>" +
          '<button class="ib" data-a="fit" title="' + esc(L.fit) + '" aria-label="' + esc(L.fit) + '">' + ICON.fit + "</button>" +
          '<button class="ib" data-a="in" title="' + esc(L.zoomIn) + '" aria-label="' + esc(L.zoomIn) + '">' + ICON.plus + "</button>" +
          (s.scenes.length ? '<button class="ib" data-a="scene" title="' + esc(L.sceneHide) + '" aria-label="' + esc(L.sceneHide) + '" aria-pressed="true">' + ICON.eye + "</button>" : "") +
          '<button class="ib" data-a="full" title="' + esc(L.fullOpen) + '" aria-label="' + esc(L.fullOpen) + '">' + ICON.expand + "</button>" +
        "</div>" +
        '<div class="device ' + esc(d.frame) + '"><div class="frame"><div class="screen" style="width:' + d.w + "px;height:" + d.h + 'px"><div class="peek"></div><div class="loading">Loading…</div></div></div>' +
          (d.base ? '<div class="base"></div>' : "") + "</div>" +
        (s.scenes.length ? '<div class="scene-label">' + (many ? '<button data-d="-1" title="' + esc(L.prevScene) + '" aria-label="' + esc(L.prevScene) + '">‹</button>' : "") +
          '<span class="lab"></span>' + (many ? '<button data-d="1" title="' + esc(L.nextScene) + '" aria-label="' + esc(L.nextScene) + '">›</button>' : "") + "</div>" : "") +
      "</div>";
    main.appendChild(sec);
    s.el = sec; s.zoom = 1; s.opts = opts; s.k = 0;
    if (s.scenes.length) setScene(s, s.scenes[0]);
    if (window.CONDITIONS_UI) s.cond = CONDITIONS_UI.attach(sec.querySelector(".stage"), { device: s.device, input: d.input, hand: !!d.hand,
      screen: ".screen", frame: ".frame", defaults: s.conditions || [], offer: s.offer || [], resize: function (size) { s.size = size; fit(s); } });
    focusShift(s);
    sec.querySelectorAll(".person").forEach(function (b) {
      b.addEventListener("click", function () { filterBy(b.getAttribute("data-person")); go("index"); });
    });
    sec.querySelectorAll(".scene-label button").forEach(function (b) {
      b.addEventListener("click", function () {
        if (sec.querySelector(".stage").classList.contains("noscene")) return;
        var k = (s.scenes.indexOf(s.sceneId) + (+b.getAttribute("data-d")) + s.scenes.length) % s.scenes.length;
        setScene(s, s.scenes[k]);
      });
    });
    sec.querySelector(".controls").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-a]"); if (!btn) return;
      var a = btn.getAttribute("data-a");
      if (a === "in") s.zoom = Math.min(2.5, s.zoom * 1.15);
      if (a === "out") s.zoom = Math.max(.4, s.zoom / 1.15);
      if (a === "fit") s.zoom = 1;
      if (a === "scene") showScene(s, sec.querySelector(".stage").classList.contains("noscene"));
      if (a === "full") toggleFull(s);
      fit(s);
    });
  });

  /* ---------- scenes ---------- */
  function setScene(s, id) {
    var sc = (F.scenes || {})[id] || { label: id, tint: "#888" };
    var el = s.el.querySelector(".scene");
    el.classList.add("placeholder");
    el.style.backgroundImage = "linear-gradient(160deg, " + sc.tint + ", #3b3a37)";
    s.sceneBg = el.style.backgroundImage;
    var img = new Image();
    img.onload = function () {
      if (s.sceneId !== id) return;
      el.classList.remove("placeholder");
      s.sceneBg = el.style.backgroundImage = 'url("' + sceneFile(id) + '")';
      alignPeek(s);
    };
    img.src = sceneFile(id);
    s.sceneId = id;
    alignPeek(s);
    var lab = s.el.querySelector(".scene-label .lab");
    if (lab) lab.textContent = sc.label;
  }
  /* hiding the scene: no focus shift, and the scene caption is greyed and inert */
  function showScene(s, on) {
    var stage = s.el.querySelector(".stage"), b = stage.querySelector('[data-a="scene"]');
    stage.classList.toggle("noscene", !on);
    stage.classList.remove("focus-scene");
    if (b) {
      b.innerHTML = on ? ICON.eye : ICON.eyeOff;
      b.title = on ? L.sceneHide : L.sceneShow; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", String(on));
    }
    var lab = stage.querySelector(".scene-label");
    if (lab) { lab.setAttribute("aria-disabled", String(!on)); lab.querySelectorAll("button").forEach(function (x) { x.disabled = !on; }); }
    alignPeek(s);
  }

  /* ---------- prototype iframe ---------- */
  function load(s) {
    if (s.loaded) return;
    s.loaded = true;
    var d = dev(s);
    var fr = h("iframe", { src: s.opts[s.k].src, title: s.name, loading: "lazy" });
    fr.style.width = d.w + "px"; fr.style.height = d.h + "px";
    var scr = s.el.querySelector(".screen"), ld = scr.querySelector(".loading");
    if (ld) ld.remove();
    scr.appendChild(fr);
    s.frame = fr; fit(s);
  }
  function setOption(s, k) {
    if (!s.opts[k]) return;
    s.k = k; s.orientNow = null;
    setPeek(s, false);
    if (s.frame) { s.frame.src = s.opts[k].src; fit(s); } else load(s);
    if (current === s.n) syncVariants();
  }
  function stepVariant(d) {
    if (current == null || current < 0) return;
    var s = S[current]; if (s.opts.length < 2) return;
    setOption(s, (s.k + d + s.opts.length) % s.opts.length);
  }
  /* the header's variant controls follow the scenario in view */
  function syncVariants() {
    var s = current > -1 ? S[current] : null, many = !!s && s.opts.length > 1;
    vsel.innerHTML = s ? s.opts.map(function (o, k) {
      return '<option value="' + k + '">' + esc(o.name) + (o.note ? " (" + esc(o.note) + ")" : "") + "</option>";
    }).join("") : '<option value="">' + esc(L.variant) + "</option>";
    if (s) vsel.value = String(s.k);
    vsel.disabled = !many; $("#vprev").disabled = $("#vnext").disabled = !many;
    var o = s && s.opts[s.k];
    $("#vdot").className = "dot " + (!o ? "none" : o.ref ? "ref" : (o.dot || "grey"));
  }

  /* ---------- fit and full screen ---------- */
  function fit(s) {
    var stage = s.el.querySelector(".stage"), devEl = s.el.querySelector(".device");
    var base = dev(s), d = s.size ? (turned(s, DEVICES[s.device] || DEVICES.phone) ? swap(s.size) : s.size) : base, full = stage.classList.contains("full");
    devEl.classList.toggle("landscape", turned(s, DEVICES[s.device] || DEVICES.phone));  /* s.size: a smaller phone, shown at true relative size */
    var scr = s.el.querySelector(".screen");
    var size = function (w, hgt) {
      scr.style.width = w; scr.style.height = hgt;
      if (s.frame) { s.frame.style.width = w; s.frame.style.height = hgt; }
    };
    if (full && base.fullBleed) {
      devEl.style.transform = "none"; devEl.style.left = devEl.style.top = "0";
      size("100vw", "100vh");
      alignPeek(s);
      return;
    }
    devEl.style.left = devEl.style.top = "50%";
    size(d.w + "px", d.h + "px");
    /* the frame's own size around the screen, measured, so any frame style fits */
    var bEl = devEl.querySelector(".base"), outerW = Math.max(devEl.offsetWidth, bEl ? bEl.offsetWidth : 0);
    var ow = base.w + (outerW - scr.offsetWidth), oh = base.h + (devEl.offsetHeight - scr.offsetHeight);
    var pad = full ? 30 : 110;
    var k = Math.min((stage.clientWidth - pad) / ow, (stage.clientHeight - pad) / oh);
    if (base.maxScale && !full) k = Math.min(k, base.maxScale);
    devEl.style.transform = "translate(-50%, -50%) scale(" + (k * s.zoom).toFixed(3) + ")";
    s.scale = k * s.zoom;
    alignPeek(s);
  }

  /* ---------- focus shift: hover the scene to bring it into focus; hover the device to come back.
     Only while a scene is shown: with no scene there is nothing to look at. ---------- */
  function focusShift(s) {
    var stage = s.el.querySelector(".stage"), devEl = s.el.querySelector(".device"), timer = null;
    var set = function (on, delay) {
      clearTimeout(timer);
      timer = setTimeout(function () { stage.classList.toggle("focus-scene", on && !stage.classList.contains("noscene")); }, delay);
    };
    stage.addEventListener("mouseenter", function () { set(true, 350); });
    stage.addEventListener("mouseleave", function () { set(false, 0); });
    devEl.addEventListener("mouseenter", function () { set(false, 0); });
    devEl.addEventListener("mouseleave", function (e) {
      var to = e.relatedTarget;
      if (to && !devEl.contains(to) && stage.contains(to)) set(true, 350);
    });
    stage.querySelectorAll(".controls, .scene-label, .cond").forEach(function (el) {
      el.addEventListener("mouseenter", function () { set(stage.classList.contains("focus-scene"), 0); });
    });
    /* the zoom buttons are about the device: bring it back into focus */
    stage.querySelectorAll('.controls [data-a="out"], .controls [data-a="fit"], .controls [data-a="in"]').forEach(function (el) {
      el.addEventListener("mouseenter", function () { set(false, 0); });
    });
  }

  /* ---------- see-through window: a prototype can ask to show the scene, sharp, behind its screen ----------
     The prototype makes part of its page transparent (kit: UXSKIT.peek(true) and class "k-peek").
     The viewer lines the scene up behind the screen, so it looks like looking through the phone. */
  function setPeek(s, on) {
    s.peeking = !!on;
    s.el.querySelector(".screen").classList.toggle("peeking", s.peeking);
    alignPeek(s);
  }
  function alignPeek(s) {
    if (!s.peeking || !s.el) return;
    var peek = s.el.querySelector(".peek"), scene = s.el.querySelector(".scene"), scr = s.el.querySelector(".screen");
    if (s.el.querySelector(".stage").classList.contains("noscene")) { peek.style.backgroundImage = ""; return; }
    var sr = scene.getBoundingClientRect(), cr = scr.getBoundingClientRect();
    var k = cr.width / scr.offsetWidth || 1;              // current on-screen scale of the device
    var W = sr.width, H = sr.height, ratio = 16 / 9, bw, bh;
    if (W / H > ratio) { bw = W; bh = W / ratio; } else { bh = H; bw = H * ratio; }
    var left = sr.left + (W - bw) / 2, top = sr.top + (H - bh) / 2;
    peek.style.backgroundImage = s.sceneBg || "";
    peek.style.backgroundSize = (bw / k) + "px " + (bh / k) + "px";
    peek.style.backgroundPosition = ((left - cr.left) / k) + "px " + ((top - cr.top) / k) + "px";
  }
  var fullSec = null;
  function toggleFull(s) {
    var stage = s.el.querySelector(".stage");
    var on = !stage.classList.contains("full");
    document.querySelectorAll(".stage.full").forEach(function (el) { el.classList.remove("full"); });
    document.querySelectorAll('.controls [data-a="full"]').forEach(function (b) { b.innerHTML = ICON.expand; b.title = L.fullOpen; b.setAttribute("aria-label", L.fullOpen); });
    stage.classList.toggle("full", on);
    if (on) { var b = stage.querySelector('[data-a="full"]'); b.innerHTML = ICON.collapse; b.title = L.fullClose; b.setAttribute("aria-label", L.fullClose); }
    document.body.classList.toggle("has-full", on);
    fullSec = on ? s : null;
    if (on) load(s);
    S.forEach(fit);
  }

  /* ---------- navigation ---------- */
  var current = null; // -1 = index
  function go(id) {
    if (id === "index") { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function step(d) {
    var k = Math.max(-1, Math.min(S.length - 1, (current == null ? -1 : current) + d));
    go(k === -1 ? "index" : S[k].id);
  }
  function setCurrent(k) {
    if (k === current) return;
    current = k;
    sel.value = k === -1 ? "index" : S[k].id;
    $("#prev").disabled = k === -1; $("#next").disabled = k === S.length - 1;
    syncVariants();
    try { history.replaceState(null, "", k === -1 ? location.pathname + QUERY : QUERY + "#" + S[k].id); } catch (_) {}
  }
  function check() {
    var vh = window.innerHeight, best = -1, bestArea = 0;
    var ir = idx.getBoundingClientRect();
    var idxVis = Math.max(0, Math.min(ir.bottom, vh) - Math.max(ir.top, 0));
    if (idxVis > vh * .3) bestArea = idxVis;
    S.forEach(function (s) {
      var r = s.el.getBoundingClientRect();
      var vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      if (r.bottom > -vh && r.top < vh * 2) load(s);
      if (vis > bestArea) { bestArea = vis; best = s.n; }
    });
    setCurrent(best);
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; check(); });
  }, { passive: true });
  window.addEventListener("resize", function () { S.forEach(fit); check(); });

  /* ---------- the left panel can be stowed, to give the prototype the room; it stays stowed until pulled back ---------- */
  function setPanel(hidden, save) {
    document.body.classList.toggle("panel-hidden", hidden);
    document.querySelectorAll(".lip").forEach(function (b) {
      var t = hidden ? L.panelShow : L.panelHide;
      b.innerHTML = hidden ? ICON.right : ICON.left; b.title = t; b.setAttribute("aria-label", t); b.setAttribute("aria-expanded", String(!hidden));
    });
    if (save) try { localStorage.setItem("uxs-panel", hidden ? "hidden" : "shown"); } catch (e) {}
    /* keep the device fitted while the panel slides: the section in view every frame, the rest at the end */
    var t0 = performance.now(), cur = current != null && current > -1 ? S[current] : null;
    (function tick(now) { if (cur && cur.el) fit(cur); if (now - t0 < 480) requestAnimationFrame(tick);
      else S.forEach(function (s) { if (s.el) fit(s); }); })(t0);
  }
  document.querySelectorAll(".lip").forEach(function (b) {
    b.addEventListener("click", function () { setPanel(!document.body.classList.contains("panel-hidden"), true); });
  });
  var stowed = false; try { stowed = localStorage.getItem("uxs-panel") === "hidden"; } catch (e) {}
  document.body.classList.add("uxs-still");           /* no slide when the page opens already stowed */
  setPanel(stowed, false);
  setTimeout(function () { document.body.classList.remove("uxs-still"); }, 60);
  check();

  document.addEventListener("keydown", function (e) {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === "Escape" && fullSec) { toggleFull(fullSec); return; }
    if (fullSec) return;
    var inIndex = current === -1 && (window.innerHeight + window.scrollY) < idx.offsetTop + idx.offsetHeight - 10;
    if (e.key === "ArrowDown" || e.key === "PageDown") { if (inIndex && e.key === "ArrowDown") return; e.preventDefault(); step(1); }
    else if (e.key === "ArrowUp" || e.key === "PageUp") { if (current === -1) return; e.preventDefault(); step(-1); }
    else if (e.key === "Home") { e.preventDefault(); go("index"); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { stepVariant(e.key === "ArrowRight" ? 1 : -1); }
  });

  /* messages from prototypes: { type: "uxs:scene", scene: "<id>" } · { type: "uxs:peek", on: true|false } · { type: "uxs:orientation", orientation } */
  window.addEventListener("message", function (e) {
    var m = e.data || {};
    S.forEach(function (s) {
      if (!s.frame || s.frame.contentWindow !== e.source) return;
      if (m.type === "uxs:scene" && (F.scenes || {})[m.scene]) setScene(s, m.scene);
      if (m.type === "uxs:peek") setPeek(s, m.on);
      if (m.type === "uxs:orientation") { s.orientNow = m.orientation === "landscape" ? "landscape" : "portrait"; fit(s); }
    });
  });

  /* ?only=<scenario-id> shows that scenario alone, with no index: for screenshots and sending one moment */
  var only = (QUERY.match(/[?&]only=([^&]+)/) || [])[1];
  if (only && byId[decodeURIComponent(only)]) document.head.insertAdjacentHTML("beforeend", "<style>#index{display:none!important} .sec{display:none!important} #" +
    decodeURIComponent(only).replace(/[^a-z0-9-]/gi, "") + "{display:grid!important}</style>");
  var start = location.hash.replace("#", "");
  if (byId[start]) setTimeout(function () { document.getElementById(start).scrollIntoView(); check(); }, 50);
})();
