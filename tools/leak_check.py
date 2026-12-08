#!/usr/bin/env python3
"""Leak check: make sure no client or personal information reaches the public repo.

    python3 tools/leak_check.py [--terms FILE ...] [--no-history]

Scans every tracked and untracked file (text and binary, including image metadata), every file name,
and the full git history (commit messages and diffs) for:
  - terms from private lists you pass with --terms (one per line, # for comments, whole word, any case).
    Keep those lists OUTSIDE this repo: the list of client names is itself confidential.
    The environment variable UXSHOES_LEAK_TERMS can name one or more lists, separated by ":".
  - generic patterns: email addresses, phone numbers, map coordinates, internal research IDs.
Exits 1 if anything is found. Runs as a git pre-push hook (tools/install_hooks.sh).
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOWED_EMAILS = re.compile(r"(noreply@anthropic\.com|@users\.noreply\.github\.com|@example\.(com|org))$", re.I)
PATTERNS = [
    ("email address", re.compile(r"(?<![A-Za-z0-9._%-])[A-Za-z0-9_%-][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")),
    ("phone number", re.compile(r"(?<![\w.])\+?\(?\d{2,3}\)?[\s-]\d{4,5}[\s-]\d{4}(?![\w.])")),
    ("map coordinates", re.compile(r"-?\d{1,2}\.\d{5,},\s*-?\d{1,3}\.\d{5,}")),
    ("research ID", re.compile(r"\b(SRC|EV|HX|REL|REF|EXT|XC|IMG)-\d{2,}")),
]
SKIP_DIRS = {".git", "node_modules"}
SKIP_FILES = {"last-run.md", "last-run.png"}


def load_terms(paths):
    terms = []
    for p in paths:
        for line in open(p, encoding="utf-8"):
            t = line.strip()
            if t and not t.startswith("#"):
                terms.append(t)
    return terms


IMAGE_EXT = (".png", ".jpg", ".jpeg", ".gif", ".webp")


def image_text(data):
    """The readable text inside an image: metadata (EXIF, XMP, PNG text chunks, comments) is stored as
    long runs of printable characters. Short runs are compressed pixels, where letters turn up by chance
    (a JPEG once "contained" a three-letter private term), so only runs of 8 or more are scanned."""
    return "\n".join(m.decode("ascii") for m in re.findall(rb"[\x20-\x7e]{8,}", data))


def scan_text(where, text, term_re, hits):
    for name, rx in PATTERNS:
        for m in rx.finditer(text):
            if name == "email address" and ALLOWED_EMAILS.search(m.group(0)):
                continue
            if name == "map coordinates" and all(abs(float(v)) < 2 for v in m.group(0).split(",")):
                continue   # small numbers such as colour matrices, not places
            hits.append((where, name, m.group(0)))
    if term_re:
        for m in term_re.finditer(text):
            hits.append((where, "private term", m.group(0)))


def main():
    argv = sys.argv[1:]
    paths = [argv[i + 1] for i, a in enumerate(argv) if a == "--terms" and i + 1 < len(argv)]
    paths += [p for p in os.environ.get("UXSHOES_LEAK_TERMS", "").split(":") if p]
    for p in paths:
        if os.path.abspath(p).startswith(ROOT + os.sep):
            print("Refusing: the terms list %s sits inside the repo. Keep it outside." % p); sys.exit(2)
    terms = load_terms(paths)
    term_re = re.compile(r"(?<![A-Za-z])(" + "|".join(re.escape(t) for t in sorted(terms, key=len, reverse=True)) + r")(?![A-Za-z])", re.I) if terms else None
    hits = []

    for dp, dirs, fs in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in fs:
            if f in SKIP_FILES or f == ".DS_Store":
                continue
            full = os.path.join(dp, f)
            rel = os.path.relpath(full, ROOT)
            scan_text(rel + " (file name)", rel, term_re, hits)
            data = open(full, "rb").read()
            scan_text(rel, image_text(data) if rel.lower().endswith(IMAGE_EXT) else data.decode("utf-8", "replace"), term_re, hits)

    if "--no-history" not in argv and os.path.isdir(os.path.join(ROOT, ".git")):
        log = subprocess.run(["git", "-C", ROOT, "log", "--all", "-p", "--format=%n--- commit %h%n%B"],
                             capture_output=True, text=True, errors="replace").stdout
        scan_text("git history", log, term_re, hits)

    seen = set()
    for where, kind, what in hits:
        key = (where, kind, what.lower())
        if key in seen: continue
        seen.add(key)
        print("LEAK  %-16s %-40s %s" % (kind, where[:40], what[:60]))
    if hits:
        print("\n%d finding(s). Nothing may be pushed until these are removed (history included)." % len(seen))
        sys.exit(1)
    print("Leak check clean: %d private term(s) and %d generic pattern(s), files%s." % (len(terms), len(PATTERNS), "" if "--no-history" in argv else " and git history" if os.path.isdir(os.path.join(ROOT, ".git")) else " (no git history here, so none checked)"))
    if not terms:
        print("Note: no private terms list given, so only generic patterns were checked.")


if __name__ == "__main__":
    main()
