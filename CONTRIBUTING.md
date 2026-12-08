# Contributing: fork it, and keep the thread

UXShoes grows best when the people who change it leave a trail others can follow.

## Changing it for yourself

1. **Fork** the repo and make the change in your fork, not in a downloaded copy, so it keeps its history.
2. **Say where it came from.** Keep the link back to this repo in your fork's README ("Forked from UXShoes").
3. **Say what you changed and why,** in the commit message and in a short "Changes in this fork" list in your README.
4. **For conditions, cite your sources.** If you change how a condition looks or behaves, say what it is based on (published research, a charity's guidance, people with lived experience who reviewed it) and what it still leaves out. Add the source to `conditions/README.md`.

## Sending it back

If your change could help others, open an issue or a pull request here, linking your fork.

- Small, well-explained changes are easiest to take.
- Run `python3 conditions/tests/run_tests.py` and `python3 tools/check.py` first; both must pass.
- Keep client content out: no real names, places, screenshots or project details. `tools/leak_check.py` helps.
- Sign off your commits (`git commit -s`): it certifies you have the right to submit the work ([Developer Certificate of Origin](https://developercertificate.org)).

## Keep the honesty note

Whatever you build, keep the "what this is, and isn't" section of the README, or your own version of it. These are approximations for telling a story, not a representation of anyone's reality.
