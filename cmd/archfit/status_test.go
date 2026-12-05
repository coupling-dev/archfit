package main

import (
	"reflect"
	"strings"
	"testing"

	"github.com/alecthomas/kong"
)

// TestStatusRunsThroughTheCLI: status runs through the real entry point (N2).
func TestStatusRunsThroughTheCLI(t *testing.T) {
	t.Parallel()
	code, stdout, stderr := runArchfit(t, "status", "-C", t.TempDir())
	if code != 0 || stderr != "" || stdout != "✓ change   ○ check\nnext: run archfit check\n" {
		t.Fatalf("exit %d, stdout %q, stderr %q", code, stdout, stderr)
	}
}

// TestEveryCommandRunReturnsError: kong checks a Run method only when it calls
// it, so a Run that returns no error crashes the command at run time. Running
// every command for real would push, post or install; the signature check
// stands in for that, and --help proves each command parses.
func TestEveryCommandRunReturnsError(t *testing.T) {
	t.Parallel()
	parser, err := kong.New(&cli{}, kong.Name("archfit"))
	if err != nil {
		t.Fatal(err)
	}
	errorType := reflect.TypeFor[error]()
	var leaves int
	var walk func(n *kong.Node, path []string)
	walk = func(n *kong.Node, path []string) {
		for _, child := range n.Children {
			if child.Type != kong.CommandNode {
				continue
			}
			args := append(append([]string{}, path...), child.Name)
			if !child.Leaf() {
				walk(child, args)
				continue
			}
			leaves++
			target := child.Target
			if target.Kind() != reflect.Pointer {
				target = target.Addr()
			}
			run := target.MethodByName("Run")
			if !run.IsValid() || run.Type().NumOut() != 1 || run.Type().Out(0) != errorType {
				t.Errorf("%s: Run must return exactly error, got %v", strings.Join(args, " "), run)
			}
			code, stdout, stderr := runArchfit(t, append(args, flagHelp)...)
			if code != 0 || stderr != "" || stdout == "" {
				t.Errorf("%s --help: exit %d, stderr %q", strings.Join(args, " "), code, stderr)
			}
		}
	}
	walk(parser.Model.Node, nil)
	if leaves < 10 {
		t.Fatalf("walked %d commands; the walk missed the command tree", leaves)
	}
}

// TestStatusGivesTheNextStepOfTheCheckRecord: after a failed or unknown local check,
// status ends with the same next line as the record of the first error.
func TestStatusGivesTheNextStepOfTheCheckRecord(t *testing.T) {
	t.Parallel()
	base := fixtureFiles()
	for _, tc := range []struct {
		name     string
		head     map[string]string
		wantCode int
	}{
		{name: "forbidden import", head: map[string]string{chaosFile: chaosImportsRuntime}, wantCode: 1},
		{name: ruleGraph, head: map[string]string{tcNetem: tcImportsUtil}, wantCode: 1},
		{name: "unknown", head: map[string]string{defaultConfigPath: fixturePolicy + "  - id: one-more\n    note: A note.\n    why: It is a note.\n"}, wantCode: 2},
	} {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			dir := fixtureRepo(t, base, tc.head)
			check := runCLI(t, fixtureDate, cmdCheck, "-C", dir)
			if check.code != tc.wantCode {
				t.Fatalf("check exit %d, stdout %q, stderr %q", check.code, check.stdout, check.stderr)
			}
			var want string
			for _, line := range strings.Split(check.stdout, "\n") {
				if rest, ok := strings.CutPrefix(strings.TrimSpace(line), "next: "); ok {
					want = "next: " + rest
					break
				}
			}
			status := runCLI(t, fixtureDate, "status", "-C", dir)
			lines := strings.Split(strings.TrimSpace(status.stdout), "\n")
			if got := lines[len(lines)-1]; status.code != 0 || got != want {
				t.Errorf("status last line %q, want %q\ncheck:\n%s\nstatus:\n%s", got, want, check.stdout, status.stdout)
			}
		})
	}
}
