# Languages and tools

Archfit reads dependencies from Go, TypeScript and JavaScript, Python, Rust, and .NET projects. `archfit check` reads them with a parser or a build tool. `archfit report` can add detail from optional analyzers.

A language is read where its project marker or files exist. Set `languages.<language>.enabled: false` to skip it. See [languages](configuration.md#languages) for the language keys and [optional analyzers](configuration.md#optional-analyzers) for the `analyzers` keys.

## Language support

| Language | Project marker | The check needs | The report can add | Configure when detection is wrong |
| --- | --- | --- | --- | --- |
| Go | `go.mod` or a `go.work` workspace | `git` | Type facts from `go/packages` when `go` is on `PATH` | `languages.go.modules`, `exclude` |
| TypeScript and JavaScript | Source files | `git`, `ast-grep` | Nothing more | `exclude` |
| Python | A flat or `src/` package with `__init__.py`, or `languages.python.package` | `git`, `ast-grep` | Nothing more | `languages.python.package` |
| Rust | Root `Cargo.toml`, or `languages.rust.manifest` | `git`, `cargo`, `ast-grep` for literals | Intra-crate modules from `cargo-modules` (`analyzers.cargo_modules`) | `languages.rust.manifest`, `languages.rust.features`, `languages.rust.include_dev_deps` |
| .NET (C#, SDK-style projects, net8.0 and later) | `languages.dotnet.projects`, else a `.slnx` or `.sln` at the root, else any `.csproj` outside `obj/`, `bin/`, and `exclude` | `git`, the `dotnet` SDK, `ast-grep` for literals | File-to-file type references from the Roslyn helper (`analyzers.roslyn`) | `languages.dotnet.projects` |

Archfit never installs dependencies into your repository. The check does not need `node_modules`, a Python interpreter, or installed project packages. [`archfit doctor`](commands.md#doctor) lists the tools it found and the ones the check needs.

## What the check reads

`archfit check` reads three kinds of fact from each tree: which file imports which package, file, or library; the source files; and the string literals, which only the `duplication` rule needs. It reads two trees in one run: the merge base and the head. The head is the working tree as a commit of every change would hold it: edits and new files count, files git ignores do not. Both trees are written from git objects to a temporary directory and read there, so the working tree is never changed.

| Language | Read with | A first-party import targets |
| --- | --- | --- |
| Go | The standard parser, built in. `go.mod` and `go.work` give the module path. | The package directory (`.` for the root package) |
| TypeScript, JavaScript | `ast-grep`, and a built-in resolver for relative paths, `tsconfig` `paths`, and workspace packages | The file |
| Python | `ast-grep`, and a built-in resolver for packages and the `src` layout | The file |
| Rust | `cargo metadata`: crates only | The crate directory; the site is the dependency's line in `Cargo.toml` |
| C# | MSBuild project references | The project directory; the site is the reference's line in the project file |
| Literals | The standard parser for Go, `ast-grep` for the other languages | — |

The check never runs the typed Go loader, a TypeScript or Python runtime, or any optional analyzer: its facts are the same with every `analyzers` key on or off. `true` in `languages.<id>.enabled` reads the same as `auto`. Python files outside any package give no facts and need no `ast-grep`.

One exclusion rule covers every reader: the policy's `exclude`, plus `.git`, `node_modules`, and `vendor` at any depth. A language whose files are all excluded is not read and needs no tool. The Go parser follows the go command: it skips `testdata`, directories that start with `_` or `.`, `_test.go` files, nested modules the run does not load, and files the build constraints exclude. Go literals come from every `.go` file the rule keeps, test files included.

Exclusions and language settings apply to both trees. They are protected policy inputs, so a worker cannot use them to hide added code: a branch that edits the policy gets `unknown` (see [`check`](commands.md#check)). Code that no reader covers adds no error, and it does not prove a clean tree.

Missing evidence is not zero. Each thing the check needs and cannot read is an `unknown` item with a cause and the step that restores it:

| Cause | When | Next |
| --- | --- | --- |
| `import` | A first-party import that names no file or package | Fix the import. |
| `import` | A file or a `tsconfig` that does not parse | Fix the syntax error. |
| `import` | A `tsconfig` `extends` the resolver does not read (a package, `node_modules`, outside the repository) | Make the extends a relative path inside the repository. |
| `import` | A Go file whose build depends on cgo while `CGO_ENABLED` is not set | Set `CGO_ENABLED` to 0 or 1. |
| `tool` | `ast-grep`, `cargo`, or `dotnet` is not installed where its language has files | [Install the tool](#install-analyzers). |
| `base` | The merge base cannot be read | Run `git fetch`, then `archfit check` again. |

The check caches the facts of each tree by its git tree id. See [fact cache](architecture.md#fact-cache).

## Report tool status

`archfit report` lists one status per tool in `coverage.tools[]`:

| Status | Meaning | What to do |
| --- | --- | --- |
| `ok` | The tool ran and its evidence is complete. | Nothing. |
| `absent` | The tool does not apply, or its project marker is missing. | Check the marker for that language. |
| `disabled` | The analyzer is off in the policy. | Set `analyzers.<name>.enabled: true`, or `coverage.enabled: true` for supplied coverage. |
| `partial` | Evidence is incomplete, including when the tool is unavailable. | Read `reason`: it names the missing input and the fix. |
| `timed out` | The pass exceeded its budget. | Raise `analyzers.roslyn.timeout`, or narrow the scope. |

## Per-language notes

### Go

The check reads imports with the built-in parser and never runs the Go toolchain. `archfit report` uses `go/packages` when `go` is on `PATH`. Type facts never set a strength: the declared surface does ([coupling](coupling.md)). Without `go`, the report uses the check's parser, and the `go/packages` row discloses the missing type precision.

Both paths read `go.work` when present, else a root `go.mod`, then search below the analysis root for modules. They respect `GOOS`, `GOARCH`, build constraints, and tags in `GOFLAGS`. Run Archfit under each platform or tag set that matters. Use `languages.go.modules` to select workspace members.

### TypeScript and JavaScript

The resolver reads relative paths, `tsconfig` `paths` and `baseUrl`, package imports, and workspace exports. It uses the nearest `tsconfig.json`, or the root `tsconfig.base.json` when no `tsconfig.json` exists. It does not read package-based `extends`, configuration outside the root, or `node_modules`. Type-only imports count. An unread config or an unresolved first-party import stays unknown, with a location.

### Python

Leave `languages.python.package` unset to discover top-level packages that contain `__init__.py`. A `src/` layout wins over a flat layout. Set the package to select one explicitly, including a namespace root without `__init__.py`. A configured package that does not exist is missing evidence. Directories without `__init__.py` inside a selected package count as namespace-package modules.

Relative imports and `from package import name` resolve to `package.name` when it is a module, else to `package`. Imports inside functions and `try/except` count. Imports guarded by `TYPE_CHECKING` do not. Standard-library and third-party imports are external. A first-party module without a file, or a relative import above its package, is unresolved and gives an `unknown` item.

### Rust

Archfit runs `cargo metadata --format-version 1 --no-deps`. Each workspace member becomes a crate node. Registry dependencies become external nodes. Dev-dependencies are skipped unless `languages.rust.include_dev_deps` is `true`. One crate alone has no internal edges.

Rust selectors use package names from `Cargo.toml`, such as `grep-cli`. With `cargo-modules`, report module names use target crate identifiers, such as `grep_cli::args`. Cover both vocabularies when the policy uses both graph levels.

### .NET

Archfit selects projects from `languages.dotnet.projects`, else the first `.slnx` or `.sln` at the root, else every `.csproj` outside `obj/`, `bin/`, `.git/`, `node_modules/`, and `exclude`. A configured solution filter (`.slnf`) selects the projects it lists. Archfit evaluates each project with `dotnet msbuild` and never runs `dotnet restore`. Non-C# projects, such as `.sqlproj`, are skipped.

The report reads file-to-file type references with the Roslyn helper. The image ships the helper and sets `ARCHFIT_DOTNET_ROSLYN`. For a host CLI, build it from a source checkout and point the variable at an absolute directory outside the analysis root:

```sh
make dotnet-roslyn
export ARCHFIT_DOTNET_ROSLYN="$PWD/.bin/dotnet-roslyn"
```

Restore NuGet packages (`dotnet restore`) in the environment that runs Archfit. The helper classifies each project:

| Status | Condition | Edges |
| --- | --- | --- |
| `complete` | Every target framework loaded its documents, every name resolved, and the compilation has no error. | File edges. |
| `partial` | A name is unresolved (missing NuGet packages or reference packs), the compilation has an error, or a build-time generator such as Razor did not run. | File edges for resolved symbols. |
| `failed` | No target framework loaded source documents. | Project edges from the fallback. |

When the helper is absent, disabled, failed, or timed out for a project, Archfit uses that project's `ProjectReference` items as edges. Selectors match a project edge by the `.csproj` path: `src/Core/**` matches it, `src/Core/Api/**` does not. Incomplete file edges keep report dimensions `partial` or `unmeasured`. Edges from test projects are dropped; their files stay as nodes.

The `dotnet-msbuild` and `roslyn` rows name each cause and its fix. The common ones:

- `N of M projects partial, K failed, U unresolved symbols`: restore the projects, or install the targeting pack the reason names.
- `MSB4236`: an MSBuild SDK resolved through NuGet could not be fetched. Run with NuGet access.
- `global.json` requests an SDK that is not installed: install a matching SDK or relax the pin.
- `NETSDK1147` or `NETSDK1178`: the project needs a workload. Run `dotnet workload install X`, analyze on a host that has it, or exclude the project.

For Cobertura coverage, run `dotnet test --collect "XPlat Code Coverage"` and copy `TestResults/<guid>/coverage.cobertura.xml` to a stable path in the same CI step. A project with no coverable lines gets no entry and is not counted as 0% covered.

## Install analyzers

The release image holds every tool the check needs, plus the report analyzers, at the versions in [`tools/manifest.json`](../tools/manifest.json). Go is build-only: the image has no `go`, so typed Go report detail needs a host installation. See [use the engine image](user-guide.md#use-the-engine-image).

For a host CLI, install the locked `ast-grep` into a tool directory outside every target checkout. From a source checkout of the release:

```sh
make host-tools
export PATH="$HOME/.local/share/archfit-tools/node/node_modules/.bin:$PATH"
```

`make host-tools` uses `~/.local/share/archfit-tools` unless you set `HOST_TOOLS_DIR`. Install `cargo`, `cargo-modules` (with `rust-src`), `go`, and the .NET SDK from their official toolchains at the manifest versions. `scripts/ci-provision-tools.sh` provisions Linux CI and the image; it is not a portable installer. Run `archfit doctor` to confirm what Archfit finds.

## Supplied test coverage

Archfit reads coverage files that your test job writes. It never runs tests. Enable them with the `coverage` key; see [supplied coverage](configuration.md#supplied-coverage).

| Language | Example producer | Artifact | Format |
| --- | --- | --- | --- |
| Go | `go test ./... -coverprofile=coverage.out` | `coverage.out` | `go-coverprofile` |
| TypeScript or JavaScript | `npx c8 --reporter=lcov --reports-dir=coverage npm test` | `coverage/lcov.info` | `lcov` |
| Python | `uv run --with pytest-cov python -m pytest --cov=. --cov-report=json:coverage.json` | `coverage.json` | `coverage-py-json` |
| Rust | `cargo llvm-cov --lcov --output-path coverage.lcov` | `coverage.lcov` | `lcov` |
| .NET | `dotnet test --collect "XPlat Code Coverage"` | `TestResults/<guid>/coverage.cobertura.xml` | `cobertura` |

Keep the test runner the repository already uses when it emits a supported format. Rust can also use `cargo llvm-cov --json --summary-only --output-path coverage.json` with `llvm-cov-json`.

Write `<artifact>.sidecar.json` in the same CI step. The sidecar lists the declared module identities and a lowercase SHA-256 hash for every source file it covers. Archfit checks those hashes against the current source; a stale or missing sidecar keeps testability partial. `source_ref` is metadata and does not replace the hashes.

Go and Python count statements. LCOV, LLVM JSON, and Cobertura count lines. Archfit never combines different units: a conflict keeps testability partial. Paths resolve under the analysis root, and unresolved paths are reported. Every declared module needs complete, fresh coverage.

## Analyzer trust boundary

Archfit runs analyzers and build tools that can execute code from the target repository. `cargo-modules` compiles the crate, which runs its build scripts. The typed Go loader runs the Go toolchain and cgo. MSBuild evaluation runs `Directory.Build.props`, imported targets, and SDK props, and the Roslyn design-time build writes generated files under `obj/`. Cargo and the typed Go loader can resolve dependencies over the network. Run Archfit on untrusted code only in an isolated environment: container network access and mounted source stay inside the operator's trust boundary.

Missing parser facts give the check `unknown`, not `pass`. Missing compiler or source evidence keeps the report's affected measurements `partial` or `unmeasured`. A tool version or a nonempty index alone does not prove complete evidence. Image digests bind installed files, not remote execution. App reports are customer-attested measurements, not remote proof of execution.

### .NET trust limits

- Evaluation runs on the original tree. The helper runs on a disposable copy of the analysis root and the build inputs up to the repository root, deleted after the run. A project that inherits a build input from above the repository root is `partial` and the reason names the file.
- A symlink that points outside the analysis root is dropped from the copy, so the build cannot write through it. The reason names the link, and the project that holds it is `partial`.
- `ARCHFIT_DOTNET_ROSLYN` must name an absolute directory outside the analysis root, so the target cannot supply the helper. An invalid value drops the .NET graph and makes `dotnet-msbuild` partial.
- Offline, an MSBuild SDK resolved through NuGet cannot load: its projects are `failed` with the SDK named. A `global.json` pin the host cannot satisfy also fails its projects.
- An unresolved symbol can hide a cross-boundary edge. Any `partial` or `failed` project keeps the `coupling` dimension from `measured` (see [evidence rules](architecture.md#evidence-rules)).
