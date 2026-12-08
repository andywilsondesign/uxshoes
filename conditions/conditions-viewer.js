/* Conditions: the menu and the viewer-side effects. Reusable; nothing project-specific.
   Use: CONDITIONS_UI.attach(stageEl, { device: "phone", screen: ".screen", frame: ".frame", resize: fn })
     resize(size|null) is called for "Small phone"; the host redraws the screen at that size.
   The prototype's kit receives { type: "cond:set", on: [ids] } for touch, text and device effects,
   and asks for the current set with { type: "cond:hello" } when it loads.

   Layering follows the path light takes, so combinations behave like the real thing:
     the world on the screen (glare, rain)  →  the eye's optics (blur, cataract)  →  the retina (colour vision).
   Glare and rain sit inside the screen (rain lenses what is under it with backdrop-filter); optics is a filter on the screen; colour is a filter on the frame around it.
   So colour deficiency acts on what the cataract has already done: "No colour" removes the cataract's
   yellow tint, as it would, but its blur and lost contrast stay. */
(function () {
  var C = window.CONDITIONS;
  if (!C) return;

  /* Colour vision deficiency: Machado, Oliveira & Fernandes (2009), severity 1.0, in linear RGB.
     "mono" keeps luminance only (Rec. 709 weights). Approximations. */
  var M = {
    protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
    deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
    tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900],
    mono:   [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722]
  };
  var OPTICS = {
    blur: "blur(1.9px)",
    cataract: "blur(1.3px) sepia(.38) contrast(.7) brightness(1.06)",
    both: "blur(2.2px) sepia(.38) contrast(.68) brightness(1.06)"
  };
  function defs() {
    if (document.getElementById("cond-defs")) return;
    var f = Object.keys(M).map(function (k) {
      var m = M[k], v = [m[0], m[1], m[2], 0, 0, m[3], m[4], m[5], 0, 0, m[6], m[7], m[8], 0, 0, 0, 0, 0, 1, 0].join(" ");
      return '<filter id="cond-' + k + '" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="' + v + '"/></filter>';
    }).join("");
    var d = document.createElement("div");
    d.innerHTML = '<svg id="cond-defs" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>' + f + "</defs></svg>";
    document.body.appendChild(d.firstChild);
  }

  /* Rain on the glass, as one layer. Drops land, sit, then either evaporate or (the bigger ones) trickle
     down, leaving a wet streak and now and then a small bead. Each drop is a lens: it softens and
     over-saturates what is under it (backdrop-filter), with a faint rainbow rim, so it reads on light and
     dark content alike. Reduced motion: drops still come and go, but nothing trickles.
     Kept cheap: at most 16 lenses at once; a drop's size is set once and it then moves by transform only;
     resting drops aren't touched each frame; streaks are plain gradients with no backdrop; and it only
     runs while its stage is on screen (see attach). */
  function rainEngine(layer, seed) {   /* seed: the same drops every time (tests) */
    var rnd = seed ? function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; } : Math.random;
    var drops = [], raf = 0, running = false, last = 0, nextSpawn = 0;
    var still = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    function size() { return { W: layer.clientWidth || 360, H: layer.clientHeight || 760 }; }
    function place(d, sc, sy, op) {
      d.e.style.transform = "translate3d(" + (d.x - d.r).toFixed(1) + "px," + (d.y - d.r).toFixed(1) + "px,0) scale(" + sc.toFixed(2) + "," + (sc * sy).toFixed(2) + ")";
      if (op != null) d.e.style.opacity = op.toFixed(2);
    }
    function spawn(t, settled) {
      var z = size(), r = 3 + Math.pow(rnd(), 1.4) * 14, life = 3000 + rnd() * 8000;
      var e = el("div", "cond-drop"); e.style.width = e.style.height = (2 * r).toFixed(1) + "px";
      var d = { e: e, x: rnd() * z.W, y: rnd() * z.H * .9, r: r, life: life,
        born: settled ? t - rnd() * life * .6 - 200 : t,
        slide: !still && r > 7 && rnd() < .6, vy: 0, ph: rnd() * 9, lastBead: null };
      place(d, settled ? 1 : .35, 1.08); layer.appendChild(e); drops.push(d);
    }
    function bead(d) {
      var round = rnd() < .12, r = round ? Math.max(1.5, d.r * (.2 + rnd() * .15)) : d.r * .42;
      var w = 2 * r, h = round ? w : d.r * 1.6;
      var b = el("div", round ? "cond-drop cond-bead" : "cond-streak");
      b.style.cssText = "width:" + w.toFixed(1) + "px;height:" + h.toFixed(1) + "px;transform:translate3d(" + (d.x - r).toFixed(1) + "px," + (d.y - d.r - h).toFixed(1) + "px,0)";
      layer.appendChild(b); setTimeout(function () { b.remove(); }, round ? 4200 : 1800);
    }
    function frame(t) {
      if (!running) return;
      var z = size(), dt = Math.min(50, last ? t - last : 16); last = t;
      if (t > nextSpawn && drops.length < 16) { spawn(t); nextSpawn = t + 350 + rnd() * 700; }
      drops = drops.filter(function (d) {
        var age = t - d.born;
        if (age < 180) { place(d, .35 + .65 * age / 180, 1.08); return true; }          /* lands */
        if (d.slide && age > d.life * .45) {                                             /* trickles */
          d.vy = Math.min(d.vy + dt * .0007, .28) * (rnd() < .03 ? .2 : 1);   /* catches now and then */
          d.y += d.vy * dt; d.x += Math.sin(d.y / 26 + d.ph) * .22;
          if (d.lastBead == null || d.y - d.lastBead > d.r * .9) { bead(d); d.lastBead = d.y; }
          if (d.y - d.r > z.H) { d.e.remove(); return false; }
          place(d, 1, d.vy > .03 ? 1.3 : 1.08); return true;
        }
        if (!d.slide && age > d.life) {                                                  /* dries */
          var k = (age - d.life) / 1600; if (k >= 1) { d.e.remove(); return false; }
          place(d, 1 - .45 * k, 1.08, 1 - k); return true;
        }
        if (!d.rest) { place(d, 1, 1.08); d.rest = true; }                               /* resting: left alone */
        return true;
      });
      raf = requestAnimationFrame(frame);
    }
    return { run: function (on) {
      if (on === running) return; running = on;
      if (on) { var t = performance.now(); for (var i = 0; i < 12; i++) spawn(t, true); last = 0; nextSpawn = t + 400; raf = requestAnimationFrame(frame); }
      else { cancelAnimationFrame(raf); drops = []; layer.innerHTML = ""; }
    } };
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="10.2"/><circle cx="12" cy="6.6" r="1.3" fill="currentColor" stroke="none"/>' +
    '<path d="M6.8 9.4c3.4 1 7 1 10.4 0M12 10.2v4.2M12 14.4l-2.6 4.4M12 14.4l2.6 4.4"/></svg>';

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var byId = {}; function index() { C.list.forEach(function (c) { byId[c.id] = c; }); }

  /* Sun glare that you work around. The hotspot drifts on its own. Where the pointer rests (where you are
     trying to look), the glare thins after a short delay, to a partial view, never fully clear, and the
     hotspot slides away from it, as if you tilted the phone. Moving quickly loses the view again.
     The flat loss of contrast across the screen stays: that part you can't tilt away. */
  function glareEngine(stage, screen, layer) {
    var raf = 0, t0 = 0, last = 0, P = null, seen = null, reveal = 0, hot = null, speed = 0;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function local(cx, cy) {
      var r = screen.getBoundingClientRect(), k = r.width / (screen.offsetWidth || 1) || 1;
      var x = (cx - r.left) / k, y = (cy - r.top) / k;
      return x < 0 || y < 0 || x > screen.offsetWidth || y > screen.offsetHeight ? null : { x: x, y: y };
    }
    function look(x, y) {
      var n = x == null ? null : { x: x, y: y };
      if (n && P) speed = Math.max(speed, Math.hypot(n.x - P.x, n.y - P.y));
      P = n;
    }
    stage.addEventListener("pointermove", function (e) { if (raf) { var p = local(e.clientX, e.clientY); look(p && p.x, p && p.y); } });
    stage.addEventListener("pointerleave", function () { P = null; });
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var W = screen.offsetWidth, H = screen.offsetHeight, dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
      var t = still ? 4 : (now - t0) / 1000;
      var wx = W * (.5 + .3 * Math.sin(t * .23)), wy = H * (.36 + .22 * Math.sin(t * .14 + 1));
      if (!hot) hot = { x: wx, y: wy };
      /* where you're looking: follows the pointer with a lag; clarity builds while it rests */
      if (P) { seen = seen ? { x: seen.x + (P.x - seen.x) * .06, y: seen.y + (P.y - seen.y) * .06 } : { x: P.x, y: P.y }; }
      var target = P ? 1 : 0;
      reveal += (target - reveal) * (target > reveal ? dt / 1.1 : dt / .5);
      reveal = Math.max(0, reveal - Math.min(.4, speed * .006)); speed *= .5;
      /* tilting: the hotspot is pushed off the point you're reading */
      var tx = wx, ty = wy, R = W * .65;
      if (seen && reveal > .02) {
        var dx = wx - seen.x, dy = wy - seen.y, d = Math.hypot(dx, dy) || 1;
        if (d < R) { var push = (R - d) * 1.3 * reveal; if (d < 2) { dx = 1; dy = -1; d = 1.41; } tx += dx / d * push; ty += dy / d * push; }
      }
      hot.x += (tx - hot.x) * .045; hot.y += (ty - hot.y) * .045;
      var c = Math.round(W * .07), h1 = Math.round(W * .2), h2 = Math.round(W * .38), h3 = Math.round(W * .62);
      layer.style.background =
        "radial-gradient(circle at " + hot.x.toFixed(0) + "px " + hot.y.toFixed(0) + "px, #fff 0 " + c + "px, rgba(255,252,240,.85) " + h1 + "px, rgba(255,251,238,.38) " + h2 + "px, rgba(255,251,238,0) " + h3 + "px)," +
        "linear-gradient(118deg, rgba(255,255,255,0) 38%, rgba(255,255,255,.4) 46%, rgba(255,255,255,.1) 50%, rgba(255,255,255,0) 56%), rgba(255,253,246,.16)";
      layer.style.backgroundSize = "100% 100%, 260% 260%, auto";
      layer.style.backgroundPosition = "0 0, " + (40 + (hot.x / W - .5) * 60).toFixed(1) + "% " + (40 + (hot.y / H - .5) * 60).toFixed(1) + "%, 0 0";
      var m = "none";
      if (seen && reveal > .01) {
        var a = (1 - .72 * reveal).toFixed(2), r1 = Math.round(W * .13), r2 = Math.round(W * .34);
        m = "radial-gradient(circle at " + seen.x.toFixed(0) + "px " + seen.y.toFixed(0) + "px, rgba(0,0,0," + a + ") " + r1 + "px, #000 " + r2 + "px)";
      }
      layer.style.webkitMaskImage = layer.style.maskImage = m;
    }
    return {
      look: function (x, y) { if (raf) look(x, y); },
      run: function (go) {
        if (go && !raf) { t0 = performance.now(); last = 0; hot = seen = P = null; reveal = 0; raf = requestAnimationFrame(frame); frame(t0); }
        if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
      }
    };
  }

  /* Sight loss that moves with the eye. The pointer stands in for where you're looking: over the prototype
     the kit reports it (cond:look), and over the bezel the stage does. With no pointer the eye rests on the
     middle of the screen. Approximations only, after the National Eye Institute's descriptions:
       macular degeneration: a blurred, greyed patch where you look; the sides stay clearer
       glaucoma: the edges fade and darken; a clearer tunnel where you look
       diabetic retinopathy: dark patchy spots and floaters that move with the eye, over a slight blur
     Kept cheap: three layers, moved only when the eye moves, eased over a few frames, then idle. */
  function eyeEngine(stage, screen, L) {
    var on = {}, eye = null, want = null, raf = 0;
    var spots = (function () {           /* fixed pattern relative to the eye, so it travels with it */
      var s = 11, rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }, o = [];
      for (var i = 0; i < 9; i++) o.push({ dx: (rnd() - .5) * 1.2, dy: (rnd() - .5) * 1.4, r: .03 + rnd() * .07, a: .35 + rnd() * .35 });
      return o;
    })();
    function local(cx, cy) {
      var r = screen.getBoundingClientRect(), k = r.width / (screen.offsetWidth || 1) || 1;
      var x = (cx - r.left) / k, y = (cy - r.top) / k;
      return x < 0 || y < 0 || x > screen.offsetWidth || y > screen.offsetHeight ? null : { x: x, y: y };
    }
    function centre() { return { x: screen.offsetWidth / 2, y: screen.offsetHeight * .45 }; }
    function draw() {
      var W = screen.offsetWidth, x = eye.x.toFixed(0) + "px", y = eye.y.toFixed(0) + "px", m;
      if (on.amd) {
        var r = Math.max(50, W * .2);
        m = "radial-gradient(" + (r * 1.15).toFixed(0) + "px " + r.toFixed(0) + "px at " + x + " " + y + ", #000 45%, rgba(0,0,0,.6) 70%, transparent 100%)";
        L.amd.style.webkitMaskImage = L.amd.style.maskImage = m;
      }
      if (on.glaucoma) {
        var g = Math.max(90, W * .3);
        m = "radial-gradient(circle " + (g * 1.9).toFixed(0) + "px at " + x + " " + y + ", transparent " + (g * .55).toFixed(0) + "px, rgba(0,0,0,.75) " + g.toFixed(0) + "px, #000 100%)";
        L.glaucoma.style.webkitMaskImage = L.glaucoma.style.maskImage = m;
      }
      if (on.retino) {
        L.retino.style.background = spots.map(function (p) {
          var r = Math.max(6, p.r * W);
          return "radial-gradient(circle " + r.toFixed(0) + "px at " + (eye.x + p.dx * W).toFixed(0) + "px " + (eye.y + p.dy * W).toFixed(0) + "px, rgba(40,28,20," + p.a.toFixed(2) + ") 30%, rgba(40,28,20,0) 100%)";
        }).join(",");
      }
    }
    function step() {
      raf = 0; if (!eye) return;
      var t = want || centre(), dx = t.x - eye.x, dy = t.y - eye.y;
      eye.x += dx * .25; eye.y += dy * .25; draw();
      if (Math.abs(dx) + Math.abs(dy) > .6) raf = requestAnimationFrame(step);
    }
    function kick() { if (!raf && eye) raf = requestAnimationFrame(step); }
    function look(x, y) { if (!eye) return; want = x == null ? null : { x: x, y: y }; kick(); }
    stage.addEventListener("pointermove", function (e) { if (eye) { var p = local(e.clientX, e.clientY); if (p) look(p.x, p.y); } });
    stage.addEventListener("pointerleave", function () { look(null); });
    return {
      look: look,
      run: function (o) {
        on = o; var any = o.amd || o.glaucoma || o.retino;
        L.amd.style.display = o.amd ? "block" : "none";
        L.glaucoma.style.display = o.glaucoma ? "block" : "none";
        L.retino.style.display = o.retino ? "block" : "none";
        if (any && !eye) { eye = centre(); want = null; }
        if (!any) { eye = null; cancelAnimationFrame(raf); raf = 0; return; }
        draw();
      }
    };
  }

  function attach(stage, opt) {
    opt = opt || {};
    defs(); index();
    var device = opt.device || "phone", input = opt.input || "touch", hand = opt.hand !== false && input === "touch";
    /* what this device is, for "suits": any, its input, handheld, and its own name */
    var tags = ["any", input, device].concat(hand ? ["handheld"] : []);
    var suited = function (c) { return !c.suits || c.suits.some(function (t) { return tags.indexOf(t) > -1; }); };
    var screen = stage.querySelector(opt.screen || ".screen");
    var frame = stage.querySelector(opt.frame || ".frame");
    var on = {};

    /* layers inside the screen, above the page */
    var L = {};
    [["haze", "cond-haze"], ["amd", "cond-amd"], ["glaucoma", "cond-glaucoma"], ["retino", "cond-retino"], ["glare", "cond-glare"], ["rain", "cond-rain"], ["signal", "cond-signal"], ["call", "cond-call"]].forEach(function (p) {
      L[p[0]] = el("div", "cond-layer " + p[1]); screen.appendChild(L[p[0]]);
    });
    var rain = rainEngine(L.rain, opt.seed), eyes = eyeEngine(stage, screen, L);
    /* only the stage on screen animates: sections out of view pause their rain, glare and motion */
    var seenNow = true;
    if (!opt.always && "IntersectionObserver" in window) {   /* opt.always: keep running off screen (tests) */
      seenNow = false;
      new IntersectionObserver(function (es) {
        var v = es[es.length - 1].isIntersecting; if (v === seenNow) return; seenNow = v; apply(true);
      }, { threshold: 0.15 }).observe(stage);
    }
    var glare = glareEngine(stage, screen, L.glare);
    L.signal.innerHTML = "<span>No signal</span>";

    /* menu */
    var box = el("div", "cond"), panel = el("div", "cond-panel"), btn = el("button", "cond-btn", ICON + '<span class="n"></span>');
    btn.type = "button"; btn.title = "See it through someone else's situation"; btn.setAttribute("aria-label", "Conditions"); btn.setAttribute("aria-expanded", "false");
    var ready = C.list.filter(function (c) { return c.status === "ready" && (!c.only || c.only.indexOf(device) > -1); });
    var defaults = {}; (opt.defaults || []).forEach(function (id) { if (byId[id]) { defaults[id] = true; on[id] = true; } });
    var more = 0;
    C.groups.forEach(function (g) {
      var items = ready.filter(function (c) { return c.group === g.id; });
      if (!items.length) return;
      var grp = el("div", "cond-group", "<h6>" + g.name + "</h6>"), chips = el("div", "cond-chips");
      if (!items.some(function (c) { return suited(c) || defaults[c.id]; })) grp.classList.add("cond-more");
      items.forEach(function (c) {
        var b = el("button", "cond-chip", c.name); b.type = "button"; b.title = c.need + (defaults[c.id] ? " (On by default here.)" : "");
        if (!suited(c) && !defaults[c.id]) { b.classList.add("cond-more"); more++; }
        if (defaults[c.id]) b.classList.add("is-default");
        b.setAttribute("aria-pressed", "false"); b.setAttribute("data-c", c.id);
        b.addEventListener("click", function () {
          var to = !on[c.id];
          if (to && g.only) items.forEach(function (o) { delete on[o.id]; });
          if (to) on[c.id] = true; else delete on[c.id];
          apply();
          if (to) toast(c); else untoast(c.id);
        });
        chips.appendChild(b);
      });
      grp.appendChild(chips); panel.appendChild(grp);
    });
    if (more) {
      var all = el("button", "cond-all", "Show all, including " + more + " for other devices"); all.type = "button";
      all.setAttribute("aria-pressed", "false");
      all.addEventListener("click", function () {
        var o = !panel.classList.contains("show-all"); panel.classList.toggle("show-all", o); all.setAttribute("aria-pressed", String(o));
        all.textContent = o ? "Show only what suits this device" : "Show all, including " + more + " for other devices";
      });
      panel.appendChild(all);
    }
    var off = el("button", "cond-off", "Turn all off"); off.type = "button";
    off.addEventListener("click", function () { on = {}; apply(); cap.innerHTML = ""; });
    panel.appendChild(off);
    box.appendChild(panel); box.appendChild(btn); stage.appendChild(box);
    btn.addEventListener("click", function () {
      var o = !box.classList.contains("open"); box.classList.toggle("open", o); btn.setAttribute("aria-expanded", String(o));
    });
    document.addEventListener("click", function (e) {
      if (!box.contains(e.target)) { box.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    });

    /* toasts: the design need, shown for a few seconds when a condition is turned on */
    var cap = el("div", "cond-cap"); cap.setAttribute("role", "status"); stage.appendChild(cap);
    function toast(c, text) {
      untoast(c.id);
      var t = el("div", "", text || ("<b>" + c.name + ".</b> " + c.need + (c.approx ? " <i>An approximation.</i>" : "")));
      t.setAttribute("data-c", c.id); cap.appendChild(t);
      while (cap.children.length > 3) cap.removeChild(cap.firstChild);
      t._timer = setTimeout(function () { t.classList.add("out"); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400); }, 6500);
    }
    function untoast(id) {
      Array.prototype.slice.call(cap.children).forEach(function (t) { if (t.getAttribute("data-c") === id) { clearTimeout(t._timer); cap.removeChild(t); } });
    }

    /* interruption: a call arrives; answering it can restart the app */
    var callTimer = null, callStage = 0;
    function iframe() { return screen.querySelector("iframe"); }
    function scheduleCall(ms) { clearTimeout(callTimer); callTimer = setTimeout(showCall, ms); }
    function showCall() {
      if (!on.interrupt) return;
      L.call.innerHTML = '<div class="cond-call-card"><div class="who">Incoming call</div><div class="num">Mobile</div>' +
        '<div class="acts"><button type="button" data-a="no">Decline</button><button type="button" data-a="yes">Answer</button></div></div>';
      L.call.className = "cond-layer cond-call ringing"; L.call.style.display = "block"; callStage = 1;
    }
    L.call.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a");
      if (a === "no") { L.call.style.display = "none"; scheduleCall(45000); }
      if (a === "yes") {
        L.call.className = "cond-layer cond-call oncall";
        L.call.innerHTML = '<div class="cond-call-card"><div class="who">On a call</div><div class="num">0:0<span>4</span></div></div>';
        callStage = 2;
        setTimeout(function () {
          if (!on.interrupt) return;
          L.call.style.display = "none"; callStage = 0;
          var fr = iframe(); if (fr) fr.src = fr.src;
          toast(byId.interrupt, "<b>Back from the call.</b> The phone closed the app to save memory, so it started again. Did the work survive?");
          scheduleCall(45000);
        }, 4500);
      }
    });

    /* resend the set when the prototype (re)loads */
    window.addEventListener("message", function (e) {
      var fr = iframe();
      if (!fr || e.source !== fr.contentWindow || !e.data) return;
      if (e.data.type === "cond:hello") send();
      if (e.data.type === "cond:look") { glare.look(e.data.out ? null : e.data.x, e.data.y); eyes.look(e.data.out ? null : e.data.x, e.data.y); }
      if (e.data.type === "cond:thumb") drawHand(e.data);
      if (e.data.type === "cond:regrip" && frame) {      /* the phone slides down in the hand, then settles */
        frame.classList.remove("cond-regrip"); void frame.offsetWidth; frame.classList.add("cond-regrip");
        setTimeout(function () { frame.classList.remove("cond-regrip"); }, 700);
      }
    });
    /* one hand free: the whole hand, in the frame's coordinates, so it overlaps the bezel and moves with the device.
       The kit sends the thumb's joints (screen px); the palm and fingers are placed from the frame's size. */
    var handEl = null;
    function drawHand(m) {
      if (m.off || !on.onehand || !frame) { if (handEl) { handEl.parentNode.removeChild(handEl); handEl = null; } return; }
      if (!handEl) { handEl = document.createElementNS("http://www.w3.org/2000/svg", "svg"); handEl.setAttribute("class", "cond-hand"); handEl.setAttribute("aria-hidden", "true"); frame.appendChild(handEl); }
      var ox = screen.offsetLeft, oy = screen.offsetTop, fw = frame.offsetWidth, fh = frame.offsetHeight;
      var p = m.pts.map(function (q) { return [q[0] + ox, q[1] + oy]; }), w = m.widths;
      var dx = p[1][0] - p[0][0], dy = p[1][1] - p[0][1], d = Math.hypot(dx, dy) || 1;
      var base = [p[0][0] - dx / d * w[0] * 1.1, p[0][1] - dy / d * w[0] * 1.1];      /* the thumb's root, over the bezel */
      var heel = [fw + w[0] * .35, Math.min(fh - w[0] * .2, base[1] + w[0] * .9)];      /* the palm, off the right edge */
      var thumbParts = [[heel, base, w[0] * 1.7], [base, p[0], w[0] * 1.05]];
      var fingers = [.47, .555, .64, .72].map(function (f, i) {                       /* four fingertips curl round the left edge */
        var y = fh * f, s = [54, 56, 52, 44][i];
        return [[-s * 1.3, y + s * .3], [6 - s / 2, y], s];
      });
      handEl.setAttribute("data-tip", m.pts[3][0].toFixed(1) + "," + m.pts[3][1].toFixed(1));
      handEl.setAttribute("data-zone", m.zone || "");
      handEl.innerHTML = fingers.map(function (f) { return ink([f], []); }).join("") + ink(thumbParts.concat([[p[0], p[1], w[0]], [p[1], p[2], w[1]], [p[2], p[3], w[2]]]), [[p, 1, w[1]], [p, 2, w[2]]]);
    }
    function ink(parts, creases) {
      var seg = function (s, wd, cls) { return '<line class="' + cls + '" x1="' + s[0][0].toFixed(1) + '" y1="' + s[0][1].toFixed(1) + '" x2="' + s[1][0].toFixed(1) + '" y2="' + s[1][1].toFixed(1) + '" stroke-width="' + wd.toFixed(1) + '"/>'; };
      return parts.map(function (s) { return seg(s, s[2] + 7, "k-ink"); }).join("") + parts.map(function (s) { return seg(s, s[2], "k-fill"); }).join("") +
        creases.map(function (c) {
          var p = c[0], k = c[1], a = p[k - 1], b = p[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, h = c[2] * .3;
          return '<path class="k-crease" d="M' + (p[k][0] - nx * h).toFixed(1) + " " + (p[k][1] - ny * h).toFixed(1) + " Q" + (p[k][0] + dx / m * 5).toFixed(1) + " " + (p[k][1] + dy / m * 5).toFixed(1) + " " + (p[k][0] + nx * h).toFixed(1) + " " + (p[k][1] + ny * h).toFixed(1) + '"/>';
        }).join("");
    }
    function send() {
      var fr = iframe();
      if (fr && fr.contentWindow) fr.contentWindow.postMessage({ type: "cond:set", on: Object.keys(on), device: { name: device, input: input, hand: hand } }, "*");
    }

    function apply(quiet) {   /* quiet: only the visibility changed, so don't re-tell the prototype */
      /* optics on the screen, colour on the frame (see the note at the top) */
      var optics = on.blur && on.cataract ? OPTICS.both : on.cataract ? OPTICS.cataract : on.blur ? OPTICS.blur : "";
      var f = [optics]; if (on.glare) f.push("contrast(.8) brightness(1.08)"); if (on.retino && !on.blur) f.push("blur(.9px)");
      screen.style.filter = f.join(" ").trim();
      var col = ["protan", "deutan", "tritan", "mono"].filter(function (k) { return on[k]; })[0];
      if (frame) frame.style.filter = col ? "url(#cond-" + col + ")" : "";
      L.glare.style.display = on.glare ? "block" : "none";
      glare.run(!!on.glare && seenNow);
      L.haze.style.display = on.cataract ? "block" : "none";
      eyes.run({ amd: !!on.amd, glaucoma: !!on.glaucoma, retino: !!on.retino });
      L.rain.style.display = on.rain ? "block" : "none";
      rain.run(!!on.rain && seenNow);
      L.signal.style.display = on.nosignal ? "block" : "none";
      if (frame) frame.classList.toggle("cond-moving", !!on.motion);
      if (!on.onehand) drawHand({ off: true });
      stage.classList.toggle("cond-offscreen", !seenNow);
      if (opt.resize) {
        var want = on.small ? byId.small.size : null;
        if ((want && !stage._condSmall) || (!want && stage._condSmall)) { stage._condSmall = !!want; opt.resize(want); }
      }
      if (on.interrupt && !callTimer && !callStage) scheduleCall(2500);
      if (!on.interrupt) { clearTimeout(callTimer); callTimer = null; callStage = 0; L.call.style.display = "none"; }
      /* conditions added with CONDITIONS.add that bring their own viewer effect */
      ready.forEach(function (c) { if (typeof c.viewer === "function") c.viewer(ctx, !!on[c.id]); });

      var ids = Object.keys(on);
      panel.querySelectorAll(".cond-chip").forEach(function (b) { b.setAttribute("aria-pressed", String(!!on[b.getAttribute("data-c")])); });
      box.classList.toggle("has-on", ids.length > 0);
      btn.querySelector(".n").textContent = ids.length || "";
      if (quiet) return;
      send();
      if (opt.onChange) opt.onChange(ids);
    }
    var ctx = { stage: stage, screen: screen, frame: frame, device: device, input: input, hand: hand,
      layer: function (name) { var k = "x-" + name; if (!L[k]) { L[k] = el("div", "cond-layer cond-x-" + name); L[k].style.display = "block"; screen.appendChild(L[k]); } return L[k]; } };
    /* start with the scenario's defaults, plus any in the page address: ?conditions=motion,glare */
    var q = (location.search.match(/[?&]conditions=([^&]+)/) || [])[1];
    if (q) decodeURIComponent(q).split(",").forEach(function (id) { if (byId[id] && ready.indexOf(byId[id]) > -1) on[id] = true; });
    if (Object.keys(on).length) apply();
    return {
      set: function (ids) { on = {}; (ids || []).forEach(function (i) { on[i] = true; }); apply(); },
      get: function () { return Object.keys(on); },
      reapply: apply
    };
  }

  window.CONDITIONS_UI = { attach: attach, layers: { optics: OPTICS, colour: M } };
})();
