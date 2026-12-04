# Configuration

The policy is the file `.archfit.yaml` at the root of the repository: modules, allowed dependencies, rules, and exceptions. All commands read policy version 1, described on this page. The decoder rejects unknown keys and names the key of each problem. To generate a first policy, see [Create a policy](user-guide.md#create-a-policy). For complete policies of common repositories, see [Examples](examples.md).

A policy configured for required checks:

```yaml
version: 1
owners: [your-github-login]
gate: required              # default: advisory
layers: [core, cmd]         # inner first
modules:
  pkg_chaos:
    paths: [pkg/chaos/**]
    public: [pkg/chaos, pkg/chaos/cliflags]
    volatility: high
    layer: core
    depends_on: [pkg_container, pkg_util]
  pkg_container:
    paths: [pkg/container/**]
    layer: core
  pkg_util:
    paths: [pkg/util/**]
    volatility: low
    layer: core
rules:
  - id: no-chaos-to-runtime
    deny: { from: pkg_chaos, to: pkg/runtime/** }
    why: A direct import ties a chaos action to one runtime.
    instead: Add a method to container.Client.
  - id: fan-out-through-runner
    note: Chaos actions fan out through RunOnContainers.
    why: One place checks the target limit before injection.
exceptions:
  - rule: duplication
    from: pkg_chaos
    to: pkg_util
    expires: 2027-03-31
    why: "Request #431 is open."
tests: ["**/*_test.go"]
```

An author needs four ideas for a first policy: module, `depends_on`, `public`, and `volatility`. An owner who answers **Allow** for a request `pkg_chaos → pkg_util` adds the target to `depends_on`. The author does not edit the policy in the feature branch. A dated exception is a different answer, not a permanent dependency.

The whole file is protected: `check` compares it with the policy of the target branch, because a setting can hide code from the check. See [`check`](commands.md#check).

## Top-level keys

| Key | Type | When absent | Purpose |
| --- | --- | --- | --- |
| `version` | `1` | Required. | The policy schema version. |
| `owners` | list of GitHub logins | Required, at least one. | The people who write the policy and answer requests. |
| `gate` | `advisory` or `required` | `advisory`: the check reports and does not block. | Check mode. To block merges, also require the App check in a branch ruleset. |
| `layers` | list of names | No layer rule. | The layers, inner first. |
| `modules` | map | Required, at least one. | The modules, by name. See [Layers and modules](#layers-and-modules). |
| `builtin` | object | The default mode of each built-in rule. | The modes of the built-in rules and `min_balance`. See [Built-in rules](#built-in-rules). |
| `rules` | list | None. The built-in rules still apply. | The custom rules. See [Custom rules](#custom-rules). |
| `exceptions` | list | None. | Permissions to break one rule in one place. See [Exceptions](#exceptions). |
| `tests` | list of globs | Only listed paths are out. | Test code, which the rules skip. |
| `generated` | list of globs | Only listed paths are out. A file name that looks generated is not enough. | Generated code, which the rules skip. |
| `exclude` | list of globs | Only the built-in exclusions. | Paths no extractor reads, such as vendored or fixture trees. |
| `languages` | object | Each language is `auto`. | The settings of each language extractor. See [Languages](#languages). |
| `analyzers` | object | Each optional analyzer has its own default. | The optional analyzers of the report. See [Optional analyzers](#optional-analyzers). |
| `coverage` | object | Off. | Coverage files that your CI writes, for the report. See [Supplied coverage](#supplied-coverage). |

## Paths and globs

Write paths relative to the repository root, with forward slashes. Globs use doublestar rules: `**` matches across directories. `.git`, `node_modules`, and `vendor` are always excluded. Add more with `exclude`.

A file belongs to the one module whose `paths` match it. Two modules that own the same file are an error.

## Layers and modules

| Module key | Type | When absent |
| --- | --- | --- |
| `paths` | list of globs | Required, at least one. |
| `public` | list of globs | The whole module is public, unless `model` is present: then the module has no public part. Add `public` to protect its inside. |
| `model` | list of globs | No model part. |
| `volatility` | `low`, `medium`, or `high` | Taken from `subdomain` when it is present (`core` is high; `supporting` and `generic` are low). Otherwise `high`. |
| `subdomain` | `core`, `supporting`, or `generic` | No business role is recorded. |
| `layer` | a name from `layers` | The module has no layer. |
| `depends_on` | list of module names | The module may depend on no other module. |

- `depends_on` lists the allowed dependencies. The built-in rule `graph` reports any other dependency between modules.
- `public` and `model` are the surface of a module: what other modules may use. A use of the public part is `contract`, a use of the model part is `model`, and a use of anything else in the module is `intrusive`. The built-in rule `coupling`, `archfit can`, and the report all read the strength this way. See [Coupling](coupling.md).
- `model` is the part of a module that other modules may use as a shared model.
- A path is in `public` or in `model`, not in both. The same glob in both keys, or a file that both keys match, is a policy error. A `public` glob that matches no file, or a `model` glob that matches no file of its own module, is a policy error too.
- `volatility` is how often the module is expected to change. When both are present, `volatility` decides and `subdomain` describes.
- `layers` lists the layer names, inner first. The built-in rule `layers` reports a dependency from an inner layer to an outer one.

## Rules

A rule is anything `archfit check` enforces on a change. The built-in rules have fixed ids and need no entry in the policy. The custom rules are in the `rules` list. An [exception](#exceptions) permits an error of one rule in one place.

Run `archfit rules <rule-id>` to see one rule in full, and `archfit rules <path>` for the rules that apply to a path.

### Built-in rules

They apply to what a change adds.

| Id | What it says | Default mode |
| --- | --- | --- |
| `graph` | A dependency between two modules must be an allowed dependency (`depends_on`). | `ask` |
| `coupling` | New knowledge across a module boundary needs a balance of at least `min_balance` (default 7). See [The `coupling` rule](coupling.md#the-coupling-rule). | `deny` |
| `duplication` | Knowledge that another module already owns is not copied. | `ask` |
| `cycle` | No new cycle between modules. | `deny` |
| `layers` | Dependencies follow the layer order: an inner layer does not depend on an outer one. | `deny` |
| `unowned` | New production code belongs to a module. | `deny` |

A rule has one mode:

| Mode | An error says |
| --- | --- |
| `deny` | `next: fix the code`, or the `instead` of the rule. |
| `ask` | An owner may approve: `next: archfit request -m "<why ...>"`. |
| `off` | The rule is not checked. |

A `coupling` error of a use past the surface asks for the surface instead, in every mode. See [The `coupling` rule](coupling.md#the-coupling-rule).

Change a mode, or the lowest balance `coupling` accepts, with the `builtin` block. `min_balance` is from 1 to 10.

```yaml
builtin: { graph: off, duplication: deny, min_balance: 8 }
```

#### `duplication`

The check finds one kind of copy: an identical literal. A string, a regular expression, or a table of values that the change adds in one module, and that production code of another module already has. It counts a literal only when:

- it is at least 12 characters long;
- it is not a single word or a struct tag;
- it is not in a declared `tests` or `generated` path;
- fewer than 3 modules hold it.

The precision is measured, not promised: about 80% on the repositories used to tune it. A copy in other words is not found. The error names where the literal already lives:

```text
pkg/tc/interface.go:12: duplication: this literal already lives in pkg/util/util.go:15
  why: two copies must change together and nothing checks that they do
  next: use pkg_util, or run: archfit request -m "<why a copy is needed>" --expires 2027-03-31
archfit: fail, 1 error
```

#### `unowned`

A file with added lines that no module path matches is an error. A file the policy declares in `tests` or `generated` is not. A file that is only renamed adds no line, so it passes.

### Custom rules

Each custom rule has an `id`, exactly one form, and a `why`:

| Form | Says | Needs |
| --- | --- | --- |
| `deny: { from, to }` | No dependency from these modules or paths to those. | `why`, `instead` |
| `only: { use, in }` | A library, or a package set, is used only in the listed modules. | `why` |
| `note: <text>` | A rule nothing can check today, written down with its reason. | `why` |

- `id` is a short name, as in a linter, such as `no-chaos-to-runtime`. It appears in every error. It must be unique and must not be a built-in id.
- `from`, `to`, and `in` take a module name or a path glob, or a list of them. A name with a `/` or a wildcard that is not a module is a path glob. Any other name must be a module of the policy; an unknown name is an error with a suggestion.
- `use` is a library import path, such as `github.com/docker/docker`, or a package set: `network`, `process`, or `database`. A set lists the standard and common packages of each language, so `only: { use: process, in: [pkg_runtime] }` keeps process launches in one adapter.
- A `deny` rule is direct. It does not stop A from reaching C through an allowed B. Use `layers` for a direction that must hold all the way.
- A `note` shows in `archfit rules` as "not checked".

## Exceptions

An exception permits the errors of one rule in one place, with a reason and usually a date. It is the only way to accept an error.

```yaml
exceptions:
  - rule: duplication
    from: pkg_tc
    to: pkg_util
    expires: 2027-03-31
    why: "Request #431 is open."
```

| Field | Meaning |
| --- | --- |
| `rule` | A built-in or custom rule id. |
| `from` | The module the errors come from. For `unowned`, the glob of the code no module owns. |
| `to` | The module the errors reach. Not used for `unowned` and for a custom `only` rule: the `only` rule names its library itself. |
| `expires` | The last day the exception holds, as `YYYY-MM-DD`. Absent: no date. |
| `why` | The reason. Required. |

An exception matches by rule, `from`, and `to`. A `duplication` exception matches the two modules in either order. An `only` exception matches by rule and `from`.

**A date has teeth.** After `expires`, while the code still breaks the rule, every change fails, also a change that touches none of that code:

```text
.archfit.yaml: exception: duplication pkg_tc -> pkg_util expired on 2027-03-31
  why: an exception with a date fails every change after that date
  next: wait for an owner: #431
archfit: fail, 1 error (not from this change)
```

`next` is `wait for an owner: #n` when the `why` names a request `#n`. Otherwise it is `fix the code, or ask an owner to extend the exception`.

## Added or existing

A change is judged by what it adds. The check reads the merge base and the working tree in one run and counts the errors of each by a key: the rule, the from module, the to module, and the symbol (the imported package or library; for `unowned`, the file; for `duplication`, the literal). For `cycle`, each dependency inside a cycle is one key.

- A key the base does not have, or has fewer times, is added by the change: an error of the change.
- One more use of an already broken dependency is an error of the change.
- An error that exists on the base, and that the change does not add to, is not shown. It is the owners' work.

When the base cannot be read, the status is `unknown`, never `pass`. See [Statuses](user-guide.md#statuses).

## Tests and generated code

The rules skip the paths that `tests` and `generated` list. Only listed paths are out: a file name that looks generated is not enough.

```yaml
tests: ["**/*_test.go", "**/testdata/**"]
generated: ["internal/gen/**"]
```

## Languages

The check reads a language where its files exist. Each language has `enabled`: `true`, `false`, or `"auto"` (the default). `false` turns the extractor off. `true` reads as `"auto"` does. When a language is read and its tool is missing, the result is `unknown`.

| Key | Settings |
| --- | --- |
| `languages.go` | `enabled`; `modules.include` and `modules.exclude`: globs of `go.work` members, relative to the root. Absent: every member. |
| `languages.typescript` | `enabled`. |
| `languages.python` | `enabled`; `package`: the top-level importable package. Absent: found from the layout, `src` first. |
| `languages.rust` | `enabled`; `manifest` (absent: the root `Cargo.toml`), `features` (absent: the default features), `include_dev_deps` (absent: `false`). |
| `languages.dotnet` | `enabled`; `projects`: the `.slnx`, `.sln`, `.slnf`, or `.csproj` files to read. Absent: the first `.slnx` or `.sln` at the root, else every `.csproj` outside `obj/`, `bin/`, and excluded paths. |

For what the check reads in each language and the tools it needs, see [What the check reads](languages.md#what-the-check-reads).

## Optional analyzers

The check runs no optional analyzer. The report reads them.

| Key | Settings | When absent |
| --- | --- | --- |
| `analyzers.syntax` | `enabled` | Off. The ast-grep pass; the report uses it for function size. |
| `analyzers.cargo_modules` | `enabled` | Off. The module graph inside Rust crates; it compiles the crate. |
| `analyzers.roslyn` | `enabled`, `timeout` (a Go duration, such as `5m`) | On where the helper is installed. The .NET type graph. |

Only `true` turns on an analyzer that is off by default. To install them, see [Install analyzers](languages.md#install-analyzers).

## Supplied coverage

Archfit never runs tests. The report reads the coverage files your CI writes. For the formats and the freshness check, see [Supplied test coverage](languages.md#supplied-test-coverage).

| Key | Meaning |
| --- | --- |
| `coverage.enabled` | Makes the report read the sources. Absent: `false`. It needs at least one source. |
| `coverage.sources[].path` | The coverage file, relative to the root. Required. |
| `coverage.sources[].format` | `auto` (default), `go-coverprofile`, `lcov`, `coverage-py-json`, `llvm-cov-json`, or `cobertura`. |
| `coverage.sources[].sidecar_path` | The file of source hashes. Absent: `<path>.sidecar.json`. |
| `coverage.sources[].max_bytes` | The largest file the report reads. Absent: 64 MiB. |
| `coverage.sources[].max_facts` | The largest number of coverage facts the report keeps. Absent: 1000000. |

## Policy checks

The decoder checks each key on its own: unknown keys, types, closed values, ranges, dates, required keys, and one form per rule. `archfit check` then checks the keys against each other and against the files of the tree. Each problem is one line that names the key:

- a module, layer, or rule name that does not exist, with a suggestion when one is close;
- a path glob that matches no file;
- two modules that own the same files;
- a rule id that is a built-in id or the id of another rule;
- a rule without `why`, a `deny` rule without `instead`, or a rule with two forms;
- an exception for an unknown rule, or with a `to` that its rule does not take.

A policy that fails a check gives the status `unknown`, and the record names the line to fix.

## Schema and editor support

The repository ships [`archfit.schema.json`](../archfit.schema.json), generated from the policy types and their comments. It describes policy version 1. The policy version is separate from the Archfit release version.

Copy the schema beside your policy, then add this comment at the top of the policy for YAML language-server support:

```yaml
# yaml-language-server: $schema=./archfit.schema.json
version: 1
owners: [your-github-login]
modules:
  app:
    paths: [cmd/**, pkg/**]
```

VS Code can bind the schema in `.vscode/settings.json`:

```json
{
  "yaml.schemas": {
    "./archfit.schema.json": ".archfit.yaml"
  }
}
```

The schema checks keys, types, closed values, ranges, dates, and required keys. It cannot check names against the rest of the file, such as a `depends_on` entry that names no module. It cannot check globs against the files in the repository. `archfit check` does both, and reports a policy that fails them as `unknown` (see [Policy checks](#policy-checks)).

## Earlier policy versions

Archfit reads only `version: 1` in the format on this page. It rejects a version 2 policy (Archfit 3) and the different `version: 1` format of Archfit 1.x, and names `archfit init`, which writes a fresh policy. For those formats, see the [documentation of v3.4.0](https://github.com/coupling-dev/archfit/tree/2692cd6b8aab23e559d0aa76712a192d69b4229f/docs).
