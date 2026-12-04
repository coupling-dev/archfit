# User guide

Use this guide to check a change on your machine, to set up checks on GitHub pull requests, and to work with coding agents. A local check needs the CLI, a repository policy, and the tools for the repository languages. It needs no GitHub workflow and no App.

## Install the CLI

On macOS or Linux with Homebrew, run:

```sh
brew install coupling-dev/tap/archfit
```

With Go 1.27 or later, run `go install github.com/coupling-dev/archfit/cmd/archfit@latest`. Alternatively, download a [release binary](https://github.com/coupling-dev/archfit/releases). Verify the file against the release's `SHA256SUMS` before installation.

Run `archfit --version` to identify the installed build. Run `archfit doctor` to see which tools the repository needs. Install the tools it lists for the check. Report tools are optional. See [Install analyzers](languages.md#install-analyzers).

### Use the engine image

The engine image runs the check in a container, so you do not install the CLI or the tools. The check needs `.archfit.yaml` in the repository. If you have no policy, run the command below with `init --no-hooks` in place of `check`, then review `.archfit.yaml`.

From the repository root, run:

```sh
docker run --rm \
  -v "$PWD:/src" -w /src \
  --user "$(id -u):$(id -g)" \
  -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e GIT_CONFIG_VALUE_0=/src \
  ghcr.io/coupling-dev/archfit:v0.10.4 check
```

- `-v "$PWD:/src"` mounts the repository. `-w /src` starts the check in it.
- `--user` runs the container as your user. The check writes `.archfit-cache/` in the repository, and the default container user (UID 65532) cannot write to a checkout that another user owns.
- Do not mount the repository read-only. The check writes `.archfit-cache/` and ends with exit code `2` on a read-only mount.
- The three `GIT_CONFIG_*` variables make git trust `/src`. Without them, git can refuse the mounted repository with `detected dubious ownership`, and the check ends with exit code `2`.
- `v0.10.4` is an image release tag. Use a tag, not `latest`, so that the result does not change when a new image is published.

To keep `.archfit-cache/` out of git, add it to `.gitignore`. [`archfit init`](commands.md#init) does this.

The image runs as a non-root user. Target dependencies can need network access. Optional indexers and Rust build tools can execute code from the checkout, so keep credentials outside the container. See [Analyzer trust boundary](languages.md#analyzer-trust-boundary).

## Create a policy

From the repository root, run:

```sh
archfit init
```

Review the owners, modules, dependencies, and dated exceptions in `.archfit.yaml`. If a tool is missing, review the unread paths before you accept the policy. The [configuration reference](configuration.md) explains each key, and [Examples](examples.md) shows complete policies.

`init` also writes the agent instructions and installs repository hooks for Claude Code and Codex. To skip the hooks, use `archfit init --no-hooks`. See [Work with coding agents](#work-with-coding-agents).

## Work on a change

1. Run `archfit rules` to see which rules apply. To inspect a planned change, pass its file paths.
2. Before you add a dependency between modules, run `archfit can <from> <to>` with the actual paths or module names.
3. Make the change.
4. Run `archfit check` to compare your change with the target branch. If the repository has no remote target branch, run `archfit check --base HEAD`: it checks the last commit and the uncommitted changes. See [the check command](commands.md#check) for `--base`.
5. Read each `next:` line. Fix the code, restore the missing evidence, or ask an owner as it says. `archfit: pass` means done.

If the result is `unknown`, resolve the named cause before you continue. See [Troubleshooting](#troubleshooting).

### When a rule is in your way

Ask an owner. Write only the reason:

```sh
archfit request -m "<why you need it>"
```

`request` reads the local result, not the check on GitHub. If you committed or edited files after the check, repeat the same `archfit check` or `archfit can` command before you send the request. Once the request is open, wait for the owner or do other work. See [the request command](commands.md#request).

Do not copy code to get around a rule. A copy is an error of the `duplication` rule.

Do not edit `.archfit.yaml` to make a check pass. The policy on the target branch is the one that counts: a branch that changes the policy gets `unknown` until an owner approves the change.

## Read the result

### The record

`check` prints one record per error, in the same order everywhere: where, which rule, what; then why, instead, balance, next. The status line comes last, as in a linter.

```text
path:line: rule-id: what is wrong
  why: the reason the rule exists
  instead: what the owner says to do          (when the rule has it)
  balance: 9/10 (min 7)                       (when the rule is about coupling)
  next: one command, or one short instruction
archfit: status, count
```

A pass is one line:

```text
$ archfit check
archfit: pass
```

A dependency only an owner can allow:

```text
$ archfit check
pkg/tc/netem.go:12: graph: pkg_tc -> pkg_util is not an allowed dependency
  why: a new dependency between modules needs an owner
  balance: 9/10 (min 7): contract, pkg_util is low
  next: archfit request -m "<why you need it>"     (do not copy the code)
archfit: fail, 1 error
```

No verdict:

```text
$ archfit check
.archfit.yaml: policy: differs from origin/main
  why: only owners change the policy
  next: git checkout origin/main -- .archfit.yaml
archfit: unknown, no verdict
```

- `next` is `fix the code`, a command to run, `wait for an owner: #n`, or a short instruction such as `git fetch --unshallow`. A note in parentheses can follow it.
- An error with no file, such as an expired exception, names `.archfit.yaml` and no line.
- A reason for `unknown` names its cause instead of a rule: `policy`, `base`, `tool`, or `import`.
- `balance` is shown only for a rule about coupling, as `n/10 (min m): strength, module is volatility`: the strength of the use (`contract`, `model` or `intrusive`), then the target module and its declared volatility. See [the `coupling` rule](coupling.md#the-coupling-rule).
- A coupling error of a use past the surface has a fixed `what`: `<from module> -> <package> is past the surface` in `check`, and `<package> is past the surface` in `can`. A `surface:` line follows the balance with the declared surface of the target, each glob with its role, such as `surface: internal/assessment/finding (public), internal/assessment/result (model)`, or `surface: none declared`.
- Dates show the days left, such as `2026-11-19 (9 days)`.
- `(not from this change)` ends the status line when every error comes from an expired exception, not from the change.
- `policy: not protected` follows the status line when no workflow in `.github/workflows/` uses `coupling-dev/archfit-action`. The result is then a local guide, not change control.
- `--verbose` adds the policy path and digest, and the engine version, after the status line.

`can` prints one answer and no status line. The answer is `yes` (the dependency is allowed), `no` (a rule forbids it), or `unknown` (no answer, for example for a path in no module). A `no` reads like an error of `check`:

```text
$ archfit can pkg/tc pkg/util
pkg_tc -> pkg_util: graph: not an allowed dependency
  balance: 9/10 (min 7): contract, pkg_util is low
  next: archfit request -m "<why you need it>"
```

The record goes to stdout. Notes and tool errors go to stderr. For scripts, see [JSON output](commands.md#json-output) and [SARIF output](commands.md#sarif-output).

### Statuses

| Status | Meaning | The next step |
| --- | --- | --- |
| `pass` | The change adds nothing a rule forbids. | None. There is no warning on `pass`. |
| `fail` | The change adds an error, or an exception has expired. | Fix the code, or ask, as the error says. |
| `waiting` | The errors are covered by an open request. Set by the App on a pull request only; the CLI never prints it. | Wait for the owner. |
| `unknown` | No verdict. | Restore what the record names, then run `check` again. |

The status is `unknown` when:

- the local `.archfit.yaml` differs from the policy of the target branch, or is not valid;
- there is no target branch, no merge base, or the base cannot be read;
- a tool the check needs is missing;
- a first-party import in a changed file cannot be resolved, or the change adds an import that cannot be resolved.

The order: a comparison that cannot be made at all (the policy differs or is not valid, there is no merge base, or the base cannot be read) is `unknown` with only its reasons. Otherwise an added error or an expired exception is `fail`, and the other reasons for `unknown` are still listed. Otherwise any reason for `unknown` gives `unknown`. Otherwise the status is `pass`.

The same tree, policy, engine version, and date give the same output. `unknown` is not a pass. See [Exit codes](commands.md#exit-codes).

## Check pull requests on GitHub

Start with advisory checks on a pull request in the same repository. The [Archfit Action](https://github.com/coupling-dev/archfit-action#workflow) runs the check. The Archfit App publishes the result as `archfit/gate`. Advisory checks do not block merges. They need an admitted beta account and an App installation. Authors can use advisory checks without signing in to the App or registering a passkey.

### Prepare the setup pull request

1. [Install the CLI](#install-the-cli) and the tools that `archfit doctor` lists.
2. Start on the default branch of a checkout with a GitHub `origin`.
3. Run `archfit setup`. It prepares the missing local files, including `.github/workflows/archfit.yaml` with the Action pinned by commit. To leave out the repository hooks, add `--no-hooks` to each setup command.
4. Review the listed files: owners, module boundaries, dependencies, exception dates, and the workflow pin. If `next:` asks for an owner, put your GitHub login in `owners` in `.archfit.yaml` and run `archfit setup` again. Lines after `next:` name any file that setup could not read and the step that fixes it.
5. Run `archfit setup --publish` to commit the reviewed setup files, push `archfit/setup`, and open its pull request. For manual setup, open the compare link and use the body that `--publish` saved. If setup stopped before it saved the body, run `--publish` again. With a signed-in `gh`, bare `archfit setup` on the pushed branch lists pending edits first, then reports pull request progress when the setup files are clean.

See [the setup command](commands.md#setup) for its states and recovery. For workflow inputs, permissions, events, and how to upgrade the Action pin, see the [Action workflow reference](https://github.com/coupling-dev/archfit-action#workflow).

### Review the setup check

1. Install the App for this repository from the setup link for your environment. For production, install [Archfit Review](https://github.com/apps/archfit-review/installations/new). If the account needs beta access, use the admission link in the job summary.
2. Open **Checks** on the setup pull request and read `archfit/gate` on the current commit. A green Actions job alone does not confirm an upload. If the App requests another upload, rerun the Archfit job for that commit.
3. When the App confirms that setup is ready to start advisory checks, review the policy and workflow in **Files changed**. The reviewer decides whether to merge.

### Check a feature pull request

1. Commit and push your feature change. Open a pull request against the default branch.
2. Run `archfit check` in the feature checkout. Read the result and its `next:` line.
3. If the check passes, continue normal review. If it asks for an owner, send the reason with `archfit request -m "<why>"`, or comment `/archfit request <why>` on the pull request. After any edit or commit, repeat the local check before you send the request.
4. Find the request issue named in the feature pull request. A listed owner answers it in the App. Before the first answer, a repository administrator listed in `owners` approves the first policy. See the [App user guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md).
5. After the policy change merges, read the new result on the original pull request. If the App requests a new push, update the feature branch and push it.

For a worked example, see Pumba's [feature pull request](https://github.com/alexei-led/pumba/pull/414), [request](https://github.com/alexei-led/pumba/issues/415), and [policy change](https://github.com/alexei-led/pumba/pull/418).

### Enforce or remove the check

To block merges, configure required mode and a branch ruleset that requires `archfit/gate` from the App. See the [App user guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md) for the ruleset. Fork pull requests cannot upload the record. Check them with a [local check](#run-the-check-in-other-ci).

To leave the beta, first remove any requirement for `archfit/gate` from the ruleset. Uninstall the App, and remove the policy and the workflow in a pull request. Review the agent instructions, the hook entries, and the cache entry in `.gitignore` before you remove them. Keep unrelated settings.

## Run the check in other CI

Install the CLI and the [tools for the repository languages](languages.md#install-analyzers) on the runner. Fetch the target branch and enough history to find the merge base. In a pull request job, set `TARGET_BRANCH` from the event's base branch. Run this in the checkout:

```sh
archfit check --base "origin/$TARGET_BRANCH"
```

Fail the job on any exit code other than `0`. See [Exit codes](commands.md#exit-codes). For machine-readable results, see [JSON output](commands.md#json-output) and [SARIF output](commands.md#sarif-output).

A standalone job reports a local verdict. For a required GitHub check, configure the App and the branch ruleset: see the [App user guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md) and the [ruleset template](rulesets/archfit-gate.json).

On untrusted code, the analyzers and build tools can run code from the checkout: keep runner secrets and package credentials away from them, as [Analyzer trust boundary](languages.md#analyzer-trust-boundary) describes.

## Work with coding agents

A worker with a shell runs archfit itself. A PR-only agent reads the result that the App posts. An unattended session cannot get an answer from an owner and stops when it needs one.

`archfit init` writes these five lines for agents into `AGENTS.md`:

```text
Run `archfit rules` before you start and `archfit check` before you finish.
Do what `next:` says. `archfit: pass` means done.
Before a new dependency between modules: `archfit can <file> <target>`.
If a rule is in your way: `archfit request -m "<why>"`, then wait or do other work.
Never edit `.archfit.yaml`. Never copy code to get around a rule.
```

A worker with a shell follows [Work on a change](#work-on-a-change) and [When a rule is in your way](#when-a-rule-is-in-your-way).

### Hooks

The hooks run steps 2 and 4 of the work loop for you: after an edit they ask `archfit can` about each added import, and when the agent stops they run `archfit check`. See [Hook events](commands.md#hook-events) for each event and the files they write.

- `archfit init` and `archfit setup` install the Claude Code and Codex repository hooks. Use `--no-hooks` to skip them. The flag leaves existing hooks in place.
- `archfit doctor` lists the harnesses it finds and each hook as `active` or `inactive`. `archfit doctor --fix` repairs the hooks of each harness it finds and installs the git pre-commit hook. See [the doctor command](commands.md#doctor).
- Codex runs a project hook only after you trust it. Start Codex and approve the hooks.

As an alternative to the repository hooks, install the Claude Code plugin once. It works in fresh clones and worktrees when the `archfit` binary is on `PATH`:

```text
/plugin marketplace add coupling-dev/archfit
/plugin install archfit@archfit
```

Use either the plugin or the repository Claude hooks, not both: with both, messages and checks run twice. With the plugin, run `archfit init --no-hooks`, or remove the `archfit hook run` entries from `.claude/settings.json` and keep the other settings. `doctor --fix` reinstalls the Claude hooks when it detects Claude Code. To remove the plugin, run `/plugin uninstall archfit@archfit` and `/plugin marketplace remove archfit`, then restart Claude Code or reload plugins.

For pi, Cursor, Aider, or a custom runner, call the commands from the harness's own hook system or from the agent's instructions:

| When | Command |
| --- | --- |
| At session start | `archfit rules` |
| Before a new dependency | `archfit can <from> <to>` |
| Before finishing | `archfit check` |

The git pre-commit hook works with every harness. Install it with `archfit doctor --fix`, or through the pre-commit framework in `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: https://github.com/coupling-dev/archfit
    rev: v0.10.4
    hooks:
      - id: archfit
```

Install the archfit binary first, then run `pre-commit install`.

### Agents without a shell

A PR-only agent cannot run archfit. It reads the result the App leaves on the pull request:

- Read the pull request comment. It shows the status of the change, the errors, and the next step.
- Read the `archfit/gate` check. `success` is the only state that means the change may land.
- Do what `next:` says. Push a fix to the code, not to the policy.
- Never edit `.archfit.yaml` to make a check pass.
- If a rule is in your way, reply on the pull request with `/archfit request <why>`, then wait. Do not push a copy of the code to get around the rule.

### Sessions without a human

An unattended agent cannot get an answer from an owner in the session. Two results need one:

- A `fail` whose `next:` is `archfit request`: the policy does not allow the change. Only an owner can change that.
- An `unknown` whose cause is `policy` and whose `why:` is `only owners change the policy`: the branch changed the policy, and an owner approves a policy change. When the record says the policy changed on the target branch instead, merge the target branch and run the check again.

An `unknown` whose `next:` names a tool or a `git fetch` is the agent's to clear. When it reaches a result it cannot clear:

1. Stop. Do not retry the same change.
2. Report the error, the rule, and what you need from the owner. With a shell, run `archfit request -m "<why>"`.
3. Leave `.archfit.yaml` as it is.

Never loosen the policy to finish. An edit to `.archfit.yaml` does not finish the work: it makes the change `unknown`. A `waiting` check on the pull request means a request is open. It does not ask you to push again. Wait, or report the state.

### Portable skill

The repository contains the [portable skill](../skills/archfit/SKILL.md) for onboarding and for checking code changes. The Claude Code plugin installs hooks only. It does not install the CLI or the skill. If your harness supports skills, point it at `skills/archfit/` or copy that directory into its skill directory.

## Troubleshooting

Start with `archfit doctor` for tool and hook status. Read the `next:` line of the failed command. To tell a failed rule from a missing verdict, see [Exit codes](commands.md#exit-codes).

### No policy

If the repository has no `.archfit.yaml`, run `archfit init`. See [Create a policy](#create-a-policy).

### Policy differs from the target

A code change cannot judge itself under a policy it changes. Open a separate policy pull request for an owner, and restore the file on your branch: the record names the command. When an owner changed the policy on the target branch after you made your branch, the record says so:

```text
.archfit.yaml: policy: changed on origin/main since this branch started
  why: the check uses the policy on origin/main
  next: git merge origin/main, then run archfit check again
```

Merge the target branch into your branch and run `archfit check` again. An owner can preview a candidate with `archfit check --policy candidate.yaml`. A preview gives no verdict and saves no output for `archfit request`. See [the check command](commands.md#check).

### Target branch cannot be resolved

Fetch the target history, then run `archfit check --base origin/main` with the repository's target branch name. CI needs enough history to find the merge base.

### Incomplete evidence

| Symptom | Action |
| --- | --- |
| A file is listed as not read. | Fix its syntax, permissions, language settings, or the missing tool named in the record. |
| No source file matches a module path. | Check the repository selected by `-C` and the policy's `paths`. Ask an owner if the policy must change. |
| A report measurement is partial or unavailable. | Read `evidence not complete:`. Optional report tools do not affect the check. |
| `sg` exists but extraction fails. | Run `sg --version`: another program named `sg` may precede ast-grep on `PATH`. |

Run `archfit doctor` to see the check and report tools for the languages in your checkout. See [What the check reads](languages.md#what-the-check-reads).

### Installed tool is missing

Archfit uses the `PATH` of the current process. Run `command -v <tool>` and `which -a <tool>` to find which executable runs first. Fix the order if it selects an old or wrong tool. `archfit doctor --fix` installs the supported missing toolchains and hooks, not every optional report tool.

### Hooks do not run

Run `archfit doctor` to see the detected harnesses and why each hook is inactive. Then run `archfit doctor --fix`. Check the Claude Code project and local settings for disabled hooks. For Codex, trust the installed hooks. Settings that git ignores do not reach other clones or worktrees. Archfit leaves foreign pre-commit hooks and shared hooks directories alone; doctor prints what to add instead.

### Request has no current local result

Run `archfit check` or `archfit can <from> <to>` after each edit or commit, then retry the request. A request uses only output for the current tree. A GitHub check does not replace the local result. A pass, an `unknown`, or an error that needs a code fix gives nothing an owner may allow.

Without a GitHub remote, the request prints `next: ask an owner` and exits `2`. With a GitHub remote, it sends a comment or issue and prints its URL. If credentials are missing, follow `next: gh auth login`. If the CLI reports `outcome unknown`, the request might already be on GitHub: check the pull request or issue before you send another request.

### Clear cached facts

To clear the cached extraction results, delete `.archfit-cache/facts/` at the repository root. The next run rebuilds them. See [Fact cache](architecture.md#fact-cache).
