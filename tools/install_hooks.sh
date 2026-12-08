#!/bin/sh
# Installs a git pre-push hook that runs the leak check and the tests before anything leaves this machine.
# Usage: sh tools/install_hooks.sh /path/outside/the/repo/leak-terms.txt[:another.txt]
# The terms list stays outside the repo; its path is written only into your local .git/hooks.
cd "$(dirname "$0")/.." || exit 1
cat > .git/hooks/pre-push <<HOOK
#!/bin/sh
UXSHOES_LEAK_TERMS="$1" python3 tools/leak_check.py || exit 1
python3 conditions/tests/run_tests.py > /dev/null || { echo "Tests failed: see conditions/tests/last-run.md"; exit 1; }
python3 tools/check.py example > /dev/null || { echo "Example content fails tools/check.py"; exit 1; }
HOOK
chmod +x .git/hooks/pre-push
echo "pre-push hook installed (terms: ${1:-none})"
