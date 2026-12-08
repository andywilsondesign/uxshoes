#!/usr/bin/env python3
"""Copy UXShoes into a project, so its pages keep working by double-click.

    python3 tools/sync.py <project-folder> [--force]

Copies the engine (viewer, kit, conditions, screens) into <project-folder>/uxshoes/,
records the template version and a fingerprint of every file in uxshoes/VERSION, then runs the tests there.
A project never edits files under uxshoes/: make the change here, commit, and sync again.
If someone has edited the project's copy, sync stops and lists the files, unless you pass --force.
"""
import hashlib, json, os, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTS = ["viewer", "kit", "conditions", "screens", "LICENSE"]
SKIP = {".DS_Store", "last-run.md", "last-run.png"}


def files(root):
    out = []
    for part in PARTS:
        p = os.path.join(root, part)
        if os.path.isfile(p):
            out.append(part)
        for dp, _, fs in os.walk(p):
            for f in fs:
                if f not in SKIP:
                    out.append(os.path.relpath(os.path.join(dp, f), root))
    return sorted(out)


def digest(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()[:16]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    if len(args) != 1:
        print(__doc__); sys.exit(2)
    dest = os.path.join(os.path.abspath(args[0]), "uxshoes")
    ver_path = os.path.join(dest, "VERSION")

    if os.path.exists(ver_path) and not force:
        old = json.load(open(ver_path)).get("files", {})
        changed = [f for f, h in old.items() if os.path.exists(os.path.join(dest, f)) and digest(os.path.join(dest, f)) != h]
        if changed:
            print("Stopped: these files in the project's copy were edited since the last sync:")
            for f in changed: print("  " + f)
            print("Move the change into the template, or pass --force to overwrite.")
            sys.exit(1)

    for part in PARTS:
        target = os.path.join(dest, part)
        if os.path.isdir(target): shutil.rmtree(target)
        elif os.path.exists(target): os.remove(target)
    os.makedirs(dest, exist_ok=True)
    for f in files(HERE):
        os.makedirs(os.path.dirname(os.path.join(dest, f)), exist_ok=True)
        shutil.copy2(os.path.join(HERE, f), os.path.join(dest, f))

    try:
        commit = subprocess.run(["git", "-C", HERE, "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
        dirty = bool(subprocess.run(["git", "-C", HERE, "status", "--porcelain"], capture_output=True, text=True).stdout.strip())
    except OSError:
        commit, dirty = "", False
    record = {"template": "UXShoes", "commit": commit + ("+uncommitted" if dirty else ""),
              "synced": time.strftime("%Y-%m-%d %H:%M"),
              "files": {f: digest(os.path.join(dest, f)) for f in files(dest)}}
    json.dump(record, open(ver_path, "w"), indent=1)
    print("Synced UXShoes %s into %s (%d files)." % (record["commit"] or "(no git)", dest, len(record["files"])))

    tests = os.path.join(dest, "conditions", "tests", "run_tests.py")
    r = subprocess.run([sys.executable, tests], capture_output=True, text=True)
    result = open(os.path.join(dest, "conditions", "tests", "last-run.md")).read().splitlines()[2] if r.returncode == 0 else r.stdout[-400:] + r.stderr[-400:]
    print("Tests: " + result)
    sys.exit(r.returncode)


if __name__ == "__main__":
    main()
