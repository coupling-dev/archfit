# Archfit

**Architecture drift, caught at the pull request.**

Tests can pass even when `orders` starts importing billing's private `ledger`. Archfit checks that change against the boundaries you declared and tells the author which API to use, or how to request a boundary change.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg">
    <img src="docs/assets/hero-light.svg" alt="A module map and three command records. The orders module adds a dependency on billing/ledger, which is not in the public API of billing. Archfit scores it 2 out of 10, and the check gives fail. The author uses billing/api instead. It scores 9 out of 10, and the check gives pass. A boundary that must move goes to an owner as a request. The owner changes the policy in a reviewed pull request." width="900">
  </picture>
</p>

A change reaches into `billing/ledger` and scores 2/10, so the check fails. The author uses `billing/api` instead (9/10) and the check passes. If the boundary itself has to move, an owner changes it in a reviewed policy pull request. The module names are examples.

> **Status:** beta. The CLI is open source under Apache-2.0. Pull request checks on GitHub need an admitted beta account and the Archfit App. See [where Archfit runs](#where-archfit-runs).

**[Try it on your own history](#try-it-on-your-own-history)** · [Check a change locally](docs/user-guide.md#work-on-a-change) · [Try a GitHub pull request](docs/user-guide.md#check-pull-requests-on-github) · [All documentation](docs/README.md)

## The problem: erosion, one passing pull request at a time

You declare modules and boundaries. Then every change passes the tests, the linter, and review. A little at a time, code reaches past a module's public surface, copies another module's knowledge, or adds a dependency that nobody decided on. Nothing fails until a change to one module breaks three others.

**Drift** is the gap between the design you declared and the code you have. **Erosion** is that gap growing, one change at a time.

| Check | The question it answers |
| --- | --- |
| Tests | Does the code behave? |
| Import linter | Is this import allowed? |
| Archfit | Is this new coupling balanced for how far it reaches and how fast its target changes? Who may decide otherwise? |

## How Archfit stops it

You declare the architecture once, in `.archfit.yaml`: the modules, the public surface of each, how fast each one changes, and who owns it. Archfit checks each change against it. This record is from Archfit's own repository: one import added and never committed.

```text
$ archfit check
internal/config/views.go:4: coupling: policy-config-adapter -> internal/assessment/score is past the surface
  why: new knowledge across a module boundary needs a balance of at least 7
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  surface: internal/assessment/finding (public)
  next: use the surface, or: archfit request -m "<why score belongs to the surface>"
archfit: fail, 1 error
```

Each line answers one question. `balance` scores how well the coupling fits, from 1 to 10. Higher is better. `surface` is the part of the target that other modules may use. `next` is the one step to take. The [glossary](docs/glossary.md) defines each term.

The author can fix the import and run the check again, or ask an owner to change the policy in a reviewed pull request. Before adding a dependency, ask `archfit can <from> <to>`. It applies the same rules to that one dependency, but no exception and no cycle, so run `check` for the status. `archfit report` checks the current tree, and `archfit replay` applies today's policy to past changes. See [how to read a result](docs/user-guide.md#the-record).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/workflow-dark.svg">
    <img src="docs/assets/workflow-light.svg" alt="An owner declares the architecture in .archfit.yaml. Archfit checks every change. A passing change merges. A failing change gets a fix and a new check. A change that needs a new rule goes to an owner: the author asks with archfit request, the owner decides in a reviewed policy pull request, and the declared policy changes. The report and replay commands read the same policy to find existing drift." width="900">
  </picture>
</p>

The owner's path is a normal workflow, not an escape hatch. In Pumba, a [feature pull request](https://github.com/alexei-led/pumba/pull/414) failed a rule. The author [asked for the dependency](https://github.com/alexei-led/pumba/issues/415). The owner [allowed it in a separate policy pull request](https://github.com/alexei-led/pumba/pull/418). Later changes can use that dependency under the updated policy.

## Try it on your own history

Run the policy over your last merged changes before you turn anything on. `archfit init` writes `.archfit.yaml` and the agent hooks into your repository, so review them. `archfit replay` only reads your local git history: it fetches nothing and leaves your working tree as it was.

```sh
brew install coupling-dev/tap/archfit
archfit init                # writes .archfit.yaml: review it; add --no-hooks to skip the agent hooks
archfit replay --last 30    # how the last 30 merged changes would have fared
```

This is the shortened output of `archfit replay --last 30` on Archfit's own repository:

```text
replay: 30 merged pull requests read: 30 passed, 0 would have needed an owner, 0 to look at first
source: first-parent history of origin/main, read locally; each change against its first parent, under the current policy
```

Each change counts as passed, as one that would have needed an owner, or as one to look at first. A change to look at first broke a rule that says `fix the code`, or Archfit could not judge it. Missing evidence never counts as a pass. On a large repository, `replay` can take a minute. Ctrl-C stops it.

Next, run `archfit check` on a change, or [start pull request checks on GitHub](docs/user-guide.md#check-pull-requests-on-github) with `archfit setup`. Other install routes are in the [user guide](docs/user-guide.md#install-the-cli).

## The model: Balanced Coupling

Across a module boundary, using `billing`'s public API scores 9/10. Reaching into its `ledger` scores 2/10 when you have declared `billing` as changing often.

Archfit gets those scores from the model in Vlad Khononov's book [Balancing Coupling in Software Design](https://www.oreilly.com/library/view/balancing-coupling-in/9780137353514/) (Addison-Wesley). Coupling is not bad in itself. It is out of balance when a lot of knowledge crosses a long distance into something that changes often.

| Dimension | The question | How Archfit reads it | Book |
| --- | --- | --- | --- |
| Strength | How much knowledge crosses the boundary? | The target's declared surface. `public` is `contract` (1), `model` is `model` (3), anything else in the module is `intrusive` (10). | Chapter 7 |
| Distance | How costly is it to change both sides together? | Any module boundary is 9. | Chapter 8 |
| Volatility | How fast does the target change? | `volatility` or `subdomain` in the policy: `low` 3, `medium` 6, `high` 10. A module with neither counts as `high`. | Chapter 9 |
| Balance | Is that mix sustainable? | `balance = max(\|S − D\|, 10 − V) + 1`. A change fails below `min_balance`, default 7. | Chapter 10 |

[The coupling model](docs/coupling.md) has the balance for each volatility and the full rules, including copies. Archfit is an independent implementation of the model. A mistake in how it reads the model is Archfit's, not the book's.

## Made for coding agents

Coding agents follow the same `next:` line as developers. `archfit init` writes the instructions into `AGENTS.md` and installs hooks for Claude Code and Codex: see [work with coding agents](docs/user-guide.md#work-with-coding-agents).

## What Archfit does not do

- **It reads the boundaries you declare.** It does not infer modules, strength, or volatility from the code or its history. Volatility is your declaration.
- **It scores across module boundaries only.** A dependency inside one module has no strength, so Archfit abstains.
- **It does not see coupling that leaves no import.** Message records duplicated in each service, a `.proto` that another project compiles, and HTTP calls are outside the dependency graph.
- **It reads no history for trends.** The `drift` and `change_locality` dimensions of the report are always `unmeasured`.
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
