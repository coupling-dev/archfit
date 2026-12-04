# Commands

This is the reference for the `archfit` CLI: each command's purpose, flags, output, and exit codes. `check`, `can`, `rules`, `request`, `report`, and `replay` need a version 1 `.archfit.yaml`; see [earlier policy versions](configuration.md#earlier-policy-versions) for older files. Bare `archfit` prints a usage error. For the work loop, see the [user guide](user-guide.md#work-on-a-change).

## Choose a command

| Task | Command |
| --- | --- |
| Check a change: pass, fail, or unknown | [`archfit check`](#check) |
| Ask whether a dependency or library may be used | [`archfit can <from> <to>`](#can-from-to) |
| Show the rules that apply | [`archfit rules [PATH... \| RULE] [--graph]`](#rules-path--rule) |
| Show the local result and available pull request status | [`archfit status`](#status) |
| Ask an owner to change the policy | [`archfit request -m "<why>" [--expires DATE]`](#request) |
| Set up advisory checks on GitHub | [`archfit setup`](#setup) |
| Write the first policy and agent instructions locally | [`archfit init`](#init) |
| See the state of the repository and its measurements | [`archfit report`](#report) |
| See how the last changes of the default branch fare under the policy | [`archfit replay [--last N]`](#replay) |
| Check tools and hooks, or install what is missing | [`archfit doctor`](#doctor) or `archfit doctor --fix` |

## Exit codes

| Code | `check` | `can` | Other commands |
| --- | --- | --- | --- |
| `0` | `pass` | yes | Done. `report`, `replay`, and `status` exit `0` whatever they show. `setup` exits `0` when it completes a step or waits for a person. A sent `request` prints its comment or issue URL. |
| `1` | `fail` | no | Not used. |
| `2` | `unknown`, wrong usage, or a tool error | `unknown`, wrong usage, or a tool error | Wrong usage or a tool error. A `request` that was not sent, or whose send outcome is unknown. A `setup` that stopped. A `doctor` that found an invalid tool, a policy that does not load, or no person as owner. |

`unknown` is not a pass: in CI, fail the job on every code except `0`. Unknown commands and flags exit `2`. A run interrupted by `SIGINT` or `SIGTERM` exits `2`: its output is incomplete. Diagnostics go to stderr; normal output goes to stdout. The hidden hooks use their harness's protocol; see [hook events](#hook-events).

## Command details

### `check`

`archfit check [flags]` gives the status of the change in the working tree: `pass`, `fail`, or `unknown`. If the policy is missing, run `archfit init`. The [user guide](user-guide.md#read-the-result) explains the record and the statuses.

```sh
archfit check
archfit check --base origin/main
archfit check --policy candidate.yaml
archfit check --format sarif > archfit.sarif
```

| Flag | Meaning |
| --- | --- |
| `--base <ref>` | The target branch. Default: the remote's default branch, `origin/HEAD`. |
| `--policy <file>` | Judge the change with this policy file instead of `.archfit.yaml`, and do not compare it with the policy of the target branch. A preview: nothing is kept for `archfit request`. A relative path is read from the directory of `-C`, else from the current directory. |
| `--format <name>` | `text` (default), `json`, or `sarif`. Give it once. |
| `--verbose` | Add the policy path and digest, and the engine version, after the status line. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

#### Target selection

1. The target branch is `--base`, else `origin/HEAD`. With neither, the status is `unknown` and the record says to pass `--base`. A CI checkout often has no `origin/HEAD`: see [other CI](user-guide.md#run-the-check-in-other-ci).
2. The base is the merge base of `HEAD` and the target branch. When `HEAD` is the tip of the target branch, the base is the first parent of `HEAD`: the change is the last commit. The first commit of a repository has no parent: its base is the empty tree, so the change is every file.
3. A clone without the base is `unknown`. In a shallow clone the record names `git fetch --unshallow`. In a full clone where `HEAD` and the target branch share no history, it names `--base`.

#### Policy protection

The policy on the target branch is the protected one. When `.archfit.yaml` differs from it, the status is `unknown`, and nothing else is checked. When the target branch has no `.archfit.yaml`, the check uses the local policy and says so on stderr.

When this branch changed `.archfit.yaml`, `next` restores the file:

```text
$ archfit check
.archfit.yaml: policy: differs from origin/main
  why: only owners change the policy
  next: git checkout origin/main -- .archfit.yaml
archfit: unknown, no verdict
```

When the branch's file is still the one at the merge base, an owner changed the policy on the target branch, and the record says so:

```text
.archfit.yaml: policy: changed on origin/main since this branch started
  why: the check uses the policy on origin/main
  next: git merge origin/main, then run archfit check again
```

To try a policy change before an owner merges it, use `--policy`. When no workflow in `.github/workflows/` has a step that uses `coupling-dev/archfit-action`, every result carries the line `policy: not protected` after the status line: the result is a local guide, not change control.

#### The run

1. The policy must fit the tree. A path glob that matches no file, or another policy error, is `unknown` with the message.
2. The check reads the base and the working tree and counts the errors of each. An error the change adds is `fail`; see [added or existing](configuration.md#added-or-existing) for how errors are counted.
3. An expired exception fails every change, and the status line ends with `(not from this change)`. See [exceptions](configuration.md#exceptions).
4. On a push (`HEAD` is the tip of the target branch) with a `pass` or `fail` status, the JSON result adds the state of the repository. See [JSON output](#json-output).

Repeated tool errors share a line with a path count and up to three examples. The JSON keeps each path.

Each run except a `--policy` preview keeps its JSON output and the git tree id of the working tree in `.archfit-cache/last.json`. `archfit request` reads it while the tree and `HEAD` are the same. The same tree, policy, engine version, and date give the same output.

### `can <from> <to>`

`archfit can <from> <to> [flags]` answers before you write code: may `<from>` depend on `<to>`? It applies the rules `check` applies to one new dependency: `graph`, `coupling`, `layers`, and the custom `deny` and `only` rules.

```text
$ archfit can pkg/tc pkg/util
pkg_tc -> pkg_util: graph: not an allowed dependency
  balance: 9/10 (min 7): contract, pkg_util is low
  next: archfit request -m "<why you need it>"
```

A use past the surface of the target names the surface and asks one question: should this package be part of the surface? This is the answer on archfit's own repository:

```text
$ archfit can internal/application/analysis.go internal/assessment/score
analysis-application -> assessment-repair: coupling: internal/assessment/score is past the surface
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  surface: internal/assessment/finding (public)
  next: use the surface, or: archfit request -m "<why score belongs to the surface>"
```

Use what the `surface:` line lists, or ask an owner to declare the package `public` or `model`. A use past the surface is never approved as it is: only the declaration changes.

Each side is a module name, a file or a directory relative to the repository root, or a Go import path that a `go.mod` of the checkout maps. `<to>` can also be a library, such as `github.com/spf13/cobra`. A module name as `<to>` means the public part of the module. A path that does not exist yet is judged by the module its glob gives.

| Answer | Exit | The record shows |
| --- | --- | --- |
| yes | `0` | The balance, when the two sides are different modules. |
| no | `1` | The rule, its `why` for a custom rule, `instead`, the balance, the surface for a use past it, and `next`. |
| unknown | `2` | A path in no module, or a question only a file can answer, and the command to run next. |

A directory is judged one file at a time, as `check` judges it. When its files answer differently, the answer is `unknown`.

The answer is approximate in two cases. It applies no exception, and it does not see a cycle that the new dependency would close. A `yes` can still fail `check` when the dependency closes a cycle, and a `no` can pass `check` when an exception that has not expired covers it.

`can` keeps its JSON answer in `.archfit-cache/last.json`, as `check` does, for `archfit request`.

| Flag | Meaning |
| --- | --- |
| `--format <name>` | `text` (default) or `json`. |
| `--verbose` | Add the policy path and digest, and the engine version. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

### `rules [PATH... | RULE]`

`archfit rules` shows the rules of `.archfit.yaml` in plain words. Paths are relative to the repository root.

| Form | Shows |
| --- | --- |
| `archfit rules` | The paths form for the files the change adds lines to, against the base `check` uses. |
| `archfit rules <path>...` | For each path: its module, the public part, volatility, layer, and allowed dependencies with the surface of each (its `public` and `model` globs), then the rules that apply with their modes and the exceptions that apply with their dates. A path in no module, a declared test, or a generated path says so. |
| `archfit rules <rule-id>` | One rule in full, with its exceptions. Built-in rule ids work too. |
| `archfit rules --graph` | The modules by layer, inner first, with their allowed dependencies. |

The notes of the policy are listed as "not checked". Dates show the days left, such as `2026-11-19 (9 days)`.

| Flag | Meaning |
| --- | --- |
| `--graph` | The module graph. It takes no path or rule id. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

### `status`

`archfit status` shows the local check and, when available, the pull request's current story. It is informational and exits `0`.

```text
$ archfit status
✓ change   ✗ check   ● ask #40   ○ answer   ○ policy   ○ re-check
request #40 waits for @your-github-login since 09:12 (about 1 minute of their time).
next: wait, or work on something else. The check runs again by itself when #40 is answered.
```

Without a pull request or GitHub access, status shows the local check. The local check counts only while the working tree is the one it ran on: run `archfit check` again after changing the tree.

| Flag | Meaning |
| --- | --- |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

### `request`

`archfit request -m "<why>" [--expires DATE] [flags]` asks an owner to change the policy. It takes the errors of the last `archfit check`, or the dependency of the last `archfit can` answer, from `.archfit-cache/last.json`, so you write only the reason. The output is used only while `HEAD` and the working tree are the ones it was produced on: after an edit **or a commit**, repeat the command that supplied the result, then retry the request. A completed GitHub check does not replace the local result.

Only an error whose `next` is `archfit request` joins the request: an error of a rule an owner may allow, or a use past the surface. An error that says `fix the code`, or `wait for an owner: #n`, does not.

A use past the surface asks one question: should its package be part of the surface? The printed request shows it on a `question:` line; the App asks the owner to declare the package `public` or `model`, or to reject the request.

With a GitHub remote, `archfit request` posts `/archfit request <why> [--expires DATE]` as a comment on the one open pull request for the current branch.

- The target repository is `origin`, or a configured GitHub `upstream` for a fork. The head uses the push remote's owner, falling back to the `origin` owner.
- Several matching pull requests means nothing is sent: the error names their numbers. A detached HEAD names no pull request: the error says so.
- When Git keeps no remote-tracking ref for the branch, as in a clone made with `--single-branch`, the request looks for the pull request by the branch's name on the push remote. It posts only when that pull request's head is the current commit; otherwise it names both commits and sends nothing, with `next: git push <push remote> HEAD:refs/heads/<branch>`.
- When the branch is not on GitHub at all, the error says the branch has no upstream branch, with `next: git push -u <push remote> HEAD`.

Without a pull request, only a request from `archfit can` opens an issue. Its body holds the request line and the `can` record; the App marks the numbers "as reported" until a pull request confirms them. With `check` output, nothing is opened: `no open pull request for <owner>:<branch>` and `next: open a pull request first`.

When a network error stops the lookup, the error is `could not reach GitHub: <cause>; nothing sent`. The cause never includes a URL or a token. When nothing reached GitHub for a request from `check` output, the last line is the comment that asks the same thing, to post on the pull request yourself:

```text
archfit: send the request: could not reach GitHub: tls: failed to verify certificate: x509: OSStatus -26276; nothing sent
or reply on the pull request: /archfit request netem needs the shared retry helper
```

Credentials are tried in order: `GH_TOKEN`, `GITHUB_TOKEN`, then `gh auth token`. No credentials means exit `2` and `next: gh auth login`. Tokens are never printed. Success exits `0` and prints the comment or issue URL. API errors exit `2` without printing a successful request or changing the last result. HTTP calls time out after 30 seconds. A POST is never retried; when the send outcome is unknown (for example, a lost connection after sending), check GitHub before trying again.

Without a GitHub remote, the request is printed and exits `2`; show it to an owner. The last line is `next: ask an owner`:

```text
$ archfit request -m "netem needs the shared retry helper"
pkg/tc/netem.go:12: graph: pkg_tc -> pkg_util
  balance: 9/10 (min 7): contract, pkg_util is low
request: netem needs the shared retry helper
next: ask an owner     (open a pull request first if there is none)
```

The request for a use past the surface, on archfit's own repository:

```text
$ archfit request -m "views needs the score of a seam"
internal/config/views.go:4: coupling: policy-config-adapter -> assessment-repair
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  question: should internal/assessment/score be part of the surface of assessment-repair?
request: views needs the score of a seam
policy: not protected
next: ask an owner     (open a pull request first if there is none)
```

| Flag | Meaning |
| --- | --- |
| `-m <why>` | The reason. Required. On a terminal, `archfit request` asks for it when `-m` is not given. Use one line of at most 500 characters. The reason must not end in `--expires` or `--expires <word>`: give the date with the flag. |
| `--expires <date>` | Ask for an exception until this day, `YYYY-MM-DD`: a date after today and after the `check`, at most 365 days ahead. Without it the request asks for a permanent change. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

`archfit request` exits `2` with the reason on stderr when there is no `check` or `can` output for this tree (the CLI needs a current local result, not the GitHub check), when the output is `pass` or has nothing an owner may allow (`nothing to ask`), when it is `unknown`, or when `-m` or `--expires` is wrong.

### `init`

`archfit init [flags]` sets up a repository locally. It writes what is missing and never changes a version 1 policy. It writes no workflow file: use [`setup`](#setup) to add the workflow and open the setup pull request.

| The repository has | `archfit init` |
| --- | --- |
| No `.archfit.yaml` | Writes a version 1 policy from the code: a module for each directory of code cut to two levels, such as `pkg/chaos` (for Python, below `src/`), with `paths` and `public` (the packages other modules use today); `depends_on` as the dependencies that exist; `tests` and `generated`; `owners` from the local GitHub identity; an `only` rule for network, process, or database code that only some modules use; and an exception for each error that exists today, so the first `check` passes when the evidence is complete. |
| Another `.archfit.yaml`, such as version 2 | Fails with the version error and changes nothing. Remove the file, then run `archfit init`. |
| A version 1 `.archfit.yaml` | Leaves it as it is. |

- `init` adds `.archfit-cache/` to the root `.gitignore`.
- A missing tool leaves a draft based on available evidence. The output lists unread paths with `not read:` and prints each install hint once.
- For the owner, init first uses the authenticated GitHub user. Otherwise it uses a GitHub noreply author email as an unverified login. If neither is available, it writes a placeholder and asks you to replace it. No origin remote is required. When the local identity is the only owner, init says once that owners approve requests, so the owner should not write most of the changes.
- New exceptions expire 90 days after the run. The final list names them as decisions for the owner, with modules that declare no public part and modules whose volatility defaults to high.
- It writes the five lines for agents between the `<!-- archfit:start -->` and `<!-- archfit:end -->` markers in `AGENTS.md`, and creates the file when it is missing. Text outside the markers stays as it is. A block that is already there stays as it is. Unbalanced markers stop `init` before it writes anything, with exit `2`.
- It installs the Claude Code and Codex repository hooks unless you pass `--no-hooks`. It leaves the git pre-commit hook alone. If it cannot install a hook, it reports why and keeps the repository setup.

```text
$ archfit init
wrote .archfit.yaml: 4 modules, 0 allowed dependencies, 0 rules, 1 exception
wrote AGENTS.md: the instruction block for agents
installed hooks: .claude/settings.json
installed hooks: .codex/hooks.json
  codex runs these hooks only after you trust them: start codex and approve the hooks
for the owner to decide:
  exception: duplication pkg_tc -> pkg_util until 2027-02-08
  module pkg_chaos: volatility not set; taken as high
  module pkg_runtime: volatility not set; taken as high
  module pkg_tc: volatility not set; taken as high
  module pkg_util: volatility not set; taken as high
next: read .archfit.yaml, then open a pull request with it
```

Read the policy before you open the pull request.

| Flag | Meaning |
| --- | --- |
| `--no-hooks` | Do not install the Claude Code and Codex hooks. Existing hooks stay in place. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

### `setup`

`archfit setup [flags]` starts pull request checks on GitHub. It creates a missing policy, so no separate `init` is needed. Start on the default branch of a checkout with a GitHub `origin`.

1. Run `archfit setup` to prepare the local draft. Setup creates a missing policy, writes the pinned workflow (see the [Action README](https://github.com/coupling-dev/archfit-action#workflow)) if needed, and installs missing repository hooks. A repeat run keeps the draft local. When the policy names no owner, `next:` asks you to put your GitHub login in `owners` in `.archfit.yaml`, and a `then:` line holds the publish command. Run bare setup again after you name the owner. When a file could not be read, a line after `next:` names the path and the step that fixes it, such as installing `ast-grep`; setup shows it only on the run that wrote the policy.
2. Review all listed paths, including any edits you made before setup. Run `archfit setup --publish` to commit the setup paths, push `archfit/setup`, and open or recover its pull request. If the draft is incomplete, run bare setup and review the files first.
3. Stay on the setup branch. Bare setup lists pending setup edits for review before reading pull request progress. On a clean pushed branch it reads progress even when you omitted hooks.

The App accepts uploads only from `.github/workflows/archfit.yaml`. If setup finds a committed Archfit workflow at another path, it stops and names both paths. Review and move that workflow yourself: setup does not move or overwrite it.

| Stage | Next action |
| --- | --- |
| Stopped before the push | Refresh workflow permission with `gh auth refresh -s workflow`, then retry publication. |
| Pushed branch, no pull request | Rerun with `--publish`, or open the printed compare link. Manual publication can use the body saved by `--publish` at `.archfit-cache/setup-pull-request.md`. |
| Open pull request, no App check on its current head | Confirm the repository's App access using the install link. Check the workflow run and rerun it if needed. A missing check does not tell whether the App is installed. |
| App check in progress | Wait for the current-head check and run bare setup again. |
| Local setup branch is behind or has diverged | Sync it with `origin/archfit/setup`, then run bare setup. |
| Pull request head differs from the validated setup commit | Run setup again to refresh the branch and the pull request head. |
| App check requires review | Open the linked checks and read the current commit's `archfit/gate` result, including any request for a fresh run. Review **Files changed** before deciding whether to merge. |
| Advisory checks on | The default branch has the policy and workflow. A policy owner can open the App to approve the first policy. |
| Required checks on | A repository administrator verifies that a branch ruleset requires `archfit/gate`. |

After writing a new policy, setup shows how it would judge up to 30 recent first-parent changes, as [`replay`](#replay) does, and puts the counts in the first setup pull request body. It uses the local remote-tracking default branch, fetches no pull request labels, starts no CI, and stops after 60 seconds. If the local ref is unavailable, run `archfit replay` later. The replay line names up to three changes to show an owner, newest first, each with the status an owner would see, for example `1 to show an owner (#1: unknown)`. It takes the pull request number from the commit subject (`(#12)` or `Merge pull request #12`), or else names the short commit id.

- Before a commit, setup runs the check against the remote default branch. A `fail` does not stop setup. An `unknown` stops setup before the commit and shows the check's next step.
- Publication lists the files in the setup commit. Pass `--no-hooks` before committing to leave out hook settings. If the setup branch already has a commit with those settings, publication with `--no-hooks` stops.
- A candidate build, which pins the Action by commit, adds one sentence to the pull request body that explains its `# candidate` pin.
- Setup says whether the local engine matches the workflow pin only when it can tell; [`doctor`](#doctor) also reports when it cannot.
- SSH pushes use the SSH key and do not need the `gh` `workflow` scope. When `gh` does not report classic scopes, setup attempts the push and reports a permission error if Git rejects it.
- Without a signed-in `gh`, `--publish` still pushes with Git. Use the compare link and saved body to open the pull request. If publication stopped before saving the body, rerun the printed `--publish` command. Once the pull request is open, follow the App installation link and read `archfit/gate` under **Checks**.
- When `gh` cannot reach GitHub (a network or TLS error, or no answer within 30 seconds), setup says `could not reach GitHub` with the cause, not that `gh` is not signed in. The cause never includes the request URL or a response body; an HTTP answer other than 401 shows only its status.
- After the merge, setup reads the default branch first, so a leftover `archfit/setup` branch does not stop it. A later run does not push an unchanged branch. When setup can detect a merged policy and workflow, it works without `gh`.

Follow the single `next:` line to continue.

| Flag | Meaning |
| --- | --- |
| `--publish` | Commit the reviewed setup files, push `archfit/setup`, and open its pull request. |
| `--no-hooks` | Do not install the Claude Code and Codex hooks. Use it on both runs. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

Setup keeps `--no-hooks` and `-C` in the commands it prints next.

### `report`

`archfit report [flags]` gives owners the repository-wide picture. It decides nothing and never runs on the path of `check`. A policy that does not fit the tree, such as a path glob that matches no file, or a version 2 policy, stops the report with exit `2`.

| Flag | Meaning |
| --- | --- |
| `--format <name>` | `text` (default) or `json`. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

#### Repository state

The report first judges the whole working tree with the rules and exceptions of `.archfit.yaml` on today's date. The state is one of:

| State | Meaning |
| --- | --- |
| `clean` | No error outside the exceptions. |
| `drift` | An error exists that no exception covers. The report lists each one. |
| `expired` | An exception passed its date and the code still breaks the rule. Every change fails until an owner extends the exception or the code is fixed. |

The state judges rule errors only. The measurements below it describe the tree and never change it: a report can say `repository: clean` and still show a `critical` measurement, such as `unbalanced_edge`. Only the rules decide a change.

Beside the state, the report lists the places the check could not read (the state does not cover them), the exceptions within 14 days of their date, the rules nothing checks, and the balance of each allowed dependency. Then come the measurements. A tool whose evidence is partial or timed out, or that the code needs and is not installed, is listed first under `evidence not complete:`: a measurement it feeds can show a zero that was not measured.

An example, with illustrative module names and numbers:

```text
$ archfit report
repository: drift, 1 error no exception covers
pkg/tc/netem.go:12: graph: pkg_tc -> pkg_util is not an allowed dependency
  why: a new dependency between modules needs an owner
  balance: 9/10 (min 7)
exceptions close to their date:
  duplication pkg_tc -> pkg_util: 2026-11-19 (9 days)
not checked:
  keep-docs: Each module has a README.
allowed dependencies:
  pkg_chaos -> pkg_runtime: 9/10 (min 7)
measurements:
  cycle: 0 import cycles (strong)
policy: not protected
```

#### Dimensions

The architecture state has nine dimensions. Each is `measured`, `partial`, or `unmeasured` from its required evidence: the status describes completeness, not quality. A missing fact is not a zero. See [evidence rules](architecture.md#evidence-rules) for the promotion rule and the facts each dimension needs.

| Dimension | Claim |
| --- | --- |
| `intent` | Declared modules and layers. Rule errors are in `repository`. |
| `structure` | Dependencies, direction, module placement, and cycles. |
| `modularity` | Boundary shape, cohesion, hubs, and encapsulation. |
| `coupling` | Strength, distance, volatility, and balanced coupling evidence. |
| `change_locality` | Always `unmeasured`: the report collects no co-change history. |
| `complexity` | Declared-module dependency depth, and module fan-in and fan-out percentiles. Function-size metrics are diagnostic and do not decide completeness. |
| `testability` | Supplied execution coverage attributed to declared modules: covered and total units. See [supplied test coverage](languages.md#supplied-test-coverage). |
| `operations` | Declared owners and deploy units, with independent evidence. |
| `drift` | Always `unmeasured`: the report reads no stored architecture state. |

#### Report metrics

| Metric | Value | Meaning |
| --- | --- | --- |
| `unbalanced_edge` (`unbalanced_edge.v3`) | Count. Higher is worse. | Intrusive edges across a module boundary into high volatility, counted over the whole tree. The text says `new high-risk unbalanced edges`, but the report has no stored reference to tell new from old. External systems do not count. Zero is strong; one or more is critical. `n/a` when intrusive cross-module candidates exist but none has known volatility. |
| `cycle` (`cycle.v1`) | Count. Higher is worse. | Strongly connected dependency components. A cycle built only from Rust edges (inside a crate) or only from .NET edges (inside a project) is `poor`: the language permits it. Any other cycle is `critical`. The built-in `cycle` rule checks declared-module cycles separately. |
| `encapsulation` (`encapsulation.v2`) | Ratio 0 to 1. Lower is worse. | Contract edges divided by contract plus intrusive edges across module boundaries. Other strengths and unknown edges do not count. `n/a` when no cross-boundary edge is classified as contract or intrusive. Compiler-enforced exports alone do not earn a perfect score. |
| `coverage` (`coverage.v1`) | Ratio 0 to 1. Higher is better. | Analyzer coverage, not test coverage: extracted files divided by applicable files. `n/a` when no applicable files contribute. Confidence is high at up to 5% unresolved files, medium at up to 20%, and low above that. |

A metric with no signal reports `n/a`, not a clean zero. Metrics do not change the check result. See [optional analyzers](configuration.md#optional-analyzers) for the tools that feed them.

#### Diagnostic metrics

| Metric | Value | Meaning |
| --- | --- | --- |
| `coupling_balance` (`bc_score.v7`) | 0 to 100. Higher is better. | The mean balance of scored cross-module coupling facts, rescaled from 1-10 to 0-100. It does not gate. See [the balance formula](coupling.md#balance-formula). |
| `blast_radius` (`blast_radius.v2`) | Count of hubs | Modules that at least 30% of the other declared modules can reach. It shows impact concentration, not a defect. `n/a` without a useful multi-module graph. |

`coupling_balance` bands are `critical` (0-20), `poor` (21-40), `mixed` (41-60), `serviceable` (61-80), and `strong` (81-100). They do not apply to the dimensions. Its confidence comes from the scored share of module and declared-external facts: at least 80% is high, 50-79% is medium, and less is low. Fewer than five scored facts or fewer than three connected modules rule out high confidence; zero scored facts give `n/a`. Critical edges cap the value at 60. Distributed-monolith edges cap it at 40 when they reach at least 5% of scored and abstained facts. Low confidence caps the band at `mixed`. `raw_value` and `cap_applied` show the uncapped value and the cap.

For the other metrics, high, medium, and low confidence cap the band at `strong`, `serviceable`, and `mixed`. A cap never raises a band.

#### No stored reference

The report measures one tree. It reads no stored reference: it has no deltas, no metric ratchets, no seam gate, and no accepted findings. Its identity keeps the policy digest, policy ref, base commit, head tree digest, and engine version when known; a policy digest identifies policy bytes, not evidence completeness. Comparison belongs to `check`, which counts errors on the merge base and the head in one run.

#### Report JSON

`--format json` writes the `archfit.architecture-state.v2` document of [`archfit.report.schema.json`](../archfit.report.schema.json). Its `repository` object holds `state`, `drift` and `expired` (the errors, in the fields of the record), `expiring`, `not_checked` (the notes), `balances` (each allowed dependency), `unread`, and `protected`. A reader that shows `state` shows `unread` beside it. Exceptions affect repository errors, not the measurements.

The `evidence` object holds the declared scope, a bounded snapshot, component origins, observed module pairs, and a connascence summary:

- The report reads the policy bytes once. When the policy at the start or end of the run differs from them, the policy binding is `mismatch` and the snapshot is `changed`.
- The snapshot hashes a bounded, named subset of source and build inputs before and after analysis. A stable snapshot does not prove isolation or cover every ignored or external build input. Missing files, limits, symlinks, and unavailable Git facts stay unknown.
- Module pairs group retained edges; they are not discovered interfaces. The interface inventory stays unknown, which is not empty. Pair counts cover seam-eligible edges; connascence counts all retained edges.
- Component origins tell assertions, derived values, assumptions, and unknowns apart. A policy assertion is not authenticated owner approval.

### `replay`

`archfit replay [--last N]` runs the policy over the last `N` changes of the default branch, to show how many would have passed and how many would have needed an owner. It decides nothing about the working tree. It exits `0` when it ran, and `2` on wrong usage, a missing or invalid policy, no default branch, or a tool error.

The changes are the first-parent commits of the default branch that `origin/HEAD` names, as this clone holds them. Archfit fetches nothing. A merge commit and a squash merge are one change each. A pull request merged by rebase shows as several changes, and the output says so when no change in the list is a merge commit. Each change is checked against its first parent, in a temporary worktree that is removed afterwards. The working tree, the index, `git worktree list`, and `.archfit-cache/last.json` stay as they were.

Every change is judged under the policy file of the working tree, not the policy the change had. A policy edit you have not committed counts.

| Class | Meaning |
| --- | --- |
| passed | The status of the change is `pass`. |
| would have needed an owner | The status is `fail` and an error says `archfit request`: only an owner can allow it. |
| to look at first | Everything else: a `fail` that only says to fix the code, `unknown`, a change with no parent in this clone, or a check that could not run. Missing evidence is never counted as a pass. |

When `gh` is signed in, it only labels a change with its pull request number and title. The counts are the same without it.

An example for a repository where some changes would have needed an owner. The numbers are illustrative:

```text
$ archfit replay --last 30
replay: 30 merged pull requests read: 22 passed, 5 would have needed an owner, 3 to look at first
source: first-parent history of origin/main, read locally; each change against its first parent, under the current policy
would have needed an owner, for example:
  #431 Add the tc shaper: pkg_tc -> pkg_util is not an allowed dependency
```

A shallow clone holds fewer changes than asked for: its oldest change has no parent, so it counts under "to look at first", and the output adds `incomplete history` and the command that fetches the rest. Text is the only output form. A run you interrupt with `SIGINT` prints how many changes it read (`replay: stopped, 14 of 30 read`) and exits `2`; the change being read is not counted.

| Flag | Meaning |
| --- | --- |
| `--last <N>` | How many changes to read. Default 30. |
| `-C, --directory <dir>` | Run in `<dir>` instead of the current directory. |

### `doctor`

`archfit doctor [flags]` checks this checkout: the tools archfit uses, the workflow pin, the hooks of the agent loop, and the policy owners. `--fix` installs the hooks and the toolchains archfit can install. Run it from inside the checkout: it has no `-C` flag.

The text report lists tools for languages found in the checkout; the JSON format lists all known tools. The tools come in two groups:

| Group | Tools | Without the tool |
| --- | --- | --- |
| Needed for the check | `git` for every language. `ast-grep` for TypeScript, JavaScript and Python imports, and for the literals of every language but Go. `cargo` for Rust. `dotnet` for C#. | The check is `unknown` for the code it cannot read. |
| Optional, for the report | `go`, `cargo-modules`, `archfit-roslyn` | `report` measures less. The check never runs these tools. |

A Go repository needs only `git`. Each row shows the tool, its status (`ok`, `missing`, or `invalid`), the languages that use it, and its path or install hint; see [install analyzers](languages.md#install-analyzers). For .NET, doctor prints the SDK and helper versions that the current directory's `global.json` selects, and fails when that pin cannot be satisfied.

Doctor checks the workflow pin from the Action step's trailing version comment, such as `# v0.10.4`. A missing or conflicting comment gives "cannot tell". Doctor does not fetch the version.

After the tools, doctor shows the hooks. For each harness (Claude Code, Codex, git), it shows whether the harness is here and whether each archfit hook is `active`, or `inactive` with the reason: not installed; for Claude Code, `disableAllHooks` in `.claude/settings.json` or `.claude/settings.local.json`; for Codex, not trusted yet. Codex keeps hook trust in `~/.codex/config.toml` (`CODEX_HOME`). Doctor cannot recompute the trusted hash, so a trusted Codex hook is `active (hash not verified)`. When git ignores the settings file of a harness it found, doctor warns: other checkouts and worktrees do not get its hooks. A tracked settings file reaches every clone. Doctor also reports the Claude Code plugin as `disabled`, `absent`, or `unknown`; an enabled, installed plugin is `unknown`, because managed restrictions and session loading cannot be read from the installation records. Then doctor shows the target branch, the scope of the check, and whether a policy file differs from the target.

Doctor checks whether the policy names a person as an owner. A placeholder or an organization-only list fails the text check with `next: put a person's GitHub login in owners in .archfit.yaml`. Without GitHub access, doctor says it cannot verify the owner. The JSON report does not include this check.

`doctor --fix` writes the hooks of each harness it finds, at the root of the repository. The [hook events](#hook-events) list what each hook runs.

| Harness | Found when | File |
| --- | --- | --- |
| Claude Code | `.claude/` is in the repository, or `claude` is on `PATH` | `.claude/settings.json` |
| Codex | `codex` is on `PATH`, or `CODEX_HOME` (default `~/.codex`) exists | `.codex/hooks.json` |
| git | the directory is in a git repository | `pre-commit` in the hooks directory git uses (`core.hooksPath` when set) |

- It keeps every other setting and hook in a settings file and replaces its own earlier entries, so a second run changes nothing.
- It never replaces a pre-commit hook that archfit did not write, and never writes into a hooks directory outside the repository, such as a global `core.hooksPath`: it prints a warning with the line to add to that hook.
- The hooks read `.archfit.yaml` at the repository root; doctor warns when it does not exist. Codex runs the hooks only after you trust them.
- Outside a git repository, `--fix` writes no hook and says so.
- After the hooks, `--fix` installs the analyzer toolchains archfit can install; `--hooks-only` stops after the hooks. A failed toolchain install keeps the hooks and makes doctor exit `2`. .NET has no automatic install.

| Flag | Meaning |
| --- | --- |
| `--fix` | Install the hooks of the harnesses found here, and the missing toolchains archfit can install. `--install` is an alias. |
| `--lang <name>` | Limit the toolchain install to `go`, `ts`, `py`, or `rust`. Repeatable. Default: all. |
| `--hooks-only` | With `--fix`: write the hooks only; the toolchains are left as they are. |
| `-n, --dry-run` | With `--fix`: print the install commands and the hook files, and change nothing. |
| `--format <name>` | `text` (default) or `json`. `json` prints the tool rows and the hooks as `archfit.doctor.v1`, with the hooks under `agent_loop` and the plugin under `claude_plugin`. Each tool row has `group` (`check` or `report`), `languages` (absent: every language), and `status` (`ok`, `missing`, or `invalid` with its `error`). A harness whose settings file git ignores has `ignored: true`. `json` cannot be combined with `--fix`. |

An `invalid` tool or a policy that fails to load fails `doctor` in both formats, after the full report.

## Hook events

`archfit hook run <event> [--harness claude|codex]` is what the installed hooks call; it is not a setup command. `--harness` defaults to `claude`; both harnesses use the same protocol. Every hook reads `.archfit.yaml` at the repository root, as `check` does. The first three events read the hook event (`session_id`, `cwd`, `hook_event_name`, `stop_hook_active`) on stdin and keep the session in `.archfit-cache/session/<session_id>.json`.

| Event | Claude Code | Codex | What it does |
| --- | --- | --- | --- |
| `session-start` | `SessionStart` | `SessionStart` | Records `HEAD` as the session base. Prints the five lines that `init` writes for agents. Never stops. |
| `post-tool-use` | `PostToolUse` after `Edit`, `Write`, `MultiEdit`, `NotebookEdit`, `Bash` | `PostToolUse` after `apply_patch`, `Bash` | When the working tree changed, asks `can` about each import on a line added since the session base. A `no` exits `2` with the file, the line, and the record of `can`. An error that an exception covers is left out. Each `no` is shown once while it stays, and the first one is stored for `archfit request`. A `yes` or an `unknown` is silent. |
| `stop` | `Stop`, `SubagentStop` | `Stop` | Runs `check`. A `fail` stops the agent once, with the record. The same errors do not stop it again until a stop passes or gives `unknown`. A `SubagentStop` is stopped once and never uses up the stop of the main agent. An `unknown` shows the record and does not stop. |
| `pre-commit` | — | — | Runs `check` on the staged content against `HEAD`. A `fail` (an added error, or an exception past its date) stops the commit with the record. An `unknown` shows the record. |

The hooks read changes with git, never from the tool payload, so an edit made through a shell command counts. They ignore their own writes under `.archfit-cache/`. A hook that fails for its own reasons (no git repository, a git error) shows why and never stops the agent or the commit. The `post-tool-use` hook answers as `can` does: it does not see a cycle the import would close. The `stop` hook runs `check`, which sees it.

`pre-commit` reads the index that `GIT_INDEX_FILE` names, else the repository's index. To install or repair the hooks, run [`archfit doctor --fix`](#doctor). For the setup how-to, see [hooks](user-guide.md#hooks).

## JSON output

`check --format json` writes one JSON document, `archfit.result.v1`, described by [`archfit.result.schema.json`](../archfit.result.schema.json). It holds the same facts as the record, in the same order. An agent needs no JSON to act: the format is for scripts and for the upload to the App.

| Field | Meaning |
| --- | --- |
| `schema` | `archfit.result.v1`. |
| `status` | `pass`, `fail`, `waiting`, or `unknown`. The App sets `waiting`; the CLI never writes it. |
| `summary` | The status line of the record. |
| `errors[]` | The errors in record order. |
| `unknown[]` | The reasons for `unknown`: `path`, `line`, `cause` (`policy`, `base`, `tool`, `import`), `what`, `why`, `next`. |
| `repository` | The state of the repository, on a push only. See below. |
| `policy` | `path`, `digest`, `protected`, `differs` (the local file differs from the target's), and `target` (the branch it was compared with). |
| `base`, `head` | The commits compared. For the first commit of a repository, `base` is git's empty tree, a tree id, not a commit. |
| `date` | The date the exceptions were judged on, `YYYY-MM-DD`. |
| `engine` | The archfit version. |

Each error has:

| Field | Meaning |
| --- | --- |
| `path`, `line` | Where. An expired exception has `.archfit.yaml` and no line. |
| `rule` | The rule id, or `exception` for an expired exception. |
| `what`, `why`, `instead` | As in the record. |
| `balance` | `value` and `min`, for a rule about coupling, with the two inputs of the value: `strength` and `volatility`. `strength` is `contract` for a use of the target's public part, `model` for a use of its model part, and `intrusive` for a use past its surface. `volatility` is the target's declared volatility. |
| `surface` | `public` and `model`: the declared surface of the target module, for a coupling error of a use past it. Either list may be empty. |
| `package` | For a coupling error of a use past the surface: the path past it, the package or file an owner may declare `public` or `model`. |
| `next` | `kind` and `text`, and `note` when there is one. `kind` is `fix`, `command` (an error of an `ask` rule, or a use past the surface), `wait`, or `restore`. |
| `from`, `to` | The modules. |
| `key` | The rule, the modules, and the symbol the error is counted by. |
| `from_change` | `false` for an expired exception that another change added. |
| `exception` | For an expired exception: the `rule` it covers and the date it `expires`. |

On a push, the result also has a `repository` object: the whole working tree, judged on its own with the exceptions on `date`. In CI the working tree is the tree of `HEAD`. A push is a run where `HEAD` is the tip of the target branch and the status is `pass` or `fail`.

| Field | Meaning |
| --- | --- |
| `state` | `clean`, `drift`, or `expired`, as in the [report](#repository-state). |
| `drift[]` | The errors that no exception covers, in the fields of an error, each with `from_change: false` and the next step `fix the code, or ask an owner to add an exception`. `archfit request` asks only for what a change adds. |
| `expiring[]` | The exceptions within 14 days of their date that still cover an error: `rule`, `from`, `to`, `expires` (the last day it holds), `why`. |
| `unread[]` | The places the check could not read, which `state` does not cover: `path`, `line`, `reason`, `fix`. A reader that shows `state` shows `unread` beside it. |

An expired exception is not in `repository`: `errors[]` lists it, as on every run. The state does not change the status: drift that the change did not add still gives `pass`. A pull-request run has no `repository`. A push also has none when its status is `unknown`, when a later push moved the tip before the run read it, or when it is a `--policy` preview. A missing `repository` means "no state", never `clean`.

`can --format json` writes `archfit.can.v1`, in the same schema file: `from`, `to`, `answer` (`yes`, `no`, `unknown`), `rule`, `what`, `why`, `instead`, `balance`, `surface`, `package`, `next`, `policy`, `head`, `date`, and `engine`.

For the report JSON, see [report JSON](#report-json). For the doctor JSON, see [`doctor`](#doctor).

## SARIF output

`check --format sarif` writes a SARIF 2.1.0 log for code scanning. Each error is one result with level `error`, the rule id, and the location. Its message holds the lines of the record: what, then why, instead, balance, and next. A reason for `unknown` is a tool notification, not a result, and an `unknown` status is an execution that did not succeed. A pass has no result.

## Version and help

Every command accepts `-h, --help`. The top-level command accepts `-v, --version`.
