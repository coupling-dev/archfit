# Architecture

Archfit is a Go command-line tool. Its six layers keep policy, analysis, workflow, and system integrations in separate places.

## Layers and ownership

| Layer | Responsibility | Main packages |
|---|---|---|
| `model` | Neutral evidence and report contracts | `internal/model/**`, `internal/evidence`, `internal/report/ports` |
| `support` | Shared analysis scope | `internal/scope` |
| `core` | Policy, relationships, assessment, syntax analysis | `internal/policy`, `internal/relationship/**`, `internal/assessment/**`, `internal/syntax` |
| `application` | Use-case stages and report projection | `internal/application` |
| `adapter` | Config, acquisition, tools, persistence, output | `internal/config`, `internal/evidence/acquisition`, `internal/extract/**`, `internal/toolrun`, `internal/factcache`, `internal/history`, `internal/ownership`, `internal/output/record`, `internal/output/reporttext`, `internal/output/jsonout`, `internal/reportschema` |
| `cmd` | CLI composition, development tools, architecture tests | `cmd/**`, `internal/calibrate`, `scripts/eval`, architecture tests |

The module map and import limits live in `.archfit.yaml`. See `AGENTS.md` for the generated module table and blocking rules.

## Run flow

```mermaid
flowchart LR
  cli[CLI composition] --> prep[Prepare policy and scope]
  prep --> acquire[Acquire evidence]
  acquire --> relate[Classify relationships]
  relate --> assess[Calculate measurements and advisories]
  assess --> project[Project report]
  project --> output[Render output]
  adapters[Config, tools, stores] --> acquire
  classDef neutral fill:#f1f5f9,stroke:#64748b,color:#0f172a
  classDef process fill:#e0f2fe,stroke:#0284c7,color:#082f49
  classDef healthy fill:#dcfce7,stroke:#16a34a,color:#14532d
  classDef attention fill:#fef3c7,stroke:#d97706,color:#451a03
  classDef blocked fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
  class cli,prep,acquire,relate,assess,project,output process
  class adapters neutral
```

The application owns the stage order. Acquisition returns observations. Relationship analysis turns graph evidence into a classified relationship set. Assessment calculates report measurements and diagnostic advisories. Repository errors and exceptions come separately from `internal/application/repostate`, using the check rules on the whole tree. Projection maps internal results to the report contract. Renderers consume that contract.

## Check flow

`archfit check` with a version 1 policy runs `internal/application/changecheck`. It shares no slow extraction with `report`.

```mermaid
flowchart LR
  target[Target branch and merge base] --> policy[Policy against the target branch]
  policy --> tree[Policy against the tree]
  tree --> facts[Head and base facts]
  facts --> count[Errors counted on base and head]
  count --> project[Project the result]
  project --> store[Store the last result]
  ports[Git, policy files, facts, clock, store] --> target
  classDef neutral fill:#f1f5f9,stroke:#64748b,color:#0f172a
  classDef process fill:#e0f2fe,stroke:#0284c7,color:#082f49
  class target,policy,tree,facts,count,project,store process
  class ports neutral
```

1. The target branch is `--base`, else `origin/HEAD`. The base is the merge base of HEAD and the target. When HEAD is the tip of the target branch, the base is its first parent. The first commit of a repository has none: its base is git's empty tree, so the change is every file. A clone with no base gives `unknown`: a shallow clone names `git fetch --unshallow`, a full clone names `--base`.
2. The policy on the target branch is the approved one. A local policy that differs from it gives `unknown`, and no facts are read. The record says to merge the target when the local file is the one at the merge base (the target changed the policy), and to restore the file when the branch changed it. A target with no policy file is not compared: the check judges with the local policy and prints one line on stderr. `--policy FILE` judges with that file, compares nothing, and stores nothing.
3. `resolved.Policy.CheckTree` checks the policy against every file of the working tree, not only the files the extractors read. A path that matches nothing gives `unknown`.
4. `checkfacts` reads the facts of the head and the base with the settings of the policy that judges. `count.Assess` counts the errors of each tree, applies the exceptions on the date, and gives the status.
5. `changecheck/project.go` builds the `internal/model/result` value. The result is stored in `.archfit-cache/last.json` for `archfit request`.

The same tree, policy, engine version, and date give the same result. Result identities omit one leading `v` from the build version; `archfit --version` keeps the display version unchanged. When the working tree changes during the run, nothing is stored. `changecheck` states its needs as ports, and `cmd/archfit` wires them.

Git object writes use a private directory for the command, with the repository's object database as a read-only alternate. Working-tree ids, their readers, and pre-commit snapshots share that storage until command cleanup. After staging into the private index, Archfit removes `.archfit-cache/` before computing tree ids and diffs. A check does not need write access to `.git`; the pre-commit hook still needs access to create and remove its temporary worktree metadata.

| Package | Responsibility |
|---|---|
| `internal/application/changecheck` | The check flow, its ports, and the projection into the result |
| `internal/application/importcheck` | The `can` answers for the imports an edit added, for the post-tool-use hook |
| `internal/evidence/acquisition/checkfacts` | The facts of a tree, read from git objects and cached by tree id |
| `internal/assessment/change` | The built-in and custom rules on one tree |
| `internal/assessment/copies` | The `duplication` rule |
| `internal/assessment/count` | Errors counted on base and head, exceptions with dates, the status |
| `internal/policy/resolved` | The schema 1 policy model |
| `internal/model/result` | The result contract |
| `internal/output/record` | The text record, JSON, and SARIF of a result |

## Dependency rules

- Dependencies point from outer layers to inner layers.
- Core packages do not import command or adapter implementations.
- Application code uses ports. It does not import concrete extractors, output adapters, or persistence adapters.
- Relationship analysis owns classification and coupling semantics. Assessment consumes its public relationship contract.
- Assessment does not read the raw graph or relationship classifier internals.
- `output/record` renders the check/can result as text, JSON, or SARIF. `output/reporttext` and `output/jsonout` render the repository report. They consume finished contracts and do not make policy or assessment decisions.
- CLI packages wire concrete implementations. They do not implement domain rules, metrics, or decisions.
- Neutral model packages do not import project packages.

`archfit check` enforces configured module and layer boundaries. Go architecture tests enforce additional import rules and report-surface stability. After a boundary change, run `go test ./internal/ -run 'TestArchImports|TestAssessmentProductionDoesNotImportRawGraphOrCoupling|TestAssessmentConsumesOnlyThePublicRelationshipContract|TestReportProjectionHasOneOwner'` and `go test ./internal/ -run TestModelSurfaceNoDrift`. Then run `archfit check`. See [development](development.md) for the full local check sequence.

## Change guide

| Change | Owner |
|---|---|
| Add policy syntax or boundary semantics | `internal/policy` and config adapters |
| Add source or tool observations | Evidence contracts, then the relevant acquisition adapter |
| Change relationship classification or coupling | `internal/relationship` |
| Change check errors or report measurements | `internal/assessment` |
| Change command workflow or stage order | `internal/application` |
| Change public report fields | `internal/model/report` and its schema |
| Change rendering | `internal/output/**` |
| Change flags or concrete wiring | `cmd/archfit` |

Keep decisions with their domain owner. Add a port when an inner layer needs an outer-layer service. Ask `archfit can <file> <target>` before adding a cross-module dependency.

## Accepted boundaries

`internal/extract/dotnet` uses strength constants from `internal/relationship/coupling`. It emits vocabulary only. It does not classify or score relationships. If an extractor needs classification behavior, move the shared value to a neutral model package first.

The report projection sits in the application layer because it maps domain results to the report contract. It has a restricted import rule so it cannot reach into relationship or evidence internals.

Configuration authoring uses restricted CLI adapters to translate authoring results.
The exception register is `cmdDomainAdapterFiles` in `internal/arch_test.go`.
These adapters can run an authoring pipeline. Command stages still enter through application use cases.

The evidence adapter and persistence adapter modules have a declared module cycle through shared adapter responsibilities. The self-check reports it as an error of the `cycle` rule, which a dated exception in `.archfit.yaml` accepts. Keep core and application dependencies pointed inward.

## Contracts to preserve

The Go tests enforce additional contracts that are not visible in the layer table.
Update the matching tests when a contract changes.

| Contract | Owner and check |
|---|---|
| Policy purity | `internal/policy` owns policy contracts. It may use the model kernel and the approved pure matcher. The `policy_owns_domain_contracts` subtest in `TestArchImports` checks its imports. `internal/policy/resolved` holds the schema 1 policy model; `internal/config/policyfile` projects the file into it. It imports no config package; `TestImportsNoConfig` checks this. |
| Projected configuration | Stages receive their own option contracts. They do not receive `internal/config`. `internal/config` projects options for each consumer. `TestPolicyDoesNotImportConfig` and module rules enforce the boundary. |
| Relationship and assessment | `internal/relationship` owns classification and coupling. Assessment consumes its public contract. `TestAssessmentConsumesOnlyThePublicRelationshipContract` checks this rule. |
| Report projection | `internal/application` maps results to report DTOs. The projector does not import relationship or evidence internals. `TestReportProjectionHasOneOwner` checks this rule. |
| Model surface | `internal/model` is a published contract. `TestModelSurfaceNoDrift` checks `internal/testdata/model_surface.golden`. See [development](development.md) before changing it. |
| Tool boundaries | Go, Rust, and .NET tools run through adapters and `toolrun.Runner`. Core code does not start subprocesses. `TestArchImports` checks the import boundary. `TestExtractorsRunToolsOnlyThroughToolrun` keeps `internal/extract/dotnet`, `internal/extract/tsimports`, `internal/extract/pyimports`, and `internal/extract/literals` free of `os/exec` and concrete adapters. |

The .NET Roslyn helper is an adapter artifact built from `tools/dotnet/archfit-roslyn`. The Go side starts it through `toolrun.Runner` and reads its JSON. It is not a core dependency. `internal/extract/dotnet` emits strength hints only; `internal/relationship` classifies.

Rust extraction first reports crate-level facts. The optional cargo-modules analyzer adds intra-crate evidence. See [evidence rules](#evidence-rules) for evidence limits. See [languages](languages.md) for analyzer setup.

## Evidence rules

Evidence status describes completeness, not whether a value is good. Report measurements and repository rule errors stay separate.

Each report dimension has a fixed set of required facts, in `internal/assessment/state.RequiredFacts`. Configuration can change which producers apply, but it never removes a required fact. `state.Promote` gives each applicable dimension its status:

| Status | Condition |
| --- | --- |
| `measured` | The dimension applies, and every required fact is complete or proved not applicable. |
| `partial` | The dimension applies, at least one required fact is complete, and another is incomplete. |
| `unmeasured` | The dimension does not apply, or no required fact was observed. |

- Missing evidence is not zero. A missing row, an unavailable tool, or a failed producer is not zero.
- A producer reports zero only after it completes the relevant denominator. A completed empty inventory is an observed zero.
- Only a producer's own applicability probe proves a fact not applicable. A config opt-out does not.
- An exception does not prove complete evidence.
- Every `partial` or `unmeasured` dimension names its missing facts. Facts outside the claim do not block promotion.

| Dimension | Required facts | Limits |
| --- | --- | --- |
| `intent` | declared intent inventory | Module and layer counts are policy facts, not proof that code follows the rules. |
| `structure` | primary dependency inventory, internal edge classification | External edge direction and layer are out of claim. |
| `modularity` | declared module inventory, module boundary attribution, module graph shape | Inferred public surface is out of claim. |
| `coupling` | coupling candidate inventory, coupling strength, coupling distance, coupling volatility, extractor resolution within ceiling | Same-module and undeclared-external edges are outside the denominator. Abstentions count in it. A partial TypeScript or Roslyn row blocks the extractor fact. |
| `change_locality` | eligible commit sample, commit-to-module attribution | Always `unmeasured`: the report collects no co-change history. |
| `complexity` | declared module graph, dependency chain depth, module fan-in distribution, module fan-out distribution | Function length and cognitive complexity are out of claim. |
| `testability` | production source inventory, supplied coverage units, coverage path resolution, coverage module attribution, coverage freshness | Needs supplied coverage. Statement and line units are never averaged. Sidecars are unsigned. |
| `operations` | declared operational topology, corroborated deploy unit, owner provenance, declared-to-corroborated topology reconciliation | Git author data is not owner provenance. A declared deploy unit does not corroborate itself. |
| `drift` | admissible persisted reference, complete two-sided seam identity | Always `unmeasured`: the report stores no reference. |

See [`report`](commands.md#report) for what a reader sees, and [languages](languages.md#what-the-check-reads) for how the check treats missing facts.

## Fact cache

The fact cache stores extractor facts under `.archfit-cache/facts/<analyzer>/<key>.json`. It does not store relationship classifications, assessment results, scores, or verdicts. Those are recomputed on each run. A cache entry changes extraction cost, never evidence completeness or provenance.

The check keys the facts of a tree by its git tree id, under `.archfit-cache/facts/checkfacts/`. The key also holds the engine version, the `ast-grep` version, the policy settings the facts depend on, and the Go build settings (`GOOS`, `GOARCH`, `GOFLAGS`, `CGO_ENABLED`, the go env file). Facts read with `cargo` or `dotnet` are served only while that tool has the same version. Facts with a `tool` or `base` item are not cached. A build without a version reads without the cache.

The report keys each extractor by a SHA-256 digest of NUL-separated values:

```text
schema version, analyzer name, tool version, analyzer config hash, input tree hash
```

- The input tree hash covers sorted relative paths and file content hashes, not modification times. Discovery skips `.git` and `.archfit-cache`.
- Discovery stops after 20,000 filesystem entries or 64 directory levels, and refuses an input over 32 MiB. The extractor then runs without a cache key. The entry cap prints a warning on stderr.
- Go keys each workspace member with the toolchain version, the Go environment, build settings, module files, and the member's workspace dependency inputs. A local `replace` bypasses the cache for that member; a local replacement in `go.work` bypasses it for the run.
- TypeScript and Python report extraction does not use the cache.
- Process errors and timeouts are not cached. Go caches only clean module loads.

The cache is best effort. A missing, unreadable, or corrupt entry is a miss, and a failed write does not fail analysis. The cache caps fact data at 1 GiB and evicts the oldest entries until usage is at most 768 MiB. Delete `.archfit-cache` to clear it.

## Known limits

- Coverage sidecars are unsigned. Add authenticated producer evidence only when the product needs to prove producer identity or resist coordinated edits of an artifact and its sidecar.
- Duplicate coverage aggregates use a lower bound when their unit and total agree. Different units or totals make coverage partial. Add per-unit identities when real multi-profile data needs an exact union.
- Fact-cache eviction walks the cache tree when it crosses the size cap. Add an index only if profiling shows that this walk affects analysis time.
