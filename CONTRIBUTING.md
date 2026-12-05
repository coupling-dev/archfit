# Contributing

This page tells you how to build the engine, test a change, and write documentation. For the design of the engine, read [Architecture](docs/architecture.md). For contracts, evaluations, and releases, read [Development](docs/development.md).

## Set up

You need Go 1.27.x, Git, Python 3.12 or later, `uv`, and `pre-commit`. Language analysis needs the tools of [Languages](docs/languages.md#language-support).

```sh
git clone https://github.com/coupling-dev/archfit.git
cd archfit
make setup-tools
pre-commit install --install-hooks
make build              # writes a static binary to .bin/archfit
.bin/archfit doctor
```

- Use `go run ./cmd/archfit --help` while you develop a command.
- `go.work` is not committed. If you keep one, run `go work edit -go=1.27.0` to match `go.mod`.
- Analyzer tests need the Go version of `go.mod`. If your compiler is newer, set `GOTOOLCHAIN=go1.27.0`: a newer export format can be too new for the analyzer.

## Check a change

```sh
make fmt
make lint
make test        # race detector and coverage, harness tests, shell exit-contract tests
make arch-lint   # archfit check on this repository; passes on exit 0, or on a policy edit that waits for an owner
```

- `make test-fast` skips the slow integration tests, for the inner loop.
- `make test` uses the analyzers of the host, at the versions of [`tools/manifest.json`](tools/manifest.json). Without `ast-grep` 0.51.0 on `PATH`, its real-parser tests skip.
- `make host-tools` installs the locked Node tools with `npm` into `~/.local/share/archfit-tools`, or into `HOST_TOOLS_DIR`. It prints the `ast-grep` path and does not change `PATH`.
- `make names` fails when a current file names the old repository, image, or tap, or a module path with a major suffix. CI runs it in Lint, also on changes to documentation only.

Use a focused check while you work:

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
| Documentation | `make docs` |

Run `pre-commit run --all-files` before you send a change.

### Rules for a change

- Before a new dependency between modules, run `archfit can <file> <target>`. Before you finish, run `archfit check`, and do what each `next:` line says.
- Do not weaken the policy, or add an exception, to make a check pass.
- When a package moves, update the module paths of the policy in a separate, reviewed change.
- Keep deterministic analysis independent of AI providers. The [evidence rules](docs/architecture.md#evidence-rules) set the limits of completeness.
- Add behavior tests for changed logic and for regressions. Mock system boundaries, not internal decisions.
- Run `make mock` after a change to an interface that has generated fakes.
- Run `make schema` after a change to the policy, report, or result contract. See [Contracts](docs/development.md#contracts).
- Review each changed golden file before you accept it.

### CI on documentation changes

CI skips build, test, gate, and image work when each changed file is documentation: `docs/`, `skills/`, `scripts/eval/docs/`, top-level `*.md`, `.markdownlint.json`, or `LICENSE`. `scripts/ci-code-changed.sh` decides, and a file that it cannot classify counts as code. The required `Lint`, `Test`, and `Build` checks still report, and the Documentation workflow checks the change.

## Write documentation

### Structure

- Each fact has one owner page. Other pages link to it. [`docs/README.md`](docs/README.md) is the only index.
- Use the terms of the [glossary](docs/glossary.md). Add a term there before you use a new one.
- Keep the README on the problem and the first useful run. Keep release history in [CHANGELOG.md](CHANGELOG.md).
- Delete replaced designs, completed plans, and dated reports: git history keeps them. Track open tasks as GitHub issues.
- When a command, a policy key, a metric, or an output changes, update its owner page in the same change.

| Page type | Shape |
| --- | --- |
| Guide (`user-guide.md`) | One task for each section: goal, numbered steps, result, next. |
| Reference (`commands.md`, `configuration.md`) | One template for each entry: purpose, syntax, example, flags or keys, notes. |
| Explanation (`coupling.md`, `architecture.md`) | A figure first, then the rule, then its limits. |

### Prose

Write in [ASD-STE100 Simplified Technical English](https://www.asd-ste100.org/):

- One instruction in each sentence, 20 words or fewer. Descriptive sentences have 25 words or fewer.
- Active voice, present tense, and the imperative for steps.
- One word for one concept. Do not use synonyms for variety.
- No filler, contractions, or claims without evidence.
- Put identifiers, commands, paths, and output in code format, exactly as the tool writes them.
- Use tables for keys, defaults, and comparisons. Use numbered lists for steps.
- Use real examples. Prefer output that you captured from this repository. Say so when the numbers are illustrative.
- Use **WARNING** for a risk to data or security, and **CAUTION** for a risk of a wrong result.

### Figures

Draw each diagram as a figure. A figure is a module in [`scripts/eval/docs/figures/`](scripts/eval/docs/figures/) that uses the kit in `kit.mjs`. The kit writes a light SVG and a dark SVG, with the GitHub palette of each theme, to `docs/assets/`.

1. Add or change the module, and list it in `figures/index.mjs`.
2. Run `npm --prefix scripts/eval/docs run figures`, and commit the SVG files.
3. Show the figure with a `<picture>` element: the dark file in a `<source>`, the light file in the `<img>`.
4. Use the `desc` of the figure as the alt text. A test fails when the two differ.
5. Open each changed figure in a browser, in both themes, and examine its layout.

- Name each outcome in text, so that color is not the only signal.
- Keep each label short. The kit fails when a label does not fit its box.
- Motion is optional, and it must explain a sequence. The static frame, which readers with reduced motion see, must show the complete figure.
- Check each fact of a figure against the source code.

### Check the documentation

Install the tools with Node.js 24 and npm, then run the checks:

```sh
npm ci --prefix scripts/eval/docs
make docs
```

`make docs` runs the checker tests, Markdown lint, the local link and anchor checks, and the YAML and JSON example checks.

- It loads each documented policy that starts with `version: 1` with the policy reader, so it needs Go.
- It fails when a committed figure differs from the generator output.
- It renders each Mermaid diagram under `.archfit-cache/docs/`.
- The first install downloads the browser of Puppeteer.

A passing check proves the structure and the examples, not the behavior or the clarity. Check each behavior claim against the source and the tests. The documentation CI workflow runs the same command. Release history and fixture documents are outside this gate.

## Release

Maintainers release by pushing a version tag. The release workflow builds the binaries and the image, and creates the GitHub release. **Do not create a release by hand.** See [Release](docs/development.md#release).
