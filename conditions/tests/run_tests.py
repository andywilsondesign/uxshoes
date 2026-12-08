#!/usr/bin/env python3
"""Regression tests for the Conditions module.

1. Kit and device (tests/kit.html): scripted taps on the kit test card check imprecise touch, gloves,
   slow phone, no signal, large text, small phone, rain's stray taps, the interrupting call, and
   kit conditions combined.
2. Combinations (tests/combinations.html): renders tests/combinations.html in headless Chrome (every visual condition alone and in every pair),
then for each pair A+B checks that:
  - each layer is switched on (structural check, done in the page), and
  - A+B looks different from B alone, and from A alone, by a fair share of what A or B does on its own.
A pair "weakens" a condition when less than MIN_SHARE of its solo effect survives. Some of that is
expected, because the layers follow the eye (optics, then colour): see EXPECTED below.

Usage:  python3 run_tests.py [--keep]
Writes tests/last-run.md and tests/last-run.png (the grid). Needs Google Chrome and macOS sips.
Standard library only.
"""
import json, os, re, struct, subprocess, sys, tempfile, html, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, "combinations.html")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
MIN_SHARE = 0.25      # at least a quarter of a condition's solo effect must survive in a pair
MIN_DIFF = 0.5        # mean absolute difference (0-255) that counts as "visibly different"

# Pairs where one condition is meant to reduce the other, with the reason. Still reported, not failed.
# Each entry: (reason, floor). Below the floor it still fails, so a real fault can't hide here.
EXPECTED = {
    ("cataract", "mono"): ("No colour removes the cataract's yellow tint; its blur and low contrast stay.", 0.10),
}


def chrome(args, tmp, budget=4000):
    base = [CHROME, "--headless=new", "--allow-file-access-from-files", "--hide-scrollbars",
            "--user-data-dir=" + os.path.join(tmp, "prof"), "--virtual-time-budget=%d" % budget]
    return subprocess.run(base + args, capture_output=True, text=True, timeout=120)


def read_bmp(path):
    b = open(path, "rb").read()
    off = struct.unpack_from("<I", b, 10)[0]
    w, h = struct.unpack_from("<ii", b, 18)
    bpp = struct.unpack_from("<H", b, 28)[0] // 8
    row = (w * bpp + 3) & ~3
    top_down = h < 0
    h = abs(h)

    def px(x, y):
        yy = y if top_down else h - 1 - y
        i = off + yy * row + x * bpp
        return b[i + 2], b[i + 1], b[i]  # BGR(A) -> RGB
    return w, h, px


def diff(px, ra, rb, step=2):
    xa, ya, w, h = ra
    xb, yb, _, _ = rb
    tot = n = 0
    for y in range(0, h, step):
        for x in range(0, w, step):
            p, q = px(xa + x, ya + y), px(xb + x, yb + y)
            tot += abs(p[0] - q[0]) + abs(p[1] - q[1]) + abs(p[2] - q[2])
            n += 3
    return tot / n


def main():
    keep = "--keep" in sys.argv
    tmp = tempfile.mkdtemp(prefix="cond-test-")
    url = "file://" + PAGE
    dom = chrome(["--dump-dom", url], tmp).stdout
    m = re.search(r'data-results="([^"]*)"', dom)
    if not m:
        print("Could not read results from the page."); sys.exit(2)
    res = json.loads(html.unescape(m.group(1)))
    png = os.path.join(HERE, "last-run.png")
    chrome(["--window-size=2060,1840", "--screenshot=" + png, url], tmp)
    bmp = os.path.join(tmp, "grid.bmp")
    subprocess.run(["sips", "-s", "format", "bmp", png, "--out", bmp], capture_output=True)
    _, _, px = read_bmp(bmp)

    by = {tuple(r["ids"]): r for r in res}
    none = by[()]["rect"]
    solo = {}
    lines, fails, notes = [], [], []
    for r in res:
        if r["structural"] != "ok":
            fails.append("%s: layer missing (%s)" % (" + ".join(r["ids"]) or "none", r["structural"]))
    for r in res:
        if len(r["ids"]) == 1:
            c = r["ids"][0]
            solo[c] = diff(px, r["rect"], none)
            if solo[c] < MIN_DIFF:
                fails.append("%s alone barely changes the screen (%.2f)" % (c, solo[c]))
    for r in res:
        if len(r["ids"]) != 2:
            continue
        a, b = r["ids"]
        for keep_c, other in ((a, b), (b, a)):
            d = diff(px, r["rect"], by[(other,)]["rect"] if (other,) in by else by[tuple(sorted([other]))]["rect"])
            share = d / solo[keep_c] if solo[keep_c] else 0
            row = (a + " + " + b, keep_c, d, share)
            lines.append(row)
            if share < MIN_SHARE:
                key = tuple(sorted([a, b]))
                if key in EXPECTED and share >= EXPECTED[key][1]:
                    notes.append("%s: %s keeps %.0f%% of its effect (floor %.0f%%). Expected: %s" % (row[0], keep_c, share * 100, EXPECTED[key][1] * 100, EXPECTED[key][0]))
                else:
                    fails.append("%s: %s keeps only %.0f%% of its solo effect" % (row[0], keep_c, share * 100))

    # ---- kit and device tests ----
    kdom = chrome(["--dump-dom", "file://" + os.path.join(HERE, "kit.html")], tmp, budget=60000).stdout
    km = re.search(r'data-results="([^"]*)"', kdom)
    kres = json.loads(html.unescape(km.group(1))) if km else [{"name": "Kit tests produced no results", "ok": False, "detail": ""}]
    for k in kres:
        if not k["ok"]:
            fails.append("Kit: %s (%s)" % (k["name"], k["detail"]))

    pairs = sum(1 for r in res if len(r["ids"]) == 2)
    status = "PASS" if not fails else "FAIL"
    out = ["# Conditions tests: last run", "",
           "Run %s. **%s**." % (datetime.datetime.now().strftime("%Y-%m-%d %H:%M"), status), "",
           "## Kit and device (%d checks)" % len(kres), "", "| Check | Result | Detail |", "|---|---|---|"]
    out += ["| %s | %s | %s |" % (k["name"], "pass" if k["ok"] else "**FAIL**", k["detail"].replace("|", "/")) for k in kres]
    out += ["", "## Visual combinations (%d single, %d pairs)" % (len(solo), pairs), "",
            "Rule: in every pair, each condition must keep at least %d%% of the change it makes on its own." % (MIN_SHARE * 100), ""]
    if fails:
        out += ["## Failures", ""] + ["- " + f for f in fails] + [""]
    if notes:
        out += ["## Expected interactions", ""] + ["- " + n for n in notes] + [""]
    out += ["## Weakest 10 (lowest share kept)", "", "| Pair | Condition | Kept |", "|---|---|---|"]
    for row in sorted(lines, key=lambda r: r[3])[:10]:
        out.append("| %s | %s | %.0f%% |" % (row[0], row[1], row[3] * 100))
    out += ["", "Solo strength (mean change, 0–255): " + ", ".join("%s %.1f" % (k, v) for k, v in solo.items()), "",
            "Grid image: `last-run.png`."]
    open(os.path.join(HERE, "last-run.md"), "w").write("\n".join(out) + "\n")
    print("\n".join(out))
    if not keep:
        subprocess.run(["rm", "-rf", tmp])
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()
