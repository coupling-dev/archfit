#!/bin/sh
# check-names.sh — fail when a tracked file names the old home of archfit.
#
# Usage: sh scripts/check-names.sh
#
# The project moved to github.com/coupling-dev and restarted at 0.9.0 (section
# 3 of the beta plan, https://github.com/coupling-dev/archfit/blob/60fc669966efa08c288fe40d0ad0007bd0e9a5fd/docs/plans/20261120-archfit-0-9-new-home-and-beta.md).
# An old repository, image, tap or /vN module path in a current file sends a
# user to a release that is no longer maintained. People's logins are not
# matched.
set -eu

# No \b: git grep -E on macOS ignores it, so a /vN path went unmatched there.
pattern='alexei-led/(archfit|homebrew-tap|tap/archfit)|ghcr\.io/alexei-led|archfit/v[0-9]+([^0-9A-Za-z_]|$)'

if git grep -n -I -E "$pattern" -- ':!scripts/check-names.sh'; then
	echo "check-names: the lines above name the old home; use github.com/coupling-dev/archfit, ghcr.io/coupling-dev/archfit, coupling-dev/tap/archfit, and a module path without /vN" >&2
	exit 1
fi
