package policyfile_test

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/coupling-dev/archfit/internal/config/policyfile"
)

// docsGlob names the documentation pages. Every complete policy on them must
// load, so a format change that breaks a documented example fails here and not
// in a reader's repository.
const docsGlob = "../../../docs/*.md"

func TestDocumentedPoliciesResolve(t *testing.T) {
	pages, err := filepath.Glob(docsGlob)
	if err != nil {
		t.Fatal(err)
	}
	found := 0
	for _, page := range pages {
		data, err := os.ReadFile(page) // #nosec G304 -- page comes from the fixed docsGlob of this repository
		if err != nil {
			t.Fatal(err)
		}
		for i, policy := range documentedPolicies(string(data)) {
			found++
			t.Run(fmt.Sprintf("%s/%d", filepath.Base(page), i+1), func(t *testing.T) {
				if _, err := policyfile.Resolve([]byte(policy)); err != nil {
					t.Errorf("policy %d of %s does not load:\n%v", i+1, page, err)
				}
			})
		}
	}
	if found == 0 {
		t.Fatalf("no complete policy in %s", docsGlob)
	}
}

func TestDocumentedPoliciesSkipsFragments(t *testing.T) {
	page := "Text.\n\n```yaml\n# yaml-language-server: $schema=./archfit.schema.json\n\nversion: 1\nmodules: {}\n```\n\n" +
		"```yaml\nmodules:\n  app: {paths: [app/**]}\n```\n\n" +
		"- Item:\n\n  ```yml\n  version: 1\n  ```\n\n" +
		"```text\nversion: 1\n```\n"
	want := []string{
		"# yaml-language-server: $schema=./archfit.schema.json\n\nversion: 1\nmodules: {}\n",
		"version: 1\n",
	}
	got := documentedPolicies(page)
	if fmt.Sprint(got) != fmt.Sprint(want) {
		t.Errorf("got %q\nwant %q", got, want)
	}
}

// documentedPolicies returns the yaml blocks of a Markdown page whose first
// line that is not blank or a comment is "version: 1". Other yaml blocks are
// fragments of a policy and are not complete.
func documentedPolicies(page string) []string {
	var policies []string
	var block strings.Builder
	inBlock, isYAML, indent := false, false, ""
	for line := range strings.SplitSeq(page, "\n") {
		trimmed := strings.TrimSpace(line)
		if !inBlock && strings.HasPrefix(trimmed, "```") {
			info := strings.TrimPrefix(trimmed, "```")
			inBlock, isYAML = true, info == "yaml" || info == "yml"
			indent = line[:len(line)-len(strings.TrimLeft(line, " \t"))]
			block.Reset()
			continue
		}
		if inBlock && trimmed == "```" {
			inBlock = false
			if isYAML && startsWithVersion(block.String()) {
				policies = append(policies, block.String())
			}
			continue
		}
		if inBlock {
			block.WriteString(strings.TrimPrefix(line, indent) + "\n")
		}
	}
	return policies
}

func startsWithVersion(policy string) bool {
	for line := range strings.SplitSeq(policy, "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		return line == "version: 1"
	}
	return false
}
