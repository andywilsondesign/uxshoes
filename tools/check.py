#!/usr/bin/env python3
"""Check a UXShoes project's content before you open it, share it or commit it.

    python3 tools/check.py [project-folder] [--expect task.json] [--json]

project-folder holds the project's index.html (default: example/). The page's scripts are run in Node
(nothing is drawn), then window.UXS is checked against the engine: ids, people, groups, devices,
orientation, scenes, conditions, variants, panel blocks and the files they point at.

Errors stop the page working properly; warnings are worth a look. Exit code 1 if there are errors
(or an --expect check fails). Agents: run this after every change and fix every error.

--expect checks a project against a task's expected result (see tests/agent-tasks/).
Needs Node (https://nodejs.org) on the PATH.
"""
import json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

NODE = r"""
const fs = require('fs'), path = require('path'), vm = require('vm');
const [page] = process.argv.slice(1);
const dir = path.dirname(page), html = fs.readFileSync(page, 'utf8');
const srcs = [...html.matchAll(/<script[^>]*\ssrc=["']([^"']+)["']/g)].map(m => m[1]);
const noop = () => {}, el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, setAttribute: noop,
  appendChild: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] });
const window = { addEventListener: noop, location: { search: '', hash: '' }, matchMedia: () => ({ matches: false }) };
window.window = window; window.self = window; window.top = window;
window.document = { createElement: el, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop,
  documentElement: el(), body: el(), currentScript: null };
const ctx = vm.createContext(window);
const out = { scripts: [], engine: null, errors: [] };
for (const s of srcs) {
  if (/^https?:/.test(s)) continue;
  const f = path.resolve(dir, s.split(/[?#]/)[0]);
  out.scripts.push(path.relative(dir, f));
  if (/viewer[\/\\]viewer\.js$/.test(f)) { out.engine = path.dirname(path.dirname(f)); continue; }
  if (/conditions-viewer\.js$/.test(f)) continue;
  if (!fs.existsSync(f)) { out.errors.push('script not found: ' + s); continue; }
  try { vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }); }
  catch (e) { out.errors.push(path.relative(dir, f) + ': ' + e.message); }
}
const U = window.UXS || null;
const fnKeys = {};
if (U) for (const k of Object.keys(U)) if (typeof U[k] === 'function') fnKeys[k] = true;
let sceneFiles = {};
if (U && U.scenes) for (const id of Object.keys(U.scenes))
  try { sceneFiles[id] = U.sceneFile ? U.sceneFile(id) : 'scenes/' + id + '.jpg'; } catch (e) { sceneFiles[id] = null; }
const C = window.CONDITIONS || { list: [] };
out.uxs = U ? JSON.parse(JSON.stringify(U)) : null;
out.functions = Object.keys(fnKeys);
out.sceneFiles = sceneFiles;
out.conditions = (C.list || []).map(c => ({ id: c.id, only: c.only || null, status: c.status }));
console.log(JSON.stringify(out));
"""

DEVICES = {"phone": True, "tablet": True, "watch": False, "laptop": False, "desktop": False}  # name: rotates
BLOCKS = {"eyebrow", "title", "lead", "note", "text", "heading", "people", "list", "quotes", "html", "collapsible"}
TOP = {"project", "people", "groups", "scenarios", "scenes", "sceneFile", "devices", "references", "referenceBase",
       "status", "labels", "credit"}
PROJECT = {"title", "subtitle", "indexTitle", "intro"}
SCENARIO = {"id", "group", "name", "summary", "people", "device", "orientation", "scenes", "conditions", "offer", "variants", "panel"}
VARIANT = {"name", "src", "status", "orientation", "decisions"}
ID = re.compile(r"^[a-z0-9][a-z0-9-]*$")


def load(page):
    if not shutil.which("node"):
        sys.exit("check.py needs Node on the PATH (https://nodejs.org).")
    r = subprocess.run(["node", "-e", NODE, page], capture_output=True, text=True)
    if r.returncode:
        sys.exit("Could not run the page's scripts:\n" + r.stderr)
    return json.loads(r.stdout)


def local(base, src):
    """A file path for a local src, or None for web addresses."""
    if re.match(r"^[a-z]+:", src or ""):
        return None
    return os.path.normpath(os.path.join(base, src.split("?")[0].split("#")[0]))


def check(folder):
    page = os.path.join(folder, "index.html")
    E, W = [], []
    if not os.path.isfile(page):
        return None, ["no index.html in " + folder], []
    d = load(page)
    d["folder"] = folder
    E += d["errors"]
    U = d["uxs"]
    if not d["engine"]:
        E.append("index.html doesn't load viewer/viewer.js")
    if not U:
        E.append("window.UXS isn't set: content.js should start with window.UXS = { ... }")
        return d, E, W
    for k in U:
        if k not in TOP and k not in d["functions"]:
            W.append("unknown top-level field UXS.%s (a typo?)" % k)
    P = U.get("project") or {}
    if not P.get("title"):
        E.append("UXS.project.title is missing")
    for k in P:
        if k not in PROJECT:
            W.append("unknown field UXS.project.%s" % k)
    people = U.get("people") or {}
    groups = {g.get("id") for g in (U.get("groups") or []) if isinstance(g, dict)}
    if U.get("groups") is not None and not isinstance(U.get("groups"), list):
        E.append("UXS.groups must be a list: [ { id, name } ]")
    devices = dict(DEVICES)
    for k, v in (U.get("devices") or {}).items():
        devices[k] = bool(v.get("rotates", devices.get(k, False)))
        if k not in DEVICES and not (v.get("w") and v.get("h")):
            E.append("new device %s needs w and h" % k)
    scenes = U.get("scenes") or {}
    conds = {c["id"]: c for c in d["conditions"]}
    if not conds:
        W.append("no conditions loaded: does index.html load conditions/conditions.js before content needs it?")
    S = U.get("scenarios")
    if not isinstance(S, list) or not S:
        E.append("UXS.scenarios is missing or empty")
        S = []
    seen = set()
    for i, s in enumerate(S):
        where = "scenario %s" % (s.get("id") or "#%d" % (i + 1))
        sid = s.get("id")
        if not sid:
            E.append("scenario #%d has no id" % (i + 1))
        elif not ID.match(sid):
            E.append("%s: id should be lower-case letters, digits and hyphens" % where)
        if sid in seen:
            E.append("%s: duplicate id" % where)
        seen.add(sid)
        if not s.get("name"):
            E.append("%s: no name" % where)
        for k in s:
            if k not in SCENARIO:
                W.append("%s: unknown field %s (a typo?)" % (where, k))
        if s.get("group") and groups and s["group"] not in groups:
            E.append("%s: group %s isn't in UXS.groups" % (where, s["group"]))
        for p in s.get("people") or []:
            if p not in people:
                E.append("%s: person %s isn't in UXS.people" % (where, p))
        dv = s.get("device", "phone")
        if dv not in devices:
            E.append("%s: unknown device %s (known: %s)" % (where, dv, ", ".join(sorted(devices))))
        def orientation(o, w):
            if o is None:
                return
            if o not in ("portrait", "landscape"):
                E.append("%s: orientation must be portrait or landscape" % w)
            elif o == "landscape" and not devices.get(dv):
                W.append("%s: a %s doesn't turn, so landscape is ignored" % (w, dv))
        orientation(s.get("orientation"), where)
        for sc in s.get("scenes") or []:
            if sc not in scenes:
                E.append("%s: scene %s isn't in UXS.scenes" % (where, sc))
        for c in s.get("offer") or []:
            if c not in conds:
                E.append("%s: offer lists unknown condition %s" % (where, c))
        for c in s.get("conditions") or []:
            if c not in conds:
                E.append("%s: unknown condition %s" % (where, c))
            elif conds[c]["status"] != "ready":
                W.append("%s: condition %s isn't built yet" % (where, c))
            elif conds[c]["only"] and dv not in conds[c]["only"]:
                E.append("%s: condition %s only works on %s" % (where, c, ", ".join(conds[c]["only"])))
        vs = s.get("variants") or []
        if not vs:
            W.append("%s: no variants yet (a placeholder screen shows)" % where)
        for v in vs:
            vw = "%s, variant %s" % (where, v.get("name") or "?")
            if not v.get("name"):
                E.append("%s: variant has no name" % where)
            if not v.get("src"):
                E.append("%s: no src" % vw)
            for k in v:
                if k not in VARIANT:
                    W.append("%s: unknown field %s" % (vw, k))
            orientation(v.get("orientation"), vw)
            f = local(folder, v.get("src") or "")
            if f and not os.path.isfile(f):
                E.append("%s: file not found: %s" % (vw, v["src"]))
            elif f and f.endswith(".html"):
                if "proto-kit.js" not in open(f, encoding="utf-8", errors="replace").read():
                    W.append("%s: the screen doesn't load kit/proto-kit.js, so touch and device conditions won't reach it" % vw)
        def blocks(bs, w):
            if not isinstance(bs, list):
                E.append("%s: panel must be a list of blocks" % w); return
            for b in bs:
                t = b.get("type") if isinstance(b, dict) else None
                if t not in BLOCKS:
                    E.append("%s: unknown panel block type %r (known: %s)" % (w, t, ", ".join(sorted(BLOCKS))))
                elif t in ("eyebrow", "title", "lead", "note", "text", "heading") and not b.get("text"):
                    E.append("%s: %s block has no text" % (w, t))
                elif t in ("list", "quotes") and not isinstance(b.get("items"), list):
                    E.append("%s: %s block needs items: [ ... ]" % (w, t))
                elif t == "collapsible":
                    if not b.get("title"):
                        E.append("%s: collapsible has no title" % w)
                    blocks(b.get("blocks") or [], w + " › " + (b.get("title") or "collapsible"))
        if "panel" in s:
            blocks(s["panel"], where + " panel")
    for sc, v in scenes.items():
        if not ID.match(sc):
            E.append("scene id %s should be lower-case letters, digits and hyphens" % sc)
        f = d["sceneFiles"].get(sc)
        if f and not os.path.isfile(local(folder, f) or ""):
            W.append("scene %s has no image yet (%s): its tint shows instead" % (sc, f))
    for sid, items in (U.get("references") or {}).items():
        if sid not in seen:
            E.append("references for unknown scenario %s" % sid)
        for it in items:
            f = local(folder, (U.get("referenceBase") or "") + it.get("img", ""))
            if f and not os.path.isfile(f):
                E.append("reference image not found for %s: %s" % (sid, it.get("img")))
    return d, E, W


def expect(d, spec):
    """Compare a project with a task's expected result. Returns a list of failures."""
    U, F = d["uxs"] or {}, []
    S = U.get("scenarios") or []
    if "min_scenarios" in spec and len(S) < spec["min_scenarios"]:
        F.append("expected at least %d scenarios, found %d" % (spec["min_scenarios"], len(S)))
    for want in spec.get("scenarios", []):
        def ok(s):
            if "device" in want and s.get("device", "phone") != want["device"]:
                return False
            if "orientation" in want and (s.get("orientation") or "portrait") != want["orientation"] and \
                    not any(v.get("orientation") == want["orientation"] for v in s.get("variants") or []):
                return False
            if not set(want.get("conditions", [])) <= set(s.get("conditions") or []):
                return False
            if len(s.get("variants") or []) < want.get("min_variants", 0):
                return False
            if len(s.get("people") or []) < want.get("min_people", 0):
                return False
            if want.get("has_panel") and not s.get("panel"):
                return False
            if want.get("has_scene") and not s.get("scenes"):
                return False
            if "variant_src_matches" in want and not any(re.search(want["variant_src_matches"], v.get("src", ""), re.I) for v in s.get("variants") or []):
                return False
            if "variant_file_contains" in want:
                found = False
                for v in s.get("variants") or []:
                    f = local(d["folder"], v.get("src") or "")
                    if f and os.path.isfile(f) and re.search(want["variant_file_contains"], open(f, encoding="utf-8", errors="replace").read(), re.I):
                        found = True
                if not found:
                    return False
            if "name_matches" in want and not re.search(want["name_matches"], s.get("name", ""), re.I):
                return False
            return True
        if not any(ok(s) for s in S):
            F.append("no scenario matches %s" % json.dumps(want))
    for c in spec.get("conditions_defined", []):
        if c not in {x["id"] for x in d["conditions"]}:
            F.append("condition %s isn't defined" % c)
    for k in spec.get("devices_defined", []):
        if k not in (U.get("devices") or {}) and k not in DEVICES:
            F.append("device %s isn't defined" % k)
    return F


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    folder = os.path.abspath(args[0] if args else os.path.join(HERE, "example"))
    d, E, W = check(folder)
    F = []
    if "--expect" in sys.argv:
        spec = json.load(open(sys.argv[sys.argv.index("--expect") + 1]))
        F = expect(d, spec) if d else ["project didn't load"]
    if "--json" in sys.argv:
        print(json.dumps({"errors": E, "warnings": W, "expect": F}, indent=1))
    else:
        name = os.path.relpath(folder)
        for e in E: print("ERROR   " + e)
        for w in W: print("warning " + w)
        for f in F: print("EXPECT  " + f)
        n = len(((d or {}).get("uxs") or {}).get("scenarios") or [])
        print("%s: %d scenario(s), %d error(s), %d warning(s)%s" % (
            name, n, len(E), len(W), ", %d expectation(s) failed" % len(F) if "--expect" in sys.argv else ""))
    sys.exit(1 if E or F else 0)


if __name__ == "__main__":
    main()
