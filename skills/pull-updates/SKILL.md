---
name: pull-updates
description: Bring a UXShoes project up to date with the latest template (in a fork, or a copy synced elsewhere).
---

# Pull template updates

**Project inside your fork** (beside `example/`):

```bash
git remote add upstream https://github.com/andywilsondesign/uxshoes   # once
git fetch upstream && git merge upstream/main
```

Conflicts should only be in template files you changed; keep your change, or move it into your project.

**Project kept elsewhere** (synced copy in `<folder>/uxshoes/`):

```bash
git pull                                  # in your UXShoes clone
python3 tools/sync.py <folder>            # copies the engine, records the version, runs the tests there
```

Sync stops if someone edited the synced copy and lists the files. Move those changes into the template (or your fork) first; `--force` overwrites them.

**After either:** `python3 tools/check.py <project>`, then look at the project. Read the commit log for anything renamed.
