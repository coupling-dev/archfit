package request_test

import (
	"reflect"
	"strings"
	"testing"

	"github.com/coupling-dev/archfit/internal/application/request"
	"github.com/coupling-dev/archfit/internal/model/result"
	"github.com/coupling-dev/archfit/internal/testutil"
)

func TestStatusLines(t *testing.T) {
	const failedRow = "✓ change   ✗ check"
	story := `<!-- archfit-story v1 {"steps":{"change":"done","check":"failed","ask":"current","answer":"later","policy":"later","recheck":"later"},"request":40,"waiting_for":"alexei-led","since":"2026-11-22T09:12:00Z","next":"wait, or work on something else. The check runs again by itself when #40 is answered."} -->`
	for _, tc := range []struct {
		name string
		in   request.StatusInput
		want []string
	}{
		{"fail", request.StatusInput{Verdict: result.StatusFail, Fresh: true}, []string{failedRow, `next: archfit request -m "<why you need it>"`}},
		{"fail with a fix next step", request.StatusInput{Verdict: result.StatusFail, Fresh: true, CheckNext: "fix the code"}, []string{failedRow, "next: fix the code"}},
		{"fail with a request next step and a note", request.StatusInput{Verdict: result.StatusFail, Fresh: true, CheckNext: `archfit request -m "<why you need it>"     (do not copy the code)`}, []string{failedRow, `next: archfit request -m "<why you need it>"     (do not copy the code)`}},
		{"unknown with a next step", request.StatusInput{Verdict: result.StatusUnknown, Fresh: true, CheckNext: "git checkout origin/main -- .archfit.yaml"}, []string{"✓ change   ○ check", "next: git checkout origin/main -- .archfit.yaml"}},
		{"pass", request.StatusInput{Verdict: result.StatusPass, Fresh: true}, []string{"✓ change   ✓ check", "next: push and open a pull request"}},
		{"story", request.StatusInput{Verdict: result.StatusFail, Fresh: true, StoryText: story}, []string{"✓ change   ✗ check   ● ask #40   ○ answer   ○ policy   ○ re-check", "request #40 waits for @alexei-led since 09:12 (about 1 minute of their time).", "next: wait, or work on something else. The check runs again by itself when #40 is answered."}},
		{"terminal escapes", request.StatusInput{Verdict: result.StatusFail, Fresh: true, StoryText: `<!-- archfit-story v1 {"steps":{"change":"done","check":"failed"},"request":40,"waiting_for":"a\u001b[31mb\u0007","since":"2026-11-22T09:12:00Z","next":"safe \u001b[31mred\u001b[0m\ntext"} -->`}, []string{failedRow, "request #40 waits for @ab since 09:12 (about 1 minute of their time).", "next: safe redtext"}},
		{"unknown version", request.StatusInput{Verdict: result.StatusFail, Fresh: true, StoryText: `<!-- archfit-story v2 {} -->`}, []string{failedRow, "next: update archfit to read the pull request's state"}},
		{"stale", request.StatusInput{Verdict: result.StatusPass}, []string{"✓ change   ○ check", "next: run archfit check"}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got := request.Status(tc.in)
			if words := testutil.StoryNotUsedIn(strings.Join(got, "\n")); len(words) > 0 {
				t.Errorf("story wording: %v", words)
			}
			if got := got; !reflect.DeepEqual(got, tc.want) {
				t.Errorf("got %#v, want %#v", got, tc.want)
			}
		})
	}
}
