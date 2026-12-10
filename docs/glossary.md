# Glossary

Archfit uses one name for each concept, in the docs, the record, and the JSON. The coupling terms come from Vlad Khononov's book [Balancing Coupling in Software Design](https://www.oreilly.com/library/view/balancing-coupling-in/9780137353514/). Each term links to the page that owns it.

## Coupling terms from the book

| Book term | In Archfit | Owner page |
| --- | --- | --- |
| Upstream, downstream | The module that is used is upstream: the `to` side of `from -> to`. The module that uses it is downstream. | [Coupling model](coupling.md#the-model) |
| Integration strength | How much knowledge a use shares. Archfit reads it from the surface of the upstream module. | [Strength](coupling.md#strength) |
| Contract coupling | `contract`, strength 1: a use of a path in `public`. | [Public and model](configuration.md#public-and-model) |
| Model coupling | `model`, strength 3: a use of a path in `model`. | [Public and model](configuration.md#public-and-model) |
| Functional coupling | Not measured. Its strongest form, a copy, is the [`duplication`](configuration.md#duplication) rule. | [What Archfit leaves out](coupling.md#what-archfit-leaves-out) |
| Intrusive coupling | `intrusive`, strength 10: a use past the surface. | [Strength](coupling.md#strength) |
| Distance | How far the knowledge travels. Every module boundary is 9. | [Distance](coupling.md#distance) |
| Volatility | How often the upstream module is expected to change: `low` 3, `medium` 6, `high` 10. Declared in the policy, never read from history. | [Volatility](coupling.md#volatility) |
| Core, supporting, generic subdomain | The `subdomain` key. `core` gives `high` volatility, the others give `low`. | [Layers and modules](configuration.md#layers-and-modules) |
| Balance | A score from 1 to 10 for one use across a module boundary. Higher is better. | [Balance formula](coupling.md#balance-formula) |
| Modularity, complexity | Opposite strength and distance give modularity. Equal ones give complexity. | [The model](coupling.md#the-model) |

## Archfit terms

| Term | Meaning | Owner page |
| --- | --- | --- |
| Policy | `.archfit.yaml` at the repository root. The policy on the target branch judges every change. | [Configuration](configuration.md) |
| Owner | A GitHub login in `owners`. Owners change the policy and answer requests. | [Owner tasks](user-guide.md#owner-tasks) |
| Module | A named set of path globs, with a surface, a volatility, a layer, and its allowed dependencies (`depends_on`). | [Layers and modules](configuration.md#layers-and-modules) |
| Layer | A named ring of modules. A module can depend on its own layer or an inner one. | [Layers and modules](configuration.md#layers-and-modules) |
| Surface | The `public` and `model` parts of a module: what other modules can use. | [Public and model](configuration.md#public-and-model) |
| Use past the surface | A use of a path of another module outside its surface. Its strength is `intrusive`. | [The `coupling` rule](coupling.md#the-coupling-rule) |
| Rule | A built-in or custom check of what a change adds. A built-in rule has a mode: `deny`, `ask`, or `off`. | [Rules](configuration.md#rules) |
| Error | One break of a rule. Its key is the rule, the two sides, and the symbol. | [Added or existing](configuration.md#added-or-existing) |
| Exception | A dated permission to break one rule in one place. After its date, every change fails while the code still breaks the rule. | [Exceptions](configuration.md#exceptions) |
| Base | The tree that the check compares the change with, usually the merge base with the target branch. | [The base of the change](commands.md#the-base-of-the-change) |
| Record | The text output of `check` and `can`: one block for each error, then a status line. | [The record](user-guide.md#the-record) |
| `next:` line | The one step that the record gives for an error or a missing verdict. | [When a rule is in your way](user-guide.md#when-a-rule-is-in-your-way) |
| Status | The answer for a change: `pass`, `fail`, or `unknown`. Only the App sets `waiting`. | [Statuses](user-guide.md#statuses) |
| Request | The question of an author to an owner: change the policy for this change. | [`request`](commands.md#request) |
| Gate | `advisory` reports only. `required` blocks a merge when a branch ruleset requires the App check. | [Make the check required](user-guide.md#make-the-check-required) |
| Drift | The concept: the gap between the declared design and the code. Erosion is drift that grows, one change at a time. In the report, `drift` also names a repository state (errors that no exception covers) and a dimension (always `unmeasured`). Those two are output names, not the concept. | [Repository state](commands.md#repository-state) |
| Measurement | A report metric, such as `unbalanced_edge`. A measurement describes the tree and never decides a change. | [Measurements](commands.md#measurements) |

Engine terms, such as fact, unknown item, evidence, and dimension, are in [Architecture](architecture.md#terms).
