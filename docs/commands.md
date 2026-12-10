# Commands

This page is the reference for the `archfit` CLI. It gives the purpose, syntax, flags, output, and exit codes of each command. To learn the work loop, read the [user guide](user-guide.md#work-on-a-change). To read a result record, see [Read the result](user-guide.md#read-the-result).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/commands-map-dark.svg">
    <img src="assets/commands-map-light.svg" alt="Once for each repository, you run archfit setup for GitHub checks, or archfit init for a local policy. Then you run archfit doctor --fix to install the tools and hooks. For each change, you run rules, then can, then you edit the code, then check. A pass means you are done. A fail or an unknown gives a next line. You fix the code, or you run request to ask an owner, and then status. Owners run report, replay, and rules --graph at any time." width="900">
  </picture>
</p>

## Command summary

| Command | Use it to | Exit codes |
| --- | --- | --- |
| [`check`](#check) | Get the status of the change: `pass`, `fail`, or `unknown`. | `0` `1` `2` |
| [`can`](#can) | Ask if a dependency is allowed, before you write the code. | `0` `1` `2` |
| [`rules`](#rules) | See the rules for paths, for the change, or one rule in full. | `0` `2` |
| [`status`](#status) | See the local result and the state of the pull request. | `0` |
| [`request`](#request) | Ask an owner to change the policy. | `0` `2` |
| [`init`](#init) | Write a first policy, the agent lines, and the hooks. Local only. | `0` `2` |
| [`setup`](#setup) | Start pull request checks on GitHub. | `0` `2` |
| [`report`](#report) | See the state of the whole repository and its measurements. | `0` `2` |
| [`replay`](#replay) | Judge the last changes of the default branch under the current policy. | `0` `2` |
| [`doctor`](#doctor) | Check the tools and hooks. With `--fix`, install them. | `0` `2` |
| [`hook run`](#hook-events) | Run one hook event. The installed hooks, or the hook system of another harness, call it. | Hook protocol |

`check`, `can`, `rules`, `request`, `report`, and `replay` read a version 1 `.archfit.yaml` at the repository root. For an older file, see [earlier policy versions](configuration.md#earlier-policy-versions).

## Conventions

### Exit codes

| Code | `check` | `can` | Other commands |
| --- | --- | --- | --- |
| `0` | `pass` | yes | Done. |
| `1` | `fail` | no | Not used. |
| `2` | `unknown` | `unknown` | Not done. Each command gives its causes. |

- Exit `2` also means wrong usage, a tool error, or an interrupt (`SIGINT` or `SIGTERM`). The output of an interrupted run is not complete.
- `unknown` is not a pass. In CI, fail the job on every code except `0`.
- `report` and `status` exit `0` whatever they show. `report` exits `2` when the policy is missing or not valid.

### Common flags

| Flag | Meaning |
| --- | --- |
| `-C, --directory <dir>` | Run in `<dir>`, not in the current directory. All commands have it, except `doctor`. |
| `--format <name>` | The output form. The default is `text`. Each command lists its forms. |
| `--verbose` | `check` and `can` only: add the policy path, the policy digest, and the engine version. |
| `-h, --help` | Show the help of the command. |
| `-v, --version` | Show the engine version. |

The record goes to stdout. Progress, notes, and tool errors go to stderr. `archfit` with no command is wrong usage.

### Files

| Path | Written by | Read by |
| --- | --- | --- |
| `.archfit.yaml` | `init`, `setup`, and owners | All commands |
| `.archfit-cache/last.json` | `check` and `can`. A `--policy` preview writes nothing. | `request` and `status` |
| `.archfit-cache/session/<id>.json` | The hooks | The hooks |
| `AGENTS.md`, between the archfit markers | `init` and `setup` | Agents |

## `check`

Give the status of the change in the working tree: `pass`, `fail`, or `unknown`.

```sh
archfit check [--base <ref>] [--policy <file>] [--format text|json|sarif] [--verbose] [-C <dir>]
```

```sh
archfit check                                  # compare with origin/HEAD
archfit check --base origin/main               # name the target branch
archfit check --policy candidate.yaml          # preview a policy change
archfit check --format sarif > archfit.sarif   # for code scanning
```

| Flag | Default | Meaning |
| --- | --- | --- |
| `--base <ref>` | `origin/HEAD` | The target branch. |
| `--policy <file>` | `.archfit.yaml` | Judge the change with this file. This is a preview: `check` does not compare the file with the policy of the target branch, and keeps nothing for `request`. A relative path starts at `-C`, or else at the current directory. |
| `--format <name>` | `text` | `text`, `json` ([JSON output](#json-output)), or `sarif` ([SARIF output](#sarif-output)). Give it one time only. |

For the output, see [Read the result](user-guide.md#read-the-result).

### The base of the change

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/commands-check-base-dark.svg">
    <img src="assets/commands-check-base-light.svg" alt="The check compares HEAD with a base. On a feature branch, the base is the merge base of HEAD and the target branch. On the tip of the target branch, the base is the first parent of HEAD, so the change is the last commit. On the first commit, the base is the empty tree, so the change is every file. Uncommitted edits are part of the change in all three cases." width="900">
  </picture>
</p>

1. The target branch is `--base`, or else `origin/HEAD`. If neither exists, the status is `unknown` and `next:` says to give `--base`. A CI checkout often has no `origin/HEAD`. See [Run the check in other CI](user-guide.md#run-the-check-in-other-ci).
2. The base is one of the three cases above.
3. If the clone does not have the base, the status is `unknown`. In a shallow clone, `next:` is `git fetch --unshallow`. If `HEAD` and the target branch share no history, `next:` names `--base`.

### What `check` compares

- **The policy.** The policy on the target branch is the protected policy. If the local `.archfit.yaml` is different, the status is `unknown` and `check` does nothing more. See [Policy differs from the target](user-guide.md#policy-differs-from-the-target). If the target branch has no `.archfit.yaml`, `check` uses the local file and writes a note on stderr.
- **The tree.** The policy must fit the tree. A path glob that matches no file, or another policy error, gives `unknown`.
- **The errors.** `check` counts the errors in the base and in the working tree. An error that the change adds gives `fail`. See [Added or existing](configuration.md#added-or-existing).
- **The exceptions.** An expired exception makes every change `fail`. See [Exceptions](configuration.md#exceptions).

On a push, the JSON output also gives the state of the whole repository. A push is a run where `HEAD` is the tip of the target branch and the status is `pass` or `fail`. A repeated tool error is one line, with a path count and three examples or fewer. The JSON keeps each path.

## `can`

Ask before you write code: can `<from>` depend on `<to>`?

```sh
archfit can <from> <to> [--format text|json] [--verbose] [-C <dir>]
```

Each side is a module name, a file, a directory, or a Go import path that a `go.mod` of the checkout maps. Paths are relative to the repository root. `<to>` can also be a library, such as `github.com/spf13/cobra`. A module name as `<to>` means the public part of that module. For a path that does not exist yet, `can` uses the module that its glob gives.

These answers come from the archfit repository:

```text
$ archfit can cmd/archfit internal/application
cli-composition -> analysis-application: yes
  balance: 9/10 (min 7): contract, analysis-application is medium

$ archfit can internal/config/views.go internal/assessment/score
policy-config-adapter -> assessment-repair: coupling: internal/assessment/score is past the surface
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  surface: internal/assessment/finding (public)
  next: use the surface, or: archfit request -m "<why score belongs to the surface>"

$ archfit can internal/assessment internal/adapter
assessment-repair -> internal/adapter: unknown: internal/adapter is in no module
  next: archfit rules internal/adapter
```

| Answer | Exit | The record shows |
| --- | --- | --- |
| yes | `0` | The balance, if the two sides are in different modules. |
| no | `1` | The rule, its `why` and `instead`, the balance, the surface for a use past it, and `next`. |
| unknown | `2` | The cause, such as a path in no module, and the next command. |

- `can` applies the rules that `check` applies to one new dependency: `graph`, `coupling`, `layers`, and the custom `deny` and `only` rules.
- `can` judges a directory one file at a time. If the files give different answers, the answer is `unknown`.
- The answer applies no exception, and it does not see a cycle that the new dependency closes. Thus a `yes` can still fail `check`, and a `no` can pass it. Run `check` for the status.
- A use past the surface is never approved as it is. Use the surface, or ask an owner to declare the package `public` or `model`. See [The `coupling` rule](coupling.md#the-coupling-rule).
- `can` keeps its answer in `.archfit-cache/last.json` for `request`.

## `rules`

Show the rules of `.archfit.yaml` in plain words. Paths are relative to the repository root.

```sh
archfit rules [<path>... | <rule-id>] [-C <dir>]
archfit rules --graph [-C <dir>]
```

| Form | Shows |
| --- | --- |
| `archfit rules` | The rules for each file that the change adds lines to. The base is the base of `check`. |
| `archfit rules <path>...` | For each path: its module, public part, volatility, layer, allowed dependencies with their surface, the rules with their modes, and the exceptions with their dates. |
| `archfit rules <rule-id>` | One rule in full, with its exceptions. Built-in rule ids work too. |
| `archfit rules --graph` | The modules by layer, inner layer first, with their allowed dependencies. |

This output comes from the archfit repository, with lines removed:

```text
$ archfit rules internal/config/views.go
internal/config/views.go: module policy-config-adapter
  public: internal/config/policyfile, internal/config
  volatility: high (subdomain supporting)
  layer: adapter
  allowed dependencies: analysis-application, analysis-scope, architecture-policy, …
  rules that apply:
    graph: a dependency between two modules must be an allowed dependency (ask: an owner may approve)
    cycle: no new cycle between modules (deny: fix the code)
    …
  exceptions:
    coupling policy-config-adapter -> evidence-adapters: 2027-02-18 (76 days)
      why: Existing dependency from internal/config/projection.go:14 reaches a non-public package; retain until that boundary changes.
```

- A path in no module, a declared test, or a generated path says so.
- The notes of the policy show as `not checked`.
- `--graph` takes no path and no rule id.

## `status`

Show the local result and, if available, the state of the pull request. `status` always exits `0`.

```sh
archfit status [-C <dir>]
```

```text
$ archfit status
✓ change   ✗ check   ● ask #40   ○ answer   ○ policy   ○ re-check
request #40 waits for @owner-login since 09:12 (about 1 minute of their time).
next: nothing to do now; an owner answers #40.
```

Each step has a mark: `✓` done, `✗` failed, `●` in progress, `○` not started.

- Without a pull request or GitHub access, `status` shows the local result only: `✓ change   ✗ check` and the first `next:` line of the check record: that of the first error, else that of the first cause of `unknown`. For example, `next: fix the code`.
- The local result counts only while the working tree is the tree it ran on. After an edit, the line is `✓ change   ○ check`, with `next: run archfit check`.

## `request`

Ask an owner to change the policy. You write only the reason. `request` takes the errors from the last `check` or the dependency from the last `can`.

```sh
archfit request -m "<why>" [--expires <YYYY-MM-DD>] [-C <dir>]
```

```sh
archfit request -m "netem needs the shared retry helper"
archfit request -m "tc parses the name before pkg_util loads" --expires 2026-12-10
```

| Flag | Meaning |
| --- | --- |
| `-m, --message <why>` | The reason. One line of 500 characters or fewer. On a terminal, `request` asks for it if you do not give `-m`. The reason must not end with `--expires` or `--expires <word>`. |
| `--expires <date>` | Ask for an exception until this date. The date must be after today and after the `check`, and 365 days ahead or less. Without this flag, the request asks for a permanent change. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/commands-request-dark.svg">
    <img src="assets/commands-request-light.svg" alt="The request command needs three things. It needs a current check or can result for this tree. It needs an error whose next line is archfit request. It needs a GitHub remote. If one is missing, the command exits 2. Without a GitHub remote, it prints the request for an owner. With one open pull request, it posts a comment and exits 0. With several open pull requests, it sends nothing and names them. With none, a can result opens an issue and a check result sends nothing." width="900">
  </picture>
</p>

`request` has two common outcomes:

- **Open pull request.** `request` posts `/archfit request <why> [--expires DATE]` on the open pull request of the current branch and exits `0`.
- **No GitHub remote.** `request` prints the request and exits `2`. Show it to an owner (the example is below).

Other cases:

- **The local result.** The result in `.archfit-cache/last.json` is current while `HEAD` and the working tree stay the same. After an edit or a commit, run the same `check` or `can` again. A check on GitHub does not replace the local result.
- **What joins.** Only an error whose `next:` is `archfit request` joins the request. A use past the surface adds a `question:` line: must the package be part of the surface?
- **Which pull request.** The repository is `origin`, or a GitHub `upstream` for a fork. If Git has no remote-tracking ref for the branch, `request` finds the pull request by the branch name. It posts only if the head of that pull request is the current commit.
- **The issue.** Without a pull request, a `can` result opens an issue with the request line and the `can` record. The App marks the numbers "as reported" until a pull request confirms them.
- **Credentials.** `request` uses `GH_TOKEN`, then `GITHUB_TOKEN`, then `gh auth token`. With none, it exits `2` with `next: gh auth login`. It never prints a token.
- **Network.** An HTTP call stops after 30 seconds, and `request` never sends a POST two times. If the send outcome is unknown, look at the pull request before you send again. If GitHub cannot be reached, the last line gives the comment to post yourself.

Example of a request with no GitHub remote:

```text
$ archfit request -m "netem needs the shared retry helper"
pkg/tc/netem.go:12: graph: pkg_tc -> pkg_util
  balance: 9/10 (min 7): contract, pkg_util is low
request: netem needs the shared retry helper
next: ask an owner     (open a pull request first if there is none)
```

## `init`

Write a first policy, the agent lines, and the hooks. `init` does not need GitHub. For GitHub checks, use [`setup`](#setup).

```sh
archfit init [--no-hooks] [-C <dir>]
```

| The repository has | `init` |
| --- | --- |
| No `.archfit.yaml` | Writes a version 1 policy from the code. |
| A version 1 `.archfit.yaml` | Keeps the file as it is. |
| Another `.archfit.yaml`, such as version 2 | Stops with the version error and changes nothing. Remove the file, then run `init`. |

The policy that `init` writes has:

- One module for each directory of code, cut to two levels, such as `pkg/chaos`. For Python, the directories are below `src/`.
- The `paths` and `public` part of each module. `public` holds the packages that other modules use today.
- `depends_on` with the dependencies that exist today, and the `tests` and `generated` paths.
- `owners` from the GitHub user that is signed in. Else a GitHub noreply author email, as a login that is not verified. Else a placeholder that you must replace.
- An `only` rule for network, process, or database code that only some modules use.
- One exception for each error that exists today, so the first `check` passes if the evidence is complete. Each exception expires 90 days after the run.

`init` also:

- Writes the [five agent lines](user-guide.md#work-with-coding-agents) between `<!-- archfit:start -->` and `<!-- archfit:end -->` in `AGENTS.md`. It makes the file if it does not exist. Text outside the markers stays the same. If the markers are not balanced, `init` exits `2` before it writes.
- Adds `.archfit-cache/` to the root `.gitignore`.
- Installs the Claude Code and Codex repository hooks, unless you give `--no-hooks`. It does not install the git pre-commit hook. If a hook install fails, `init` gives the cause and keeps the rest.
- Writes a draft if a tool is missing. The output lists each unread path with `not read:`, and each install hint one time.

An example:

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
next: read .archfit.yaml, then open a pull request with it
```

The first policy is loud and open at the same time. `init` warns about each module with no `volatility`, and the check counts such a module as `high`. It makes public each package that another module uses today. If every package under a directory is used, the directory becomes one `dir/**` glob, and each file below it is public. A module that no other module uses is public at its key directory. Thus a first bad import can pass. Before you commit, do these three edits:

1. `owners`: replace the placeholder with the logins of the people who approve requests.
2. `volatility`: set `low` or `medium` for each module that changes seldom. Leave the others out.
3. `public`: replace each `dir/**` glob with the packages that you want other modules to use. See [Public and model](configuration.md#public-and-model).

Read the policy before you open the pull request. If you are the only owner, `init` says so one time: an owner approves requests, so an owner must not write most of the changes.

## `setup`

Start pull request checks on GitHub. `setup` writes a missing policy itself, so you do not need `init` first. For the full procedure, see [Install and set up](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#install-and-set-up) in the App guide.

**CAUTION:** The workflow that `setup` writes sends its result to the Archfit App. If the account is not admitted, the job is green but proves nothing. For a check with no account, use the [standalone workflow of the Action](https://github.com/coupling-dev/archfit-action/blob/main/docs/workflow.md#standalone-check).

```sh
archfit setup [--publish] [--no-hooks] [-C <dir>]
```

```sh
archfit setup             # write the draft, or show the next step
archfit setup --publish   # commit the draft, push archfit/setup, open the pull request
```

| Flag | Meaning |
| --- | --- |
| `--publish` | Commit the reviewed setup files, push `archfit/setup`, and open its pull request. |
| `--no-hooks` | Do not install the Claude Code and Codex hooks. Give it on each run. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/commands-setup-dark.svg">
    <img src="assets/commands-setup-light.svg" alt="Setup has six steps. In step 1, the command archfit setup writes the policy, the workflow, and the hooks. In step 2, you review the files. In step 3, the command archfit setup --publish commits the files, pushes the branch archfit/setup, and opens the pull request. In step 4, you install the App and read the archfit/gate check on the pull request. In step 5, you merge the pull request, and advisory checks start. In step 6, an admin can add a ruleset that requires archfit/gate, and then checks are required. You can run archfit setup again at any step." width="900">
  </picture>
</p>

Start on the default branch of a checkout with a GitHub `origin`. Each run ends with three lines: `stage:` (where setup is), `actor:` (who acts next), and `next:` (what to do):

```text
stage: local draft ready
actor: developer
next: archfit setup --publish
```

| `stage:` | `actor:` | Next action |
| --- | --- | --- |
| `no workflow yet`, `policy, no workflow` | developer | Run `archfit setup`. It writes the missing files. |
| `local draft ready` | developer | Review each listed path. If `next:` asks for an owner, put your GitHub login in `owners`, then run `archfit setup` again. Then run `--publish`. |
| `stopped before the push` | developer | Get the workflow scope with `gh auth refresh -s workflow`, then run `--publish` again. |
| `setup pull request not opened`, `pull request status unknown; …` | developer | Run `--publish` again, or open the printed compare link. The body is in `.archfit-cache/setup-pull-request.md`. |
| `setup pull request open`, `no App check on the current head` | repository administrator | Install the App, or give it access to the repository. If the workflow run failed, run it again. |
| `App check in progress` | GitHub Actions and the Archfit App | Wait, then run `archfit setup` again. |
| `App check requires review` | pull request reviewer | Read the `archfit/gate` result of the current commit and the **Files changed** tab. Then decide to merge. |
| `advisory checks on` | policy owner | The default branch has the policy and the workflow. Approve the first policy on the App setup page. |
| `required checks on` | repository administrator | Make sure that a branch ruleset requires `archfit/gate`. |
| `closed` | developer | Reopen the pull request, or delete the branch `archfit/setup`. Then run `archfit setup`. |
| `stopped` | developer | Do the `next:` step. For example, sync a local branch that is behind `origin/archfit/setup`, or run `archfit setup` again after a new commit on the pull request. |

- **The workflow.** The first run writes `.github/workflows/archfit.yaml`, with the Action pinned. The App accepts uploads from this path only. If an archfit workflow is at a different path, `setup` stops and names the two paths. Move the file yourself.
- **The check before the commit.** `setup` runs `check` against the remote default branch. A `fail` does not stop `setup`. An `unknown` stops it and shows the `next:` of the check.
- **The replay.** After it writes a new policy, `setup` judges up to 30 recent changes, as [`replay`](#replay) does. It stops after 60 seconds and puts the counts in the pull request body.
- **The push.** An SSH push does not need the `gh` `workflow` scope. Without a signed-in `gh`, `--publish` pushes with Git and prints a compare link.

## `report`

Show owners the state of the whole repository and its measurements. `report` decides nothing, and `check` never runs it.

```sh
archfit report [--format text|json] [-C <dir>]
```

This output comes from the archfit repository, with lines removed:

```text
$ archfit report
repository: clean
not checked:
  arch_public_api_type_leak: The public part of a module does not expose a type from its inside.
allowed dependencies:
  analysis-application -> analysis-scope: 9/10 (min 7)
measurements:
  encapsulation: 9.5/10 (strong)
  unbalanced_edge: 19 new high-risk unbalanced edges (critical)
  cycle: 0 import cycles (strong)
  coverage: 100% coverage (strong)
evidence:
  snapshot: stable by pre/post check
  policy binding: match
```

This output shows `repository: clean` beside a `critical` measurement. The state judges rule errors only. The measurements describe the tree. Only the rules decide a change.

A policy that does not fit the tree, or a version 2 policy, stops the report with exit `2`.

### Repository state

The report judges the whole working tree with the rules and exceptions of `.archfit.yaml`, on the date of the run.

| State | Meaning |
| --- | --- |
| `clean` | No error outside the exceptions. |
| `drift` | The output name of this state, not the concept: one or more errors that no exception covers. The report lists each one. |
| `expired` | An exception passed its date, and the code still breaks the rule. Every change fails until an owner extends the exception or the code changes. |

Beside the state, the report lists:

- The places that the check did not read. The state does not cover them.
- The exceptions that expire in 14 days or less.
- The rules that nothing checks.
- The balance of each allowed dependency.
- Under `evidence not complete:`, each tool with partial, timed-out, or missing evidence. A measurement from that tool can show a zero that was not measured.

### Measurements

Read this section only if you own the report. The check never uses these measurements, and they never decide a change.

The report gives nine dimensions: `intent`, `structure`, `modularity`, `coupling`, `change_locality`, `complexity`, `testability`, `operations`, and `drift`. Each one is `measured`, `partial`, or `unmeasured`. The dimension `drift` is an output name. It is always `unmeasured`, because the report keeps no earlier result to compare with. This status is about completeness, not quality. A missing fact is not a zero. See [Evidence rules](architecture.md#evidence-rules) for the facts that each dimension needs.

| Metric (JSON id) | Value | Meaning |
| --- | --- | --- |
| `unbalanced_edge` (`unbalanced_edge.v3`) | Count. Lower is better. | Intrusive edges across a module boundary into high volatility, in the whole tree. `0` is `strong`. `1` or more is `critical`. The text says "new", but the report cannot tell new edges from old ones. |
| `cycle` (`cycle.v1`) | Count. Lower is better. | Groups of modules that depend on each other in a loop (strongly connected components). A cycle of only Rust edges in a crate, or only .NET edges in a project, is `poor`. Other cycles are `critical`. |
| `encapsulation` (`encapsulation.v2`) | Ratio, 0 to 1. The text shows it out of 10. | Contract edges, divided by contract and intrusive edges, across module boundaries. |
| `coverage` (`coverage.v1`) | Ratio, 0 to 1. The text shows a percent. | Analyzer coverage, not test coverage: extracted files, divided by applicable files. Confidence is high up to 5% unresolved files, medium up to 20%, and low above. |
| `blast_radius` (`blast_radius.v2`) | Count of hubs. Diagnostic. | Modules that 30% or more of the other modules can reach. A hub is a module that many others can reach. It is not a defect. |

- A metric with no signal shows `n/a`, never a clean zero.
- Confidence limits the band: high to `strong`, medium to `serviceable`, low to `mixed`.
- The report shows the balance of each allowed dependency under `allowed dependencies:`. It gives no single score for the whole repository.
- The report reads no stored reference, so it has no deltas and no ratchets. Metrics never change the status of `check`.

`--format json` writes `archfit.architecture-state.v2`. The [report schema](../archfit.report.schema.json) describes each field. A reader that shows `repository.state` must show `repository.unread` beside it.

## `replay`

Judge the last changes of the default branch under the current policy. `replay` shows how many changes pass and how many need an owner. It changes nothing.

```sh
archfit replay [--last <N>] [-C <dir>]
```

An example. The numbers are illustrative:

```text
$ archfit replay --last 30
replay: 30 merged pull requests read: 22 passed, 5 would have needed an owner, 3 to look at first
source: first-parent history of origin/main, read locally; each change against its first parent, under the current policy
would have needed an owner, for example:
  #431 Add the tc shaper: pkg_tc -> pkg_util is not an allowed dependency
to look at first, for example:
  #402 Add the netem action: unknown: no parent commit in this clone
```

| Flag | Default | Meaning |
| --- | --- | --- |
| `--last <N>` | `30` | How many changes to read. |

| Class | Meaning |
| --- | --- |
| passed | The status of the change is `pass`. |
| would have needed an owner | The status is `fail`, and an error says `archfit request`. |
| to look at first | All other changes: a `fail` that says to fix the code, `unknown`, a change with no parent in this clone, or a check that did not run. Missing evidence never counts as a pass. |

- **The changes.** `replay` reads the first-parent commits of the branch that `origin/HEAD` names, as this clone has them. It fetches nothing. A merge commit or a squash merge is one change. A pull request merged by rebase is several changes. The output says so if no change in the list is a merge commit.
- **The policy.** `replay` judges each change with the `.archfit.yaml` of the working tree, uncommitted edits included. It does not use the policy that the change had. A glob that matches no file of an older change is not an error: the module did not exist yet. Every other policy error gives `unknown`.
- **The examples.** For each class except passed, `replay` names up to 3 changes, each with its first cause.
- **The run.** `replay` checks each change against its first parent, in a temporary worktree that it then removes. The working tree, the index, `git worktree list`, and `last.json` stay the same.
- **Labels.** If `gh` is signed in, `replay` adds the number and title of each pull request. The counts stay the same.
- **A shallow clone.** The oldest change has no parent, so it counts under "to look at first". The output adds `incomplete history` and the command that fetches the rest.
- **An interrupt.** `SIGINT` prints `replay: stopped, 14 of 30 read` and exits `2`. The change in progress does not count.

`replay` exits `0` when it runs. It exits `2` for wrong usage, a missing or invalid policy, no default branch, or a tool error. Text is the only output form.

## `doctor`

Check the tools, the workflow pin, the hooks, and the policy owners of this checkout. With `--fix`, install the hooks and the toolchains that archfit can install. Run `doctor` in the checkout. It has no `-C` flag.

```sh
archfit doctor [--format text|json]
archfit doctor --fix [--hooks-only] [--lang <name>]... [--dry-run]
```

```sh
archfit doctor                      # report only
archfit doctor --fix                # install the hooks and the toolchains
archfit doctor --fix --hooks-only   # install the hooks only
archfit doctor --fix -n             # print what --fix does, change nothing
```

| Flag | Meaning |
| --- | --- |
| `--fix` | Install the hooks of each harness found here, and the missing toolchains that archfit can install. `--install` is an alias. |
| `--hooks-only` | With `--fix`: install the hooks only. |
| `--lang <name>` | With `--fix`: install only the toolchain of `go`, `ts`, `py`, or `rust`. Repeat it for more. The default is all. .NET has no automatic install. |
| `-n, --dry-run` | With `--fix`: print the install commands and the hook files. Change nothing. |
| `--format <name>` | `text` or `json`. `json` writes `archfit.doctor.v1` and cannot go with `--fix`. |

This output comes from the archfit repository, with lines removed and paths made shorter:

```text
$ archfit doctor
Needed for the check:
TOOL           STATUS   FOR                PATH / INSTALL
------------------------------------------------------------
git            ok       all                /opt/homebrew/bin/git
ast-grep       ok       typescript, dotnet /opt/homebrew/bin/ast-grep

Optional, for the report:
TOOL           STATUS   FOR                PATH / INSTALL
------------------------------------------------------------
go             ok       go                 /opt/homebrew/bin/go

Hooks (install them: archfit doctor --fix):
  claude: detected (claude on PATH), .claude/settings.json
    SessionStart: inactive (not installed)
  git: detected (a git repository), .git/hooks/pre-commit
    pre-commit: inactive (the pre-commit hook is not archfit's)
  target branch: origin/main (4f3c808be70a)
```

### Tools

| Group | Tools | Without the tool |
| --- | --- | --- |
| Needed for the check | `git` for all languages. `ast-grep` for TypeScript, JavaScript, and Python imports, and for the literals of all languages except Go. `cargo` for Rust. `dotnet` for C#. | The check is `unknown` for the code it cannot read. |
| Optional, for the report | `go`, `cargo-modules`, `archfit-roslyn` | `report` measures less. The check never runs these tools. |

- **The tool rows.** A tool is `ok`, `missing`, or `invalid`. The text lists the tools for the languages in the checkout, and the JSON lists all of them. See [Install analyzers](languages.md#install-analyzers). For .NET, `doctor` fails if the SDK pin of `global.json` cannot be met.
- **The workflow pin.** `doctor` compares the engine with the version comment after the Action step, such as `# v0.10.5`. If the comment is missing or does not agree, `doctor` says that it cannot tell.
- **The owners.** If no person is in `owners`, the text check fails with `next: put a person's GitHub login in owners in .archfit.yaml`. The JSON does not have this check.

### Hooks

For each harness, `doctor` shows if each archfit hook is `active`, or `inactive` with its cause:

- Not installed.
- Claude Code: `disableAllHooks` in `.claude/settings.json` or `.claude/settings.local.json`.
- Codex: not trusted yet. `doctor` cannot calculate the trust hash, so a trusted Codex hook is `active (hash not verified)`.

If git ignores the settings file of a harness, `doctor` gives a warning: other checkouts and worktrees do not get its hooks. `doctor` also shows the state of the Claude Code plugin, the target branch, and if a policy file differs from the target.

`doctor --fix` writes the hooks of each harness that it finds, at the repository root:

| Harness | Found when | File |
| --- | --- | --- |
| Claude Code | `.claude/` is in the repository, or `claude` is on `PATH` | `.claude/settings.json` |
| Codex | `codex` is on `PATH`, or `CODEX_HOME` exists (default `~/.codex`) | `.codex/hooks.json` |
| git | The directory is in a git repository | `pre-commit` in the hooks directory of git (`core.hooksPath` if set) |

- `--fix` keeps all other settings and hooks, and replaces only its own earlier entries. A second run changes nothing.
- `--fix` never replaces a pre-commit hook that archfit did not write. It never writes into a hooks directory outside the repository, such as a global `core.hooksPath`. It prints the line to add to that hook.
- Outside a git repository, `--fix` writes no hook and says so.
- If a toolchain install fails, `--fix` keeps the hooks and exits `2`.

`doctor` gives the full report, then exits `2` for one of these causes:

- A tool is `invalid`.
- The policy does not load.
- A toolchain install fails.
- The text check finds no person in `owners`.

## Hook events

The installed hooks call `archfit hook run`. A harness without an installer can call it from its own hook system with the same events and stdin. You do not run it by hand.

```sh
archfit hook run <event> [--harness claude|codex]
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/commands-hooks-dark.svg">
    <img src="assets/commands-hooks-light.svg" alt="Four hook events call archfit hook run. At session start, session-start records HEAD as the session base and prints the agent lines. It never stops anything. After each edit, post-tool-use asks can about each import added since the base. A no goes back to the agent. When the agent stops, stop runs check. A fail stops the agent one time. On git commit, pre-commit runs check on the staged content. A fail stops the commit. An unknown is shown and stops nothing." width="900">
  </picture>
</p>

| Event | Claude Code | Codex | Runs | Stops |
| --- | --- | --- | --- | --- |
| `session-start` | `SessionStart` | `SessionStart` | Records `HEAD` as the session base. Prints the five agent lines. | Never. |
| `post-tool-use` | `PostToolUse` after `Edit`, `Write`, `MultiEdit`, `NotebookEdit`, `Bash` | `PostToolUse` after `apply_patch`, `Bash` | `can` for each import on a line added since the session base. | A `no`: exit `2` with the file, the line, and the `can` record. |
| `stop` | `Stop`, `SubagentStop` | `Stop` | `check`. | A `fail`, one time for the same errors. |
| `pre-commit` | — | — | `check` on the staged content against `HEAD`. | A `fail`: the commit stops. |

- `--harness` is `claude` by default. The two harnesses use the same protocol.
- The first three events read the hook event on stdin (`session_id`, `cwd`, `hook_event_name`, `stop_hook_active`). They keep the session in `.archfit-cache/session/<session_id>.json`.
- The hooks read changes with git, not from the tool payload. Thus an edit made with a shell command counts.
- `post-tool-use` leaves out an error that an exception covers, and keeps the first `no` for `request`. It does not see a cycle that the import closes. `stop` runs `check`, which sees it.
- A `SubagentStop` stops one time and does not use the stop of the main agent. An `unknown` shows the record and stops nothing.
- `pre-commit` reads the index that `GIT_INDEX_FILE` names, or else the index of the repository.
- If a hook fails for its own cause, such as no git repository, it shows the cause and stops nothing.

To install or repair the hooks, run [`archfit doctor --fix`](#doctor). For the setup and the Claude Code plugin, see [Hooks](user-guide.md#hooks).

## JSON output

`check --format json` writes one `archfit.result.v1` document. `can --format json` writes one `archfit.can.v1` document. The schema of each is in [`archfit.result.schema.json`](../archfit.result.schema.json). The JSON holds the facts of the text record, in the same order. Agents do not need it. It is for scripts and for the upload to the App.

| Field of `archfit.result.v1` | Meaning |
| --- | --- |
| `schema` | `archfit.result.v1`. |
| `status` | `pass`, `fail`, `waiting`, or `unknown`. Only the App sets `waiting`. |
| `summary` | The status line of the record. |
| `errors[]` | The errors, in record order, with the fields of the record: `path`, `line`, `rule`, `what`, `why`, `instead`, `balance`, `next`, and more. |
| `unknown[]` | The causes of `unknown`. `cause` is `policy`, `base`, `tool`, or `import`. |
| `repository` | The state of the whole tree: `state`, `drift[]`, `expiring[]`, `unread[]`. On a push only. |
| `policy` | `path`, `digest`, `protected`, `differs`, and `target`. |
| `base`, `head` | The two commits. On the first commit, `base` is the git empty tree. |
| `date` | The date that the exceptions are judged on, `YYYY-MM-DD`. |
| `engine` | The archfit version. |

- A missing `repository` means "no state", never `clean`. A pull request run, an `unknown` run, and a `--policy` preview have no `repository`.
- The state of `repository` does not change `status`. Drift that the change did not add still gives `pass`.

This `can` answer comes from the archfit repository. An error of `check` has the same `rule`, `what`, `balance`, `surface`, `package`, and `next` fields:

```json
{
  "schema": "archfit.can.v1",
  "from": "policy-config-adapter",
  "to": "assessment-repair",
  "answer": "no",
  "rule": "coupling",
  "what": "internal/assessment/score is past the surface",
  "balance": { "value": 2, "min": 7, "strength": "intrusive", "volatility": "high" },
  "surface": { "public": ["internal/assessment/finding"], "model": [] },
  "package": "internal/assessment/score",
  "next": {
    "kind": "command",
    "text": "use the surface, or: archfit request -m \"<why score belongs to the surface>\""
  },
  "policy": { "path": ".archfit.yaml", "digest": "sha256:961a9a7a…", "protected": true, "differs": false },
  "head": "4f3c808be70aa9c4382e522a62ee238d43bf56b9",
  "date": "2026-12-04",
  "engine": "0.10.5-0.20261204152226-4f3c808be70a"
}
```

The schema gives the meaning and the values of each field. For example, `next.kind` is `fix`, `command`, `wait`, or `restore`.

## SARIF output

`check --format sarif` writes a SARIF 2.1.0 log for code scanning.

- Each error is one result, with level `error`, the rule id, and the location.
- The message holds the lines of the record: `what`, then `why`, `instead`, `balance`, and `next`.
- A cause of `unknown` is a tool notification, not a result. An `unknown` status is an execution that did not succeed.
- A pass has no result.
