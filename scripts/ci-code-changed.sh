#!/bin/sh
# Prints code=false when every file changed between two commits is
# documentation, else code=true. CI skips build, test and image work on
# documentation-only changes. Anything it cannot decide counts as code.
# Usage: ci-code-changed.sh <base> <head>
set -u

is_docs() {
	case $1 in
	docs/* | skills/* | scripts/eval/docs/* | .markdownlint.json | LICENSE) return 0 ;;
	*/*) return 1 ;;
	*.md) return 0 ;;
	esac
	return 1
}

base=${1:-}
head=${2:-}
# An all-zero base is a new branch or a force push: there is no range to read.
case $base in
*[!0]*) ;;
*)
	echo code=true
	exit 0
	;;
esac

if ! files=$(git diff --name-only "$base...$head"); then
	echo code=true
	exit 0
fi

code=false
while IFS= read -r file; do
	[ -n "$file" ] || continue
	if ! is_docs "$file"; then
		code=true
		break
	fi
done <<EOF_FILES
$files
EOF_FILES
[ -n "$files" ] || code=true
echo "code=$code"
