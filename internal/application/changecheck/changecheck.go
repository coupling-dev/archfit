// Package changecheck runs `archfit check` (design 7.1, 7.2, 9.1, 11.1): the
// status of the change in the working tree, against the merge base with its
// target branch.
//
// # The run
//
//  1. The target branch: Options.Base, else origin/HEAD. With neither, the
//     result is unknown and says to pass --base.
//  2. The merge base of HEAD and the target. When HEAD is the tip of the
//     target branch, the base is HEAD's first parent: the change is the last
//     commit. The first commit of a repository has no parent: its base is
//     git's empty tree, so the change is every file. No base is unknown: a
//     shallow clone names the fetch, a full clone names --base.
//  3. The policy (design 9.1). The policy on the target branch is the approved
//     one: when the local file differs from it, the result is unknown and no
//     facts are read. When the branch's file is still the one at the merge
//     base, the target moved: the record says to merge the target. Otherwise
//     the branch changed the file: the record names the command that restores
//     it. A target
//     with no policy file, or with a version 2 file (the conversion pull
//     request of design 14), is not compared: the check judges with the local
//     policy and adds one note. A target file that is not a valid policy is
//     unknown. With Options.Policy the check judges with that file and
//     compares nothing: a preview, which is not stored.
//  4. The policy against the tree: resolved.Policy.CheckTree on every file of
//     the working tree, not only the files the extractors read, so a language
//     that is off or a missing tool never makes a path look empty. A path glob
//     that matches nothing is unknown, except in a replay of an older tree
//     (Options.OlderTree): there the module did not exist yet.
//  5. The facts of the head and the base, read with the settings of the
//     policy that judges, the lines the change adds, and count.Assess on the
//     date the Clock gives.
//  6. On a push, the repository state: when HEAD is the tip of the target
//     branch and the run gave a verdict, the head facts already read are
//     judged on their own by internal/application/repostate, the producer of
//     the repository state, and the result carries its answer. A
//     pull-request run, a HEAD a later push left behind the tip, a preview
//     and a run with no verdict carry no state.
//  7. The result (project.go) and, unless the run is a preview, the store of
//     the last result for `archfit request`. Every other run is stored, pass
//     and unknown too, under the tree id read when the run starts. When the
//     working tree changes during the run, nothing is stored and a note says
//     to run the check again: the result would name a tree it did not read.
//
// The same tree, policy, engine version and date give the same result. An
// error of a port (git cannot run, a cancelled context) comes back as an
// error with no result; whatever the record can name is an unknown result.
//
// The package imports no adapter: cmd/archfit wires the ports.
package changecheck

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/coupling-dev/archfit/internal/application/repostate"
	"github.com/coupling-dev/archfit/internal/assessment/count"
	"github.com/coupling-dev/archfit/internal/model/evidence"
	"github.com/coupling-dev/archfit/internal/model/result"
	"github.com/coupling-dev/archfit/internal/policy/resolved"
)

// PolicyPath is the policy file, relative to the repository root.
const PolicyPath = ".archfit.yaml"

// PolicyFile is one policy file, read and resolved.
type PolicyFile struct {
	// Found is false when there is no file.
	Found bool
	// Digest is resolved.Digest of the file's bytes, set whenever Found.
	Digest string
	// Policy is the policy with its defaults, set when Found and Err is nil.
	Policy resolved.Policy
	// Err says why a file that was found is not a valid version 1 policy.
	Err error
}

// Policies reads policy files. An error is a failure to read, such as git
// failing; a file that is absent or not valid is a PolicyFile.
type Policies interface {
	// Local reads the policy file at path: PolicyPath at the repository root,
	// or the file of --policy.
	Local(ctx context.Context, path string) (PolicyFile, error)
	// Target reads PolicyPath at commit, from git objects.
	Target(ctx context.Context, commit string) (PolicyFile, error)
}

// Repository reads the git history and the working tree of the checkout.
type Repository interface {
	// OriginHead returns the remote's default branch as a ref such as
	// origin/main; ok is false when the clone recorded none.
	OriginHead(ctx context.Context) (ref string, ok bool, err error)
	// Commit resolves a ref such as HEAD or origin/main to a commit; ok is
	// false when it names no commit here.
	Commit(ctx context.Context, ref string) (sha string, ok bool, err error)
	// Parent returns the first parent of a commit; ok is false for a root
	// commit, or a parent this clone does not hold.
	Parent(ctx context.Context, commit string) (sha string, ok bool, err error)
	// Shallow reports whether the clone is shallow: its history is cut, so a
	// commit can look like a root, or share no history with another, when it
	// does not.
	Shallow(ctx context.Context) (bool, error)
	// MergeBase returns the best common ancestor of two commits; ok is false
	// when they share no history this clone holds.
	MergeBase(ctx context.Context, a, b string) (sha string, ok bool, err error)
	// AddedLines returns the lines the working tree adds against the commit
	// base, per repository-relative file.
	AddedLines(ctx context.Context, base string) (evidence.AddedLines, error)
	// WorkingTree returns the git tree id of the working tree as a commit of
	// every change would hold it (internal/history/git.WorkingTreeID).
	WorkingTree(ctx context.Context) (string, error)
	// Files returns every file of the git tree id tree, repository-relative
	// and slash-separated.
	Files(ctx context.Context, tree string) ([]string, error)
}

// Facts reads the check facts of a tree with the settings of the policy that
// judges it: its exclude, its languages, and whether the duplication rule is
// on (checkfacts.ConfigFrom).
type Facts interface {
	// Head returns the facts of the working tree.
	Head(ctx context.Context, p resolved.Policy) (evidence.CheckFacts, error)
	// Base returns the facts of the tree of commit. A base that cannot be
	// read is an unknown item of cause base, not an error.
	Base(ctx context.Context, p resolved.Policy, commit string) (evidence.CheckFacts, error)
}

// Protection says whether the policy is protected. Milestone 1 (D6): true
// when a workflow in .github/workflows/ uses coupling-dev/archfit-action.
type Protection interface {
	Protected(ctx context.Context) (bool, error)
}

// Store keeps the last result for `archfit request`: the file
// .archfit-cache/last.json, {"tree": tree, "output": the result as
// --format json writes it}, which internal/application/request reads.
type Store interface {
	Save(ctx context.Context, tree string, r result.Result) error
}

// Clock gives the date the exceptions are judged on.
type Clock interface {
	Now() time.Time
}

// Service is the `archfit check` use case. Every port is required.
type Service struct {
	Policies   Policies
	Repository Repository
	Facts      Facts
	Protection Protection
	Store      Store
	Clock      Clock
	// Engine is the version of the archfit build.
	Engine string
}

// Options are the flags of `archfit check`.
type Options struct {
	// Base is --base: the target branch. Empty: origin/HEAD.
	Base string
	// Policy is --policy: a candidate policy file to judge with, without the
	// comparison. Empty: PolicyPath.
	Policy string
	// OlderTree is set by replay: the tree is older than the policy, so a
	// glob that matches no file in it is not a reason for unknown.
	OlderTree bool
}

// explained is a policy error that carries its own why and next lines, such as
// a file in the format of archfit 1.x.
type explained interface {
	Why() string
	Next() string
}

// Outcome is the result of one check.
type Outcome struct {
	Result result.Result
	// Notes are lines for stderr: progress the record does not hold, such
	// as a target branch with no version 1 policy.
	Notes []string
}

// The texts of the run's own unknown reasons and notes.
const (
	whyCompare   = "the check compares the change with the merge base of its target branch"
	whyDiffers   = "only owners change the policy"
	whyMoved     = "the check uses the policy on %s"
	whyInvalid   = "the check cannot judge with a policy that is not valid"
	whyTree      = "the policy does not fit the files of the tree"
	whyTargetBad = "the policy on %s is not valid"

	whatNoTarget   = "no target branch: origin/HEAD is not set"
	whatNoCommit   = "%s names no commit in this clone"
	whatNoHead     = "HEAD names no commit"
	whatNoBase     = "HEAD and %s have no merge base in this clone"
	whatNoParent   = "HEAD is the tip of %s and its parent is not in this clone"
	whatDiffers    = "differs from %s"
	whatMoved      = "changed on %s since this branch started"
	whatNoPolicy   = "no policy file"
	nextBaseFlag   = "pass --base <target branch>"
	nextFetch      = "git fetch"
	nextUnshallow  = "git fetch --unshallow"
	nextCommit     = "make a first commit"
	nextRestore    = "git checkout %s -- " + PolicyPath
	nextMerge      = "git merge %s, then run archfit check again"
	nextInit       = "archfit init"
	nextPolicyFlag = "pass --policy <policy file>"
	nextFix        = "fix %s"
	nextAskOwner   = "ask an owner to fix " + PolicyPath + " on %s"

	noteNoPolicy    = "%s has no " + PolicyPath + ": judged with the local policy"
	noteTreeChanged = "the working tree changed during the check, so archfit request cannot use this result: run archfit check again"
)

// run is what one check found, before projection (project.go).
type run struct {
	// policyPath is the file that judged: PolicyPath, or --policy.
	policyPath string
	// digest is the digest of that file.
	digest string
	// target is the ref the policy was compared with; empty when no
	// comparison was made.
	target  string
	differs bool
	base    string
	head    string
	// reasons are the run's own reasons for an unknown status. A run with
	// reasons stopped before the assessment.
	reasons []reason
	// verdict is the assessment; nil when the run stopped before it.
	verdict *count.Verdict
	// repository is the state of the head tree on a push (step 6); nil on
	// every other run.
	repository *repostate.Repository
	notes      []string
}

// reason is one reason the run gives no verdict.
type reason struct {
	path      string
	cause     result.Cause
	what, why string
	kind      result.NextKind
	next      string
}

// Check gives the change its result. See the package doc for the run.
func (s Service) Check(ctx context.Context, o Options) (Outcome, error) {
	now := s.Clock.Now()
	// The tree id comes first: the policy is checked against the files of this
	// tree, and the stored result names it.
	tree, err := s.Repository.WorkingTree(ctx)
	if err != nil {
		return Outcome{}, fmt.Errorf("read the working tree: %w", err)
	}
	r, err := s.judge(ctx, o, now, tree)
	if err != nil {
		return Outcome{}, err
	}
	protected, err := s.Protection.Protected(ctx)
	if err != nil {
		return Outcome{}, fmt.Errorf("read the workflows: %w", err)
	}
	res := project(r, protected, now, s.Engine)
	if o.Policy != "" {
		return Outcome{Result: res, Notes: r.notes}, nil
	}
	after, err := s.Repository.WorkingTree(ctx)
	if err != nil {
		return Outcome{}, fmt.Errorf("read the working tree: %w", err)
	}
	if after != tree {
		return Outcome{Result: res, Notes: append(r.notes, noteTreeChanged)}, nil
	}
	if err := s.Store.Save(ctx, tree, res); err != nil {
		return Outcome{}, fmt.Errorf("store the result: %w", err)
	}
	return Outcome{Result: res, Notes: r.notes}, nil
}

// judge runs steps 1 to 6 of the package doc on the working tree tree.
func (s Service) judge(ctx context.Context, o Options, now time.Time, tree string) (run, error) {
	r := run{policyPath: PolicyPath}
	if o.Policy != "" {
		r.policyPath = o.Policy
	}
	head, ok, err := s.Repository.Commit(ctx, "HEAD")
	if err != nil {
		return run{}, fmt.Errorf("read HEAD: %w", err)
	}
	if ok {
		r.head = head
	}
	local, err := s.Policies.Local(ctx, r.policyPath)
	if err != nil {
		return run{}, fmt.Errorf("read %s: %w", r.policyPath, err)
	}
	r.digest = local.Digest
	if !local.Found {
		r.digest = resolved.Digest(nil)
	}
	ref, target, stopped, err := s.target(ctx, o, &r)
	if err != nil || stopped {
		return r, err
	}
	compared := false
	if o.Policy == "" {
		if compared, err = s.compare(ctx, &r, ref, target); err != nil || len(r.reasons) > 0 {
			return r, err
		}
	}
	switch {
	case !local.Found:
		missing := reason{path: r.policyPath, cause: result.CausePolicy, what: whatNoPolicy, kind: result.NextCommand, next: nextInit}
		if o.Policy != "" {
			missing.kind, missing.next = result.NextRestore, nextPolicyFlag
		}
		r.stop(missing)
		return r, nil
	case local.Err != nil:
		var own explained
		if errors.As(local.Err, &own) {
			r.stop(reason{path: r.policyPath, cause: result.CausePolicy, what: local.Err.Error(), why: own.Why(), kind: result.NextRestore, next: own.Next()})
			return r, nil
		}
		r.stopLines(local.Err, whyInvalid, result.NextRestore, fmt.Sprintf(nextFix, r.policyPath))
		return r, nil
	}
	files, err := s.Repository.Files(ctx, tree)
	if err != nil {
		return run{}, fmt.Errorf("list the files of the working tree: %w", err)
	}
	fit := local.Policy.CheckTree
	if o.OlderTree {
		fit = local.Policy.CheckOlderTree
	}
	if err := fit(files); err != nil {
		next := fmt.Sprintf(nextFix, r.policyPath)
		if compared {
			next = fmt.Sprintf(nextAskOwner, ref)
		}
		r.stopLines(err, whyTree, result.NextRestore, next)
		return r, nil
	}
	headFacts, err := s.Facts.Head(ctx, local.Policy)
	if err != nil {
		return run{}, fmt.Errorf("read the head: %w", err)
	}
	baseFacts, err := s.Facts.Base(ctx, local.Policy, r.base)
	if err != nil {
		return run{}, fmt.Errorf("read the base: %w", err)
	}
	added, err := s.Repository.AddedLines(ctx, r.base)
	if err != nil {
		return run{}, fmt.Errorf("read the added lines: %w", err)
	}
	v := count.Assess(count.Input{Policy: local.Policy, Base: baseFacts, Head: headFacts, Added: added, Today: now})
	r.verdict = &v
	if o.Policy == "" && r.head == target && v.Status != result.StatusUnknown {
		state := repostate.Evaluate(repostate.Input{Policy: local.Policy, Head: headFacts, Today: now})
		r.repository = &state
	}
	return r, nil
}

// target finds the target branch, its commit and the base (steps 1 and 2).
// stopped is true when it could not, with the reason in r.
func (s Service) target(ctx context.Context, o Options, r *run) (ref, commit string, stopped bool, err error) {
	t, err := Base(ctx, s.Repository, o.Base, r.head)
	if err != nil {
		return "", "", false, err
	}
	if t.Base == "" {
		r.stop(reason{cause: result.CauseBase, what: t.What, why: whyCompare, kind: result.NextRestore, next: t.Next})
		return "", "", true, nil
	}
	r.base = t.Base
	return t.Ref, t.Commit, false, nil
}

// Target is the target branch of a change and the commit the change is
// compared with.
type Target struct {
	// Ref is the target branch: the ref asked for, else origin/HEAD.
	Ref string
	// Commit is the commit Ref names.
	Commit string
	// Base is the commit the change is compared with. Empty when there is
	// none: What says why and Next what to do.
	Base       string
	What, Next string
}

// emptyTree is git's empty tree: the base of the first commit of a
// repository. It is the SHA-1 id; a SHA-256 repository names its empty tree
// otherwise, which matters once archfit reads such repositories.
const emptyTree = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"

// Base finds the target branch and the base of a change (steps 1 and 2 of
// the package doc): ref, else origin/HEAD; then the merge base of head and
// the target, or head's first parent when head is the tip of the target, or
// emptyTree when that head is the first commit of a full clone.
// head is the HEAD commit, empty when HEAD names none. `archfit rules` with no
// argument lists the files changed against the same base. An error is a
// failure of the repository port.
func Base(ctx context.Context, repo Repository, ref, head string) (Target, error) {
	missing := func(what, next string) (Target, error) {
		return Target{Ref: ref, What: what, Next: next}, nil
	}
	if ref == "" {
		var ok bool
		var err error
		if ref, ok, err = repo.OriginHead(ctx); err != nil {
			return Target{}, fmt.Errorf("read origin/HEAD: %w", err)
		} else if !ok {
			return missing(whatNoTarget, nextBaseFlag)
		}
	}
	commit, ok, err := repo.Commit(ctx, ref)
	if err != nil {
		return Target{}, fmt.Errorf("resolve %s: %w", ref, err)
	}
	if !ok {
		return missing(fmt.Sprintf(whatNoCommit, ref), nextFetch)
	}
	if head == "" {
		return missing(whatNoHead, nextCommit)
	}
	var base string
	if head == commit {
		// HEAD is the tip of the target branch: the change is what HEAD adds
		// to its first parent. A HEAD behind the tip is compared with itself,
		// its merge base, so the commits it shares with the target add nothing.
		base, ok, err = repo.Parent(ctx, head)
		if err != nil {
			return Target{}, fmt.Errorf("read the parent of HEAD: %w", err)
		}
		if !ok {
			// A full clone holds every parent: HEAD is the first commit and
			// adds every file. A shallow clone only cut the parent.
			shallow, err := repo.Shallow(ctx)
			if err != nil {
				return Target{}, fmt.Errorf("read whether the clone is shallow: %w", err)
			}
			if shallow {
				return missing(fmt.Sprintf(whatNoParent, ref), nextUnshallow)
			}
			base = emptyTree
		}
	} else {
		base, ok, err = repo.MergeBase(ctx, head, commit)
		if err != nil {
			return Target{}, fmt.Errorf("find the merge base with %s: %w", ref, err)
		}
		if !ok {
			// A full clone holds all the history: the two share none, so
			// fetching more cannot help, and the target may be the wrong one.
			shallow, err := repo.Shallow(ctx)
			if err != nil {
				return Target{}, fmt.Errorf("read whether the clone is shallow: %w", err)
			}
			if shallow {
				return missing(fmt.Sprintf(whatNoBase, ref), nextUnshallow)
			}
			return missing(fmt.Sprintf(whatNoBase, ref), nextBaseFlag)
		}
	}
	return Target{Ref: ref, Commit: commit, Base: base}, nil
}

// compare compares the local policy with the target's (step 3). compared is
// true when the local policy is the target's; a stop leaves its reason in r.
func (s Service) compare(ctx context.Context, r *run, ref, commit string) (compared bool, err error) {
	t, err := s.Policies.Target(ctx, commit)
	if err != nil {
		return false, fmt.Errorf("read %s on %s: %w", PolicyPath, ref, err)
	}
	if !t.Found {
		r.notes = append(r.notes, fmt.Sprintf(noteNoPolicy, ref))
		return false, nil
	}
	r.target, r.differs = ref, t.Digest != r.digest
	switch {
	case t.Err != nil:
		r.stopLines(t.Err, fmt.Sprintf(whyTargetBad, ref), result.NextRestore, fmt.Sprintf(nextAskOwner, ref))
	case r.differs:
		moved, err := s.targetMoved(ctx, r, commit)
		if err != nil {
			return false, err
		}
		// A branch that edited the file must restore it; a branch the target
		// moved past only needs the target's policy, so it is not told that
		// only owners change the policy.
		why := reason{
			path: PolicyPath, cause: result.CausePolicy, what: fmt.Sprintf(whatDiffers, ref), why: whyDiffers,
			kind: result.NextRestore, next: fmt.Sprintf(nextRestore, ref),
		}
		if moved {
			why.what, why.why, why.next = fmt.Sprintf(whatMoved, ref), fmt.Sprintf(whyMoved, ref), fmt.Sprintf(nextMerge, ref)
		}
		r.stop(why)
	}
	return true, nil
}

// targetMoved reports whether a local policy differs from the target's only
// because the target changed it: HEAD is not the tip of the target, and the
// local file is the one at the merge base, absent there too or not. Merging
// the target brings the approved policy in. A branch or working tree that
// changed the file itself must restore it: a merge keeps that change.
func (s Service) targetMoved(ctx context.Context, r *run, commit string) (bool, error) {
	if r.head == commit {
		return false, nil
	}
	b, err := s.Policies.Target(ctx, r.base)
	if err != nil {
		return false, fmt.Errorf("read %s at the merge base: %w", PolicyPath, err)
	}
	digest := b.Digest
	if !b.Found {
		digest = resolved.Digest(nil)
	}
	return digest == r.digest, nil
}

func (r *run) stop(why reason) {
	r.reasons = append(r.reasons, why)
}

// stopLines stops with one reason per line of a policy error: the policy
// checks list every message, one per line.
func (r *run) stopLines(err error, why string, kind result.NextKind, next string) {
	for line := range strings.SplitSeq(err.Error(), "\n") {
		if line = strings.TrimSpace(line); line != "" {
			r.stop(reason{path: r.policyPath, cause: result.CausePolicy, what: line, why: why, kind: kind, next: next})
		}
	}
}
