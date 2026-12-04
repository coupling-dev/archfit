# Contributing

Use Go 1.27.x, Git, Python 3.12 or later, `uv`, and `pre-commit`.
Language analysis needs the tools listed in [Languages](docs/languages.md).

Analyzer tests need the Go version declared in `go.mod`.
If your default compiler is newer, use `GOTOOLCHAIN=go1.27.0` for these checks.
New compiler export formats can exceed the analyzer's supported format.

## Build and run

```sh
git clone https://github.com/coupling-dev/archfit.git
cd archfit
make setup-tools
pre-commit install --install-hooks
make build
.bin/archfit doctor
```

`go.work` is not committed. If you keep one, run `go work edit -go=1.27.0` to match `go.mod`.

`make build` writes a static binary to `.bin/archfit`.
Use `go run ./cmd/archfit --help` while developing a command.

## Check a change

```sh
make fmt
make lint
make test
make arch-lint
```

`make test` runs Go tests with the race detector and coverage.
It also runs evaluation harness tests and shell exit-contract tests.
`make test-fast` skips slow integration tests for the inner development loop.

`make test` uses analyzers installed on the host.
Their versions come from the [tool manifest](tools/manifest.json):

| Tool | Required version | How the tests find it | When absent |
| --- | --- | --- | --- |
| `ast-grep` | 0.51.0 | `ast-grep` on `PATH` | Its real-parser tests skip. |

Python import tests use `ast-grep`, not Python or grimp.
`make host-tools` uses `npm` to install the locked Node tools.
It installs under `~/.local/share/archfit-tools`. Set `HOST_TOOLS_DIR` to choose another directory.
It prints the `ast-grep` path. It does not edit `PATH` or shell profiles.

Use focused checks during development:

| Change | Check |
| --- | --- |
| One Go package | `go test ./internal/<package>/` |
| Import boundaries | `go test ./internal/ -run TestArchImports` |
| Module ownership | `go test ./internal/ -run TestSelfModel` |
| Model API | `go test ./internal/ -run TestModelSurfaceNoDrift` |
| Report output | `go test ./internal/application/ -run TestGolden` |
| State invariants | `go test ./internal/ ./cmd/archfit/ -run TestErosion_` |
| Published schemas | `go test ./internal/configschema/ ./internal/reportschema/` |
| Help output | `go test ./cmd/archfit/ -run Help` |
| Documented policies | `go test ./internal/config/policyfile/ -run TestDocumentedPolicies` |
| Workflow files | `make workflows` |

`make arch-lint` runs `archfit check` and accepts exit `0` only.
Before a new dependency between modules, run `archfit can <file> <target>`.
Before finishing, run `archfit check` and follow each record's `next` line.

Add behavior tests for changed logic and regressions.
Mock system boundaries rather than internal decisions.
Review changed golden files before accepting them.

## Keep contracts current

Read [Architecture](docs/architecture.md) before changing package boundaries.
Ask `archfit can <file> <target>` before adding a cross-module dependency.
Update the declared module paths when a package moves.

Do not weaken the policy or add an exception to make a check pass.
Keep deterministic analysis independent of AI providers.
The [evidence rules](docs/architecture.md#evidence-rules) define completeness limits.

Run `make mock` after changing interfaces that use generated fakes.
Run `make schema` after changing configuration, report, or result contracts.
This command rewrites the published schemas and checks for drift.
Review those changes with their source types.

## Documentation style

Update the topic owner when a command, configuration field, metric, or output changes.
Keep active human documentation directly under `docs/`.
Keep one owner for each fact and link from other pages.
Keep `docs/README.md` as the only index. Do not add other folder indexes.

- Write one instruction per sentence, with at most 20 words.
- Use at most 25 words in descriptive sentences.
- Use active voice, short paragraphs, and established programming terms.
- Keep identifiers, commands, paths, and quoted output exact.
- Avoid filler, contractions, semicolons, and claims without evidence.
- Use tables for fields, defaults, and comparisons.
- Keep the README focused on the problem and first useful run.
- Keep release history in [CHANGELOG.md](CHANGELOG.md).

Draw each diagram as a figure. A figure is a module in `scripts/eval/docs/figures/` that writes a light and a dark SVG to `docs/assets/`.
After you change a module, run `npm --prefix scripts/eval/docs run figures` and commit the SVG files.
Show a figure with a `<picture>` element: the dark file in a `<source>`, and the light file in the `<img>`.
Use the description of the figure as the alt text. A test fails when the two differ.
Name the outcome in text, so color is not the only signal.
Keep each label short. The generator fails when a label does not fit its box.
Open each changed figure in a browser, in both themes, and inspect its layout.
Check relative links and anchors after moving files.
Check examples against CLI help, source, tests, and the published schemas.

Install the documentation tools with Node.js 24 and npm:

```sh
npm ci --prefix scripts/eval/docs
make docs
```

`make docs` runs checker tests, Markdown lint, local link and anchor checks, and YAML/JSON example checks.
It loads each documented policy that starts with `version: 1` with the policy reader, so it also needs Go.
It fails when a committed figure differs from the generator output.
It also renders any Mermaid diagram under `.archfit-cache/docs/`.
A passing check does not prove that a figure or diagram is clear. Inspect each one after a layout change.
The first tool install downloads Puppeteer's browser. Later checks use the installed browser with its normal sandbox.

The documentation CI workflow runs the same command.
Release history and fixture documents do not enter this gate.
Check behavior claims against source and tests. This gate checks document structure and examples, not product behavior.

Delete replaced designs, completed plans, and dated reports; git history keeps them.
Track unresolved tasks as GitHub issues.
Keep generated reports and evaluation output outside tracked documentation.

## Evaluation and release

Use [Development evaluation](docs/development.md) for language contracts, corpus sweeps, and coupling reviews.
Run `pre-commit run --all-files` before submitting a change when hooks are installed.
Pin tool versions in repeatable CI examples.

Maintainers release by pushing a version tag.
The release workflow builds Linux and macOS binaries and publishes the multi-platform container image.
The workflow creates the GitHub release. Do not create a second release for the same tag.
