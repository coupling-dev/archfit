package setup

import (
	"context"
	"errors"
	"slices"
	"strings"
	"testing"

	"github.com/coupling-dev/archfit/internal/testutil"
)

const (
	workflowAction  = "workflow"
	createAction    = "create"
	switchAction    = "switch"
	pushAction      = "push"
	commitAction    = "commit"
	checkAction     = "check"
	writeBodyAction = "body"
	fixtureBranch   = "main"
	devBuild        = "dev"
	setupPRURL      = "https://github.com/o/r/pull/7"
	runURL          = "https://github.com/o/r/actions/runs/42"
)

func TestSetupResumesAcrossExternalSteps(t *testing.T) {
	for _, tc := range []struct {
		name         string
		ready, scope bool
		unreachable  string
		createErr    error
		wantState    State
		wantActions  []string
	}{
		{"signed in", true, true, "", nil, Unpublished, []string{workflowAction, checkAction, switchAction, commitAction, pushAction, writeBodyAction, createAction}},
		{"no gh", false, false, "", nil, ManualPR, []string{workflowAction, checkAction, switchAction, commitAction, pushAction, writeBodyAction}},
		{"gh cannot reach GitHub", false, false, tlsFailure, nil, OfflinePR, []string{workflowAction, checkAction, switchAction, commitAction, pushAction, writeBodyAction}},
		{"missing scope", true, false, "", nil, NeedsScope, []string{workflowAction, checkAction, switchAction, commitAction}},
		{"cannot create pull request", true, true, "", errors.New("no access"), ComparePR, []string{workflowAction, checkAction, switchAction, commitAction, pushAction, writeBodyAction, createAction}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := setupFixture{branch: fixtureBranch, ready: tc.ready, scope: tc.scope, unreachable: tc.unreachable, createErr: tc.createErr}
			deps := f.deps(t)
			init := Run(t.Context(), deps)
			assertOutcome(t, init, NoPolicy, 0, "archfit setup", "for the owner to decide:")
			assertActions(t, f.actions, "init")
			f.actions = nil
			second := Run(t.Context(), deps)
			assertOutcome(t, second, tc.wantState, 0, Next(second.Progress), "kept .archfit.yaml", "check: fail against origin/main")
			assertActions(t, f.actions, tc.wantActions...)
			if tc.wantState == OfflinePR {
				assertOutcome(t, second, OfflinePR, 0, Next(second.Progress), "could not reach GitHub: "+tlsFailure, "gh cannot show it")
			}
			if tc.wantState == NeedsScope {
				assertOutcome(t, second, NeedsScope, 0, refreshNext)
				f.scope = true
			}
			f.createErr = nil
			f.actions = nil
			third := Run(t.Context(), deps)
			switch tc.wantState {
			case NeedsScope:
				assertOutcome(t, third, Unpublished, 0, Next(third.Progress))
				assertActions(t, f.actions, pushAction, writeBodyAction, createAction)
			case ComparePR:
				assertOutcome(t, third, Unpublished, 0, Next(third.Progress))
				assertActions(t, f.actions, createAction)
			case ManualPR, OfflinePR:
				assertOutcome(t, third, tc.wantState, 0, Next(third.Progress))
				assertActions(t, f.actions)
				if !strings.Contains(f.body, InstallURL) || strings.Contains(f.body, "suggested_target_id") {
					t.Errorf("body should contain the plain install link: %s", f.body)
				}
			default:
				assertOutcome(t, third, NoCheck, 0, Next(third.Progress), "App check: none yet")
				assertActions(t, f.actions)
				if !slices.Contains(third.After, "if the check does not start within a minute, re-run it: "+runURL) {
					t.Errorf("no manual re-run link: %v", third.After)
				}
				want := InstallURL + "/permissions?suggested_target_id=123&repository_ids[]=456"
				if third.Next != "install the App: "+want || !strings.Contains(f.body, want) {
					t.Errorf("missing prefilled install link: %s / %s", third.Next, f.body)
				}
			}
			f.actions = nil
			if f.pr.Number != 0 {
				f.check = AppCheck{Status: "completed", Title: "merge to start", Conclusion: "neutral", HTMLURL: runURL}
				checked := Run(t.Context(), deps)
				assertOutcome(t, checked, CheckPresent, 0, "merge #7: "+setupPRURL, `App check "merge to start" (neutral)`)
				assertActions(t, f.actions)
				checkedAgain := Run(t.Context(), deps)
				assertOutcome(t, checkedAgain, CheckPresent, 0, "merge #7: "+setupPRURL)
				assertActions(t, f.actions)
			}
			f.merged, f.ready = true, false
			merged := Run(t.Context(), deps)
			assertOutcome(t, merged, Advisory, 0, "open the setup page: "+AppURL, "advisory:")
			assertActions(t, f.actions)
			mergedAgain := Run(t.Context(), deps)
			assertOutcome(t, mergedAgain, Advisory, 0, "open the setup page: "+AppURL, "advisory:")
			assertActions(t, f.actions)
		})
	}
}

const tlsFailure = "tls: failed to verify certificate: x509: OSStatus -26276"

// TestSetupAfterTheMerge: the setup branch stays behind after its pull
// request is merged; setup reports the checks that run, not the branch.
func TestSetupAfterTheMerge(t *testing.T) {
	for _, tc := range []struct {
		name, branch string
		required     bool
		want         State
		next, line   string
	}{
		{"advisory on the default branch", fixtureBranch, false, Advisory, "open the setup page: " + AppURL, "advisory: checks report on each pull request and do not block a merge"},
		{"advisory on the setup branch", Branch, false, Advisory, "open the setup page: " + AppURL, "advisory:"},
		{"required", fixtureBranch, true, Required, "check that a branch ruleset requires archfit/gate: https://github.com/o/r/settings/rules", "required: a fail blocks a merge when a branch ruleset requires archfit/gate"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := setupFixture{branch: tc.branch, policy: true, workflow: true, merged: true, required: tc.required, setupBranch: true}
			out := Run(t.Context(), f.deps(t))
			assertOutcome(t, out, tc.want, 0, tc.next, tc.line)
			assertActions(t, f.actions)
		})
	}
}

// TestSetupBranchBeforeTheMerge: before the merge, the work is on the setup
// branch, so setup on the default branch sends the user there.
func TestSetupBranchBeforeTheMerge(t *testing.T) {
	f := setupFixture{branch: fixtureBranch, policy: true, workflow: true, setupBranch: true}
	out := Run(t.Context(), f.deps(t))
	assertOutcome(t, out, Blocked, 2, "git switch archfit/setup, then archfit setup", "the setup branch already exists")
	assertActions(t, f.actions)
}

func TestSetupStopsWithoutPublishing(t *testing.T) {
	for _, tc := range []struct {
		name       string
		mutate     func(*setupFixture, *Dependencies)
		next, line string
		actions    []string
	}{
		{"other branch", func(f *setupFixture, _ *Dependencies) { f.branch = "feature" }, "git switch 'main', then archfit setup", "default branch", nil},
		{"unpublished default commits", func(f *setupFixture, _ *Dependencies) { f.ahead = true }, "sync 'main' with 'origin/main', then archfit setup", "does not match", nil},
		{"non-v1 policy", func(f *setupFixture, _ *Dependencies) { f.policyErr = errors.New("version 2") }, "fix .archfit.yaml, then archfit setup", "version 2", nil},
		{"foreign workflow", func(f *setupFixture, _ *Dependencies) { f.workflowErr = errors.New("foreign workflow") }, "fix or rename " + WorkflowPath + ", then archfit setup", "foreign workflow", nil},
		{devBuild, func(_ *setupFixture, d *Dependencies) { d.Version = devBuild }, "install a released archfit (brew install coupling-dev/tap/archfit), then archfit setup", "development build", nil},
		{"no author", func(f *setupFixture, _ *Dependencies) { f.noAuthor = true }, "set git user.name and user.email, then archfit setup", "git author name or email is missing", []string{workflowAction}},
		{"unknown", func(_ *setupFixture, d *Dependencies) {
			d.Check = func(context.Context, string) (CheckResult, error) {
				return CheckResult{Status: "unknown", Next: "read the missing evidence"}, nil
			}
		}, "read the missing evidence", "check: unknown", []string{workflowAction}},
		{"closed", func(f *setupFixture, _ *Dependencies) {
			f.branch, f.workflow, f.pushed, f.pending, f.ready = Branch, true, true, false, true
			f.pr = PullRequest{Number: 7, State: "CLOSED", URL: setupPRURL}
		}, "pull request #7 was closed; reopen it, or delete the branch archfit/setup, then archfit setup", "closed without a merge", nil},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := setupFixture{branch: fixtureBranch, policy: true, pending: true}
			deps := f.deps(t)
			tc.mutate(&f, &deps)
			for _, actions := range [][]string{tc.actions, nil} {
				f.actions = nil
				out := Run(t.Context(), deps)
				assertOutcome(t, out, Blocked, 2, tc.next, tc.line)
				assertActions(t, f.actions, actions...)
				if text := strings.Join(out.Lines, "\n"); strings.Contains(text, "setup commits") {
					t.Errorf("a stop before the commit says setup commits:\n%s", text)
				}
			}
		})
	}
}

func assertOutcome(t *testing.T, o Outcome, state State, exit int, next string, lines ...string) {
	t.Helper()
	text := strings.Join(o.Lines, "\n")
	if o.State != state || o.Exit != exit || o.Next != next {
		t.Fatalf("state %s, exit %d, next %q; want %s, %d, %q\n%s", o.State, o.Exit, o.Next, state, exit, next, text)
	}
	for _, line := range lines {
		if !strings.Contains(text, line) {
			t.Errorf("missing %q in:\n%s", line, text)
		}
	}
}

func assertActions(t *testing.T, got []string, want ...string) {
	t.Helper()
	if !slices.Equal(got, want) {
		t.Fatalf("actions %v, want %v", got, want)
	}
}

type setupFixture struct {
	branch, body                                                             string
	policy, workflow, pending, merged, ahead, noAuthor, ready, scope, pushed bool
	required, setupBranch                                                    bool
	unreachable                                                              string
	createErr, policyErr, workflowErr, pushSafetyErr, pushErr, remoteErr     error
	pr                                                                       PullRequest
	check                                                                    AppCheck
	ssh                                                                      bool
	actions                                                                  []string
	workflowTag, workflowSHA                                                 string
	hooks                                                                    []string
}

func (f *setupFixture) deps(t *testing.T) Dependencies {
	return Dependencies{
		Files: f, Git: fixtureGit{f}, GitHub: fixtureGH{f}, Version: "0.10.0",
		Init: func(context.Context) (string, error) {
			f.actions = append(f.actions, "init")
			f.policy, f.pending = true, true
			return "wrote .archfit.yaml", nil
		},
		Check: func(_ context.Context, base string) (CheckResult, error) {
			f.actions = append(f.actions, checkAction)
			if base != "origin/main" {
				t.Errorf("check base %q", base)
			}
			return CheckResult{Status: "fail"}, nil
		},
		Hooks: func(context.Context) string { return "" },
	}
}

func (f *setupFixture) SafePaths() (string, error) { return "", nil }
func (f *setupFixture) Policy() (bool, error)      { return f.policy, f.policyErr }
func (f *setupFixture) Workflow() (bool, error)    { return f.workflow, f.workflowErr }
func (f *setupFixture) WriteWorkflow(_, tag, sha string) error {
	f.actions = append(f.actions, workflowAction)
	f.workflow, f.pending = true, true
	f.workflowTag, f.workflowSHA = tag, sha
	return nil
}
func (f *setupFixture) PinNote() string { return "" }
func (f *setupFixture) Exceptions() ([]string, error) {
	return []string{"exception legacy: expires 2027-02-20"}, nil
}
func (f *setupFixture) WriteBody(body string) error {
	if f.body != body {
		f.actions = append(f.actions, writeBodyAction)
		f.body = body
	}
	return nil
}
func (f *setupFixture) ValidationPaths() []string { return f.Paths() }
func (f *setupFixture) Paths() []string {
	return slices.Concat([]string{".archfit.yaml", WorkflowPath}, f.hooks)
}
func (f *setupFixture) HookPaths() []string { return f.hooks }

type fixtureGit struct{ *setupFixture }

func (g fixtureGit) Repository(context.Context) (string, error)      { return "o/r", nil }
func (g fixtureGit) Default(context.Context) (string, string, error) { return fixtureBranch, "", nil }
func (g fixtureGit) SetupBranchExists(context.Context, string) (bool, error) {
	return g.setupBranch, nil
}
func (g fixtureGit) Branch(context.Context) (string, error)        { return g.branch, nil }
func (g fixtureGit) Fetch(context.Context, string) error           { return nil }
func (g fixtureGit) Aligned(context.Context, string) (bool, error) { return !g.ahead, nil }
func (g fixtureGit) Merged(context.Context, string) (bool, bool, error) {
	return g.merged, g.required, nil
}
func (g fixtureGit) Pending(_ context.Context, paths []string) ([]string, error) {
	if g.pending {
		return paths, nil
	}
	return nil, nil
}
func (g fixtureGit) Pin(context.Context, string) (string, error) {
	return "0123456789012345678901234567890123456789", nil
}
func (g fixtureGit) Identity(context.Context) (string, error) {
	if g.noAuthor {
		return "", errors.New("identity missing")
	}
	return "Setup Author <author@example.invalid>", nil
}
func (g fixtureGit) Switch(_ context.Context, branch, _ string) error {
	g.actions = append(g.actions, switchAction)
	g.branch = branch
	return nil
}
func (g fixtureGit) Commit(context.Context, []string) error {
	g.actions = append(g.actions, commitAction)
	g.pending, g.pushed = false, false
	return nil
}
func (g fixtureGit) Pushed(context.Context, string) (bool, error) { return g.pushed, nil }
func (g fixtureGit) ValidateRemote(context.Context, string, string, []string) error {
	return g.remoteErr
}
func (g fixtureGit) PushSafety(context.Context, string, []string) (bool, error) {
	return !g.ssh, g.pushSafetyErr
}
func (g fixtureGit) Push(context.Context, string) error {
	g.actions = append(g.actions, pushAction)
	if g.pushErr != nil {
		return g.pushErr
	}
	g.pushed = true
	return nil
}

type fixtureGH struct{ *setupFixture }

func (h fixtureGH) Auth(context.Context) Login {
	return Login{Ready: h.ready, Workflow: h.scope, Unreachable: h.unreachable}
}
func (h fixtureGH) PullRequest(context.Context, string, string, string) (PullRequest, error) {
	return h.pr, nil
}
func (h fixtureGH) Create(context.Context, string, string, string) (PullRequest, error) {
	h.actions = append(h.actions, createAction)
	if h.createErr != nil {
		return PullRequest{}, h.createErr
	}
	h.pr = PullRequest{Number: 7, State: "OPEN", URL: setupPRURL, HeadRefOid: "fedcba98765"}
	return h.pr, nil
}
func (h fixtureGH) Check(context.Context, string, string) (AppCheck, error) { return h.check, nil }
func (h fixtureGH) RerunLink(context.Context, string, string) string        { return runURL }
func (h fixtureGH) IsFork(context.Context, string) bool                     { return false }
func (h fixtureGH) InstallTarget(context.Context, string) (uint64, uint64)  { return 123, 456 }

func TestPushDestinationErrorsStopBeforePush(t *testing.T) {
	for _, destinationErr := range []error{fixtureDestinationError("multiple"), fixtureDestinationError("different")} {
		t.Run(destinationErr.Error(), func(t *testing.T) {
			f := setupFixture{branch: Branch, policy: true, workflow: true, ready: true, scope: true, pushSafetyErr: destinationErr}
			out := Run(t.Context(), f.deps(t))
			assertOutcome(t, out, Blocked, 2, "fix the origin push URL, then archfit setup", destinationErr.Error())
			assertActions(t, f.actions)
		})
	}
}

func TestWorkflowScopeOnlyForHTTPS(t *testing.T) {
	for _, tc := range []struct {
		name    string
		ssh     bool
		want    State
		actions []string
	}{
		{"ssh skips scope", true, Unpublished, []string{pushAction, writeBodyAction, createAction}},
		{"https needs scope", false, NeedsScope, nil},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := setupFixture{branch: Branch, policy: true, workflow: true, ready: true, ssh: tc.ssh}
			out := Run(t.Context(), f.deps(t))
			assertOutcome(t, out, tc.want, 0, Next(out.Progress))
			assertActions(t, f.actions, tc.actions...)
		})
	}
}

func TestWorkflowPushRejectionExplainsPermission(t *testing.T) {
	f := setupFixture{branch: Branch, policy: true, workflow: true, pushErr: errors.New("refusing to update workflow")}
	out := Run(t.Context(), f.deps(t))
	assertOutcome(t, out, Blocked, 2, "give your token permission to change workflows (gh auth refresh -s workflow for gh), then archfit setup", "refusing to update workflow")
	assertActions(t, f.actions, pushAction)
}

func TestRemoteValidationFailureHasSafeNext(t *testing.T) {
	for _, tc := range []struct {
		err  error
		next string
	}{
		{errors.New("network timeout"), "could not reach origin; check the connection, then archfit setup"},
		{fixtureBranchError("foreign"), "delete the branch archfit/setup only if you do not need its commits, then archfit setup"},
	} {
		t.Run(tc.next, func(t *testing.T) {
			f := setupFixture{branch: Branch, policy: true, workflow: true, pushed: true, remoteErr: tc.err}
			out := Run(t.Context(), f.deps(t))
			assertOutcome(t, out, Blocked, 2, tc.next)
		})
	}
}

type fixtureDestinationError string

func (e fixtureDestinationError) Error() string    { return string(e) }
func (fixtureDestinationError) UnsafeDestination() {}

type fixtureBranchError string

func (e fixtureBranchError) Error() string { return string(e) }
func (fixtureBranchError) UnsafeBranch()   {}

type fixtureHookError string

func (e fixtureHookError) Error() string { return string(e) }
func (fixtureHookError) HookHistory()    {}

func TestNoHooksHistoryGivesSpecificNext(t *testing.T) {
	f := setupFixture{branch: Branch, policy: true, workflow: true, pushSafetyErr: fixtureHookError("hook history")}
	out := Run(t.Context(), f.deps(t))
	assertOutcome(t, out, Blocked, 2, "delete the branch archfit/setup only if you do not need its commits (it contains hook settings), then archfit setup --no-hooks")
}

func TestCandidateActionPin(t *testing.T) {
	const sha = "0123456789abcdef0123456789abcdef01234567"
	const note = "candidate 8.23"
	for _, tc := range []struct {
		name, note, ref string
		wantOK          bool
		wantLine        string
	}{
		{"exact commit", note, sha, true, ""},
		{"missing note", "", sha, false, "sets one of the ref and its note"},
		{"missing ref", note, "", false, "sets one of the ref and its note"},
		{"short ref", note, "abc123", false, "not a full lower-case commit SHA"},
		{"upper ref", note, strings.ToUpper(sha), false, "not a full lower-case commit SHA"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := setupFixture{branch: fixtureBranch, ready: true, scope: true}
			deps := f.deps(t)
			deps.ActionRef, deps.ActionRefNote = tc.ref, tc.note
			Run(t.Context(), deps)
			f.actions = nil
			out := Run(t.Context(), deps)
			if !tc.wantOK {
				assertOutcome(t, out, Blocked, 2, "fix the Action pin or workflow error, then archfit setup", tc.wantLine)
				if f.workflow {
					t.Fatal("workflow written despite an invalid override")
				}
				return
			}
			if out.State != Unpublished || out.Exit != 0 {
				t.Fatalf("state %s, exit %d; want %s, 0\n%s", out.State, out.Exit, Unpublished, strings.Join(out.Lines, "\n"))
			}
			if f.workflowSHA != tc.ref || f.workflowTag != tc.note {
				t.Fatalf("workflow pinned %q@%q, want %q@%q", f.workflowTag, f.workflowSHA, tc.note, tc.ref)
			}
			if want := "marked `# " + note + "` instead of a release tag"; !strings.Contains(f.body, want) {
				t.Fatalf("body does not explain the candidate pin %q:\n%s", want, f.body)
			}
		})
	}
}

// TestSetupSaysWhatItCommits: the run that commits names the files and the
// branch after the check and before the commit, and the run before it says how to leave out the
// hooks, while --no-hooks can still do that.
func TestSetupSaysWhatItCommits(t *testing.T) {
	hooks := []string{".claude/settings.json", ".codex/hooks.json"}
	for _, tc := range []struct {
		name      string
		hooks     []string
		firstRun  string
		committed string
	}{
		{"with hooks", hooks,
			"the next archfit setup commits the setup files, with .claude/settings.json and .codex/hooks.json, on archfit/setup and pushes the branch; add --no-hooks to that run to leave out the hook files",
			"setup commits .archfit.yaml, .github/workflows/archfit.yaml, .claude/settings.json, .codex/hooks.json on archfit/setup and pushes the branch"},
		{"no hooks", nil, "", "setup commits .archfit.yaml, .github/workflows/archfit.yaml on archfit/setup and pushes the branch"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := setupFixture{branch: fixtureBranch, ready: true, scope: true, hooks: tc.hooks}
			deps := f.deps(t)
			first := strings.Join(Run(t.Context(), deps).Lines, "\n")
			if tc.firstRun == "" && strings.Contains(first, "--no-hooks") {
				t.Errorf("hook line without hooks:\n%s", first)
			}
			if !strings.Contains(first, tc.firstRun) {
				t.Errorf("missing %q in:\n%s", tc.firstRun, first)
			}
			if !strings.Contains(first, "Local files ready. Nothing pushed yet.") || !strings.Contains(first, "push archfit/setup") {
				t.Errorf("first run does not explain the checkpoint:\n%s", first)
			}
			second := strings.Join(Run(t.Context(), deps).Lines, "\n")
			check, says, done := strings.Index(second, "check: fail against origin/main"), strings.Index(second, tc.committed), strings.Index(second, "committed as Setup Author <author@example.invalid>")
			if check < 0 || says < check || done < says {
				t.Errorf("want the check, then %q, then the commit, in:\n%s", tc.committed, second)
			}
			for _, text := range []string{first, second} {
				if words := testutil.StoryNotUsedIn(text); len(words) > 0 {
					t.Errorf("vocabulary %v in:\n%s", words, text)
				}
			}
		})
	}
}
