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
    if (oh && oh.zone === "out") delay += 650;   /* time to bring the other hand in */
    if (delay) setTimeout(function () { fire(t, x, y); }, delay); else fire(t, x, y);
  }, true);

  /* one hand free: a thumb that follows the pointer. Its reach is a tunable assumption, not a measurement:
     pivot just off the lower right edge; easy within 0.85 × screen width, a stretch to 1.15 ×, beyond that the other hand. */
  var thumb = null, thumbAim = null;
  function reach(x, y) {
    var W = innerWidth, H = innerHeight, px = W + 10, py = H * 0.82, d = Math.hypot(x - px, y - py);
    var rc = 0.85 * W, rm = 1.15 * W;
    return { d: d, px: px, py: py, rc: rc, rm: rm, zone: d <= rc ? "easy" : d <= rm ? "stretch" : "out" };
  }
  /* The thumb has three bones (metacarpal, from off the edge; proximal; distal) and bends at its two joints
     to put its tip on the pointer: reaching far it straightens, close in it folds, as a real thumb does.
     Solved by cyclic coordinate descent, a few passes per move. Drawn as one smooth outline round the bones
     (a line drawing: black outline, solid white), so it reads as a thumb, not a skeleton.
     Out of reach, the thumb stops short and the other hand's index finger comes in to tap.
     In the viewer, the viewer draws these outlines with the palm and fingers round the phone; alone, the kit draws them.
     Phone only, held upright: sideways or on a tablet, people use both hands. */
  var BONES = [.46, .31, .23], FLEX = [-70, 8];   /* share of the full reach; joint limits in degrees (negative curls in) */
  var joints = [0, -20, -20];                      /* base angle (absolute), then the two joint bends, in degrees */
  function chain(px, py, R) {
    var pts = [[px, py]], a = 0;
    for (var k = 0; k < 3; k++) { a += joints[k]; var r = a * Math.PI / 180, L = BONES[k] * R, p = pts[k]; pts.push([p[0] + L * Math.cos(r), p[1] + L * Math.sin(r)]); }
    return pts;
  }
  var f1 = function (n) { return n.toFixed(1); };
  /* a smooth outline round a centre line: widths at each point, a rounded tip at the end */
  function outline(P, W) {
    var n = P.length, N = [], L = [], R = [], i;
    for (i = 0; i < n; i++) {
      var a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
      N.push([-dy / m, dx / m]);
      L.push([P[i][0] + N[i][0] * W[i] / 2, P[i][1] + N[i][1] * W[i] / 2]); R.push([P[i][0] - N[i][0] * W[i] / 2, P[i][1] - N[i][1] * W[i] / 2]);
    }
    var smooth = function (Q) {   /* Catmull-Rom through Q, as cubic curves */
      var s = "";
      for (var j = 0; j < Q.length - 1; j++) {
        var q0 = Q[Math.max(0, j - 1)], q1 = Q[j], q2 = Q[j + 1], q3 = Q[Math.min(Q.length - 1, j + 2)];
        s += " C" + f1(q1[0] + (q2[0] - q0[0]) / 6) + " " + f1(q1[1] + (q2[1] - q0[1]) / 6) + " " + f1(q2[0] - (q3[0] - q1[0]) / 6) + " " + f1(q2[1] - (q3[1] - q1[1]) / 6) + " " + f1(q2[0]) + " " + f1(q2[1]);
      }
      return s;
    };
    var t = [N[n - 1][1], -N[n - 1][0]], r = W[n - 1] / 2 * 1.33;   /* forward at the tip */
    var a1 = R[n - 1], a2 = L[n - 1];
    return "M" + f1(R[0][0]) + " " + f1(R[0][1]) + smooth(R) +
      " C" + f1(a1[0] + t[0] * r) + " " + f1(a1[1] + t[1] * r) + " " + f1(a2[0] + t[0] * r) + " " + f1(a2[1] + t[1] * r) + " " + f1(a2[0]) + " " + f1(a2[1]) +
      smooth(L.slice().reverse()) + " Z";
  }
  function along(a, b, d) { var m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) / m * d, a[1] + (b[1] - a[1]) / m * d]; }
  function handShapes(p, x, y, zone) {
    var root = along(p[0], p[1], -70);
    var thumbD = outline([root, p[0], p[1], p[2], p[3]], [118, 94, 80, 70, 62]);
    var dir = [p[3][0] - p[2][0], p[3][1] - p[2][1]], m = Math.hypot(dir[0], dir[1]) || 1, nx = -dir[1] / m, ny = dir[0] / m;
    var crease = "M" + f1(p[2][0] + nx * 10) + " " + f1(p[2][1] + ny * 10) + " Q" + f1(p[2][0] + nx * 22 + dir[0] / m * 6) + " " + f1(p[2][1] + ny * 22 + dir[1] / m * 6) + " " + f1(p[2][0] + nx * 30) + " " + f1(p[2][1] + ny * 30);
    var other = null, otherCrease = null;
    if (zone === "out") {   /* the other hand's index finger, from below left, its tip on the pointer */
      var W = innerWidth, H = innerHeight, from = [Math.min(x, W * .3) - W * .35, H + W * .25], tip = [x, y];
      /* one smooth outline from the fingertip back through the knuckle, widening into the back of the hand, off the edge */
      var P = [900, 470, 330, 200, 100, 24].map(function (o) { return along(tip, from, o); });
      other = outline(P, [200, 170, 72, 62, 57, 52]);
      var dx = from[0] - tip[0], dy = from[1] - tip[1], dm = Math.hypot(dx, dy) || 1, sx = -dy / dm, sy = dx / dm;
      otherCrease = [360, 400].map(function (o) {   /* the curled fingers' knuckles, on the hand's far side */
        var c = along(tip, from, o); return "M" + f1(c[0] - sx * 40) + " " + f1(c[1] - sy * 40) + " Q" + f1(c[0] - sx * 62 - dx / dm * 10) + " " + f1(c[1] - sy * 62 - dy / dm * 10) + " " + f1(c[0] - sx * 80) + " " + f1(c[1] - sy * 80);
      }).join(" ") + " M" + f1(P[4][0] - sx * 8) + " " + f1(P[4][1] - sy * 8) + " q" + f1(sx * 12) + " " + f1(sy * 12) + " " + f1(sx * 22 + dx / dm * 2) + " " + f1(sy * 22 + dy / dm * 2);
    }
    return { thumb: thumbD, crease: crease, other: other, otherCrease: otherCrease, tip: p[3] };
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
    var h = handShapes(p, x, y, r.zone);
    thumb.setAttribute("data-tip", f1(p[3][0]) + "," + f1(p[3][1]));
    thumb.setAttribute("class", "k-thumb k-" + r.zone);
    if (!alone) window.parent.postMessage({ type: "cond:thumb", thumb: h.thumb, crease: h.crease, other: h.other, otherCrease: h.otherCrease, tip: h.tip, zone: r.zone }, "*");
    else thumb.innerHTML = '<path class="k-ink" d="' + h.thumb + '"/><path class="k-crease" d="' + h.crease + '"/>' + (h.other ? '<path class="k-ink" d="' + h.other + '"/><path class="k-crease" d="' + h.otherCrease + '"/>' : "");
  }
  function restThumb() { aimThumb(innerWidth * 0.58, innerHeight * 0.72); }
  var upright = function () { return innerHeight >= innerWidth && (!device.name || device.name === "phone"); };
  function oneHand(on) {
    on = on && upright();
    if (on && !thumb) {
      thumb = document.createElementNS("http://www.w3.org/2000/svg", "svg"); thumb.setAttribute("class", "k-thumb"); thumb.setAttribute("aria-hidden", "true");
      joints = [0, -20, -20];
      document.documentElement.appendChild(thumb); restThumb();
    } else if (!on && thumb) {
      thumb.parentNode.removeChild(thumb); thumb = null;
      if (!alone) window.parent.postMessage({ type: "cond:thumb", off: true }, "*");
    }
  }
  window.addEventListener("resize", function () { oneHand(!!cond.onehand && device.hand !== false); });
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
