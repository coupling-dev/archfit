# Archfit

**Architecture drift, caught at the pull request.**

Archfit is the engine of a three-part tool. The engine checks a change against your architecture policy. The [Action](https://github.com/coupling-dev/archfit-action) runs the check in CI. The [App](https://github.com/coupling-dev/archfit-app) records the owner decisions.

Tests can pass even when `orders` starts importing billing's private `ledger`. Archfit checks that change against the boundaries you declared. It tells the author which API to use, or how to request a boundary change. A **surface** is the part of a module that other modules may use. A **balance** is a score from 1 to 10 for one dependency: how well it fits the surface of its target and how often the target changes.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg">
    <img src="docs/assets/hero-light.svg" alt="A module map and three command records. The orders module adds a dependency on billing/ledger, which is not in the public API of billing. Archfit scores it 2 out of 10, and the check gives fail. The author uses billing/api instead. It scores 9 out of 10, and the check gives pass. A boundary that must move goes to an owner as a request. The owner changes the policy in a reviewed pull request." width="900">
  </picture>
</p>

The loop has four steps: declare the boundaries, check each change, take the one `next:` step, and let an owner decide on the record. A change that reaches into `billing/ledger` scores 2/10, so the check fails. The author uses `billing/api` instead (9/10) and the check passes. If the boundary itself has to move, an owner decides in a reviewed policy pull request. The module names are examples.

> **Status:** beta. The CLI is open source under Apache-2.0. A plain CI check with the Action needs no account. The `archfit/gate` check and owner decisions need an admitted beta account ([apply with the form](https://forms.gle/wCQtKz6TjSKTkidBA)) and the Archfit App. See [where Archfit runs](#where-archfit-runs).

**[Try it in 5 minutes](#try-it-in-5-minutes)** · [Check a change locally](docs/user-guide.md#work-on-a-change) · [Try a GitHub pull request](docs/user-guide.md#check-pull-requests-on-github) · [All documentation](docs/README.md)

## The problem: erosion, one passing pull request at a time

You declare modules and boundaries. Then every change passes the tests, the linter, and review. A little at a time, code reaches past a module's public surface, copies another module's knowledge, or adds a dependency that nobody decided on. Nothing fails until a change to one module breaks three others.

**Drift** is the gap between the design you declared and the code you have. **Erosion** is that gap growing, one change at a time.

| Check | The question it answers |
| --- | --- |
| Tests | Does the code behave? |
| Import linter | Is this import allowed? |
| Archfit | Is the dependency allowed? Does it go through the declared surface? Is that coupling balanced for how fast the target changes? Who may decide otherwise? |

## How Archfit stops it

1. **Declare** the architecture once, in `.archfit.yaml`: the modules, the surface of each, how fast each one changes, and who owns it.
2. **Check** each change against it.
3. **Take one step.** The record names the one `next:` step.
4. **Let an owner decide** when the policy must change. The decision stays on the record.

This record is from Archfit's own repository: one import added and never committed.

```text
$ archfit check
internal/config/views.go:4: coupling: policy-config-adapter -> internal/assessment/score is past the surface
  why: new knowledge across a module boundary needs a balance of at least 7
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  surface: internal/assessment/finding (public)
  next: use the surface, or: archfit request -m "<why score belongs to the surface>"
archfit: fail, 1 error
```

Each line answers one question. `balance` scores how well the coupling fits, from 1 to 10. Higher is better. `surface` is the part of the target that other modules may use. `next` is the one step to take. The [glossary](docs/glossary.md) defines each term. A check can also fail on a dependency that nobody allowed, even when the balance is 9/10: see [Why a check fails](docs/user-guide.md#why-a-check-fails).

The author can fix the import and run the check again, or ask an owner to change the policy in a reviewed pull request. Before adding a dependency, ask `archfit can <from> <to>`. It applies the same rules to that one dependency, but no exception and no cycle, so run `check` for the status. `archfit report` checks the current tree, and `archfit replay` applies today's policy to past changes. See [how to read a result](docs/user-guide.md#the-record).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/workflow-dark.svg">
    <img src="docs/assets/workflow-light.svg" alt="An owner declares the architecture in .archfit.yaml. Archfit checks every change. A passing change merges. A failing change gets a fix and a new check. A change that needs a new rule goes to an owner: the author asks with archfit request, the owner decides in a reviewed policy pull request, and the declared policy changes. The report and replay commands read the same policy to find existing drift." width="900">
  </picture>
</p>

The owner's path is a normal workflow, not an escape hatch. In Pumba, a [feature pull request](https://github.com/alexei-led/pumba/pull/414) failed a rule. The author [asked for the dependency](https://github.com/alexei-led/pumba/issues/415). The owner [allowed it in a separate policy pull request](https://github.com/alexei-led/pumba/pull/418). Later changes can use that dependency under the updated policy.

## Try it in 5 minutes

This trial runs on your machine. It needs no account and changes nothing on GitHub. It uses a small Go repository that you make below, with `orders`, `billing/api`, and `billing/ledger`. `orders` uses `billing/api`.

Install Archfit, and make the sample repository in an empty directory:

```sh
brew install coupling-dev/tap/archfit

mkdir shop && cd shop
mkdir -p orders billing/api billing/ledger
printf 'module example.com/shop\n\ngo 1.22\n' > go.mod
printf 'package api\n\nfunc Charge(cents int) int { return cents }\n' > billing/api/api.go
printf 'package ledger\n\nfunc Post(cents int) int { return cents }\n' > billing/ledger/ledger.go
printf 'package orders\n\nimport "example.com/shop/billing/api"\n\nfunc Place(cents int) int { return api.Charge(cents) }\n' > orders/orders.go
git init -q && git add . && git commit -qm "Add orders and billing"
```

Then write a first policy:

```sh
archfit init --no-hooks     # writes .archfit.yaml and AGENTS.md; does not install the agent hooks
```

`init` makes one module for each directory. Make `billing` one module with a narrow surface. Replace `.archfit.yaml` with this policy:

```yaml
version: 1
owners: [your-login]
modules:
  billing:
    paths: [billing/**]
    public: [billing/api]
  orders:
    paths: [orders/**]
    depends_on: [billing]
```

Check the working tree. `--base HEAD` compares with the last commit, so the trial needs no remote:

```text
$ archfit check --base HEAD
archfit: HEAD has no .archfit.yaml: judged with the local policy
archfit: pass
policy: not protected
```

Now change `orders/orders.go` to import `billing/ledger` too, past the surface:

```go
package orders

import (
    "example.com/shop/billing/api"
    "example.com/shop/billing/ledger"
)

func Place(cents int) int { return ledger.Post(api.Charge(cents)) }
```

The check fails:

```text
$ archfit check --base HEAD
archfit: HEAD has no .archfit.yaml: judged with the local policy
orders/orders.go:5: coupling: orders -> billing/ledger is past the surface
  why: new knowledge across a module boundary needs a balance of at least 7
  balance: 2/10 (min 7): intrusive, billing is high
  surface: billing/api (public)
  next: use the surface, or: archfit request -m "<why ledger belongs to the surface>"
archfit: fail, 1 error
policy: not protected
```

The policy sets no `volatility` for `billing`, so Archfit counts it as `high`. Declare it `low` (add `volatility: low` under `billing`), and the same import passes:

```text
$ archfit can orders billing/ledger
orders -> billing: yes
  balance: 8/10 (min 7): intrusive, billing is low
policy: not protected
```

That is the whole rule: [use the declared surface, and reach past it only into a module that you declared low volatility](#the-strictness-rule). `policy: not protected` is information, not an error: no GitHub workflow guards the policy yet.

In a repository that has an `origin` remote, `archfit check` needs no `--base`. It compares with `origin/HEAD`. If `origin/HEAD` is not set, run `git remote set-head origin --auto`.

Next, run the policy over your merged history. `archfit replay` reads only your local git history. It needs `origin/HEAD`:

```text
$ archfit replay --last 30
replay: 30 merged pull requests read: 30 passed, 0 would have needed an owner, 0 to look at first
source: first-parent history of origin/main, read locally; each change against its first parent, under the current policy
```

This is the shortened output on Archfit's own repository. Each change counts as passed, as one that would have needed an owner, or as one to look at first. A change to look at first broke a rule that says `fix the code`, or Archfit could not judge it. Missing evidence never counts as a pass. Then run `archfit check` on a change, or [start pull request checks on GitHub](docs/user-guide.md#check-pull-requests-on-github). Other install routes are in the [user guide](docs/user-guide.md#install-the-cli).

## The model: Balanced Coupling

Archfit gets its scores from the model in Vlad Khononov's book [Balancing Coupling in Software Design](https://www.oreilly.com/library/view/balancing-coupling-in/9780137353514/) (Addison-Wesley). Coupling is not bad in itself. It is out of balance when a lot of knowledge crosses a long distance into something that changes often.

| Dimension | The question | How Archfit reads it |
| --- | --- | --- |
| Strength | How much knowledge crosses the boundary? | The declared surface of the target: `public`, `model`, or anything else in the module. |
| Distance | How costly is it to change both sides together? | Any module boundary is the same distance. |
| Volatility | How fast does the target change? | `volatility` or `subdomain` in the policy: `low`, `medium`, or `high`. A module with neither counts as `high`. |
| Balance | Is that mix sustainable? | A lookup of the first by the third. A change fails below `min_balance`, default 7. |

### The strictness rule

Distance is the same for every module boundary. So the balance is a lookup in a table of nine cells: the part of the target that the use reaches, by the declared volatility of the target. These are the scores, with the default `min_balance` of 7:

| The use reaches | Target `high` (or undeclared) | Target `medium` | Target `low` |
| --- | --- | --- | --- |
| The `public` surface | 9, passes | 9, passes | 9, passes |
| The `model` surface | 7, passes | 7, passes | 8, passes |
| Past the surface | 2, fails | 5, fails | 8, passes |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/coupling-path-dark.svg">
    <img src="docs/assets/coupling-path-light.svg" alt="A new dependency from orders to billing/ledger meets two checks. The rule check asks if the policy allows orders to depend on billing. If it does not, the check fails, even with a balance of 9 out of 10. The balance check asks if the use goes through the declared surface of billing. If it does, the check passes: the balance is 9 for the public part and 7 or 8 for the model part. If it does not, the check asks if billing is declared low volatility. If it is, the check passes with balance 8. If it is not, the check fails: the balance is 2 for high volatility and 5 for medium. Undeclared volatility counts as high. Lowering it is a policy change for an owner." width="900">
  </picture>
</p>

The rule: use the declared surface, and reach past it only into a module that you declared low volatility. The score is ordinal, with five values, and it does not claim more precision than the table. The formula, the book chapters, and the choices that are Archfit's own are in [the coupling model](docs/coupling.md). You declare the surface and the volatility, and Archfit reads only the imports. Lowering a declared volatility loosens the policy, so only an owner can approve it. Archfit is an independent implementation of the model. A mistake in how it reads the model is Archfit's, not the book's.

## Made for coding agents

Coding agents follow the same `next:` line as developers. `archfit init` writes the instructions into `AGENTS.md` and installs hooks for Claude Code and Codex: see [work with coding agents](docs/user-guide.md#work-with-coding-agents).

## What Archfit does not do

- **It reads the boundaries you declare.** It does not infer modules, strength, or volatility from the code or its history. Volatility is your declaration.
- **It scores across module boundaries only.** A dependency inside one module has no strength, so Archfit abstains.
- **It does not see coupling that leaves no import.** Message records duplicated in each service, a `.proto` that another project compiles, and HTTP calls are outside the dependency graph.
- **It reads no history for trends.** The report dimensions named `drift` and `change_locality` are always `unmeasured`.
- **Measurements never gate.** `repository: clean` means no rule error outside the exceptions. The measurements under it, such as `unbalanced_edge` and `encapsulation`, describe the tree. Only the rules decide a change.
- **Missing evidence is not a pass.** A result that cannot be decided is `unknown` and exits with `2`.

## Where Archfit runs

| Language | Notes |
| --- | --- |
| Go | Reads `go.mod` or a `go.work` workspace. Needs only `git`. |
| TypeScript and JavaScript | Needs `ast-grep`. |
| Python | A flat or `src/` package. Needs `ast-grep`. |
| Rust | Needs `cargo`, and `ast-grep` for literals. |
| .NET | C# SDK-style projects, net8.0 and later. Needs the `dotnet` SDK, and `ast-grep` for literals. |

See [language support](docs/languages.md) for tool requirements and evidence limits. The CLI, and the [Action](https://github.com/coupling-dev/archfit-action) alone in GitHub Actions, need no account. The [App](https://github.com/coupling-dev/archfit-app) adds a separate `archfit/gate` check and records owner decisions. It needs beta admission: see [Check pull requests on GitHub](docs/user-guide.md#check-pull-requests-on-github).

[User guide](docs/user-guide.md) · [Configuration](docs/configuration.md) · [Coupling model](docs/coupling.md) · [Commands](docs/commands.md) · [Glossary](docs/glossary.md) · [Engine architecture](docs/architecture.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [License](LICENSE)
