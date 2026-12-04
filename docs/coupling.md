# Coupling model

Archfit scores dependencies between modules with strength, distance, and volatility, the three dimensions of the Balanced Coupling model in Vlad Khononov's book [Balancing Coupling in Software Design](https://www.oreilly.com/library/view/balancing-coupling-in/9780137353514/): strength in Chapter 7, distance in Chapter 8, volatility in Chapter 9, and their balance in Chapter 10. The score describes balance. The report keeps metrics and seams as measurements; it does not compare them with a stored reference. For the policy keys, see [Configuration](configuration.md). For report fields and metrics, see [`report`](commands.md#report).

## The three inputs

### Strength

Strength measures how much knowledge crosses a boundary. Lower ordinals mean weaker coupling.

| Strength | Ordinal | Meaning |
| --- | ---: | --- |
| `contract` | 1 | The dependency uses the target's public part (`public`). |
| `model` | 3 | The dependency uses the target's model part (`model`). |
| `functional` | 8 | Shared business responsibility. An import does not show it. |
| `symmetric` | 9 | Both modules hold the same knowledge: a copy (`duplication`). |
| `intrusive` | 10 | The dependency uses anything else in the target: past its surface. |

One rule gives a dependency between two modules its strength: where the target is declared in the surface of its module. The check, `can`, a request, and the report use the same rule, so one dependency has one strength and one balance.

- A path in `public` is `contract`, a path in `model` is `model`, and any other path of the module is `intrusive`.
- A module that declares neither `public` nor `model` is public as a whole. So is a module the report adds on its own (a Go workspace member, a Rust module that no policy module covers): it declares nothing.
- A path matches a part as the check matches it: a glob covers the path, or, for a file, the directory that holds it (`public: [pkg/api]` covers `pkg/api/client.ts`, not `pkg/api/deep/x.ts`).
- A dependency inside one module, or to a path in no module, has no strength: the report abstains.

Type facts that an extractor reads (Go `go/types`, .NET Roslyn symbols, a Python private name) never set or change a strength, and connascence does not either. A C# `internal` member used through `InternalsVisibleTo` in a public file stays `contract`, because the check cannot see it and one dependency has one number.

### Distance

Distance measures the cost of changing modules together. The model is level-relative:

| Boundary | Distance |
| --- | ---: |
| Same module | 2 |
| Any module boundary | 9 |
| Unresolved boundary | Unknown. Abstain. |

Owner and deploy-unit labels name module boundaries. They do not change the distance: a cross-owner or cross-deploy-unit dependency still has D=9.

### Volatility

Volatility measures the expected rate of change. The ordinals are `low` 3, `medium` 6, and `high` 10. Undeclared volatility scores as 10, but remains unrated. Reports identify this gap and can recommend `declare_volatility`.

Explicit `volatility:` takes precedence over `subdomain:`. `core` means high, `supporting` and `generic` mean low. Every dependency uses the target module's volatility: the upstream module decides. A copy (`symmetric`) uses the higher volatility of both modules.

The model also has a volatility cascade that propagates volatility through the module graph. No version 1 policy key turns it on, so neither the check nor the report applies it: the volatility that applies is always the declared one.

Finding explanations use this **effective volatility**, not a claim about target churn. These static signals indicate change-propagation risk, not proof of an observed runtime cascade.

## Balance formula

For scored edges, Archfit uses the formula of Chapter 10 of the book:

```text
balance = max(|S − D|, 10 − V) + 1
```

The result is an integer from 1 to 10. Higher values mean better balance. Unknown strength or distance abstains. Same-module edges have no strength, so they abstain in `local_coupling` and do not enter `coupling_balance`.

The score maps to these severity bands:

| Balance | Band |
| ---: | --- |
| 1–2 | `critical` |
| 3–4 | `high` |
| 5–6 | `medium` |
| 7–8 | `low` |
| 9–10 | `none` |

### Examples

A use of the public part of a module across its boundary has S=1, D=9, and V=10. Its balance is 9, with band `none`.

A use past the surface of a module with V=10 has S=10, D=9. Its balance is 2, with band `critical`.

The same use past the surface of a module with V=3 has balance 8, with band `low`.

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

## The `coupling` rule

The built-in `coupling` rule checks new dependencies across module boundaries. Its mode and `min_balance` (default 7) are policy keys: see [Built-in rules](configuration.md#built-in-rules). The balance uses the formula above at D=9. The record names its inputs: the strength, then the target module and its declared volatility, as in `balance: 7/10 (min 7): model, architecture-policy is high`.

| Target volatility | Public part (`contract`) | Model part (`model`) | Past the surface (`intrusive`) | Copy |
| --- | ---: | ---: | ---: | ---: |
| `low` | 9 | 8 | 8 | 8 |
| `medium` | 9 | 7 | 5 ✗ | 5 ✗ |
| `high` | 9 | 7 | 2 ✗ | 1 ✗ |

The ✗ marks a balance below the default `min_balance` of 7.

- The strength comes from the declared surface of the target, as above.
- The volatility that applies is the target's for every use, and the higher of the two modules for a copy.
- The `public` and `model` globs alone tell the three uses apart, so the check needs no type analysis. With `min_balance: 8`, a use of the model part passes only into a `low` module.
- The rule applies inside allowed dependencies too. `archfit rules <path>` lists the surface of each allowed dependency.

In words: a module may use the public part and the model part of a module it is allowed to depend on. It may reach past the surface only into a `low` module.

A use past the surface names the package and the surface the target declares, and its next step is to use the surface or to ask whether the package belongs to it. This is a probe on Archfit's own repository, one import added and never committed:

```text
$ archfit check
internal/config/views.go:4: coupling: policy-config-adapter -> internal/assessment/score is past the surface
  why: new knowledge across a module boundary needs a balance of at least 7
  balance: 2/10 (min 7): intrusive, assessment-repair is high
  surface: internal/assessment/finding (public)
  next: use the surface, or: archfit request -m "<why score belongs to the surface>"
archfit: fail, 1 error
policy: not protected
```

The request asks one question: should `internal/assessment/score` be part of the surface? An owner answers by declaring it `public` or `model`, or by rejecting the request. The use itself is never approved as it is; only the declaration changes. Every other coupling error keeps the step of the rule's mode: `fix the code` for `deny`, a request for `ask`.

## Distributed-monolith seam measurements

The report groups dependencies into ordered module pairs, called seams. One seam can contain many dependency edges. A seam qualifies as a distributed-monolith measurement when at least one scored import edge meets all of these conditions:

- Its strength is `intrusive`, `functional`, or `symmetric`.
- It crosses a module boundary.
- Its effective volatility is `high` and declared. Undeclared volatility never qualifies.
- Its source role is not `composition_root`, `generated`, or `test`, unless its strength is `intrusive`: a role never excuses an intrusive use.

Medium volatility does not qualify. Qualification is separate from the balance score. Owner and deploy labels do not change D=9 or make a seam qualify by themselves.

The seam ledger, `coupling_balance`, and `unbalanced_edge` are report measurements. They have no stored-reference gate or metric ratchet. The check applies the `coupling` rule to errors added by the change, independently of these report measurements.

## Copies and limits

The `duplication` rule checks identical literals added across module boundaries. It is separate from import-edge scoring. See [Built-in rules](configuration.md#built-in-rules) for its limits.

Published-language coupling between services has no type edge and is not measured in any language: message records duplicated in each service, a `.proto` that another project compiles directly, and HTTP or YARP runtime calls. These stay outside the dependency graph.

Every language gets its strength from the declared surface. Runtime async evidence is report-only. It does not change distance or gate results. Unknown facts can lower confidence or leave a dimension partial. See [Evidence rules](architecture.md#evidence-rules).
