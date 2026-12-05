# User guide

This guide shows how to use Archfit, one task at a time: on your machine, on GitHub pull requests, and with coding agents. For each flag and output field, see [Commands](commands.md). For each policy key, see [Configuration](configuration.md).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/user-guide-overview-dark.svg">
    <img src="assets/user-guide-overview-light.svg" alt="Archfit runs in three places with one policy. On your machine, an author or a coding agent runs archfit rules, can, check, and request. On a pull request, the Archfit Action runs the same check, and the Archfit App shows the archfit/gate check and a comment. In the App, an owner answers a request, and the App merges the policy change. Every check reads .archfit.yaml on the default branch. Only owners change it." width="900">
  </picture>
</p>

| To | Read |
| --- | --- |
| Try Archfit on a repository in 5 minutes | [Quick start](#quick-start) |
| Install Archfit and the tools that it needs | [Install the CLI](#install-the-cli) |
| Write and review the first policy | [Create a policy](#create-a-policy) |
| Examine a change before you push it | [Work on a change](#work-on-a-change) |
| Understand a result | [Read the result](#read-the-result) |
| Get the check on each GitHub pull request | [Check pull requests on GitHub](#check-pull-requests-on-github) |
| Run the check in a CI service other than GitHub | [Run the check in other CI](#run-the-check-in-other-ci) |
| Let coding agents use Archfit | [Work with coding agents](#work-with-coding-agents) |
| Look after the policy as an owner | [Owner tasks](#owner-tasks) |
| Update or remove Archfit | [Update Archfit](#update-archfit), [Remove Archfit](#remove-archfit) |
| Find the cause of a problem | [Troubleshooting](#troubleshooting) |

## Quick start

You need a git repository with Go, TypeScript, JavaScript, Python, Rust, or C# code. The quick start writes files in your checkout only. It changes nothing on GitHub.

1. Install the CLI:

   ```sh
   brew install coupling-dev/tap/archfit
   ```

   For other methods, see [Install the CLI](#install-the-cli).

2. Go to the repository root. Show the tools that the check needs:

   ```sh
   archfit doctor
   ```

   If a tool under `Needed for the check` is missing, run `archfit doctor --fix`. Before step 3, `doctor` shows the agent hooks as `inactive`. `init` installs them.

3. Write a first policy:

   ```sh
   archfit init
   ```

   This output is from a small example repository with the modules `billing` and `orders`:

   ```text
   wrote .archfit.yaml: 3 modules, 2 allowed dependencies, 0 rules, 0 exceptions
   wrote AGENTS.md: the instruction block for agents
   installed hooks: .claude/settings.json
   installed hooks: .codex/hooks.json
     codex runs these hooks only after you trust them: start codex and approve the hooks
   for the owner to decide:
     module billing_api: volatility not set; taken as high
     module billing_ledger: volatility not set; taken as high
     module orders: volatility not set; taken as high
   owner: your-login. Owners approve requests: name an owner who does not write most of the changes
   next: read .archfit.yaml, then open a pull request with it
   ```

4. Check the working tree:

   ```sh
   archfit check
   ```

   ```text
   archfit: origin/main has no .archfit.yaml: judged with the local policy
   archfit: pass
   policy: not protected
   ```

5. Optional: apply the policy to your last 30 merged changes:

   ```sh
   archfit replay --last 30
   ```

**Result:** the repository has a policy, and the check gives `pass`. `init` writes a dated exception for each error that exists today. Thus the first check passes when the check can read all the code. On a real repository, `init` often lists many exceptions. That list is your starting backlog. Each exception expires after 90 days.

- The first line of step 4 is a note on stderr. The target branch has no policy yet.
- `policy: not protected` tells you that no GitHub workflow guards the policy. The result is a local guide, not change control.
- If step 4 says `next: pass --base <target branch>`, the clone has no `origin/HEAD`. Run `git remote set-head origin --auto`, then do step 4 again.

**Next:** [review the policy](#create-a-policy) and commit it in a pull request. Then [work on a change](#work-on-a-change).

## Install the CLI

| Method | Command or step |
| --- | --- |
| Homebrew, on macOS or Linux | `brew install coupling-dev/tap/archfit` |
| Go 1.27 or later | `go install github.com/coupling-dev/archfit/cmd/archfit@latest` |
| Release binary | Download it from [releases](https://github.com/coupling-dev/archfit/releases). Compare it with the `SHA256SUMS` file of the release before you install it. |
| Container image | See [Use the engine image](#use-the-engine-image). You install no tools. |

After the installation:

1. Run `archfit --version` to show the installed build.
2. In the repository, run `archfit doctor`. It lists the tools for the languages of the checkout.
3. If a tool that the check needs is missing, run `archfit doctor --fix`.

`doctor --fix` installs the supported tools that are missing, and the agent and git hooks. It does not install every optional report tool. For the tools of each language, see [Language support](languages.md#language-support) and [Install analyzers](languages.md#install-analyzers).

### Use the engine image

The engine image holds the CLI and each tool that the check needs. From the repository root, run:

```sh
docker run --rm \
  -v "$PWD:/src" -w /src \
  --user "$(id -u):$(id -g)" \
  -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e GIT_CONFIG_VALUE_0=/src \
  ghcr.io/coupling-dev/archfit:v0.10.5 check
```

| Part | Why |
| --- | --- |
| `-v "$PWD:/src" -w /src` | Mounts the repository and starts the check in it. Do not mount it read-only. The check writes `.archfit-cache/`, and a read-only mount gives exit code `2`. |
| `--user "$(id -u):$(id -g)"` | Runs the container as your user. The default user (UID 65532) cannot write to a checkout that another user owns. |
| `GIT_CONFIG_*` | Makes git trust `/src`. Without these variables, git can refuse the mount with `detected dubious ownership`, and the check gives exit code `2`. |
| `v0.10.5` | An image release tag. Use a tag, not `latest`. Then a new image does not change your result. |

The check needs `.archfit.yaml`. To write one with the image, replace `check` with `init --no-hooks`, then review `.archfit.yaml`. To keep `.archfit-cache/` out of git, add it to `.gitignore`. [`archfit init`](commands.md#init) does this for you.

**CAUTION:** Keep credentials out of the container. MSBuild evaluation of C# projects, and some optional report analyzers, can run code from the checkout. See [Analyzer trust boundary](languages.md#analyzer-trust-boundary).

## Create a policy

The policy is `.archfit.yaml` at the repository root. `archfit init` writes the first policy from the code as it is today. `archfit setup` does the same, and also adds the GitHub workflow (see [Check pull requests on GitHub](#check-pull-requests-on-github)). For each file that these commands write, see [`init`](commands.md#init).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/examples-policy-dark.svg">
    <img src="assets/examples-policy-light.svg" alt="A short .archfit.yaml on the left and the module map it declares on the right. The policy has version 1, one owner, gate advisory, and three modules: httpapi, orders, and billing. The map shows httpapi using orders, and orders using billing/api, which billing lists as public. billing/ledger is inside billing, so other modules may not use it. Six numbered keys explain the effect of owners, gate, paths, depends_on, public, and volatility." width="900">
  </picture>
</p>

Review these keys before you commit the policy:

1. `owners`: write the GitHub login of a person. Owners approve requests. Thus, name an owner who does not write most of the changes.
2. `modules` and `paths`: make sure that each module is one unit of the design, with one purpose. `init` makes one module for each directory of code, two levels deep, such as `pkg/chaos`. Join the modules that always change together.
3. `public`: list the packages that other modules can use. A module with no `public` key is public in full. A glob covers the files of one directory, not of its subdirectories: `billing/api` does not cover `billing/api/v2`, but `billing/api/**` does. For shared data types, use `model`. See [Public and model](configuration.md#public-and-model).
4. `volatility`: set `low`, `medium`, or `high` for each module. A module without it counts as `high`, the strictest value. If you are not sure, keep it out. Set `low` when you know that the module seldom changes. See [Volatility](coupling.md#volatility).
5. `depends_on`: read each entry. It is a dependency that exists today, not a design decision.
6. `exceptions`: read each date. `init` sets 90 days. After the date, every change fails while the code still breaks the rule.
7. `tests` and `generated`: `init` writes the paths that it finds. Add the test files, mocks, and generated code that it missed, such as `**/*_moq.go`. The rules skip these files. See [Tests and generated code](configuration.md#tests-and-generated-code).

If `init` prints `draft policy: some evidence was not read`, the policy comes from part of the code. Do the `fix:` line under the `not read:` list. It names a tool to install, or says `fix the import` for an import that names no file. Then delete `.archfit.yaml` and run `archfit init` again.

The examples in this guide use this policy. `billing` lets other modules use `billing/api` only:

```yaml
version: 1
owners: [your-login]
modules:
  billing:
    paths: [billing/**]
    public: [billing/api]   # the surface: other modules use only this package
    volatility: high        # billing changes often
  orders:
    paths: [orders/**]
    volatility: low
    depends_on: [billing]   # orders can use the public part of billing
```

For each key, see [Configuration](configuration.md). For complete policies of common repositories, see [Examples](examples.md).

## Work on a change

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/user-guide-loop-dark.svg">
    <img src="assets/user-guide-loop-light.svg" alt="The work loop. 1, archfit rules shows the rules. 2, archfit can asks before a new dependency. 3, edit the code. 4, archfit check gives the status. Then do what next: says. pass: done. fail with next: fix the code: edit again. fail with next: archfit request: ask an owner, then wait or do other work. unknown: do the step that next: names, then check again." width="900">
  </picture>
</p>

1. Run `archfit rules` to see the rules for the files of the change. To see the rules for a file before you change it, give its path: `archfit rules orders/orders.go`.
2. Before you add a dependency between modules, run `archfit can <from> <to>`. Each side can be a module name, a file, a directory, or a Go import path. The target can also be a library.
3. Make the change.
4. Run `archfit check`. It compares the change with the target branch.
5. Do what the `next:` line says. `archfit: pass` means done.

`archfit check` judges the commits of the branch and the uncommitted changes. If the repository has no remote target branch, run `archfit check --base HEAD`. Then the check judges the last commit and the uncommitted changes. For the base of a change, see [`check`](commands.md#check).

Before the edit, ask about the two packages of `billing`:

```text
$ archfit can orders billing
orders -> billing: yes
  balance: 9/10 (min 7): contract, billing is high

$ archfit can orders billing/ledger
orders -> billing: coupling: billing/ledger is past the surface
  balance: 2/10 (min 7): intrusive, billing is high
  surface: billing/api (public)
  next: use the surface, or: archfit request -m "<why ledger belongs to the surface>"
```

As the target, a module name means its public part. A use of `billing/api` is a `contract` and gets 9/10. `billing/ledger` is inside the module. Thus, a use of it is `intrusive` and gets 2/10. The minimum is 7. For the scores, see [The `coupling` rule](coupling.md#the-coupling-rule).

### When a rule is in your way

| `next:` says | Do this |
| --- | --- |
| `fix the code` | Change the code so that the rule holds. |
| `use the surface, or: archfit request ...` | Use a package that the `surface:` line lists. If the package must be part of the surface, ask an owner. |
| `archfit request -m "<why you need it>"` | Ask an owner to allow the dependency. |
| `wait for an owner: #n` | Do other work. An owner answers request `#n`. |

To ask an owner, write only the reason:

```sh
archfit request -m "orders needs the ledger to post refunds"
```

`request` sends the errors of the last `archfit check` or `archfit can` result. If you edit or commit after that result, run the same command again before the request. With an open pull request, `request` posts the request on it. Without a GitHub remote, it prints the request. Show it to an owner:

```text
orders/orders.go:5: coupling: orders -> billing
  balance: 2/10 (min 7): intrusive, billing is high
  question: should billing/ledger be part of the surface of billing?
request: orders needs the ledger to post refunds
next: ask an owner     (open a pull request first if there is none)
```

While the request is open, do other work or wait for the owner. For each place that a request can go, see [`request`](commands.md#request).

Do not do these things:

- Do not copy code to get around a rule. A copy is an error of the `duplication` rule.
- Do not edit `.archfit.yaml` to make a check pass. The check uses the policy of the target branch. Thus, a branch that changes the policy gets `unknown`.

## Read the result

`archfit check` writes a record: one block for each error, then a status line. The record goes to stdout. Notes and tool errors go to stderr. For scripts, use [JSON output](commands.md#json-output) or [SARIF output](commands.md#sarif-output).

### The record

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/user-guide-record-dark.svg">
    <img src="assets/user-guide-record-light.svg" alt="A record of archfit check with each line labeled. orders/orders.go:5: coupling: orders -> billing/ledger is past the surface gives the place, the rule, and the error. why: gives the reason for the rule. balance: 2/10 (min 7): intrusive, billing is high gives the score, the minimum, the strength, and the target with its volatility. surface: billing/api (public) gives what the target lets other modules use. next: gives the one step to do. archfit: fail, 1 error gives the status and the number of errors." width="900">
  </picture>
</p>

`balance:` occurs only for a rule about coupling. `surface:` occurs only for a use past the surface. Other lines can occur:

- `instead:` follows `why:` when the rule of the owner has an `instead` text.
- An error with no file, such as an expired exception, names `.archfit.yaml`.
- `(not from this change)` ends the status line when each error comes from an expired exception.
- `policy: not protected` follows the status line when no workflow uses the Archfit Action. The result is then a local guide, not change control.
- `--verbose` adds the policy path and digest, and the engine version.

Dates show the days left, for example `2026-11-19 (9 days)`.

A pass is one line:

```text
$ archfit check
archfit: pass
```

A result with no verdict names a cause in place of a rule: `policy`, `base`, `tool`, or `import`:

```text
$ archfit check
base: no target branch: origin/HEAD is not set
  why: the check compares the change with the merge base of its target branch
  next: pass --base <target branch>
archfit: unknown, no verdict
```

### Why a check fails

Most results that are not `pass` come from one of three causes. Each record names its step on the `next:` line:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/user-guide-outcomes-dark.svg">
    <img src="assets/user-guide-outcomes-light.svg" alt="Three records of archfit check, one in each row. A graph error: the dependency is not in depends_on, so nobody allowed it, even though the balance can be 9 out of 10. Ask an owner with archfit request, or remove the import. A coupling error: a use past the surface of the target, with balance 2 out of 10 and a minimum of 7. Use the surface, or ask an owner. An unknown result: Archfit cannot judge, for example because a tool is missing. It is not a pass. Do the step that next: names." width="900">
  </picture>
</p>

A `graph` error can fail with a high balance. The balance scores how the code uses the target. The `graph` rule asks a different question: did an owner allow this dependency? In this record from a Go repository, the code uses the public part of `cloud`, so the balance is 9/10. But `feedcache` has no `depends_on` entry for `cloud`:

```text
$ archfit check
internal/feedcache/cache.go:20: graph: feedcache -> cloud is not an allowed dependency
  why: a new dependency between modules needs an owner
  balance: 9/10 (min 7): contract, cloud is high
  next: archfit request -m "<why you need it>"     (do not copy the code)
archfit: fail, 1 error
```

To clear it, ask an owner to add `cloud` to the `depends_on` of `feedcache`, or remove the import. A record can hold errors with different `next:` lines. Do the step of each error.

### Answers of `can`

`archfit can` writes one answer, `yes`, `no`, or `unknown`, and no status line. A `no` reads like an error of `check`. `can` applies no exception, and it does not see a cycle that the new dependency closes, so `check` gives the final result. See [`can`](commands.md#can) for the answers and their exit codes.

### Statuses

| Status | Meaning | Next step |
| --- | --- | --- |
| `pass` | The change adds nothing that a rule forbids. | None. A pass has no warnings. |
| `fail` | The change adds an error, or an exception expired. | Fix the code, or ask an owner, as `next:` says. |
| `waiting` | An open request covers each error. Only the App sets this status, on a pull request with `gate: required`. In advisory mode, the status stays `fail` and the check names the requests. | Wait for the owner. |
| `unknown` | No verdict. | Do the step that `next:` names, then run `check` again. |

The check selects the status in this order:

1. If the check cannot compare the change, the status is `unknown`. The cause is `base` or `policy`, and the check judges nothing more.
2. If the change adds an error, or an exception expired, the status is `fail`. The record also lists each reason for `unknown`.
3. If a tool is missing or an import does not resolve, the status is `unknown`. The cause is `tool` or `import`.
4. If none of these occur, the status is `pass`.

`unknown` is not a pass. The same tree, policy, engine version, and date give the same result. For the exit codes, see [Exit codes](commands.md#exit-codes). For the gates of the engine, see [Decision logic](architecture.md#decision-logic).

## Check pull requests on GitHub

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/user-guide-access-dark.svg">
    <img src="assets/user-guide-access-light.svg" alt="Two columns. With no account you get the Archfit CLI on your machine: check, can, report, replay, and the agent hooks. You also get the GitHub Action without the App: the job result shows in Actions, and there is no archfit/gate check. With a beta account you get the Archfit App, named Archfit Review on GitHub: the archfit/gate check, owner requests and answers on pull requests, and a required check through a branch ruleset. To start, request admission, install the App, and let the first owner register a passkey." width="900">
  </picture>
</p>

There are two levels of pull request checks:

| Level | What it does | What it needs |
| --- | --- | --- |
| The Action alone | A workflow runs the check. The job fails on each status except `pass`. | A workflow file. No account. See [Standalone check](https://github.com/coupling-dev/archfit-action/blob/main/docs/workflow.md#standalone-check). |
| The Action and the App | The Archfit App (listed on GitHub as Archfit Review) shows the `archfit/gate` check and a comment with `next:`. Owners answer requests in the App. The check is advisory or required. | An admitted beta account, and the App on the repository. |

The rest of this section sets up the App, in five steps. Each step names who does it:

| Role | Who |
| --- | --- |
| Admin | A repository administrator. |
| Owner | A GitHub login in `owners` of the policy. |
| Author | A person or an agent who opens a pull request. Authors do not sign in to the App or register a passkey. |

### Get beta access

**Who:** an admin of the account that owns the repository.

1. [Request beta access](https://github.com/coupling-dev/archfit/issues/new?template=beta-access.yml). Admission is for the whole account.
2. Wait for admission. You can do the next two steps while you wait. Until admission, the App page shows **Waiting to be admitted**, and the App does no checks.

**CAUTION:** The form makes a public issue. Do not write an email address, a token, a password, or the name of a private repository in it.

### Prepare the setup pull request

**Who:** an admin or an owner, on the default branch of a checkout that has a GitHub `origin`.

1. [Install the CLI](#install-the-cli) and the tools that `archfit doctor` lists.
2. Run `archfit setup`. It writes the missing files: the policy, the agent lines and hooks, and `.github/workflows/archfit.yaml` with the Action pinned by commit.
3. Review each file that `setup` lists: owners, modules, dependencies, exception dates, and the workflow pin.
4. If `next:` asks for an owner, write your GitHub login in `owners` in `.archfit.yaml`. Then run `archfit setup` again.
5. Run `archfit setup --publish`. It commits the files, pushes the `archfit/setup` branch, and opens the pull request.

- Each run of `setup` ends with `stage:`, `actor:`, and one `next:` line. For each stage, see [`setup`](commands.md#setup).
- To leave out the hooks, add `--no-hooks` to each `setup` command.
- If you open the pull request yourself, use the compare link and the body that `--publish` saved.

For the workflow inputs and permissions, see the [Action workflow reference](https://github.com/coupling-dev/archfit-action#workflow).

### Review the setup check

**Who:** an admin.

1. Install the App on the repository: [Archfit Review](https://github.com/apps/archfit-review/installations/new). If GitHub asks for organization approval, send the request to an organization administrator.
2. On the setup pull request, open **Checks**. Read `archfit/gate` for the current commit. Expect **Setup check finished: review the proposed files**.
3. If the App asks for a new upload, run the Archfit job again for that commit.
4. Review the policy and the workflow in **Files changed**.
5. Merge the setup pull request. The advisory checks start: `archfit/gate` reports on each pull request and blocks nothing.

A green Actions job alone does not show that the App got the result.

### Approve the first policy

**Who:** an owner who is also an admin.

Owners can answer requests only after this step.

1. In the App, register a passkey. The first passkey needs a one-time token from the operator. The App shows how to ask for it. Never put the token in an issue, a URL, or a screenshot. See [Register a passkey](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#register-a-passkey).
2. Approve the first policy in the App.

### Check a feature pull request

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/user-guide-request-dark.svg">
    <img src="assets/user-guide-request-light.svg" alt="A request on a pull request, from the author to the owner. The author pushes the pull request. The Action runs the check, and the App shows archfit/gate: fail with next: archfit request. The author runs archfit request or comments /archfit request. The App opens a request issue, and the check is waiting. The owner answers in the App: allow, or reject. After allow, the App merges the policy change and runs the check again, and archfit/gate passes. After reject, the author fixes the code." width="900">
  </picture>
</p>

1. Push the change, and open a pull request against the default branch.
2. Run `archfit check` in the feature checkout. Read the `next:` line.
3. If the check passes, continue the normal review.
4. If `next:` asks for an owner, run `archfit request -m "<why>"`. Or comment `/archfit request <why>` on the pull request.
5. Run `archfit status` to see the state of the request.
6. When the owner answers, read the new `archfit/gate` result. If the App asks for a new push, update the branch and push it.

Run `archfit status` to see each step of the request and who it waits for. See [`status`](commands.md#status) for an example.

The owner answers in the App. See [Answer a request](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#answer-a-request). For a worked example, see Pumba's [feature pull request](https://github.com/alexei-led/pumba/pull/414), [request](https://github.com/alexei-led/pumba/issues/415), and [policy change](https://github.com/alexei-led/pumba/pull/418).

### Make the check required

**Who:** an owner changes the policy, and an admin adds the ruleset.

Do this step after the first policy is approved and the advisory checks give results that you trust.

1. Set `gate: required` in the policy, in a reviewed pull request.
2. Add a branch ruleset that requires `archfit/gate` from the App. Start from the [ruleset template](rulesets/archfit-gate.json).
3. Choose the count of required GitHub approvals. With your usual count, a person reviews each policy pull request before the App merges it. With 0, the App merges an approved policy change by itself, but feature pull requests on that branch also need no review.
4. Keep an administrator bypass for emergencies. Do not give the App a bypass on the branch ruleset.

For the details, see [Configure the ruleset](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#configure-the-ruleset). A fork pull request cannot upload its result. For fork pull requests, [run the check in other CI](#run-the-check-in-other-ci).

## Run the check in other CI

1. On the runner, install the CLI and the [tools for the repository languages](languages.md#install-analyzers).
2. Fetch the target branch, with enough history to find the merge base.
3. Set `TARGET_BRANCH` to the base branch of the pull request.
4. Run the check:

   ```sh
   archfit check --base "origin/$TARGET_BRANCH"
   ```

5. Fail the job on each exit code except `0`. `unknown` (exit code `2`) is not a pass.

| CI service | The base branch of a pull request |
| --- | --- |
| GitLab CI | `$CI_MERGE_REQUEST_TARGET_BRANCH_NAME` |
| Bitbucket Pipelines | `$BITBUCKET_PR_DESTINATION_BRANCH` |
| Jenkins, multibranch pipeline | `$CHANGE_TARGET` |

A job in other CI gives a local verdict. For a required GitHub check, use the App and a branch ruleset. See [Make the check required](#make-the-check-required).

**CAUTION:** Keep runner secrets and package credentials away from the check on untrusted code. The analyzers and build tools can run code from the checkout. See [Analyzer trust boundary](languages.md#analyzer-trust-boundary).

## Work with coding agents

Agents follow the same `next:` line as people. `archfit init` and `archfit setup` write these five lines into `AGENTS.md`, between the `archfit:start` and `archfit:end` markers:

```text
Run `archfit rules` before you start and `archfit check` before you finish.
Do what `next:` says. `archfit: pass` means done.
Before a new dependency between modules: `archfit can <file> <target>`.
If a rule is in your way: `archfit request -m "<why>"`, then wait or do other work.
Never edit `.archfit.yaml`. Never copy code to get around a rule.
```

### Hooks

The hooks do steps 2 and 4 of [the work loop](#work-on-a-change) for the agent. After each edit, they run `archfit can` on each added import. When the agent stops, they run `archfit check`. The git pre-commit hook runs `archfit check` on the staged files. For each event and what it stops, see [Hook events](commands.md#hook-events).

1. Install the hooks. `archfit init` and `archfit setup` install the Claude Code and Codex hooks. `archfit doctor --fix` also installs the git pre-commit hook.
2. Run `archfit doctor`. Make sure that each hook shows `active`.
3. For Codex, start Codex and approve the hooks. Codex runs a project hook only after you trust it.
4. Commit `.claude/settings.json` and `.codex/hooks.json`. Then other clones and worktrees get the hooks.

`--no-hooks` on `init` or `setup` skips the hooks and keeps the hooks that exist. The pre-commit hook works with every harness. You can also install it through the pre-commit framework, in `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: https://github.com/coupling-dev/archfit
    rev: v0.10.5
    hooks:
      - id: archfit
```

Install the `archfit` binary first, then run `pre-commit install`.

### Claude Code plugin

The plugin replaces the repository hooks for Claude Code. It works in new clones and worktrees when `archfit` is on `PATH`. Install it one time:

```text
/plugin marketplace add coupling-dev/archfit
/plugin install archfit@archfit
```

Use the plugin or the repository hooks, not both. With both, each message and each check occurs two times.

- With the plugin, run `archfit init --no-hooks`. Or remove the `archfit hook run` entries from `.claude/settings.json`, and keep the other settings.
- `doctor --fix` installs the Claude Code hooks again when it finds Claude Code.
- To remove the plugin, run `/plugin uninstall archfit@archfit` and `/plugin marketplace remove archfit`. Then start Claude Code again, or load the plugins again.

The plugin installs hooks only. It does not install the CLI or the [portable skill](#portable-skill).

### Other harnesses

For pi, Cursor, Aider, or a custom runner, use one of two ways:

- **The harness has hooks.** Call `archfit hook run <event>` from them, with the hook event on stdin. The events and exits are the same as for Claude Code. See [Hook events](commands.md#hook-events).
- **The harness has no hooks.** Put these commands in the instructions of the agent:

| When | Command |
| --- | --- |
| At the start of a session | `archfit rules` |
| Before a new dependency | `archfit can <from> <to>` |
| Before the agent stops | `archfit check` |

### Agents without a shell

An agent that only opens pull requests cannot run `archfit`. It reads the result that the App writes on the pull request:

1. Read the comment of the App. It shows the status, the errors, and the next step.
2. Read the `archfit/gate` check. Only `success` lets the change merge.
3. Do what `next:` says. Push a fix to the code, not to the policy.
4. If a rule is in your way, reply `/archfit request <why>` on the pull request. Then wait.

### Sessions without a human

An unattended agent cannot get an answer from an owner during the session. Two results need an owner:

- A `fail` whose `next:` is `archfit request`. The policy does not allow the change.
- An `unknown` with cause `policy` and `why: only owners change the policy`. The branch changed the policy.

The agent can clear an `unknown` whose `next:` names a tool or a `git fetch`. When the agent gets a result that it cannot clear:

1. Stop. Do not try the same change again.
2. Report the error, the rule, and what you need from the owner. With a shell, run `archfit request -m "<why>"`.
3. Keep `.archfit.yaml` as it is.

A `waiting` check means that a request is open. It does not ask for a new push.

### Portable skill

The repository holds a [portable skill](../skills/archfit/SKILL.md) for onboarding and for the check of code changes. If your harness supports skills, point it at `skills/archfit/`, or copy that directory into its skill directory.

## Owner tasks

Owners keep the policy correct and answer requests.

| Task | Command or place |
| --- | --- |
| See the state of the whole tree: drift, exceptions near their date, places that the check cannot read | [`archfit report`](commands.md#report) |
| See how the last merged changes do under the current policy | [`archfit replay --last 30`](commands.md#replay) |
| See the modules by layer, with their allowed dependencies | `archfit rules --graph` |
| Read one rule in full, with its exceptions | `archfit rules <rule-id>`, for example `archfit rules graph` |
| Try a candidate policy on a change | `archfit check --policy candidate.yaml` |
| Answer a request | The App. See [Answer a request](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#answer-a-request). |

`check --policy` judges the change with the candidate file. It does not compare the file with the target branch, and it keeps nothing for `archfit request`.

An exception with a date fails every change after that date while the code still breaks the rule. `archfit report` lists the exceptions within 14 days of their date. Before the date, fix the code, or change the date in a reviewed policy pull request. See [Exceptions](configuration.md#exceptions).

## Update Archfit

| Part | How to update it |
| --- | --- |
| CLI from Homebrew | `brew upgrade archfit` |
| CLI from Go | `go install github.com/coupling-dev/archfit/cmd/archfit@latest` |
| The Action in the workflow | See [Upgrade the Action](https://github.com/coupling-dev/archfit-action/blob/main/docs/workflow.md#upgrade-the-action). |
| The pre-commit framework | Change `rev:` in `.pre-commit-config.yaml` to the new tag. |
| The engine image | Change the image tag in your command. |

Use the same engine version on your machine and in the workflow. `archfit doctor` tells you if the local engine matches the workflow pin.

## Remove Archfit

1. If a branch ruleset requires `archfit/gate`, remove that requirement first. If you do not, the required check stays pending and blocks merges.
2. Remove the repository from the App installation. See [Remove the App from a repository](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#remove-the-app-from-a-repository).
3. In a pull request, delete `.archfit.yaml` and `.github/workflows/archfit.yaml`.
4. In the same pull request, review and remove the other Archfit entries. Keep the settings that are not for Archfit:
   - the block between `archfit:start` and `archfit:end` in `AGENTS.md`
   - the `archfit hook run` entries in `.claude/settings.json` and `.codex/hooks.json`
   - `.archfit-cache/` in `.gitignore`
5. Remove the git pre-commit hook, or the `archfit` entry in `.pre-commit-config.yaml`.
6. Delete the `.archfit-cache/` directory.

## Troubleshooting

Run `archfit doctor` to see the tools and hooks. Then read the `next:` line of the command that failed. To tell a failed rule from a missing verdict, see [Exit codes](commands.md#exit-codes).

### The result is unknown

| The record says | Cause | Fix |
| --- | --- | --- |
| `policy: no policy file` | The repository has no `.archfit.yaml`. | Run `archfit init`. See [Create a policy](#create-a-policy). |
| `base: no target branch` | The clone has no `origin/HEAD`, and you gave no `--base`. | Run `git remote set-head origin --auto`, or give `--base origin/<branch>`. |
| `base: <ref> names no commit in this clone` | The clone does not have the target branch. | Run `git fetch`. |
| `base: ... have no merge base` and `next: git fetch --unshallow` | The clone is shallow. | Run `git fetch --unshallow`. In CI, fetch the full history. |
| `base: ... have no merge base` and `next: pass --base ...` | The branch and the target branch share no history. | Give `--base` with the correct target branch. |
| `policy: differs from ...` or `changed on ...` | The local policy is not the policy of the target branch. | See [Policy differs from the target](#policy-differs-from-the-target). |
| `why: the policy does not fit the files of the tree` | The policy does not agree with the files of this tree. | Do what `next:` says: fix `.archfit.yaml`, or ask an owner to fix it on the target branch. |
| Cause `tool` | A tool that the check needs is missing. | Run `archfit doctor --fix`, or install the tool. See [Tools](#tools). |
| Cause `import` | An import does not resolve, or a file does not parse. | Fix the import or the syntax. See [What the check reads](languages.md#what-the-check-reads). |

### Policy differs from the target

A change cannot judge itself under a policy that it changes. When the branch changed `.archfit.yaml`, `next:` restores the file:

```text
.archfit.yaml: policy: differs from origin/main
  why: only owners change the policy
  next: git checkout origin/main -- .archfit.yaml
archfit: unknown, no verdict
```

Restore the file on your branch. Open a separate policy pull request for an owner. An owner can try the candidate with `archfit check --policy candidate.yaml`.

When an owner changed the policy on the target branch after your branch started, the record says so:

```text
.archfit.yaml: policy: changed on origin/main since this branch started
  why: the check uses the policy on origin/main
  next: git merge origin/main, then run archfit check again
```

Merge the target branch into your branch, and run `archfit check` again.

### Tools

| Symptom | Cause | Fix |
| --- | --- | --- |
| `doctor` shows a tool as missing, but you installed it. | Archfit uses the `PATH` of its own process. | Run `command -v <tool>` and `which -a <tool>`. Correct the order of `PATH`. |
| `sg` exists, but the extraction fails. | Another program named `sg` comes before ast-grep on `PATH`. | Run `sg --version`. Put ast-grep first on `PATH`. |
| The record lists a file under `not read:`. | A syntax error, file permissions, language settings, or a missing tool. | Correct the cause that the record names. |
| No source file matches a module path. | `-C` selects another directory, or `paths` in the policy is wrong. | Examine `-C` and `paths`. If the policy must change, ask an owner. |
| `archfit report` shows `evidence not complete:`. | An optional report tool is missing or gave partial evidence. | Report tools do not change the check. See [Report tool status](languages.md#report-tool-status). |

### Hooks do not run

| Symptom | Cause | Fix |
| --- | --- | --- |
| `doctor` shows a hook as `inactive`. | The hook is not installed, or the harness turns it off. | Read the reason that `doctor` shows, then run `archfit doctor --fix`. |
| The Claude Code hooks do not run. | `disableAllHooks` is set in the project settings of Claude Code. | Remove the setting. |
| The Codex hooks do not run. | Codex does not trust the hooks yet. | Start Codex and approve the hooks. |
| The hooks run in one clone only. | git ignores the settings file. | Commit `.claude/settings.json` and `.codex/hooks.json`. |
| Each message and check occurs two times. | The plugin and the repository hooks are both active. | Keep one of them. See [Claude Code plugin](#claude-code-plugin). |
| `doctor --fix` does not write the pre-commit hook. | The repository has a pre-commit hook from another tool, or a shared hooks directory. | `doctor` prints the line to add. Add it to your hook. |

### Requests

| Symptom | Cause | Fix |
| --- | --- | --- |
| `no check result for this tree` | You edited or committed after the last `check` or `can`. | Run the same command again, then send the request. |
| `nothing to ask` | The last result is a pass, or each error needs a code fix. | Fix the code as `next:` says. |
| `the last output has no verdict` | The last result is `unknown`. | Do what its `next:` says, then run `archfit check`. |
| `next: gh auth login` | Archfit found no GitHub credentials. | Run `gh auth login`, or set `GH_TOKEN`. |
| `(open a pull request first if there is none)` | A request from `check` goes on a pull request. The branch has none. | Push the branch and open a pull request. Then run `archfit request` again. |
| `outcome unknown` | The send stopped before GitHub replied. | The request can already be on GitHub. Look at the pull request or issue before you send it again. |

A GitHub check does not replace the local result. For each place that a request can go, see [`request`](commands.md#request).

### Clear cached facts

To clear the cached facts, delete `.archfit-cache/facts/` at the repository root. The next run reads them again. See [Fact cache](architecture.md#fact-cache).
