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

For example, `orders` uses `billing`, which changes often:

- A call of `billing/api`, the public part, shares little knowledge. Balance: 9 of 10. The check passes.
- A call of `billing/ledger`, the inside, shares much knowledge with a module that changes often. Balance: 2 of 10. The check fails.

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

## How Archfit reads each dimension

The book gives each dimension a scale from 1 to 10. Archfit uses the values that it can read from the code and the policy. Only the import is observed. The surface and the volatility are your declarations. Where Archfit cannot read the strength or the distance, it gives no score. Where a module declares no volatility, the check uses the worst case, 10. This is Archfit's choice, not the book's.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-scales-dark.svg">
    <img src="assets/coupling-scales-light.svg" alt="Three scales from 1 to 10. Strength: Archfit scores contract 1 from public, model 3 from model, and intrusive 10 from any other path. It finds copies (symmetric 9) without a score and does not measure functional 8. Distance: Archfit uses 9 for every module boundary and gives no score inside one module (2); it does not use 1, 3 to 7, 8 or 10. Volatility: Archfit reads low 3, medium 6 and high 10 from the policy; undeclared counts as 10; it does not use legacy 1." width="900">
  </picture>
</p>

### Strength

The book has four levels of strength: contract, model, functional, and intrusive. A copy is symmetric, the strongest degree of functional coupling. The book measures strength by the knowledge that crosses the boundary. Archfit cannot read knowledge from code, so it reads one fact that stands in for it. That fact is where the used path sits in the surface of the target module: its `public` and `model` globs. The owner puts the integration contract in `public`, and the shared model in `model`.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-surface-dark.svg">
    <img src="assets/coupling-surface-light.svg" alt="The orders module uses three paths of the billing module, which has high volatility. billing/api is in public: contract, strength 1, balance 9, passes. billing/domain is in model: model, strength 3, balance 7, passes. billing/ledger is in neither: intrusive, strength 10, balance 2, fails the default minimum of 7." width="900">
  </picture>
</p>

- A use of the `public` part is `contract` (1). A use of the `model` part is `model` (3). A use past the surface is `intrusive` (10). [Public and model](configuration.md#public-and-model) tells which path is in which part.
- A module that declares neither `public` nor `model` is public as a whole: every use of it is `contract` and scores 9. This default is permissive, the opposite of the volatility default. The cheapest way to a green check is to declare no surface. A module that the report adds on its own, such as a Go workspace member or an uncovered Rust module, is public as a whole too. A module with only `model` has no public part.
- A dependency inside one module, or to a path in no module, has no strength. Archfit abstains.
- The check, `can`, `request`, and the report use this one rule, in every language. One dependency has one strength and one balance.
- Type facts (Go `go/types`, .NET Roslyn symbols, Python private names) and connascence never set a strength. A C# `internal` member used through `InternalsVisibleTo` in a public file stays `contract`.

### Distance

Distance is how costly it is to change both sides together. The book's scale goes from one object (1) to systems of different vendors (10), and the far end depends on your level. Archfit measures modules, so every module boundary is the far end:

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
| Neither key | 10. The check counts the module as `high`. The report shows it as unrated. |

- `volatility` wins over `subdomain`. The upstream module decides: a dependency takes the volatility of its target.
- The check resolves an undeclared module to `high` when it loads the policy, so an intrusive use fails. The report does not: it counts such a module as unrated, shows the gap, and can recommend `declare_volatility`. The same edge can fail the check and be unrated in the report. The record does not say whether a `high` was declared or defaulted.
- `medium` and its value 6 are Archfit's choice, not the book's.
- Volatility is a declared expectation, not measured churn. A low balance is a risk, not an observed cascade. To choose it, ask the team: does the roadmap change this module often? Supporting and generic subdomains are `low`. If you do not know, leave it out.
- Lowering `volatility` loosens the policy, because it raises the balance of every use. Only an owner can approve it: the policy on the target branch judges, and the comparison counts a lower volatility as a loosening (`internal/policy/resolved/compare.go`). See [Trust boundaries](architecture.md#trust-boundaries).

## Balance formula

Archfit uses the formula of chapter 10 as the book gives it:

```text
balance = max(|S − D|, 10 − V) + 1
```

- `|S − D|` is modularity. `10 − V` is how seldom the target changes. The higher one wins, so either one can balance a dependency.
- `+ 1` keeps the result from 1 to 10. Higher is better. Unknown strength or distance gives no score, not 0.

Between two modules, D is always 9. So a use past the surface of a `high` module scores `max(|10 − 9|, 10 − 10) + 1 = 2`. The same use into a `low` module scores `max(1, 7) + 1 = 8`: low volatility balances it.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/coupling-balance-dark.svg">
    <img src="assets/coupling-balance-light.svg" alt="Rows are the volatility of the target: low 3, medium 6, high 10. Columns are the use: public part (contract 1), model part (model 3), past the surface (intrusive 10). Low: 9, 8, 8. Medium: 9, 7, 5. High: 9, 7, 2. The default min_balance is 7, so a use past the surface fails into a medium or high module." width="900">
  </picture>
</p>

With D at 9, strength and distance do not trade off any more. The balance is a lookup of the used part of the target by the volatility of the target. This is the full result, with the default `min_balance` of 7:

| The use reaches | Target `high` (10) or undeclared | Target `medium` (6) | Target `low` (3) |
| --- | --- | --- | --- |
| The `public` part (`contract`, 1) | 9, passes | 9, passes | 9, passes |
| The `model` part (`model`, 3) | 7, passes | 7, passes | 8, passes |
| Past the surface (`intrusive`, 10) | 2, fails | 5, fails | 8, passes |

The rule in one line: use the declared surface, and reach past it only into a module that you declared `low`.

The score is ordinal. It has five values: 2, 5, 7, 8, and 9. The difference between 7 and 9 is a different cell of the table, not a measured distance. The highest value is 9, so `min_balance: 10` rejects every use of another module, public part included.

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

A `fail` can also come from the `graph` rule, with a balance of 9/10: the balance scores how the code uses the target, and `graph` asks if an owner allowed the dependency. See [Why a check fails](user-guide.md#why-a-check-fails).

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
