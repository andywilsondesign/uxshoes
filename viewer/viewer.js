/* UXShoes viewer. Reads content from window.UXS: hats (people), stages (groups), jobs (optional),
   sections (scenarios), scenes, devices, references (how it works today, as images), decisions (optional status)
   and labels (every word the viewer shows). Never names a project or a scenario itself.
   Visible text stays plain: no internal IDs or codes on the surface; detail sits in collapsibles. */
(function () {
  "use strict";
  var F = window.UXS, S = F.sections;
  /* where the engine lives, so screens resolve wherever a project keeps its copy */
  var ENGINE = (document.currentScript && document.currentScript.src || "").replace(/viewer\/viewer\.js(\?.*)?$/, "");
  var abs = function (u) { try { return new URL(u, document.baseURI).href; } catch (_) { return u; } };
  /* every visible word, overridable by content (UXS.labels) */
  var L = {
    allScenarios: "All scenarios", showFor: "Show scenarios for", everyone: "Everyone",
    colScenario: "Scenario", colWho: "Who", colDesigns: "Designs", noneYet: "None yet",
    newDesign: "New design", notStarted: "not started", reference: "Today", referenceNote: "Reference",
    pocket: "Other scenarios in mind", pocketSub: "Not modelled yet.", pocketFits: "Might fit in", runsThrough: "runs through several",
    alsoCovers: "Also covers", shows: "Shows", couldStretch: "Could stretch to", related: "Related",
    context: "Context", evidence: "Evidence", questions: "Open questions"
  };
  for (var lk in (F.labels || {})) L[lk] = F.labels[lk];
  var REFS = F.references || {};
  var J = F.jobs || {}; F.hats = F.hats || {};
  var jobOf = function (s) { return J[s.job] || { hats: s.hats || "", name: s.name }; };
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var h = function (tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var num = function (i) { return (i < 9 ? "0" : "") + (i + 1); };
  var byId = {}; S.forEach(function (s, i) { s.n = i; byId[s.id] = s; });
  var stageName = {}; F.stages.forEach(function (st) { stageName[st.id] = st.name; });
  var who = function (hats) { return hats.split("").map(function (k) { return F.hats[k].name; }); };

  /* ---------- what each section also holds (read from jobs.js) ---------- */
  function related(sec) {
    var r = { folded: [], states: [], stretch: [] };
    Object.keys(J).forEach(function (id) {
      var j = J[id];
      if (j.fit === "fold" && j.section === sec.id) r.folded.push(j.name);
      if (j.fit === "quality" && j.sections.indexOf(sec.id) > -1) r.states.push(j.name);
      if (j.fit === "service" && j.near === sec.id) r.stretch.push(j.name);
    });
    return r;
  }

  /* ---------- confidence colour of a design variant (plan §6.3) ---------- */
  function colour(v) {
    if (!v || !v.decisions || !v.decisions.length || !F.decisions) return "grey";
    var ds = v.decisions.map(function (id) { return F.decisions[id]; }).filter(Boolean);
    if (!ds.length) return "grey";
    if (ds.some(function (d) { return d.status === "Contradicted"; })) return "red";
    var key = ds.filter(function (d) { return d.key; });
    if (key.some(function (d) { return d.status === "Untested" && /low/i.test(d.confidence || ""); })) return "amber";
    if (key.every(function (d) { return d.status === "Supported" || d.status === "Not for validation"; })) return "green";
    return "amber";
  }

  /* ---------- the screens a section can show ---------- */
  function placeholder(s) {
    return ENGINE + "screens/placeholder.html?device=" + s.device + "&title=" + encodeURIComponent(s.name) +
      "&statement=" + encodeURIComponent(s.statement);
  }
  function options(s) {
    var o = (s.variants || []).map(function (v) { return { name: v.name, src: v.src, dot: colour(v) }; });
    if (REFS[s.id]) {
      if (!o.length) o.push({ name: L.newDesign, note: L.notStarted, src: placeholder(s), dot: "grey" });
      var items = REFS[s.id].map(function (it) { return { img: abs((F.referenceBase || "") + it.img), cap: it.cap, masks: it.masks || [] }; });
      o.push({ name: L.reference, ref: true, src: ENGINE + "screens/reference.html?device=" + s.device + "#" +
        encodeURIComponent(JSON.stringify({ label: L.reference, note: L.referenceNote, items: items })) });
    }
    if (!o.length) o.push({ name: L.newDesign, src: placeholder(s) });
    return o;
  }

  /* ---------- header ---------- */
  var sel = $("#jump");
  sel.appendChild(h("option", { value: "index" }, esc(L.allScenarios)));
  S.forEach(function (s, i) { sel.appendChild(h("option", { value: s.id }, num(i) + "  " + esc(s.name))); });
  sel.addEventListener("change", function () { go(sel.value); });
  $("#prev").addEventListener("click", function () { step(-1); });
  $("#next").addEventListener("click", function () { step(1); });
  $("#home").addEventListener("click", function () { go("index"); });

  /* ---------- index: filter + table ---------- */
  var idx = $("#index");
  var used = {};
  S.forEach(function (s) { jobOf(s).hats.split("").forEach(function (k) { used[k] = true; }); });
  var filter = h("label", { class: "filter" }, '<span class="flabel">' + esc(L.showFor) + "</span>");
  var fsel = h("select", { "aria-label": L.showFor });
  fsel.appendChild(h("option", { value: "" }, esc(L.everyone)));
  Object.keys(F.hats).forEach(function (k) { if (used[k]) fsel.appendChild(h("option", { value: k }, esc(F.hats[k].name))); });
  filter.appendChild(fsel);
  idx.appendChild(filter);

  var table = h("table", { class: "jobs" });
  table.innerHTML = "<thead><tr><th></th><th>" + esc(L.colScenario) + "</th><th>" + esc(L.colWho) + "</th><th>" + esc(L.colDesigns) + "</th></tr></thead>";
  var tbody = h("tbody");
  F.stages.forEach(function (st) {
    var secs = S.filter(function (s) { return s.stage === st.id; });
    if (!secs.length) return;
    tbody.appendChild(h("tr", { class: "stage", "data-stage": st.id }, '<td colspan="4">' + esc(st.name) + "</td>"));
    secs.forEach(function (s) {
      var j = jobOf(s), n = (s.variants || []).length;
      var tr = h("tr", { class: "job", "data-hats": j.hats, "data-stage": st.id },
        '<td class="num">' + num(s.n) + "</td>" +
        '<td><a href="#' + s.id + '">' + esc(s.name) + '</a><div class="stmt">' + esc(s.statement) + "</div></td>" +
        '<td class="who">' + who(j.hats).map(esc).join("<br>") + "</td>" +
        '<td class="des">' + (n ? (s.variants.map(function (v) { return '<span class="dot ' + colour(v) + '"></span>'; }).join("") + " " + n) : '<span class="none">' + esc(L.noneYet) + "</span>") + "</td>");
      tr.addEventListener("click", function (e) { if (e.target.tagName !== "A") go(s.id); });
      tbody.appendChild(tr);
    });
  });
  table.appendChild(tbody);
  idx.appendChild(table);
  fsel.addEventListener("change", function () {
    var k = fsel.value, shown = {};
    tbody.querySelectorAll("tr.job").forEach(function (tr) {
      var on = !k || tr.getAttribute("data-hats").indexOf(k) > -1;
      tr.style.display = on ? "" : "none";
      if (on) shown[tr.getAttribute("data-stage")] = true;
    });
    tbody.querySelectorAll("tr.stage").forEach(function (tr) { tr.style.display = shown[tr.getAttribute("data-stage")] ? "" : "none"; });
  });

  /* back pocket: collapsed */
  var pocketIds = Object.keys(J).filter(function (id) { var f = J[id].fit; return f === "service" || f === "quality"; });
  var pocket = h("details", { class: "pocket" },
    "<summary>" + esc(L.pocket) + "<span class=\"n\">" + pocketIds.length + "</span></summary>" +
    '<p class="sub">' + esc(L.pocketSub) + "</p>");
  var pt = h("table", { class: "jobs small" });
  pt.innerHTML = "<thead><tr><th>" + esc(L.colScenario) + "</th><th>" + esc(L.colWho) + "</th><th>" + esc(L.pocketFits) + "</th></tr></thead>";
  var pb = h("tbody");
  pocketIds.forEach(function (id) {
    var j = J[id];
    var targets = (j.sections || [j.near]).map(function (sid) { return '<a href="#' + sid + '">' + esc(byId[sid].name) + "</a>"; }).join(", ");
    pb.appendChild(h("tr", null, "<td>" + esc(j.name) + (j.fit === "quality" ? ' <span class="kind">' + esc(L.runsThrough) + "</span>" : "") + "</td>" +
      '<td class="who">' + who(j.hats).map(esc).join("<br>") + "</td><td>" + targets + "</td>"));
  });
  pt.appendChild(pb); pocket.appendChild(pt); idx.appendChild(pocket);

  /* ---------- sections ---------- */
  var main = $("#sections");
  S.forEach(function (s, i) {
    var j = jobOf(s), r = related(s), opts = options(s);
    var sec = h("section", { class: "sec", id: s.id });
    var variants = opts.length > 1
      ? '<div class="block variants">' + opts.map(function (o, k) {
          return '<button class="variant' + (k ? "" : " on") + (o.ref ? " ref" : "") + '" data-k="' + k + '">' +
            (o.ref ? '<span class="refmark">◧</span>' : '<span class="dot ' + (o.dot || "grey") + '"></span>') +
            esc(o.name) + (o.note ? ' <span class="note">' + esc(o.note) + "</span>" : "") + "</button>";
        }).join("") + "</div>"
      : "";
    var rel = [];
    if (r.folded.length) rel.push("<li><b>" + esc(L.alsoCovers) + "</b> " + r.folded.map(esc).join("; ") + "</li>");
    if (r.states.length) rel.push("<li><b>" + esc(L.shows) + "</b> " + r.states.map(esc).join("; ") + "</li>");
    if (r.stretch.length) rel.push("<li><b>" + esc(L.couldStretch) + "</b> " + r.stretch.map(esc).join("; ") + "</li>");
    var list = function (items, fn) { return "<ul>" + items.map(fn).join("") + "</ul>"; };
    sec.innerHTML =
      '<div class="left">' +
        '<div class="eyebrow">' + esc(stageName[s.stage]) + "</div>" +
        "<h2>" + esc(s.name) + "</h2>" +
        '<div class="who-line">' + who(j.hats).map(function (n, k) { return '<span title="' + esc(F.hats[j.hats[k]].note) + '">' + esc(n) + "</span>"; }).join("") + "</div>" +
        '<p class="statement">' + esc(s.statement) + "</p>" +
        '<p class="moment">' + esc(s.moment) + "</p>" +
        variants +
        '<details><summary>' + esc(L.context) + '<span class="n">' + (s.cues.length + rel.length) + "</span></summary>" +
          list(s.cues, function (c) { return "<li>" + esc(c.t) + '<span class="src">' + esc(c.s) + " · " + esc(c.c) + "</span></li>"; }) +
          (rel.length ? '<h5>' + esc(L.related) + '</h5><ul class="rel">' + rel.join("") + "</ul>" : "") + "</details>" +
        '<details><summary>' + esc(L.evidence) + '<span class="n">' + s.evidence.length + "</span></summary>" +
          list(s.evidence, function (e) { return "<li><q>" + esc(e.q) + '</q><span class="src">' + esc(e.s) + "</span></li>"; }) + "</details>" +
        '<details><summary>' + esc(L.questions) + '<span class="n">' + s.unknowns.length + "</span></summary>" +
          list(s.unknowns, function (u) { return "<li>" + esc(u) + "</li>"; }) + "</details>" +
      "</div>" +
      '<div class="stage">' +
        '<div class="scene"></div>' +
        '<div class="controls">' +
          '<button class="ib" data-a="out" title="Zoom out">−</button>' +
          '<button class="ib" data-a="fit" title="Fit">Fit</button>' +
          '<button class="ib" data-a="in" title="Zoom in">+</button>' +
          '<button class="ib" data-a="scene" title="Hide or show the scene">◐</button>' +
          '<button class="ib" data-a="full" title="Full screen (Esc to close)">⤢</button>' +
        "</div>" +
        '<div class="device ' + s.device + '"><div class="frame"><div class="screen" style="width:' + F.devices[s.device].w + "px;height:" + F.devices[s.device].h + 'px"><div class="peek"></div><div class="loading">Loading…</div></div></div>' +
          (s.device === "laptop" ? '<div class="base"></div>' : "") + "</div>" +
        '<div class="scene-label"></div>' +
      "</div>";
    main.appendChild(sec);
    s.el = sec; s.zoom = 1; s.opts = opts; s.k = 0;
    setScene(s, s.scenes[0]);
    if (window.CONDITIONS_UI) s.cond = CONDITIONS_UI.attach(sec.querySelector(".stage"), { device: s.device, screen: ".screen", frame: ".frame",
      resize: function (size) { s.size = size; fit(s); } });
    focusShift(s);
    sec.querySelector(".controls").addEventListener("click", function (e) {
      var a = e.target.getAttribute("data-a"); if (!a) return;
      if (a === "in") s.zoom = Math.min(2.5, s.zoom * 1.15);
      if (a === "out") s.zoom = Math.max(.4, s.zoom / 1.15);
      if (a === "fit") s.zoom = 1;
      if (a === "scene") sec.querySelector(".stage").classList.toggle("noscene");
      if (a === "full") toggleFull(s);
      fit(s);
    });
    sec.querySelectorAll(".variant").forEach(function (el) {
      el.addEventListener("click", function () { setOption(s, +el.getAttribute("data-k")); });
    });
  });

  /* ---------- scenes ---------- */
  function setScene(s, id) {
    var sc = F.scenes[id] || { label: id, tint: "#888" };
    var el = s.el.querySelector(".scene");
    el.classList.add("placeholder");
    el.style.backgroundImage = "linear-gradient(160deg, " + sc.tint + ", #3b3a37)";
    var img = new Image();
    s.sceneBg = el.style.backgroundImage;
    img.onload = function () {
      if (s.sceneId !== id) return;
      el.classList.remove("placeholder");
      s.sceneBg = el.style.backgroundImage = 'url("' + F.sceneFile(id) + '")';
      alignPeek(s);
    };
    img.src = F.sceneFile(id);
    s.sceneId = id;
    alignPeek(s);
    var lab = s.el.querySelector(".scene-label");
    var many = s.scenes.length > 1;
    lab.innerHTML = (many ? '<button data-d="-1" title="Previous scene">‹</button>' : "") + esc(sc.label) +
      (many ? '<button data-d="1" title="Next scene">›</button>' : "");
    lab.querySelectorAll("button").forEach(function (b) {
      b.onclick = function () {
        var k = (s.scenes.indexOf(s.sceneId) + (+b.getAttribute("data-d")) + s.scenes.length) % s.scenes.length;
        setScene(s, s.scenes[k]);
      };
    });
  }

  /* ---------- prototype iframe ---------- */
  function load(s) {
    if (s.loaded) return;
    s.loaded = true;
    var d = F.devices[s.device];
    var fr = h("iframe", { src: s.opts[s.k].src, title: s.name, loading: "lazy" });
    fr.style.width = d.w + "px"; fr.style.height = d.h + "px";
    var scr = s.el.querySelector(".screen"), ld = scr.querySelector(".loading");
    if (ld) ld.remove();
    scr.appendChild(fr);
    s.frame = fr; fit(s);
  }
  function setOption(s, k) {
    if (!s.opts[k]) return;
    s.k = k;
    s.el.querySelectorAll(".variant").forEach(function (el, i) { el.classList.toggle("on", i === k); });
    setPeek(s, false);
    if (s.frame) s.frame.src = s.opts[k].src; else load(s);
  }

  /* ---------- fit and full screen ---------- */
  function fit(s) {
    var stage = s.el.querySelector(".stage"), dev = s.el.querySelector(".device");
    var base = F.devices[s.device], d = s.size || base, full = stage.classList.contains("full");  /* s.size: a smaller phone, shown at true relative size */
    var scr = s.el.querySelector(".screen");
    var size = function (w, hgt) {
      scr.style.width = w; scr.style.height = hgt;
      if (s.frame) { s.frame.style.width = w; s.frame.style.height = hgt; }
    };
    if (full && s.device === "laptop") {
      dev.style.transform = "none"; dev.style.left = dev.style.top = "0";
      size("100vw", "100vh");
      alignPeek(s);
      return;
    }
    dev.style.left = dev.style.top = "50%";
    size(d.w + "px", d.h + "px");
    var ow = base.w + (s.device === "phone" ? 28 : 36 + 140), oh = base.h + (s.device === "phone" ? 28 : 40 + 26);
    var pad = full ? 30 : 110;
    var k = Math.min((stage.clientWidth - pad) / ow, (stage.clientHeight - pad) / oh);
    if (s.device === "phone" && !full) k = Math.min(k, 1);
    dev.style.transform = "translate(-50%, -50%) scale(" + (k * s.zoom).toFixed(3) + ")";
    s.scale = k * s.zoom;
    alignPeek(s);
  }

  /* ---------- focus shift: hover the scene to bring it into focus; hover the device to come back ---------- */
  function focusShift(s) {
    var stage = s.el.querySelector(".stage"), dev = s.el.querySelector(".device"), timer = null;
    var set = function (on, delay) {
      clearTimeout(timer);
      timer = setTimeout(function () { stage.classList.toggle("focus-scene", on); }, delay);
    };
    stage.addEventListener("mouseenter", function () { set(true, 350); });
    stage.addEventListener("mouseleave", function () { set(false, 0); });
    dev.addEventListener("mouseenter", function () { set(false, 0); });
    dev.addEventListener("mouseleave", function (e) {
      var to = e.relatedTarget;
      if (to && !dev.contains(to) && stage.contains(to)) set(true, 350);
    });
    stage.querySelectorAll(".controls, .scene-label, .cond").forEach(function (el) {
      el.addEventListener("mouseenter", function () { set(stage.classList.contains("focus-scene"), 0); });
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
    stage.classList.toggle("full", on);
    document.body.classList.toggle("has-full", on);
    fullSec = on ? s : null;
    if (on) load(s);
    S.forEach(fit);
  }

  /* ---------- navigation ---------- */
  var current = -1; // -1 = index
  function go(id) {
    if (id === "index") { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function step(d) {
    var k = Math.max(-1, Math.min(S.length - 1, current + d));
    go(k === -1 ? "index" : S[k].id);
  }
  function setCurrent(k) {
    if (k === current) return;
    current = k;
    sel.value = k === -1 ? "index" : S[k].id;
    try { history.replaceState(null, "", k === -1 ? location.pathname : "#" + S[k].id); } catch (_) {}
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
  check();

  document.addEventListener("keydown", function (e) {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === "Escape" && fullSec) { toggleFull(fullSec); return; }
    if (fullSec) return;
    var inIndex = current === -1 && (window.innerHeight + window.scrollY) < idx.offsetTop + idx.offsetHeight - 10;
    if (e.key === "ArrowDown" || e.key === "PageDown") { if (inIndex && e.key === "ArrowDown") return; e.preventDefault(); step(1); }
    else if (e.key === "ArrowUp" || e.key === "PageUp") { if (current === -1) return; e.preventDefault(); step(-1); }
    else if (e.key === "Home") { e.preventDefault(); go("index"); }
    else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && current > -1) {
      var s = S[current]; if (s.opts.length < 2) return;
      setOption(s, (s.k + (e.key === "ArrowRight" ? 1 : -1) + s.opts.length) % s.opts.length);
    }
  });

  /* messages from prototypes: { type: "uxs:scene", scene: "<id>" } · { type: "uxs:peek", on: true|false } */
  window.addEventListener("message", function (e) {
    var m = e.data || {};
    S.forEach(function (s) {
      if (!s.frame || s.frame.contentWindow !== e.source) return;
      if (m.type === "uxs:scene" && F.scenes[m.scene]) setScene(s, m.scene);
      if (m.type === "uxs:peek") setPeek(s, m.on);
    });
  });

  var start = location.hash.replace("#", "");
  if (byId[start]) setTimeout(function () { document.getElementById(start).scrollIntoView(); check(); }, 50);
})();
