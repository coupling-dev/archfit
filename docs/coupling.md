# Coupling model

Archfit scores each dependency between two modules with the Balanced Coupling model from Vlad Khononov's book [Balancing Coupling in Software Design](https://www.oreilly.com/library/view/balancing-coupling-in/9780137353514/), chapters 7 to 10. This page shows the model, how Archfit measures it from your code and policy, and what Archfit leaves out. For the policy keys, see [Configuration](configuration.md). For the report metrics, see [`report`](commands.md#report).

## The model

A dependency shares knowledge. The module that is used (upstream) shares what it knows with the module that uses it (downstream). The book asks three questions about that knowledge.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-dimensions-dark.svg">
    <img src="assets/coupling-dimensions-light.svg" alt="The orders module depends on the billing module, so knowledge flows from billing to orders. Strength asks how much knowledge crosses. Distance asks how far it travels. Volatility asks how often billing changes. The balance combines the three on a scale of 1 to 10." width="900">
  </picture>
</p>

Coupling is not bad in itself. It is out of balance when much knowledge travels far into a module that changes often. The book combines the three dimensions in two steps:

1. **Strength against distance.** Opposite levels give modularity. Equal levels give complexity.
2. **Volatility.** Complexity costs little when the upstream module seldom changes.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-quadrants-dark.svg">
    <img src="assets/coupling-quadrants-light.svg" alt="A two by two grid. High strength at low distance is high cohesion. High strength at high distance is global complexity. Low strength at low distance is local complexity. Low strength at high distance is loose coupling. Every dependency between two modules is in the high distance column: the public part is loose coupling, a use past the surface is global complexity. A complex cell is still balanced when the upstream module has low volatility." width="900">
  </picture>
</p>

As a rule in the book: `BALANCE = (STRENGTH XOR DISTANCE) OR NOT VOLATILITY`. The [balance formula](#balance-formula) puts the same rule on a scale from 1 to 10.

## How Archfit measures each dimension

The book gives each dimension a scale from 1 to 10. Archfit uses the values that it can read from the code and the policy. Where it cannot read a value, it gives no score.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-scales-dark.svg">
    <img src="assets/coupling-scales-light.svg" alt="Three scales from 1 to 10. Strength: Archfit scores contract 1 from public, model 3 from model, and intrusive 10 from any other path. It finds copies (symmetric 9) without a score and does not measure functional 8. Distance: Archfit uses 9 for every module boundary and gives no score inside one module (2); it does not use 1, 3 to 7, 8 or 10. Volatility: Archfit reads low 3, medium 6 and high 10 from the policy; undeclared counts as 10; it does not use legacy 1." width="900">
  </picture>
</p>

### Strength

The book has four levels of strength: contract, model, functional, and intrusive. A copy is symmetric, the strongest degree of functional coupling. Archfit reads strength from one fact: where the used path sits in the surface of the target module, its `public` and `model` globs.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-surface-dark.svg">
    <img src="assets/coupling-surface-light.svg" alt="The orders module uses three paths of the billing module, which has high volatility. billing/api is in public: contract, strength 1, balance 9, passes. billing/domain is in model: model, strength 3, balance 7, passes. billing/ledger is in neither: intrusive, strength 10, balance 2, fails the default minimum of 7." width="900">
  </picture>
</p>

- A path in `public` is `contract` (1). A path in `model` is `model` (3). Any other path of the module is `intrusive` (10).
- A module that declares neither `public` nor `model` is public as a whole. So is a module that the report adds on its own, such as a Go workspace member or an uncovered Rust module.
- A glob covers a path, or, for a file, the directory that holds it: `public: [pkg/api]` covers `pkg/api/client.ts`, not `pkg/api/deep/x.ts`.
- A dependency inside one module, or to a path in no module, has no strength. Archfit abstains.
- The check, `can`, `request`, and the report use this one rule, in every language. One dependency has one strength and one balance.
- Type facts (Go `go/types`, .NET Roslyn symbols, Python private names) and connascence never set a strength. A C# `internal` member used through `InternalsVisibleTo` in a public file stays `contract`.

### Distance

The book's distance scale goes from one object (1) to systems of different vendors (10), and the far end depends on your level. Archfit measures modules, so every module boundary is the far end:

| Where the dependency goes | Distance |
| --- | --- |
| Into another module | 9 |
| Inside one module | 2. No strength, so no score. |
| To a path in no module | Unknown. Archfit abstains. |

Owner and deploy-unit labels name a boundary, but do not change its distance.

### Volatility

The book derives volatility from the subdomain: core changes most, supporting and generic change little. Archfit reads it from the policy, never from Git history:

| Policy of the target module | Volatility |
| --- | --- |
| `volatility: low`, or `subdomain: supporting` or `generic` | 3 |
| `volatility: medium` | 6 |
| `volatility: high`, or `subdomain: core` | 10 |
| Neither key | 10, reported as unrated |

- `volatility` wins over `subdomain`. The upstream module decides: a dependency takes the volatility of its target.
- The report shows undeclared volatility as a gap and can recommend `declare_volatility`.
- Volatility is a declared expectation, not measured churn. A low balance is a risk, not an observed cascade.

## Balance formula

Archfit uses the formula of chapter 10 as the book gives it:

```text
balance = max(|S − D|, 10 − V) + 1
```

- `|S − D|` is modularity and `10 − V` is stability. The higher one wins, so either one can balance a dependency.
- `+ 1` keeps the result from 1 to 10. Higher is better. Unknown strength or distance gives no score, not 0.

Between two modules, D is always 9. So a use past the surface of a `high` module scores `max(|10 − 9|, 10 − 10) + 1 = 2`. The same use into a `low` module scores `max(1, 7) + 1 = 8`: low volatility balances it.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-balance-dark.svg">
    <img src="assets/coupling-balance-light.svg" alt="Rows are the volatility of the target: low 3, medium 6, high 10. Columns are the use: public part (contract 1), model part (model 3), past the surface (intrusive 10). Low: 9, 8, 8. Medium: 9, 7, 5. High: 9, 7, 2. The default min_balance is 7, so a use past the surface fails into a medium or high module." width="900">
  </picture>
</p>

The bands are `critical` (1–2), `high` (3–4), `medium` (5–6), `low` (7–8), and `none` (9–10).

## How Archfit applies the model

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-automation-dark.svg">
    <img src="assets/coupling-automation-light.svg" alt="Archfit reads the policy, the imports and the literals of a change. It scores each dependency between two modules: strength from the surface of the target, distance 9, and the volatility of the target, then the balance. archfit can answers before an import. archfit check fails a new use below min_balance. archfit request asks an owner to change the surface. archfit report measures the whole tree and never decides a change." width="900">
  </picture>
</p>

### The `coupling` rule

The built-in `coupling` rule checks each new use across a module boundary, also inside an allowed dependency. A balance below `min_balance` (default 7) is an error. For the mode and `min_balance`, see [Built-in rules](configuration.md#built-in-rules).

In short: a module can use the public part and the model part of an allowed dependency. It can reach past the surface only into a `low` module. With `min_balance: 8`, a use of the model part passes only into a `low` module.

`archfit rules <path>` lists the surface of each allowed dependency. Ask before you write the import. These are real answers on Archfit's own repository:

```text
$ archfit can internal/config/views.go internal/assessment/finding
policy-config-adapter -> assessment-repair: yes
  balance: 9/10 (min 7): contract, assessment-repair is high

$ archfit can internal/config/views.go internal/assessment/score
policy-config-adapter -> assessment-repair: coupling: internal/assessment/score is past the surface
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  surface: internal/assessment/finding (public)
  next: use the surface, or: archfit request -m "<why score belongs to the surface>"
```

The balance line names its inputs: the strength, the target module, and its volatility. A change that adds the second import fails the check:

```text
$ archfit check
internal/config/views.go:4: coupling: policy-config-adapter -> internal/assessment/score is past the surface
  why: new knowledge across a module boundary needs a balance of at least 7
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  surface: internal/assessment/finding (public)
  next: use the surface, or: archfit request -m "<why score belongs to the surface>"
archfit: fail, 1 error
```

A use past the surface is never approved as it is. The request asks one question: does `internal/assessment/score` belong to the surface? An owner declares it `public` or `model`, or rejects the request. Every other coupling error has the step of the rule's mode: `fix the code` for `deny`, a request for `ask`.

### Report measurements

`archfit report` scores every dependency of the tree, not only new ones. Its measurements never gate a change and keep no stored reference.

- `unbalanced_edge` counts uses past the surface into `high` modules. See [`report`](commands.md#report).
- A seam is an ordered module pair. It counts as a distributed monolith when one of its imports goes past the surface into a module with declared `high` volatility. Undeclared or `medium` volatility never counts. A test or composition-root source does not excuse it, and owner or deploy labels alone do not make it count.

### The `coupling_balance` measurement

The report metric `coupling_balance` (`bc_score.v7`) is the mean balance of the scored cross-module coupling facts, changed from the scale 1–10 to 0–100. It does not decide a check.

| Value | Band |
| ---: | --- |
| 0–20 | `critical` |
| 21–40 | `poor` |
| 41–60 | `mixed` |
| 61–80 | `serviceable` |
| 81–100 | `strong` |

- Confidence comes from the scored share of module and declared-external facts: 80% or more is high, 50–79% is medium, and less is low. Low confidence limits the band to `mixed`.
- Less than five scored facts, or less than three connected modules, cannot give high confidence. Zero scored facts give `n/a`.
- Critical edges limit the value to 60. Distributed-monolith edges limit it to 40 if they are 5% or more of the scored and abstained facts.
- The JSON fields `raw_value` and `cap_applied` show the value before the limit, and the limit.

## What Archfit leaves out

| In the book | In Archfit | Why |
| --- | --- | --- |
| Functional coupling (8): shared business rules | Not measured | No import shows it. |
| Symmetric coupling (9): a copy | The [`duplication`](configuration.md#duplication) rule finds identical literals, without a balance | A copy has no import to score. |
| Degrees of strength (connascence) | Not used | Strength comes from the surface only. |
| Distance 1, 3 to 8, and 10 | Every boundary is 9 | Archfit measures modules, not objects, libraries, or vendors. |
| Social and runtime distance | Labels and report-only evidence | They do not change D or a result. See [Evidence rules](architecture.md#evidence-rules). |
| Legacy volatility (1) | Not in the policy | The policy has `low`, `medium`, and `high`. |
| Inferred volatility: strong use of a volatile module makes a module volatile | Not applied | One new dependency would change the balance of untouched code. |
| Published-language coupling: copied message records, a shared `.proto`, HTTP or YARP calls | Not in the graph | It leaves no import. |

Archfit is an independent implementation of the model. A mistake in how it reads the model is Archfit's, not the book's.
