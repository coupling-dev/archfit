# Languages and tools

`archfit check` reads the dependencies of Go, TypeScript, JavaScript, Python, Rust, and C# code. It uses parsers and build tools, and never installs anything into your repository. `archfit report` can add detail from optional analyzers. This page tells you which tools each language needs, what the check reads, and which tools can run code from the repository.

## Language support

| Language | Project marker | The check needs | Configure when detection is wrong |
| --- | --- | --- | --- |
| Go | `go.mod` or a `go.work` workspace | `git` | `languages.go.modules`, `exclude` |
| TypeScript, JavaScript | Source files | `git`, `ast-grep` | `exclude` |
| Python | A flat or `src/` package with `__init__.py` | `git`, `ast-grep` | `languages.python.package` |
| Rust | A root `Cargo.toml` | `git`, `cargo`, and `ast-grep` for literals | `languages.rust.manifest`, `features`, `include_dev_deps` |
| C# (SDK-style projects, net8.0 and later) | A `.slnx` or `.sln` at the root, else each `.csproj` | `git`, the `dotnet` SDK, and `ast-grep` for literals | `languages.dotnet.projects` |

- A language is read where its marker or its files exist. To skip a language, set `languages.<id>.enabled: false`. See [Languages](configuration.md#languages).
- The check needs no `node_modules`, no Python interpreter, and no installed project packages.
- `archfit doctor` lists the tools that it finds. See [`doctor`](commands.md#doctor).

The report can add these optional analyzers. The check never runs them.

| Language | Analyzer | The report adds | Turn it on |
| --- | --- | --- | --- |
| Go | `go/packages`, when `go` is on `PATH` | Type facts | Automatic |
| Rust | `cargo-modules` | The modules inside each crate | `analyzers.cargo_modules` |
| C# | The Roslyn helper | Type references from file to file | `analyzers.roslyn` |

Type facts never set a strength. The declared surface does. See [Strength](coupling.md#strength).

## What the check reads

The check reads three kinds of fact from each tree: the imports, the source files, and the string literals. Only the `duplication` rule needs literals. It reads two trees, the base and the head, from git objects in a temporary directory. Thus it never changes your working tree. See [The base of the change](commands.md#the-base-of-the-change).

| Language | Project marker | Reads imports with | A first-party import targets |
| --- | --- | --- | --- |
| Go | `go.mod` or `go.work` | The Go parser (built in) | The package directory. `.` is the root package. |
| TypeScript, JavaScript | Source files | `ast-grep` and a built-in resolver (relative paths, `tsconfig`, workspaces) | The file |
| Python | An `__init__.py` package, or `src/` | `ast-grep` and a built-in resolver (packages and the `src/` layout) | The file |
| Rust | A root `Cargo.toml` | `cargo metadata` (crates only) | The crate directory. The site is the line in `Cargo.toml`. |
| C# | A `.slnx`, `.sln`, or `.csproj` | `dotnet msbuild` (project references) | The project directory. The site is the line in the project file. |

A tool that is missing, or an import that does not resolve, gives `unknown`. It never gives `pass`. Literals for the `duplication` rule come from the Go parser for Go, and from `ast-grep` for the other languages.

- The check never runs the typed Go loader, a TypeScript or Python runtime, or an optional analyzer. Its facts are the same with every `analyzers` setting.
- No reader reads an excluded path. See [Exclusions](configuration.md#exclusions). A language whose files are all excluded needs no tool.
- `exclude` and `languages` are protected policy inputs. A branch that changes them gets `unknown`, so it cannot hide added code. See [What `check` compares](commands.md#what-check-compares).
- Code that no reader covers adds no error. It does not prove a clean tree.

### Missing evidence

Missing evidence is not zero. Each fact that the check needs and cannot read is an `unknown` item, with a cause and the step that restores it:

| Cause | When | Next |
| --- | --- | --- |
| `import` | A first-party import names no file or package. | Fix the import. |
| `import` | A file or a `tsconfig` does not parse. | Fix the syntax error. |
| `import` | A `tsconfig` `extends` a file that the resolver does not read: a package, `node_modules`, or a path outside the repository. | Make `extends` a relative path inside the repository. |
| `import` | The build of a Go file depends on cgo, and `CGO_ENABLED` is not set. | Set `CGO_ENABLED` to 0 or 1. |
| `tool` | `ast-grep`, `cargo`, or `dotnet` is not installed, and its language has files. | [Install the tool](#install-analyzers). |
| `base` | The check cannot read the merge base. | Run `git fetch`, then `archfit check` again. |

The check caches the facts of each tree by its git tree id. See [Fact cache](architecture.md#fact-cache).

## Report tool status

`archfit report` gives one status for each tool, in `coverage.tools[]`:

| Status | Meaning | What to do |
| --- | --- | --- |
| `ok` | The tool ran, and its evidence is complete. | Nothing. |
| `absent` | The tool does not apply, or its project marker is missing. | Examine the marker of that language. |
| `disabled` | The policy turns the analyzer off. | Set `analyzers.<name>.enabled: true`, or `coverage.enabled: true` for supplied coverage. |
| `partial` | The evidence is not complete, for example because the tool is not installed. | Read `reason`. It names the missing input and the fix. |
| `timed out` | The pass took more time than its limit. | Increase `analyzers.roslyn.timeout`, or make the scope smaller. |

## Per-language notes

### Go

- The check reads imports with the built-in parser and never runs the Go toolchain.
- It reads `go.work` if it exists, else a root `go.mod`. Then it finds the modules below the analysis root. To select workspace members, use `languages.go.modules`.
- It follows the go command. It skips `testdata`, directories that start with `_` or `.`, `_test.go` files, nested modules that the run does not load, and files that the build constraints exclude.
- It obeys `GOOS`, `GOARCH`, and the build tags in `GOFLAGS`. Run Archfit for each platform or tag set that matters.
- Go literals come from each `.go` file that the rule keeps, test files included.
- The report uses `go/packages` when `go` is on `PATH`. Without `go`, the report uses the parser of the check, and the `go/packages` row tells you that type precision is missing.

### TypeScript and JavaScript

- The resolver reads relative paths, `tsconfig` `paths` and `baseUrl`, package imports, and workspace exports.
- It uses the nearest `tsconfig.json`. If no `tsconfig.json` exists, it uses the root `tsconfig.base.json`.
- It does not read a package-based `extends`, a configuration outside the root, or `node_modules`.
- Type-only imports count.
- A configuration that it cannot read, or a first-party import that does not resolve, is an `unknown` item with a location.

### Python

- Without `languages.python.package`, the check finds the top-level packages that contain `__init__.py`. A `src/` layout wins over a flat layout.
- Each import resolves to a file. Thus module `paths` and `public` are file globs, such as `src/shop/domain/**`, not dotted names such as `shop.domain`. A `src/` layout needs no other setting.
- Set `languages.python.package` to select one package, also a namespace root without `__init__.py`. A configured package that does not exist is missing evidence.
- In a selected package, a directory without `__init__.py` is a namespace-package module.
- `from package import name` resolves to `package.name` when that is a module, else to `package`. Relative imports resolve the same way.
- Imports in functions and in `try/except` count. Imports under `TYPE_CHECKING` do not.
- Standard-library and third-party imports are external.
- A first-party module without a file, or a relative import above its package, is an `unknown` item.
- A file outside every package gives no facts and needs no `ast-grep`.

### Rust

- Archfit runs `cargo metadata --format-version 1 --no-deps`. Each workspace member is a crate node. Each registry dependency is an external node.
- Archfit skips dev-dependencies unless `languages.rust.include_dev_deps` is `true`.
- One crate alone has no internal edges.
- Rust selectors use the package names of `Cargo.toml`, such as `grep-cli`. The module names of `cargo-modules` use crate identifiers, such as `grep_cli::args`. If the policy uses both graph levels, cover both names.

### .NET

Archfit selects the projects in this order:

1. `languages.dotnet.projects`. A solution filter (`.slnf`) selects the projects that it lists.
2. The first `.slnx` or `.sln` at the root.
3. Each `.csproj` outside `obj/`, `bin/`, `.git/`, `node_modules/`, and `exclude`.

Archfit evaluates each project with `dotnet msbuild` and never runs `dotnet restore`. It skips projects that are not C#, such as `.sqlproj`.

The report reads type references from file to file with the Roslyn helper. The image ships the helper and sets `ARCHFIT_DOTNET_ROSLYN`. For a host CLI, build the helper from a source checkout. Set the variable to an absolute directory outside the analysis root:

```sh
make dotnet-roslyn
export ARCHFIT_DOTNET_ROSLYN="$PWD/.bin/dotnet-roslyn"
```

Run `dotnet restore` in the environment that runs Archfit. The helper gives each project a status:

| Status | When | Edges |
| --- | --- | --- |
| `complete` | Each target framework loaded its documents, each name resolved, and the compilation has no error. | File edges |
| `partial` | A name did not resolve (missing NuGet packages or reference packs), the compilation has an error, or a build-time generator such as Razor did not run. | File edges for the resolved symbols |
| `failed` | No target framework loaded source documents. | Project edges from the fallback |

- When the helper is absent, off, failed, or timed out for a project, Archfit uses the `ProjectReference` items of that project as edges.
- A selector matches a project edge by the path of the `.csproj`: `src/Core/**` matches it, `src/Core/Api/**` does not.
- File edges that are not complete keep report dimensions `partial` or `unmeasured`.
- Archfit drops the edges of test projects. Their files stay as nodes.

The `dotnet-msbuild` and `roslyn` rows name each cause and its fix. The usual causes:

| Reason | Fix |
| --- | --- |
| `N of M projects partial, K failed, U unresolved symbols` | Restore the projects, or install the targeting pack that the reason names. |
| `MSB4236` | Archfit cannot get an MSBuild SDK from NuGet. Run with NuGet access. |
| `global.json` requests an SDK that is not installed | Install a matching SDK, or relax the pin. |
| `NETSDK1147` or `NETSDK1178` | The project needs a workload. Run `dotnet workload install <name>`, use a host that has it, or exclude the project. |

## Install analyzers

The release image holds each tool that the check needs, and the report analyzers, at the versions of [`tools/manifest.json`](../tools/manifest.json). The image has no `go`, so typed Go detail in the report needs a host installation. See [Use the engine image](user-guide.md#use-the-engine-image).

For a host CLI, install the locked `ast-grep` into a tool directory outside every target checkout. From a source checkout of the release:

```sh
make host-tools
export PATH="$HOME/.local/share/archfit-tools/node/node_modules/.bin:$PATH"
```

- `make host-tools` uses `~/.local/share/archfit-tools`. Set `HOST_TOOLS_DIR` to use another directory.
- Install `cargo`, `cargo-modules` (with `rust-src`), `go`, and the .NET SDK from their official toolchains, at the manifest versions.
- `scripts/ci-provision-tools.sh` provisions Linux CI and the image. It is not a portable installer.
- Run `archfit doctor` to see what Archfit finds.

## Supplied test coverage

Archfit never runs tests. The report reads the coverage files that your test job writes. To turn them on, see [Supplied coverage](configuration.md#supplied-coverage).

| Language | Example producer | Artifact | Format |
| --- | --- | --- | --- |
| Go | `go test ./... -coverprofile=coverage.out` | `coverage.out` | `go-coverprofile` |
| TypeScript, JavaScript | `npx c8 --reporter=lcov --reports-dir=coverage npm test` | `coverage/lcov.info` | `lcov` |
| Python | `uv run --with pytest-cov python -m pytest --cov=. --cov-report=json:coverage.json` | `coverage.json` | `coverage-py-json` |
| Rust | `cargo llvm-cov --lcov --output-path coverage.lcov` | `coverage.lcov` | `lcov` |
| .NET | `dotnet test --collect "XPlat Code Coverage"` | `TestResults/<guid>/coverage.cobertura.xml` | `cobertura` |

- Keep the test runner of the repository when it writes a supported format. Rust can also use `cargo llvm-cov --json --summary-only --output-path coverage.json` with `llvm-cov-json`.
- For .NET, copy `coverage.cobertura.xml` to a stable path in the same CI step. A project with no coverable lines gets no entry. It does not count as 0% covered.
- Write `<artifact>.sidecar.json` in the same CI step. The sidecar lists the declared modules and a lowercase SHA-256 hash of each source file that it covers. A stale or missing sidecar keeps testability `partial`. `source_ref` is metadata and does not replace the hashes.
- Go and Python count statements. LCOV, LLVM JSON, and Cobertura count lines. Archfit never adds different units together: a conflict keeps testability `partial`.
- Paths resolve under the analysis root. The report lists paths that do not resolve. Each declared module needs complete, fresh coverage.

## Analyzer trust boundary

Some build tools and analyzers can run code from the target repository. Of these, the check runs only MSBuild evaluation, on C# projects.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/languages-trust-dark.svg">
    <img src="assets/languages-trust-light.svg" alt="Two groups of tools. Four tools only read files: the Go parser, ast-grep, the built-in resolvers, and cargo metadata with no dependencies. Archfit check and archfit report use all four. Four tools can run code from the repository: MSBuild evaluation, cargo-modules, the typed Go loader go/packages, and the Roslyn helper. The check uses only MSBuild evaluation, for C# projects. The report can add the other three. Run Archfit on untrusted code only in an isolated environment, without credentials." width="900">
  </picture>
</p>

- MSBuild evaluation runs `Directory.Build.props`, imported targets, and SDK props.
- `cargo-modules` compiles the crate, and the compile runs its build scripts.
- The typed Go loader runs the Go toolchain and cgo.
- The design-time build of the Roslyn helper writes files under `obj/`.
- Cargo and the typed Go loader can get dependencies over the network.

**WARNING:** Run Archfit on code that you do not trust only in an isolated environment, without credentials. Container network access and mounted source stay inside the trust boundary of the operator.

- Missing parser facts give the check `unknown`, not `pass`.
- Missing compiler or source evidence keeps the affected report measurements `partial` or `unmeasured`.
- A tool version, or an index that is not empty, does not prove that the evidence is complete.
- An image digest binds the installed files. It does not prove where the analysis ran. App reports are measurements that the customer attests.

### .NET trust limits

- MSBuild evaluation runs on the original tree. The helper runs on a temporary copy of the analysis root, and of the build inputs up to the repository root. Archfit deletes the copy after the run.
- A project that gets a build input from above the repository root is `partial`. The reason names the file.
- Archfit drops a symlink that points outside the analysis root from the copy, so the build cannot write through it. The reason names the link, and its project is `partial`.
- `ARCHFIT_DOTNET_ROSLYN` must name an absolute directory outside the analysis root, so the target cannot supply the helper. A value that is not valid drops the .NET graph and makes `dotnet-msbuild` partial.
- Offline, an MSBuild SDK from NuGet cannot load. Its projects are `failed`, and the reason names the SDK. A `global.json` pin that the host cannot satisfy also fails its projects.
- A symbol that does not resolve can hide an edge across a boundary. A `partial` or `failed` project keeps the `coupling` dimension from `measured`. See [Evidence rules](architecture.md#evidence-rules).
