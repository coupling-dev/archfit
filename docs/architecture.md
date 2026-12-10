# Architecture

This page is for contributors who change the Archfit engine. It shows how the engine turns a change and a policy into a status, and why the engine has this shape. For commands, policy keys, and language setup, read [Commands](commands.md), [Configuration](configuration.md), and [Languages](languages.md).

## The engine and its neighbors

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-context-dark.svg">
    <img src="assets/architecture-context-light.svg" alt="A developer or coding agent sends commands to the Archfit engine and gets a record and an exit code. A CI job runs the engine and uploads the result to the Archfit App. The engine reads the Git repository, runs language tools, and keeps facts in a cache. The engine requests changes through GitHub. The App and GitHub exchange checks and policy pull requests. The engine reads git objects and never changes the working tree. It writes a text record, JSON, or SARIF, and exits with 0 for pass, 1 for fail, or 2 for unknown." width="900">
  </picture>
</p>

- **Tools.** Extractors start language tools as subprocesses through one runner, `toolrun.Runner`. Some tools run code from the repository. See [trust boundaries](#trust-boundaries).
- **GitHub.** `request`, `setup`, `status`, and `replay` call GitHub. The [Action](https://github.com/coupling-dev/archfit-action) runs the engine in CI. The [App](https://github.com/coupling-dev/archfit-app/blob/main/docs/architecture.md) receives the result as a claim and keeps the decisions of the owners.

## What shapes the design

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-goals-dark.svg">
    <img src="assets/architecture-goals-light.svg" alt="Eight goals decide the structure of the engine. Unknown is not pass. Judge the change, not the repository. Owners hold the policy. The same input gives the same result. The working tree stays untouched. Rules do not depend on tools. One judgment serves every entry point. Every error says what to do." width="900">
  </picture>
</p>

Eight goals decide the structure. Each section below shows the mechanism behind one or more of them.

## Terms

This page uses the terms of the [glossary](glossary.md), such as policy, module, error, exception, status, and record. It adds five engine terms:

| Term | Meaning |
| --- | --- |
| Fact | One observation from a tree: an import, a source file, or a string literal. |
| Unknown item | A fact that the engine needs and cannot read. It has a cause: `import`, `tool`, or `base`. |
| Site | A file and a line of an error. An error has one or more sites. |
| Evidence | The facts of a report run, with the completeness of each. |
| Dimension | One of the nine areas that `archfit report` measures, for example `coupling`. |

## How `check` gives a status

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-check-dark.svg">
    <img src="assets/architecture-check-light.svg" alt="The policy from the target branch judges two trees: the merge base and the head. The facts of each tree are read and cached by tree id. Every rule gives errors by key on each tree. The count compares the head with the base. No new error gives pass. An added error gives fail. A missing fact for a changed file gives unknown." width="900">
  </picture>
</p>

The check judges two trees with one policy: the merge base and the head. The head is the working tree with all edits, staged or not. It includes untracked files and leaves out ignored files. The figure uses illustrative module names.

### Decision logic

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-gates-dark.svg">
    <img src="assets/architecture-gates-light.svg" alt="The check tests eight gates from top to bottom and stops at the first match. Gates 1 to 4 belong to changecheck, and each gives unknown: no target branch or merge base, a local policy that differs from the target policy, a policy that is missing or not valid, and a policy that does not fit the tree. Gates 5 to 8 belong to count.Assess. Gate 5, a base that cannot be read, gives unknown. Gate 6, an added error or an expired exception, gives fail. Gate 7, an unknown item that counts, gives unknown. Gate 8 gives pass. Every unknown and fail gives a next step." width="900">
  </picture>
</p>

An unknown item counts at gate 7 in three cases:

- A tool is missing.
- The item is in a file that the change adds lines to.
- The head has more items of a key than the base.

A `fail` comes before such an `unknown`, because the author must fix the added error first.

### Added or existing

`internal/assessment/count` counts the errors of each tree by key, then compares the head with the base. A valid exception removes the errors of its key from both trees before the count. [Added or existing](configuration.md#added-or-existing) owns the key and the cases.

### Facts of a tree

`internal/evidence/acquisition/checkfacts` reads the facts of a tree. It observes and never judges.

- **Tree id.** A git tree id names each tree: the merge base by the tree of its commit, and the head by `git.WorkingTreeID`. The id leaves out `.archfit-cache/`, so the cache never changes its own key.
- **Snapshot.** On a cache miss, the engine writes the tree from git objects to a temporary directory and reads it there. Thus the head shows the same files as the base and CI.
- **Extractors.** They run behind `internal/extract/registry`. See [what the check reads](languages.md#what-the-check-reads) for the tools of each language.
- **No optional analyzer.** The check never runs one, so its facts do not change when an `analyzers` key changes.
- **Private object directory.** Git object writes go to a private directory, and the object database of the repository is a read-only alternate. A check needs no write access to `.git`. The pre-commit hook still needs access to create and remove the metadata of its temporary worktree.

### The result

`internal/application/changecheck` owns the run, and `cmd/archfit` wires its [ports](#ports-and-adapters).

- On a push with a verdict (`HEAD` is the tip of the target), `repostate` judges the head facts alone. The result then carries the state of the repository.
- `changecheck/project.go` builds the `internal/model/result` value. The `Store` port keeps it in `.archfit-cache/last.json` for `archfit request`, unless the working tree changes during the run.
- The same tree, policy, engine version, and date give the same result.

## One judgment for every entry point

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-judgment-dark.svg">
    <img src="assets/architecture-judgment-light.svg" alt="Seven entry points reach four use cases. The post-tool-use hook runs importcheck, which calls canquery. archfit can runs canquery. The stop hook, the pre-commit hook, archfit check, and archfit replay run changecheck, which calls count.Assess. archfit report runs repostate, which calls count.Stand. Both count functions call change.Evaluate. canquery and change.Evaluate both end at change.Judge, which judges one dependency." width="900">
  </picture>
</p>

`change.Judge` applies the built-in and custom rules to one dependency. `change.Evaluate` judges every import of a tree and finds the cycles that a new import closes. A cycle needs the whole tree, so `can` cannot see it.

### From a failed check to an owner decision

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-owner-dark.svg">
    <img src="assets/architecture-owner-light.svg" alt="Six steps across four lanes. The engine reports fail and the next step, archfit request. The developer or agent runs archfit request with a reason. The engine comments on the pull request on GitHub. The Archfit App shows the request to the policy owner, who approves, approves until a date, or rejects. The policy pull request merges. The Action runs the check again under the new policy. The engine stops at the request. The App owns the answer and the policy pull request." width="900">
  </picture>
</p>

The engine stops at the request. The App owns the request contract, the answer, and the policy pull request. The owner can approve, approve until a date, or reject. Before a pull request exists, `archfit request` opens an issue from the last `can` answer. See the [App architecture](https://github.com/coupling-dev/archfit-app/blob/main/docs/architecture.md#requests-and-answers) for the App side.

## How `report` measures the repository

`archfit report` answers a different question with a separate pipeline.

| | `archfit check` | `archfit report` |
| --- | --- | --- |
| Question | Does this change add an error? | What is the state of the whole repository? |
| Trees | Merge base and head | The working tree |
| Facts | Parsers and build tools | Also the optional analyzers |
| Cache key | Git tree id | Digest of the extractor inputs |
| Result | A status and its exit code | A state and measurements, not a status |
| Formats | Text, JSON, SARIF | Text, JSON |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-report-dark.svg">
    <img src="assets/architecture-report-light.svg" alt="Seven stages run in order: prepare, acquire, classify, assess, score, project, and render. Adapters do prepare, acquire, and render. Core does classify, assess, and score. The application does project and runs the stages in order. A branch reads the same cached head facts as the check, applies the check rules to the head, and cmd adds the repository state before render." width="900">
  </picture>
</p>

`application.Service` owns the order. Its `StageExecutor` runs stages 1 to 5: stage 3 is `internal/relationship`, and stages 4 and 5 are `internal/assessment`. `internal/application/report.go` projects the result to the report contract (stage 6). `cmd/archfit` adds the repository state from `repostate`. The renderers read only the finished contract.

## Layers

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-layers-dark.svg">
    <img src="assets/architecture-layers-light.svg" alt="Six layers from the outside in: cmd, adapter, application, core, support, model. A layer imports only the layers below it. Each row names what the layer owns and what it must never do." width="900">
  </picture>
</p>

| Layer | Modules in `.archfit.yaml` | Packages |
| --- | --- | --- |
| `model` | `evidence-contracts`, `report-contract` | `internal/model/**`, `internal/evidence/*.go`, `internal/report/ports` |
| `support` | `analysis-scope` | `internal/scope` |
| `core` | `architecture-policy`, `assessment-repair`, `relationship-analysis`, `evidence-analysis` | `internal/policy`, `internal/assessment`, `internal/relationship`, `internal/syntax` |
| `application` | `analysis-application` | `internal/application/**` |
| `adapter` | `config-lifecycle`, `evidence-acquisition`, `evidence-adapters`, `persistence-adapters`, `policy-config-adapter`, `report-adapters` | `internal/initcfg`, `internal/configschema`, `internal/evidence/acquisition`, `internal/extract`, `internal/toolrun`, `internal/factcache`, `internal/history`, `internal/ownership`, `internal/config`, `internal/output`, `internal/reportschema` |
| `cmd` | `cli-composition`, `architecture-tests`, `development-tools` | `cmd/archfit`, `internal/testutil`, `scripts/eval` |

Dependencies point inward. If an inner layer needs an outer service, add a port. The modules and their allowed dependencies are in `.archfit.yaml`. Run `archfit rules --graph` to see the module graph by layer. Before you add a dependency between modules, run `archfit can <file> <target>`.

## Ports and adapters

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-ports-dark.svg">
    <img src="assets/architecture-ports-light.svg" alt="The changecheck use case declares six ports: Policies, Repository, Facts, Protection, Store, and Clock. In production, cmd wires a real adapter into each port: policy files from git objects, the git command line, the extractors and the fact cache, a workflow scan, a result file, and the system clock. In a unit test, the test wires an in-memory fake into each port, so the test needs no git and no tools. The use case calls core packages directly, with no port." width="900">
  </picture>
</p>

Every use case follows the pattern of the figure. A use case states each need for the outside world as a port. `cmd/archfit` wires an adapter into each port, and a unit test wires a fake into the same port.

The judgment figure shows the use cases that judge a dependency: `importcheck`, `canquery`, `changecheck`, and `repostate`. Four more use cases in `internal/application` follow the same port pattern. They judge nothing themselves:

| Use case | What it does | Ports |
| --- | --- | --- |
| `request` | Turns the last `check` or `can` result into a request for an owner, and sends it to GitHub. | The stored last result, the checkout, the reason reader, the sender, and the clock |
| `setup` | Moves the GitHub onboarding one stage forward: files, git, the pull request, and the App check. | `Files`, `Git`, and `GitHub` |
| `replay` | Judges the last merged changes of the default branch, one change at a time. | `History` and `Checker`, which runs `changecheck` |
| `rulesquery` | Answers `archfit rules`: the rules for paths or for the change, one rule, or the module graph. | `PolicySource` and `ChangedFiles` |

`init` and `doctor` have no use case. `cmd/archfit` calls their adapters directly. See [accepted deviations](#accepted-deviations).

## Evidence rules

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-evidence-dark.svg">
    <img src="assets/architecture-evidence-light.svg" alt="Each report dimension has required facts. A fact is observed, proved not applicable, or missing. state.Promote gives the status. Measured: every required fact is observed or proved not applicable. Partial: at least one required fact is observed and another is missing. Unmeasured: no required fact is observed. Missing evidence is not zero. A producer reports zero only after a full count. Only a probe proves a fact not applicable. An exception does not prove complete evidence." width="900">
  </picture>
</p>

Evidence status describes completeness, not quality. Report measurements and the errors of repository rules stay separate.

Each report dimension has a fixed set of required facts, in `internal/assessment/state.RequiredFacts`. The policy can change which producers apply, but it never removes a required fact. `state.Promote` gives each applicable dimension its status. A dimension that does not apply is `unmeasured`.

- A completed empty inventory is an observed zero.
- Each `partial` or `unmeasured` dimension names its missing facts.

| Dimension | Required facts | Limits |
| --- | --- | --- |
| `intent` | declared intent inventory | Module and layer counts are policy facts, not proof that code obeys the rules. |
| `structure` | primary dependency inventory, internal edge classification | External edge direction and layer are outside the claim. |
| `modularity` | declared module inventory, module boundary attribution, module graph shape | An inferred public surface is outside the claim. |
| `coupling` | coupling candidate inventory, coupling strength, coupling distance, coupling volatility, extractor resolution within ceiling | Same-module and undeclared-external edges are outside the denominator. Abstentions count in it. A partial TypeScript or Roslyn row blocks the extractor fact. |
| `change_locality` | eligible commit sample, commit-to-module attribution | Always `unmeasured`: the report collects no co-change history. |
| `complexity` | declared module graph, dependency chain depth, module fan-in distribution, module fan-out distribution | Function length and cognitive complexity are outside the claim. |
| `testability` | production source inventory, supplied coverage units, coverage path resolution, coverage module attribution, coverage freshness | Needs supplied coverage. The engine never averages statement and line units. Sidecars are unsigned. |
| `operations` | declared operational topology, corroborated deploy unit, owner provenance, declared-to-corroborated topology reconciliation | Git author data is not owner provenance. A declared deploy unit does not corroborate itself. |
| `drift` | admissible persisted reference, complete two-sided seam identity | Always `unmeasured`: the report stores no reference. |

See [`report`](commands.md#report) for what a reader sees, and [what the check reads](languages.md#what-the-check-reads) for how the check treats missing facts.

## Trust boundaries

| Boundary | What crosses it | Rule |
| --- | --- | --- |
| Branch and target policy | The policy that judges | The policy on the target branch judges. A branch that edits `.archfit.yaml` gets `unknown`. Exclusions and language settings are policy inputs, so a branch cannot use them to hide code. |
| Repository code and tools | Facts from subprocesses | `cargo-modules`, the typed Go loader, MSBuild, and the Roslyn helper can run code from the repository. Run Archfit on untrusted code only in an isolated environment. See the [analyzer trust boundary](languages.md#analyzer-trust-boundary). |
| Adapters and core | Neutral facts | Only adapters start processes, through `toolrun.Runner`. Core packages read the evidence contract only. |
| Supplied coverage | Coverage files | The engine parses coverage and never generates it. A source hash makes stale coverage visible. |
| Engine and App | The result | The result is a claim of the producer. The App compares the workflow and the policy with the approved ones. It does not prove that the analysis is correct. |

## Fact cache

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-cache-dark.svg">
    <img src="assets/architecture-cache-light.svg" alt="One key function gives the key of an entry: a SHA-256 digest of the schema version, the analyzer, the tool version, the config slice, and the input tree. The check fills the parts with checkfacts, the engine and ast-grep versions, the policy settings and Go build settings, and the git tree id. The report fills them with each analyzer, the version of that tool, the part of the policy that the analyzer reads, and a hash of the file contents. A lookup on a hit returns the facts. On a miss, the engine writes the tree from git objects to a temporary directory, the extractors read it, and the engine saves the entry unless the read had a tool or base item. An analyzer input over 20,000 filesystem entries, 64 directory levels, or 32 MiB gets no key. The cache keeps at most 1 GiB and then evicts to 768 MiB." width="900">
  </picture>
</p>

The fact cache keeps extractor facts under `.archfit-cache/facts/<analyzer>/<key>.json`. It does not keep relationship classifications, assessment results, scores, or verdicts: the engine calculates them again on each run. A cache entry changes the cost of extraction, never the completeness or provenance of evidence.

In the check:

- The Go build settings in the key are `GOOS`, `GOARCH`, `GOFLAGS`, `CGO_ENABLED`, and the go env file.
- The engine serves facts read with `cargo` or `dotnet` only while that tool has the same version.
- A build without a version reads without the cache.

In the report:

- The input tree hash covers sorted relative paths and file content hashes, not modification times. Discovery skips `.git` and `.archfit-cache`.
- An input over a limit gets no key, and the extractor runs without the cache. Only the entry limit prints a warning on stderr.
- Go keys each workspace member with the toolchain version, the Go environment, build settings, module files, and the workspace dependency inputs of the member. A local `replace` bypasses the cache for that member. A local replacement in `go.work` bypasses it for the run.
- TypeScript and Python report extraction does not use the cache.
- The cache keeps no process error and no timeout. Go caches only clean module loads.

The cache is best effort. A missing, unreadable, or corrupt entry is a miss, and a failed write does not fail the analysis. To clear the cache, delete `.archfit-cache`.

## How Archfit enforces its own architecture

Archfit applies two kinds of control to its own code:

1. **The policy.** `.archfit.yaml` declares the six layers, the modules, and their allowed dependencies. Each custom rule has a `why` and an `instead`. The `archfit` workflow runs the Action on each pull request and on each push to `main`.
2. **Go architecture tests.** They hold the rules that a module policy cannot express, for example imports of `os` or `os/exec`.

| Invariant | Policy rule | Go test |
| --- | --- | --- |
| Core starts no process and imports no extractor. | `core_no_toolrun`, `assessment_no_toolrun`, `core_no_extract`, `assessment_no_extract` | `TestArchImports`: the core ring imports no `os`, `os/exec`, YAML library, or adapter. |
| Extractors run tools only through `toolrun.Runner`. | — | `TestExtractorsRunToolsOnlyThroughToolrun` |
| Relationship analysis owns classification. Assessment reads only its public contract. | `assessment_no_coupling_internals`, `assessment_no_relationship_internals`, `assessment_no_raw_graph` | `TestAssessmentConsumesOnlyThePublicRelationshipContract`, `TestAssessmentProductionDoesNotImportRawGraphOrCoupling` |
| Acquisition observes and never judges. | `acquisition_no_assessment_judgment`, `evidence_no_policy` | — |
| A score never decides a status. | `assessment_no_score_decision` | — |
| The application reaches the outside world through ports. | `application_no_concrete_adapters`, `application_no_evidence_acquisition`, `application_no_factcache`, `application_no_persistence_adapters`, `application_no_ownership`, `application_no_cmd` | — |
| One projector maps results to the report contract. | `projector_no_domain_internals` | `TestReportProjectionHasOneOwner` |
| Renderers decide nothing. | `renderer_no_assessment`, `renderer_no_relationship`, `renderer_no_evidence`, `renderer_no_other_format`, `output_no_score` | — |
| `cmd` wires and decides nothing. | `cli_no_domain_implementation` | `TestCommandStagesDoNotImportDomainInternals` |
| The policy owns its contracts and reads no configuration. | — | `TestArchImports` (`policy_owns_domain_contracts`), `TestPolicyDoesNotImportConfig`, `TestImportsNoConfig` |
| The model surface is a published contract. | — | `TestModelSurfaceNoDrift` against `internal/testdata/model_surface.golden` |

The `why` of each rule in `.archfit.yaml` gives the risk that the rule prevents. After a boundary change, run these tests:

```sh
go test ./internal/ -run 'TestArchImports|TestAssessmentProductionDoesNotImportRawGraphOrCoupling|TestAssessmentConsumesOnlyThePublicRelationshipContract|TestReportProjectionHasOneOwner'
go test ./internal/ -run TestModelSurfaceNoDrift
archfit check
```

See [development](development.md) for the full local sequence and the golden contracts.

## Accepted deviations

The code differs from the layer model in these places. The policy or an architecture test records each deviation.

- **Dated exceptions.** The `exceptions` of `.archfit.yaml` accept some `coupling`, `duplication`, and `cycle` errors that the code already has, until their dates. `archfit report` lists the exceptions close to their date.
- **Adapter cycle.** The evidence adapter and persistence adapter modules form a module cycle. The extractor acquisition uses the fact cache, and the fact cache wraps the tool runner. Two dated `cycle` exceptions accept it. Keep core and application dependencies pointed inward.
- **Command exception register.** `cmdDomainAdapterFiles` in `internal/arch_test.go` names the command files that can import domain packages: the two wiring files and `init_v3.go`. `archfit init` writes the policy through `internal/initcfg/policy3` with no application use case.
- **.NET strength vocabulary.** `internal/extract/dotnet` uses strength constants from `internal/relationship/coupling`. It emits vocabulary only and does not classify. If an extractor needs classification behavior, first move the shared value to a neutral model package.
- **Projection in the application layer.** The report projection maps domain results to the report contract, so it is in the application layer. The `projector_no_domain_internals` rule keeps it away from relationship and evidence internals.

## Known limits

- Coverage sidecars are unsigned. Add authenticated producer evidence only when the product must prove the identity of a producer, or resist coordinated edits of an artifact and its sidecar.
- Duplicate coverage aggregates use a lower bound when their unit and total agree. Different units or totals make coverage partial. Add per-unit identities when real multi-profile data needs an exact union.
- Fact cache eviction walks the cache tree when usage crosses the size cap. Add an index only if profiling shows that this walk changes the analysis time.
