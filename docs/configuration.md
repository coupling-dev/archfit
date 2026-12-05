# Configuration

The policy is the file `.archfit.yaml` at the root of the repository. It declares the modules, the allowed dependencies, the rules, and the exceptions. This page describes policy version 1, the only version that Archfit reads.

- To write a first policy, run `archfit init`. See [Create a policy](user-guide.md#create-a-policy).
- For complete policies of common repositories, see [Examples](examples.md).
- Only owners change the policy. See [What `check` compares](commands.md#what-check-compares).

## A complete policy

The examples on this page use this policy. The records on this page come from `archfit check` with this policy.

```yaml
version: 1
owners: [your-github-login]
gate: required
layers: [core, cmd]
modules:
  app:
    paths: [cmd/**]
    layer: cmd
    depends_on: [pkg_chaos]
  pkg_chaos:
    paths: [pkg/chaos/**]
    layer: core
    depends_on: [pkg_container]
  pkg_container:
    paths: [pkg/container/**]
    public: [pkg/container]
    model: [pkg/container/types]
    layer: core
    depends_on: [pkg_util]
  pkg_runtime:
    paths: [pkg/runtime/**]
    layer: core
  pkg_util:
    paths: [pkg/util/**]
    volatility: low
    layer: core
rules:
  - id: no-chaos-to-runtime
    deny: { from: pkg_chaos, to: pkg_runtime }
    why: A direct import ties a chaos action to one runtime.
    instead: Add a method to container.Client.
tests: ["**/*_test.go"]
exceptions:
  - rule: graph
    from: pkg_chaos
    to: pkg_util
    expires: 2027-03-31
    why: "Request #431 is open."
```

A first policy needs only `version`, `owners`, and `modules` with their `paths`. Every other key has a default.

## Top-level keys

| Key | Meaning | When absent |
| --- | --- | --- |
| `version` | The policy schema version: `1`. | Required. |
| `owners` | The GitHub logins of the people who write the policy and answer requests. | Required, at least one. |
| `gate` | `advisory` or `required`. With `required`, a failing check blocks a merge when a branch ruleset requires the App check. See the [App user guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#configure-the-ruleset). | `advisory`: the check reports and does not block. |
| [`layers`](#layers-and-modules) | The layer names, inner layer first. | No layer rule. |
| [`modules`](#layers-and-modules) | The modules, by name. | Required, at least one. |
| [`builtin`](#built-in-rules) | The modes of the built-in rules, and `min_balance`. | The default of each rule. |
| [`rules`](#custom-rules) | The custom rules. | None. The built-in rules still apply. |
| [`exceptions`](#exceptions) | Permissions to break one rule in one place. | None. |
| [`tests`, `generated`](#tests-and-generated-code) | Globs of test code and generated code, which the rules skip. | No file is skipped. |
| [`exclude`](#exclusions) | Globs of paths that no extractor reads. | Only the built-in exclusions. |
| [`languages`](#languages) | The settings of each language extractor. | Each language is `auto`. |
| [`analyzers`](#optional-analyzers) | The optional analyzers of the report. | Each analyzer has its own default. |
| [`coverage`](#supplied-coverage) | Coverage files that your CI writes, for the report. | Off. |

The decoder rejects an unknown key. See [Policy checks](#policy-checks).

## Paths and globs

- Write paths relative to the repository root, with forward slashes.
- Globs use [doublestar](https://github.com/bmatcuk/doublestar) rules: `*` matches in one directory, and `**` matches across directories.
- Each glob in `paths`, `public`, `tests`, `generated`, a custom rule, and an `unowned` exception must match a file. A `public` glob can also match a directory that holds a file. A `model` glob must match a file of its own module, or a directory that holds one.
- An `exclude` glob does not have to match a file.
- `archfit replay` applies today's policy to older changes. There, a glob that matches no file is not an error: the module did not exist yet.

### Which module owns a file

A file belongs to the module with the most specific matching glob. The most specific glob has the longest text before its first wildcard. If two modules tie, the policy is not valid.

| Module `paths` | File | Owner |
| --- | --- | --- |
| `pkg_all: [pkg/**]` and `pkg_chaos: [pkg/chaos/**]` | `pkg/chaos/chaos.go` | `pkg_chaos`: `pkg/chaos/` is longer than `pkg/`. |
| `pkg_all: [pkg/**]` and `pkg_chaos: [pkg/chaos/**]` | `pkg/util/util.go` | `pkg_all`: only its glob matches. |
| `pkg_chaos: [pkg/chaos/**]` and `pkg_probe: [pkg/chaos/*.go]` | `pkg/chaos/chaos.go` | None. This is a policy error: both globs start with `pkg/chaos/`. |

A file that no module owns gives an [`unowned`](#unowned) error when a change adds lines to it.

### Exclusions

`archfit check` never reads `.git`, `node_modules`, and `vendor` directories, at any depth. Add other paths with `exclude`, such as vendored or fixture trees. The rules cannot see excluded code.

`archfit report` also skips build, cache, and fixture directories, such as `dist`, `build`, and `testdata`. In the report, an `exclude` entry such as `!testdata` reads that directory again.

## Tests and generated code

The rules skip the files that `tests` and `generated` list: their imports, their literals, and the `unowned` rule. Only listed paths are skipped. A file name that looks like a test or like generated code is not sufficient.

```yaml
tests: ["**/*_test.go", "**/testdata/**"]
generated: ["internal/gen/**"]
```

The extractors still read these files. Thus an import from production code into a generated package is a dependency like all other dependencies. To hide a path from every extractor, use [`exclude`](#exclusions).

## Layers and modules

A module is a named set of paths, with a surface, a volatility, and the modules that it can depend on.

| Key | Value | When absent |
| --- | --- | --- |
| `paths` | Globs of the files of the module. | Required, at least one. |
| `public` | Globs of the contract: the part that other modules can use. | The whole module is public. With `model` and no `public`, the module has no public part. |
| `model` | Globs of the shared model: the data types that other modules can use. | No model part. |
| `volatility` | `low`, `medium`, or `high`: how frequently the module is expected to change. | From `subdomain`: `core` gives `high`, `supporting` and `generic` give `low`. Without `subdomain`: `high`. |
| `subdomain` | `core`, `supporting`, or `generic`: the business role of the module. | No role. |
| `layer` | A name from `layers`. | No layer. The `layers` rule skips the module. |
| `depends_on` | The modules that this module can depend on. | No other module. |

When a module has both `volatility` and `subdomain`, `volatility` decides.

`layers` lists the layer names, inner layer first. A module can depend on a module in its own layer or in an inner layer. Three built-in rules read `depends_on` and `layers`:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/configuration-graph-dark.svg">
    <img src="assets/configuration-graph-light.svg" alt="The example policy as a graph. The cmd layer is outer and holds app. The core layer is inner and holds pkg_runtime, pkg_chaos, pkg_container, and pkg_util. An edge that depends_on lists is allowed. The edge from pkg_chaos to pkg_runtime is not listed, so it is a graph error in ask mode. The edge from pkg_runtime to app goes from the inner layer to the outer layer, so it is a layers error in deny mode. The edge from pkg_util to pkg_container closes a cycle, so it is a cycle error in deny mode." width="900">
  </picture>
</p>

To allow a dependency, an owner adds the target to `depends_on`. An author does not edit the policy in a feature branch. The author runs `archfit request`, and an owner answers.

### Public and model

`public` and `model` declare the surface of a module. The surface gives each use from another module its strength:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/configuration-surface-dark.svg">
    <img src="assets/configuration-surface-light.svg" alt="pkg_chaos can depend on pkg_container, which has high volatility. A use of pkg/container, the public part, is contract, with a balance of 9 out of 10, and the check passes. A use of pkg/container/types, the model part, is model, with a balance of 7, equal to min_balance 7, and the check passes. A use of any other path, such as pkg/container/docker, is intrusive, with a balance of 2. That is less than min_balance 7, so the coupling rule reports that the use is past the surface." width="900">
  </picture>
</p>

- A use of a path in `public` is `contract`. A use of a path in `model` is `model`.
- A use of any other path in the module is `intrusive`: the use is past the surface.
- A glob matches a file, or the directory that directly holds the file. Thus `public: [pkg/container]` covers `pkg/container/client.go`, but not `pkg/container/docker/engine.go`.
- A path is in `public` or in `model`, not in both. A file that both keys cover is a policy error.
- A module that declares neither key is public as a whole: each use of it is `contract`.

For the balance at each volatility, see [The `coupling` rule](coupling.md#the-coupling-rule).

## Rules

`archfit check` applies the rules to what a change adds. The six built-in rules need no entry in the policy. The custom rules are in the `rules` list. To see the rules for a path, run `archfit rules <path>`. See [`rules`](commands.md#rules).

### Built-in rules

| Id | An error when a change adds | Default mode |
| --- | --- | --- |
| `graph` | A dependency between two modules that `depends_on` does not list. | `ask` |
| `coupling` | A use across a module boundary with a balance less than `min_balance` (default 7). | `deny` |
| `duplication` | A string literal that production code of another module already has. | `ask` |
| `cycle` | A dependency that closes a cycle of modules. | `deny` |
| `layers` | A dependency from an inner layer to an outer layer. | `deny` |
| `unowned` | Lines in a file that no module owns. | `deny` |

The mode of a rule sets the `next` line of its errors:

| Mode | The `next` line |
| --- | --- |
| `deny` | `fix the code` |
| `ask` | `archfit request -m "<why you need it>"`. An owner can approve the request. |
| `off` | None. The rule is not checked. |

Two errors have their own `next` line:

- A `coupling` error past the surface asks for the surface, in every mode: `use the surface, or: archfit request -m "<why docker belongs to the surface>"`.
- A `duplication` error in `ask` mode names the module that has the literal, and a date 30 days after the check.

To change a mode, or `min_balance` (1 to 10), use the `builtin` block:

```yaml
builtin: { graph: off, duplication: deny, min_balance: 8 }
```

This is a `graph` error in the default `ask` mode. For each line of a record, see [The record](user-guide.md#the-record).

```text
pkg/chaos/chaos.go:7: graph: pkg_chaos -> pkg_runtime is not an allowed dependency
  why: a new dependency between modules needs an owner
  balance: 9/10 (min 7): contract, pkg_runtime is high
  next: archfit request -m "<why you need it>"     (do not copy the code)
```

#### `duplication`

The rule finds one type of copy: an identical string literal. It counts a literal only when all of these conditions are true:

- The literal has 12 or more characters.
- The literal is not a single word. A single word has only letters, digits, `_`, `.`, `:`, `@`, and `-`.
- The literal is not in a `tests` or `generated` path.
- Production code of exactly two modules has the literal.

Thus `unix:///var/run/docker.sock` counts, but `com.example.target-container` is a single word. Import paths, struct tags, Python docstrings, and strings with interpolation are not literals. The rule does not find a copy in other words, a table of values, or a literal on more than one line. Its precision is approximately 80% on the repositories that tuned it.

```text
pkg/runtime/runtime.go:3: duplication: this literal already lives in pkg/util/util.go:3
  why: two copies must change together and nothing checks that they do
  next: use pkg_util, or run: archfit request -m "<why a copy is needed>" --expires 2027-01-03
```

#### `unowned`

Added lines in a file that no module owns are an error. A file in `tests` or `generated` is not.

### Custom rules

Each custom rule has an `id`, exactly one form, and a `why`:

| Form | An error when | Also needs |
| --- | --- | --- |
| `deny: { from, to }` | A dependency goes from `from` to `to`. | `instead` |
| `only: { use, in }` | Code outside `in` imports `use`. | — |
| `note: <text>` | Never. `archfit rules` and the report list the note as "not checked". | — |

```yaml
rules:
  - id: no-chaos-to-runtime
    deny: { from: pkg_chaos, to: pkg_runtime }
    why: A direct import ties a chaos action to one runtime.
    instead: Add a method to container.Client.
  - id: processes-in-runtime
    only: { use: process, in: pkg_runtime }
    why: One adapter starts processes, so tests can replace it.
  - id: fan-out-through-runner
    note: Chaos actions fan out through RunOnContainers.
    why: One place checks the target limit before injection.
```

- `id` is a short name, as in a linter. It must be unique, and it must not be a built-in id. Each error shows it.
- `from`, `to`, and `in` take a module name or a path glob, or a list of them. A name that is not a module, and has a `/` or a wildcard, is a path glob. All other names must be modules.
- `use` is a library import path, such as `github.com/docker/docker`, or a package set: `network`, `process`, or `database`. A set lists the standard and common packages of each language.
- A package set sees imports only. A call without an import, such as the global `fetch` of TypeScript, is not found.
- A `deny` rule is direct. It does not stop `a` from reaching `c` through an allowed `b`. For a direction that must hold all the way, use `layers`.

A custom rule has no mode. Its error shows the `instead` text and `next: fix the code`:

```text
pkg/chaos/chaos.go:7: no-chaos-to-runtime: pkg_chaos must not depend on pkg_runtime
  why: A direct import ties a chaos action to one runtime.
  instead: Add a method to container.Client.
  next: fix the code
```

## Exceptions

An exception accepts the errors of one rule in one place, with a reason and usually a date. An exception is temporary. To allow a dependency permanently, an owner adds it to `depends_on`.

| Field | Value | When absent |
| --- | --- | --- |
| `rule` | A built-in or custom rule id. | Required. |
| `from` | The module that the errors come from. For `unowned`: a glob of the files. | Required. |
| `to` | The module that the errors reach. | Required. Not allowed for `unowned` and a custom `only` rule: these have no target module. |
| `expires` | The last day that the exception holds, as `YYYY-MM-DD`. | No date. The exception holds until an owner removes it. |
| `why` | The reason. A request number in it, such as `#431`, sets the `next` line after the date. | Required. |

An exception matches an error by its `rule`, `from`, and `to`. There are three special cases:

- `duplication`: the two modules match in either order.
- A custom `only` rule: `rule` and `from` must match.
- `unowned`: the `from` glob must match the file.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/configuration-exception-dark.svg">
    <img src="assets/configuration-exception-light.svg" alt="A timeline of one exception. An owner adds it with rule, from, to, expires, and why. Through the expires date, 2027-03-31, the exception holds: the check removes its errors from the base and the head before the count. From 2027-04-01 it is expired: every change fails while the code still breaks the rule. The command archfit rules shows the days left, then 0 days on the last day, then expired. After the date, fixed code gives no error, and a later date from an owner makes the exception hold again." width="900">
  </picture>
</p>

After `expires`, every change fails while the code still breaks the rule. This includes a change that touches none of that code:

```text
.archfit.yaml: exception: no-chaos-to-runtime pkg_chaos -> pkg_runtime expired on 2026-11-30
  why: an exception with a date fails every change after that date
  next: wait for an owner: #452
archfit: fail, 1 error (not from this change)
```

The `next` line is `wait for an owner: #n` when the `why` names a request `#n`. If not, it is `fix the code, or ask an owner to extend the exception`.

## Added or existing

The check judges a change by what it adds. It reads the merge base and the head in one run. It counts the errors of each tree by key: the rule, the from module, the to module, and the symbol. The symbol is the imported package, file, or library. For `unowned`, it is the file. For `duplication`, it is the literal. Each dependency in a cycle is one `cycle` key.

| The change | Result |
| --- | --- |
| Adds a key that the base does not have. | An error of the change. |
| Adds one more use of a key that the base already has. | An error of the change. |
| Copies a literal. | An error when the head has more copies than the base, and one copy is on an added line. |
| Moves code, or renames a file, that has an error. | Not shown. The key and its count do not change. |
| Renames a file that no module owns, and adds no line. | Not shown. `unowned` needs an added line. |
| Keeps an error of the base as it is. | Not shown. It is the work of the owners. |

When the check cannot read the base, the status is `unknown`, never `pass`. See [Statuses](user-guide.md#statuses).

## Languages

`archfit check` reads a language where its files exist. Each language has `enabled`: `"auto"` (the default), `true`, or `false`. `false` turns the extractor off. The check reads `true` as `"auto"`. For what the check reads and the tools that it needs, see [What the check reads](languages.md#what-the-check-reads).

| Key | Settings | When absent |
| --- | --- | --- |
| `languages.go` | `modules.include` and `modules.exclude`: globs of `go.work` members, relative to the root. `exclude` applies after `include`. | Every member. |
| `languages.typescript` | `enabled` only. | — |
| `languages.python` | `package`: the top-level importable package, such as `myapp`. | Found from the layout, `src` first. |
| `languages.rust` | `manifest`: the path of `Cargo.toml`. `features`: the cargo features to turn on. `include_dev_deps`: add dev-dependencies. | The root `Cargo.toml`. The default features. `false`. |
| `languages.dotnet` | `projects`: the `.slnx`, `.sln`, `.slnf`, or `.csproj` files to read, relative to the root. | The first `.slnx` or `.sln` at the root. If there is none, every `.csproj` outside `obj/`, `bin/`, and excluded paths. |

```yaml
languages:
  python: { enabled: false }
  go:
    modules: { exclude: [tools] }
```

## Optional analyzers

`archfit check` never runs an optional analyzer. Only `archfit report` reads them.

| Key | Settings | When absent |
| --- | --- | --- |
| `analyzers.syntax` | `enabled`. The ast-grep pass. The report uses it for function size. | Off. |
| `analyzers.cargo_modules` | `enabled`. The module graph in Rust crates. It compiles the crate. | Off. |
| `analyzers.roslyn` | `enabled`, and `timeout`: a Go duration, such as `5m`. The .NET type graph. | On where the helper is installed. The time limit of the helper. |

Only `true` turns on an analyzer that is off by default. To install the analyzers, see [Install analyzers](languages.md#install-analyzers). Some analyzers run code of the repository. See [Analyzer trust boundary](languages.md#analyzer-trust-boundary).

## Supplied coverage

Archfit never runs tests. `archfit report` reads the coverage files that your CI writes. For the producers and the freshness check, see [Supplied test coverage](languages.md#supplied-test-coverage).

```yaml
coverage:
  enabled: true
  sources:
    - path: coverage.out
      format: go-coverprofile
```

| Key | Meaning | When absent |
| --- | --- | --- |
| `coverage.enabled` | Makes the report read the sources. It needs at least one source. | `false` |
| `coverage.sources[].path` | The coverage file, relative to the root. | Required. |
| `coverage.sources[].format` | `auto`, `go-coverprofile`, `lcov`, `coverage-py-json`, `llvm-cov-json`, or `cobertura`. | `auto`: found from the content. |
| `coverage.sources[].sidecar_path` | The file of source hashes. | `<path>.sidecar.json` |
| `coverage.sources[].max_bytes` | The largest file that the report reads. | 64 MiB |
| `coverage.sources[].max_facts` | The largest number of coverage facts that the report keeps. | 1000000 |

## Policy checks

Archfit checks the policy in three steps. A step that finds a problem stops the check before the next step. Each problem is one record that names the key.

1. The decoder checks each key alone: unknown keys, types, closed values, ranges, dates, required keys, and one form for each rule.
2. Archfit checks the keys against each other: the names of modules, layers, and rules.
3. Archfit checks the globs against the files of the tree.

| Step | Example problem |
| --- | --- |
| Each key | `owners: required: list at least one GitHub login` |
| Each key | `gate: "strict" is not one of advisory, required` |
| Each key | `rules[0] (no-chaos-to-runtime).instead: required with deny: say what to do instead` |
| Keys together | `modules.app.depends_on: "pkg_chaso" is not a module: did you mean "pkg_chaos"?` |
| Keys together | `rules[0] (graph).id: "graph" is a built-in rule: pick another id` |
| Keys together | `exceptions[0].rule: "duplicaton" is not a rule: did you mean "duplication"?` |
| Files | `rules[0] (no-legacy).deny.to: "pkg/legacy/**" matches no file` |
| Files | `modules: pkg_chaos and pkg_probe own the same files, such as pkg/chaos/chaos.go: make their paths not overlap` |

A policy with a problem gives the status `unknown`. When the policy of the target branch has the problem, the record asks an owner to correct it:

```text
.archfit.yaml: policy: rules[0] (no-legacy).deny.to: "pkg/legacy/**" matches no file
  why: the policy does not fit the files of the tree
  next: ask an owner to fix .archfit.yaml on main
archfit: unknown, no verdict
```

## Schema and editor support

The repository ships [`archfit.schema.json`](../archfit.schema.json). It is generated from the policy types and describes policy version 1. The policy version is separate from the Archfit release version.

To get completion and key checks in an editor with the YAML language server:

1. Copy the schema next to your policy.
2. Add this comment at the top of the policy.

```yaml
# yaml-language-server: $schema=./archfit.schema.json
version: 1
owners: [your-github-login]
modules:
  app:
    paths: [cmd/**, pkg/**]
```

In VS Code, you can bind the schema in `.vscode/settings.json` instead:

```json
{
  "yaml.schemas": {
    "./archfit.schema.json": ".archfit.yaml"
  }
}
```

The schema checks each key alone, as the decoder does. It cannot check names across the file, or globs against the files. `archfit check` does both. See [Policy checks](#policy-checks).

## Earlier policy versions

Archfit reads only `version: 1` in the format on this page. It rejects the `version: 2` policy of Archfit 3 and the different `version: 1` format of Archfit 1.x. Both errors exit `2` and say: remove the file, then run `archfit init` to write a fresh policy. `init` does not replace an old file. For those formats, see the [documentation of v3.4.0](https://github.com/coupling-dev/archfit/tree/2692cd6b8aab23e559d0aa76712a192d69b4229f/docs).
