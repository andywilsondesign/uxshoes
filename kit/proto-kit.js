/* Shared prototype helpers.
   - Standalone framing when opened directly (not in the viewer).
   - UXSKIT.scene(id): ask the viewer to change the background scene.
   - UXSKIT.peek(true|false): see through the screen to the scene (camera moments).
   - Markup: the viewer can ask to outline [data-decision] elements.
   - Conditions: touch, slow phone, no signal, large text, stray taps in rain (UXSKIT.save for saves). */
(function () {
  var alone = window.top === window.self;
  if (alone) {
    document.documentElement.classList.add("k-alone");
    document.addEventListener("DOMContentLoaded", function () {
      var n = document.createElement("div");
      n.className = "k-alone-note";
      n.textContent = "A prototype, not an agreed design · open index.html for context";
      document.documentElement.appendChild(n);
    });
  }
  window.UXSKIT = {
    alone: alone,
    scene: function (id) { if (!alone) window.parent.postMessage({ type: "uxs:scene", scene: id }, "*"); },
    /* Turn the phone or tablet, when the design needs it (a wide table, a signature). "landscape" or "portrait". */
    orientation: function (o) {
      document.documentElement.classList.toggle("k-landscape", o === "landscape");
      if (!alone) window.parent.postMessage({ type: "uxs:orientation", orientation: o }, "*");
    },
    /* Look through the phone at the scene: for scanning a code or photographing the box. */
    peek: function (on) {
      document.documentElement.classList.toggle("k-peeking", !!on);
      if (!alone) window.parent.postMessage({ type: "uxs:peek", on: !!on }, "*");
    }
  };
  window.addEventListener("message", function (e) {
    var m = e.data || {};
    if (m.type === "uxs:markup") {
      document.querySelectorAll("[data-decision]").forEach(function (el) { el.classList.toggle("k-markup", !!m.on); });
    }
    if (m.type === "cond:set") setConditions(m.on || [], m.device || {});
  });

  /* ---------- Conditions (see ../conditions/README.md) ----------
     The viewer sends the active set; the kit changes how taps land, how fast the phone answers,
     the text size and whether saving works. Prototypes need do nothing, except route saves through
     UXSKIT.save() so "No signal" and "Slow device" can act on them. */
  var cond = {}, strayTimer = null, bigDone = false;
  var TOUCH = { fat: { sd: 9, r: 24, miss: 0 }, gloves: { sd: 14, r: 36, miss: .35 } };
  function rnd() { return Math.random(); }
  function gauss() { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function mark(cls, x, y, r) {
    var d = document.createElement("div"); d.className = "k-touch " + cls;
    d.style.left = x + "px"; d.style.top = y + "px"; if (r) { d.style.width = d.style.height = 2 * r + "px"; }
    document.documentElement.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1300);
  }
  function fire(t, x, y) {
    if (!t) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) t.focus();
    var ev = new MouseEvent("click", { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y });
    ev.__kit = true; t.dispatchEvent(ev);
  }
  function touchMode() { return cond.gloves ? TOUCH.gloves : cond.fat ? TOUCH.fat : null; }
  /* stop the pointer focusing the wrong field before the click is redirected */
  document.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    var tm = touchMode(), oh = cond.onehand && device.hand !== false ? reach(e.clientX, e.clientY) : null;
    if (!tm && !(oh && oh.zone !== "easy")) return;
    e.preventDefault();
    if (tm) mark("k-blob", e.clientX, e.clientY, tm.r);
  }, true);
  document.addEventListener("click", function (e) {
    if (e.__kit) return;
    var tm = touchMode(), slow = cond.slow, byPointer = e.detail > 0;
    var oh = cond.onehand && device.hand !== false && byPointer ? reach(e.clientX, e.clientY) : null;
    if (!tm && !slow && !(oh && oh.zone !== "easy")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var x = e.clientX, y = e.clientY, t = e.target;
    if (tm && byPointer && rnd() < tm.miss) return;      /* the glove didn't register */
    var sd = tm && byPointer ? tm.sd : 0;
    if (oh && oh.zone !== "easy") sd = Math.max(sd, 7);   /* a stretched thumb is less accurate */
    if (sd) {
      x = Math.max(1, Math.min(innerWidth - 2, x + gauss() * sd));
      y = Math.max(1, Math.min(innerHeight - 2, y + gauss() * sd));
      mark("k-land", x, y);
      t = document.elementFromPoint(x, y) || t;
    }
    var delay = slow ? 700 + rnd() * 1000 : 0;
    if (oh && oh.zone === "out") { delay += 650; regrip(); }
    if (delay) setTimeout(function () { fire(t, x, y); }, delay); else fire(t, x, y);
  }, true);

  /* one hand free: a thumb that follows the pointer. Its reach is a tunable assumption, not a measurement:
     pivot just off the lower right edge; easy within 0.85 × screen width, a stretch to 1.15 ×, beyond that a regrip. */
  var thumb = null, thumbAim = null;
  function reach(x, y) {
    var W = innerWidth, H = innerHeight, px = W + 10, py = H * 0.82, d = Math.hypot(x - px, y - py);
    var rc = 0.85 * W, rm = 1.15 * W;
    return { d: d, px: px, py: py, rc: rc, rm: rm, zone: d <= rc ? "easy" : d <= rm ? "stretch" : "out" };
  }
  /* The thumb has three bones (metacarpal, from off the edge; proximal; distal) and bends at its two joints
     to put its tip on the pointer: reaching far it straightens, close in it folds, as a real thumb does.
     Solved by cyclic coordinate descent, a few passes per move. In the viewer, the viewer draws the whole hand
     (thumb, palm and fingers round the device) from the points sent here; opened alone, the kit draws the thumb.
     A sketch: black outline, solid white, so it hides what's under it, as a thumb does. */
  var BONES = [.46, .31, .23], FLEX = [-70, 8];   /* share of the full reach; joint limits in degrees (negative curls in) */
  var WIDTH = [86, 72, 62];                        /* bone widths in px: a thumb is the same size on any screen */
  var joints = [0, -20, -20];                      /* base angle (absolute), then the two joint bends, in degrees */
  function chain(px, py, R) {
    var pts = [[px, py]], a = 0;
    for (var k = 0; k < 3; k++) { a += joints[k]; var r = a * Math.PI / 180, L = BONES[k] * R, p = pts[k]; pts.push([p[0] + L * Math.cos(r), p[1] + L * Math.sin(r)]); }
    return pts;
  }
  function aimThumb(x, y) {
    if (!thumb) return;
    thumbAim = [x, y];
    var r = reach(x, y), R = r.rm, p, k, n;
    if (joints[0] === 0) joints[0] = Math.atan2(y - r.py, x - r.px) * 180 / Math.PI;
    for (n = 0; n < 8; n++) for (k = 2; k >= 0; k--) {
      p = chain(r.px, r.py, R);
      var j = p[k], tip = p[3];
      var d = (Math.atan2(y - j[1], x - j[0]) - Math.atan2(tip[1] - j[1], tip[0] - j[0])) * 180 / Math.PI;
      d = ((d + 540) % 360) - 180;
      joints[k] += d * .7;
      if (k > 0) joints[k] = Math.max(FLEX[0], Math.min(FLEX[1], joints[k]));
    }
    p = chain(r.px, r.py, R);
    thumb.setAttribute("data-tip", p[3][0].toFixed(1) + "," + p[3][1].toFixed(1));
    thumb.setAttribute("class", "k-thumb k-" + r.zone);
    if (!alone) window.parent.postMessage({ type: "cond:thumb", pts: p, widths: WIDTH, zone: r.zone }, "*");
    else thumb.innerHTML = UXSKIT.handInk(p, WIDTH);
  }
  /* the sketch: every bone stroked in black, then again in white a little narrower, so the joints merge into one outline;
     creases at the two joints. Shared with the viewer's drawing, which adds the palm and fingers. */
  UXSKIT.handInk = function (p, w, extra) {
    var seg = function (a, b, wd, cls) { return '<line class="' + cls + '" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke-width="' + wd.toFixed(1) + '"/>'; };
    var parts = (extra || []).concat([[p[0], p[1], w[0]], [p[1], p[2], w[1]], [p[2], p[3], w[2]]]);
    var ink = parts.map(function (s) { return seg(s[0], s[1], s[2] + 7, "k-ink"); }).join("");
    var fill = parts.map(function (s) { return seg(s[0], s[1], s[2], "k-fill"); }).join("");
    var crease = [1, 2].map(function (k) {
      var a = p[k - 1], b = p[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, h = w[k] * .28;
      return '<path class="k-crease" d="M' + (p[k][0] - nx * h).toFixed(1) + " " + (p[k][1] - ny * h).toFixed(1) + " Q" + (p[k][0] + dx / m * 5).toFixed(1) + " " + (p[k][1] + dy / m * 5).toFixed(1) + " " + (p[k][0] + nx * h).toFixed(1) + " " + (p[k][1] + ny * h).toFixed(1) + '"/>';
    }).join("");
    return ink + fill + crease;
  };
  function restThumb() { aimThumb(innerWidth * 0.58, innerHeight * 0.72); }
  function oneHand(on) {
    if (on && !thumb) {
      thumb = document.createElementNS("http://www.w3.org/2000/svg", "svg"); thumb.setAttribute("class", "k-thumb"); thumb.setAttribute("aria-hidden", "true");
      joints = [0, -20, -20];
      document.documentElement.appendChild(thumb); restThumb();
    } else if (!on && thumb) {
      thumb.parentNode.removeChild(thumb); thumb = null;
      if (!alone) window.parent.postMessage({ type: "cond:thumb", off: true }, "*");
    }
  }
  document.addEventListener("pointermove", function (e) { if (thumb) aimThumb(e.clientX, e.clientY); }, true);
  document.addEventListener("mouseleave", function () { if (thumb) restThumb(); });
  /* where you're looking (the pointer stands in for the eye): the viewer moves glare around it, and the
     sight-loss effects (macular degeneration, glaucoma, diabetic retinopathy) with it */
  var gazing = function () { return !alone && (cond.glare || cond.amd || cond.glaucoma || cond.retino); };
  document.addEventListener("pointermove", function (e) {
    if (gazing()) window.parent.postMessage({ type: "cond:look", x: e.clientX, y: e.clientY }, "*");
  }, true);
  document.documentElement.addEventListener("mouseleave", function () {
    if (gazing()) window.parent.postMessage({ type: "cond:look", out: true }, "*");
  });
  function regrip() {
    if (!alone) window.parent.postMessage({ type: "cond:regrip" }, "*");
  }
  UXSKIT.reach = reach;

  /* rain: drops press things by themselves */
  function stray() {
    var els = Array.prototype.slice.call(document.querySelectorAll("button, a[href], input, select, textarea, [role=button], [onclick]"))
      .filter(function (el) { var r = el.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && r.top < innerHeight && !el.disabled; });
    if (els.length) {
      var el = els[Math.floor(rnd() * els.length)], r = el.getBoundingClientRect();
      var x = r.left + rnd() * r.width, y = r.top + rnd() * r.height;
      mark("k-drop", x, y); fire(el, x, y);
    }
    strayTimer = setTimeout(stray, 5000 + rnd() * 6000);
  }

  /* large text: 200% of each element's own size, so fixed boxes show what they cut off */
  function bigText(on) {
    var all = Array.prototype.slice.call(document.body.querySelectorAll("*")).concat([document.body]);
    if (on && !bigDone) {
      var sizes = all.map(function (el) { return parseFloat(getComputedStyle(el).fontSize); });
      all.forEach(function (el, i) { el.dataset.kFs = el.style.fontSize || "-"; el.style.fontSize = (sizes[i] * 2) + "px"; });
      bigDone = true;
    } else if (!on && bigDone) {
      all.forEach(function (el) { if (el.dataset.kFs) { el.style.fontSize = el.dataset.kFs === "-" ? "" : el.dataset.kFs; delete el.dataset.kFs; } });
      bigDone = false;
    }
  }

  /* device: { name, input: "touch" | "pointer", hand }. Effects adapt: no stray rain taps without a touchscreen,
     no thumb on a device that isn't held in the hand. */
  var device = { input: "touch", hand: true }, extra = {};
  UXSKIT.addCondition = function (id, fn) { extra[id] = fn; fn(!!cond[id], device); };
  function setConditions(ids, dev) {
    if (dev && dev.input) device = dev;
    cond = {}; ids.forEach(function (i) { cond[i] = true; });
    var h = document.documentElement;
    ["fat", "gloves", "slow", "nosignal", "bigtext", "rain", "onehand"].forEach(function (k) { h.classList.toggle("k-c-" + k, !!cond[k]); });
    UXSKIT.online = !cond.nosignal;
    clearTimeout(strayTimer); strayTimer = null;
    if (cond.rain && device.input === "touch") strayTimer = setTimeout(stray, 3000 + rnd() * 3000);
    if (document.body) bigText(!!cond.bigtext);
    oneHand(!!cond.onehand && device.hand !== false);
    Object.keys(extra).forEach(function (k) { extra[k](!!cond[k], device); });
    document.dispatchEvent(new CustomEvent("uxskit:conditions", { detail: ids.slice() }));
  }

  UXSKIT.online = true;
  UXSKIT.conditions = function () { return Object.keys(cond); };
  /* Use for anything that would go to a server. Resolves when "saved"; rejects with a reason. */
  UXSKIT.save = function () {
    return new Promise(function (ok, no) {
      if (cond.nosignal) return setTimeout(function () { no(new Error("No signal")); }, 6000);
      setTimeout(ok, cond.slow ? 2500 + rnd() * 2000 : 300);
    });
  };

  if (!alone) {
    var hello = function () { window.parent.postMessage({ type: "cond:hello" }, "*"); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hello); else hello();
  }
})();
