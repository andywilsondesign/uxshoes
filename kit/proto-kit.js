/* Shared prototype helpers.
   - Standalone framing when opened directly (not in the viewer).
   - UXSKIT.scene(id): ask the viewer to change the background scene.
   - UXSKIT.peek(true|false): see through the screen to the scene (camera moments).
   - Markup: the viewer can ask to outline [data-decision] elements.
   - Conditions: touch, slow phone, large text, stray taps in rain, one hand (UXSKIT.save for saves). */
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
     UXSKIT.save() so "Slow device" can act on them. */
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
    var tm = touchMode(), oh = thumb ? reach(e.clientX, e.clientY) : null;
    if (!tm && !(oh && oh.zone !== "easy")) return;
    e.preventDefault();
    if (tm) mark("k-blob", e.clientX, e.clientY, tm.r);
  }, true);
  document.addEventListener("click", function (e) {
    if (e.__kit) return;
    var tm = touchMode(), slow = cond.slow, byPointer = e.detail > 0;
    var oh = thumb && byPointer ? reach(e.clientX, e.clientY) : null;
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

  /* slow device: typing and drawing lag too, not only taps. Keystrokes arrive late, in order; a drag (a signature,
     a slider) follows the finger late, with the odd stall. Works on any text field and any canvas, with no set-up. */
  var lagUntil = 0;
  function later(fn, base) {   /* run fn after a lag, never before the previous one: order is kept */
    var now = performance.now(), hitch = rnd() < .12 ? 250 + rnd() * 350 : 0;
    lagUntil = Math.max(lagUntil + 8, now + base + rnd() * base * .6 + hitch);
    setTimeout(fn, lagUntil - now);
  }
  document.addEventListener("beforeinput", function (e) {
    var f = e.target;
    if (!cond.slow || e.__kit || !f || !/^(INPUT|TEXTAREA)$/.test(f.tagName)) return;
    var kind = e.inputType, data = e.data;
    if (!/^(insertText|insertLineBreak|deleteContentBackward|deleteContentForward)$/.test(kind)) return;
    e.preventDefault();
    later(function () {
      var v = f.value, s = f.selectionStart, n = f.selectionEnd;
      if (s == null) { s = n = v.length; }
      if (kind === "insertText" || kind === "insertLineBreak") { var add = kind === "insertText" ? data : "\n"; f.value = v.slice(0, s) + add + v.slice(n); s += add.length; }
      else if (s !== n) { f.value = v.slice(0, s) + v.slice(n); }
      else if (kind === "deleteContentBackward" && s > 0) { f.value = v.slice(0, s - 1) + v.slice(n); s--; }
      else if (kind === "deleteContentForward") { f.value = v.slice(0, s) + v.slice(s + 1); }
      try { f.setSelectionRange(s, s); } catch (_) {}
      f.dispatchEvent(new Event("input", { bubbles: true }));
    }, 160);
  }, true);
  var dragging = null;
  ["pointerdown", "pointermove", "pointerup"].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (!cond.slow || e.__kit) return;
      var onCanvas = e.target && e.target.tagName === "CANVAS";
      if (type === "pointerdown" && onCanvas) dragging = e.target;
      var t = dragging; if (!t) return;
      e.stopImmediatePropagation(); e.preventDefault();
      var init = { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, buttons: e.buttons, button: e.button, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary };
      if (type === "pointerup") dragging = null;
      later(function () { var ev = new PointerEvent(type, init); ev.__kit = true; t.dispatchEvent(ev); }, 220);
    }, true);
  });

  /* one hand free: a thumb that follows the pointer. Its reach is a tunable assumption, not a measurement:
     pivot just off the lower right edge; easy within 0.85 × screen width, a stretch to 1.15 ×, beyond that a regrip. */
  var thumb = null, thumbAim = null;
  function reach(x, y) {
    var W = innerWidth, H = innerHeight, px = W + 10, py = H * 0.82, d = Math.hypot(x - px, y - py);
    var rc = 0.85 * W, rm = 1.15 * W;
    return { d: d, px: px, py: py, rc: rc, rm: rm, zone: d <= rc ? "easy" : d <= rm ? "stretch" : "out" };
  }
  /* The thumb: one rounded shape that pivots from its base and stretches towards the pointer. A drawing, not
     anatomy: solid white with a black outline and a nail, so it's plainly a thumb and hides what's under it.
     Phone only, held upright: sideways, or on a tablet, people use both hands. */
  function aimThumb(x, y) {
    if (!thumb) return;
    thumbAim = [x, y];
    var r = reach(x, y), dx = x - r.px, dy = y - r.py, L = Math.min(r.d, r.rm) + 22;
    var a = Math.atan2(dx, -dy) * 180 / Math.PI;
    thumb.style.height = L + "px";
    thumb.style.left = (r.px - 42) + "px"; thumb.style.top = (r.py - L) + "px";
    thumb.style.transform = "rotate(" + a.toFixed(1) + "deg)";
    thumb.className = "k-thumb k-" + r.zone + (thumb.classList.contains("k-regrip") ? " k-regrip" : "");
    /* in the viewer, the viewer draws it above rain, glare and the other overlays, as a thumb sits over the glass */
    if (!alone) window.parent.postMessage({ type: "cond:thumb", left: r.px - 42, top: r.py - L, height: L, angle: a, zone: r.zone }, "*");
  }
  function restThumb() { aimThumb(innerWidth * 0.58, innerHeight * 0.72); }
  var upright = function () { return innerHeight >= innerWidth && (!device.name || device.name === "phone"); };
  function oneHand(on) {
    on = on && upright();
    if (on && !thumb) {
      thumb = document.createElement("div"); thumb.className = "k-thumb"; thumb.setAttribute("aria-hidden", "true");
      thumb.innerHTML = "<i></i>"; if (!alone) thumb.style.visibility = "hidden";
      document.documentElement.appendChild(thumb); restThumb();
    } else if (!on && thumb) {
      thumb.parentNode.removeChild(thumb); thumb = null;
      if (!alone) window.parent.postMessage({ type: "cond:thumb", off: true }, "*");
    }
  }
  window.addEventListener("resize", function () { oneHand(!!cond.onehand && device.hand !== false); });
  /* once per frame, with the latest pointer position: smooth, and never behind */
  var aimNext = null;
  document.addEventListener("pointermove", function (e) {
    if (!thumb) return;
    var first = !aimNext; aimNext = [e.clientX, e.clientY];
    if (!first) return;
    var run = function () { var p = aimNext; aimNext = null; if (p) aimThumb(p[0], p[1]); };
    requestAnimationFrame(run); setTimeout(run, 40);   /* the timer is a fallback where frames are paused */
  }, true);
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
    if (thumb) { thumb.classList.add("k-regrip"); setTimeout(function () { if (thumb) thumb.classList.remove("k-regrip"); }, 650); }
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
    ["fat", "gloves", "slow", "bigtext", "rain", "onehand"].forEach(function (k) { h.classList.toggle("k-c-" + k, !!cond[k]); });
    clearTimeout(strayTimer); strayTimer = null;
    if (cond.rain && device.input === "touch") strayTimer = setTimeout(stray, 3000 + rnd() * 3000);
    if (document.body) bigText(!!cond.bigtext);
    oneHand(!!cond.onehand && device.hand !== false);
    Object.keys(extra).forEach(function (k) { extra[k](!!cond[k], device); });
    document.dispatchEvent(new CustomEvent("uxskit:conditions", { detail: ids.slice() }));
  }

  UXSKIT.conditions = function () { return Object.keys(cond); };
  /* Use for anything that would go to a server. Resolves when "saved": at once, or after seconds on a slow device. */
  UXSKIT.save = function () {
    return new Promise(function (ok, no) {
      setTimeout(ok, cond.slow ? 2500 + rnd() * 2000 : 300);
    });
  };

  if (!alone) {
    var hello = function () { window.parent.postMessage({ type: "cond:hello" }, "*"); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hello); else hello();
  }
})();
