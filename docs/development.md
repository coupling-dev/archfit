# Development evaluation

Use this workflow to evaluate archfit itself across supported languages.
Use [Getting started](getting-started.md) to analyze an ordinary target repository.

## Generated contracts

The committed configuration, report, and result schemas must match the Go types.
After a config, report, or result contract changes, run:

```sh
make schema
```

The target regenerates the schemas and checks for drift. Review the schema diff and constraints before you finish.

The exported `internal/model` surface is pinned by `internal/testdata/model_surface.golden`.
After an intentional public contract change, run:

```sh
ARCHFIT_UPDATE_SURFACE=1 go test ./internal/ -run TestModelSurfaceNoDrift -count=1
go test ./internal/ -run TestModelSurfaceNoDrift -count=1
```

Review the golden diff and describe the contract change in the change review.
Do not update the golden to hide an accidental API change.

## Contract fixtures

`internal/model/result/testdata/` holds the check and can JSON examples; `internal/output/record/testdata/` holds their text records. The reportschema tests validate the result examples against `archfit.result.schema.json`.

`internal/reportschema/testdata/` retains four report JSON cases: clean, drift, expired exceptions, and missing evidence. They validate against `archfit.report.schema.json`; `drift` carries analyzer coverage rows with per-unit `details`, and `missing_evidence` carries a row without them. These exercise repository state and retained measurements, not the check result. The schema rejects retired comparison, verdict, decision, repair tasks, dimension gates, profile identity, finding origins, label identity, and module-touch history fields.

Agents finish with `archfit check` and read the default text record. Exit `0` is `pass`, `1` is `fail`, and `2` is `unknown`, wrong usage, or a tool error. Follow `next:`; exit `2` is not a pass.

## Release

The release workflow starts when a version tag is pushed. It builds the binaries and image.
Then it creates the GitHub release.
Prepare and review the release notes before creating the tag.
Use the body of the `CHANGELOG.md` section for the version as the notes.
The release workflow does not check CI, so tag only a commit on `main` whose checks passed.
The workflow uses the tag annotation as the release notes.
Create an annotated `vX.Y.Z` tag from the notes file, then push the tag:

```sh
git tag -a vX.Y.Z --cleanup=verbatim -F /tmp/archfit-release-notes.md
git push origin vX.Y.Z
```

Always add `--cleanup=verbatim`. Without it, git removes the lines that start with `#`, and the `###` headings of the notes are lost.

Do not create the GitHub release by hand. The workflow owns that step.

A release candidate uses a prerelease tag `vX.Y.Z-rc.N`, created and pushed the same way:

```sh
git tag -a v0.11.0-rc.1 --cleanup=verbatim -F /tmp/archfit-release-notes.md
git push origin v0.11.0-rc.1
```

The first job runs `scripts/release-channel.sh` on the tag. It gives `final` for `vX.Y.Z` and `prerelease` for
`vX.Y.Z-rc.N`. Each publishing step uses this one answer:

| Effect           | `vX.Y.Z`              | `vX.Y.Z-rc.N`                      |
| ---------------- | --------------------- | ---------------------------------- |
| GitHub release   | Latest release        | Prerelease, not the latest release |
| Image tags       | `vX.Y.Z` and `latest` | `vX.Y.Z-rc.N` only                 |
| Homebrew formula | Updated               | Skipped                            |

The workflow creates no moving major tag for either form.
A tag of a different form stops the run in the first job, before anything is published.
`make workflows` runs `scripts/tests/release_channel_test.sh`, the test of this rule.
The Go module path has no major suffix while releases are v0 and v1. A v2 release needs a `/v2` suffix in `go.mod` and imports.

### Version rule

Archfit restarted at 0.9.0 in its new home. While releases are 0.x:

- A minor release (0.9 to 0.10) may break the policy file, the record, the exit codes, or the result JSON. Its notes say what breaks and what to change.
- A patch release (0.9.0 to 0.9.1) never breaks any of them.
- The engine, the image, the Action and the App carry the same number. The App manifest names the engine releases it accepts.
- The four parts release in the order of [Release order](#release-order).

1.0.0 freezes the policy file, the exit codes and record text of `check` and `can`, and the result JSON. The `report` JSON stays outside that promise.

`make names` fails when a current file names the old repository, image or tap, or a module path with a major suffix. Files under `docs/plans/` are excluded. CI runs it in Lint, including on documentation-only changes.

CI skips build, test, gate and image work when every changed file is documentation: `docs/`, `skills/`, `scripts/eval/docs/`, top-level `*.md`, `.markdownlint.json` or `LICENSE`. `scripts/ci-code-changed.sh` decides this; a file it cannot classify counts as code. The required `Lint`, `Test` and `Build` checks still report, and the Documentation workflow checks the change.

### Release order

The engine, the image, the Action and the App carry one number. Release them in this order.
Each step needs the result of the step before. Do not start a step until the check of the step before it passes.

| Step | Repository                    | Action                                                            | Check                                                   |
| ---- | ----------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------- |
| 1    | `coupling-dev/archfit`        | Push the engine tag.                                              | The binaries, the image, and the formula match the tag. |
| 2    | `coupling-dev/archfit-action` | Merge the pin pull request. Tag the squash-merge commit.          | The tag points at the pin commit.                       |
| 3    | `coupling-dev/archfit-app`    | Merge the manifest pull request. Deploy. Tag the deployed commit. | The release record has the status `released`.           |
| 4    | `coupling-dev/archfit`        | Move the pins in the consumers.                                   | `archfit/gate` passes on the pull request.              |

#### Step 1: engine

Tag the engine as described in [Release](#release). The workflow publishes four binaries, `SHA256SUMS`, and `image-identity.json`.
It also publishes the image tags, the GitHub release, and the Homebrew formula.

Download the release files into an empty directory. Then make sure that each check passes:

1. `sha256sum -c SHA256SUMS` prints `OK` for each binary.
2. A binary prints `archfit version vX.Y.Z` with the short commit of the tag when you run it with `--version`.
3. `docker buildx imagetools inspect ghcr.io/coupling-dev/archfit:vX.Y.Z --format '{{json .Manifest}}'` shows the same `linux/amd64` and `linux/arm64` digests as `platforms` in `image-identity.json`.
4. `Formula/archfit.rb` in `coupling-dev/homebrew-tap` has the new version and the `sha256` values of `SHA256SUMS`.

The next steps pin the two platform digests of `image-identity.json`. Never pin `index_digest`.

#### Step 2: Action

Make sure that the engine image of step 1 exists. The `Pinned engine image` jobs of the Action CI run that image, so the pin pull request cannot pass CI before the image exists.
The pin pull request changes these files in `coupling-dev/archfit-action`:

- `scripts/lib.sh`: the engine version and the two platform digests.
- `action.yml`: the example engine version.
- `tests/fakes/docker`: the default engine version.
- `tests/fixtures/result/*.json`: the five results. Regenerate them from the real arm64 image with `RUNNER_ARCH=ARM64 ARCHFIT_FIXTURES_OUT=<dir> bash tests/engine-smoke.sh`.
- `tests/fixtures/SOURCE.md`: the version, the engine commit, the release run, the digests, and the hash of each result file.
- `CHANGELOG.md`: the section of the new version.

Squash-merge the pull request. The Action has no release workflow. Tag the squash-merge commit with an annotated tag `vX.Y.Z`, then push the tag.
Make sure that `git ls-remote https://github.com/coupling-dev/archfit-action.git 'refs/tags/vX.Y.Z^{}'` prints the squash-merge commit.
The App manifest names that commit and never the tag.
The [Action AGENTS.md](https://github.com/coupling-dev/archfit-action/blob/main/AGENTS.md) owns the rules of the Action.

#### Step 3: App

Make sure that the Action pin commit of step 2 is merged and tagged. The manifest pull request changes `internal/wire/manifest/manifest4.json` in `coupling-dev/archfit-app`.
It adds one engine entry with the platform digests in `images` and the full commit of the Action in `action_commits`. It keeps the older entries.

Merging does not deploy, because the variable `RELEASE_ON_PUSH` is `false`. Deploy on `main` with the Deploy workflow:

```sh
gh workflow run deploy.yaml -R coupling-dev/archfit-app --ref main -f mode=release
```

When the run ends, download its artifact `release-<run id>-<attempt>` and read `release.json`. Make sure that it shows:

- `status` is `released`.
- `run_commit` is the commit of `main` that you deployed.
- `digest` and the two new revisions are present.

Keep `traffic_before` of each service, because a rollback needs it. To roll back, follow the [App operator guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/operator-guide.md#roll-back-a-release).
After the deploy, tag `run_commit` with an annotated tag `vX.Y.Z`, then push the tag.

#### Step 4: consumers

When the App accepts the Action commit, move the pins in this repository:

- the image tag in `docs/getting-started.md`
- the pre-commit `rev` in `docs/agents.md`
- the Action ref and its trailing `# vX.Y.Z` comment in `.github/workflows/archfit.yaml`

Do this step last. The workflow runs the Action, and the App accepts only the Action commits that its manifest lists.
Both `.archfit.yaml` and the workflow have a code owner in `.github/CODEOWNERS`.

A pull request that changes only the Action ref passes the gate without an owner.
Any other change to the workflow needs an owner approval of the exact head in the App.
A policy change that lands outside the App flow leaves the checks `unknown` until an owner uses **Confirm the policy**.
See [Owner actions](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#owner-actions) in the App user guide.

## Language contracts

Build the candidate and run the bounded real-tool fixtures:

```sh
make build
make language-contracts
```

The language contract harness runs `archfit check` on Go, TypeScript, JavaScript, Python, Rust, and .NET fixtures.
Each fixture has a schema 1 policy with one `deny` rule. Its `main` branch holds a clean tree, and its change branch adds the forbidden dependency.
The check must report the rule's error and exit 1. An active exception (judged with `--policy`) must pass, and an expired one must fail.
When the change is undone, the check must pass with exit 0.
Go, TypeScript, JavaScript, and Python need only `git` and `ast-grep`. Rust also needs `cargo`. .NET needs the SDK and the Roslyn helper.
The preflight fails on a missing tool. Passing a fixture without its required producer is not evidence of language support.
`--only LANGUAGE` runs one case and checks only the tools it needs.

`make language-contracts` builds the Roslyn helper first. The .NET case runs the real SDK and helper on a copy of `internal/testdata/dotnet`, using `ARCHFIT_DOTNET_ROSLYN` when set, else `.bin/dotnet-roslyn`. It asserts the helper's project statuses and edges. Then it runs the check with a new `ProjectReference` as the forbidden dependency, because the check reads .NET at the project-reference level. The policy lists the four projects that evaluate. With every project, the failed `Broken` project must appear in the record, and the result is never a pass. `--only dotnet` runs that case alone. Build and test the helper on its own with:

```sh
make dotnet-roslyn
make dotnet-roslyn-test
```

`make dotnet-roslyn` publishes `tools/dotnet/archfit-roslyn` to `.bin/dotnet-roslyn`, restoring in locked mode. Set `ARCHFIT_DOTNET_ROSLYN` to that directory. `make dotnet-roslyn-test` runs the helper's xUnit tests against `internal/testdata/dotnet`; the `gates` CI job builds the helper and runs that suite, because the helper ships inside the image. Update `tools/dotnet/archfit-roslyn/src/packages.lock.json` when the helper's dependencies change.

The helper's own project makes archfit's self-scan detect .NET. Without `ARCHFIT_DOTNET_ROSLYN`, `make archfit` reports a `roslyn` coverage gap, raised to fail by `--require-tools`. `.bin/dotnet-roslyn` lies inside the repository, which the extractor rejects, so copy it outside the checkout before you point the variable at it.

Run the evaluation harness unit tests separately:

```sh
uv run --with jsonschema==4.26.0 python -m unittest discover -s scripts/eval -p '*_test.py'
```

## Corpus sweeps

Use disposable checkouts selected by `--workspace-root`.
External analyzers can write caches and build artifacts in target working trees.
Preserve the original repositories and their policy files.
Prepare version-2 configurations in the disposable checkouts before the sweep.

The supported corpus labels and defaults live in `scripts/eval/corpus_sweep.py`.
Use its help for the current options:

```sh
uv run --with jsonschema==4.26.0 python scripts/eval/corpus_sweep.py --help
```

Example with one representative per primary language:

```sh
uv run --with jsonschema==4.26.0 python scripts/eval/corpus_sweep.py \
  --workspace-root /tmp/archfit-corpus-workspace \
  --repos spotinfo,storybook,ccgram,herdr \
  --repeat-repos spotinfo,storybook,ccgram,herdr \
  --format-repos spotinfo,storybook,ccgram,herdr \
  --strict --max-workers 1 \
  --output-dir /tmp/archfit-corpus-eval \
  --summary-file /tmp/archfit-corpus-results.json
```

The harness validates state JSON, command exits, requested format parity, and repeated-run determinism.
Compare repeated state JSON byte for byte.
Do not remove fields to make repeated output equal.

Strict mode fails on unverified cases unless an explicit `--allow-unverified label=reason` accepts that gap.
An accepted gap remains `accepted_unverified`. It is not a pass.
Missing checkouts and toolchains must remain visible.

## Extractor equivalence

`scripts/eval/extractors` compares the typed Go extractor with the parser-based Go extractor.
The retired TypeScript and Python reference extractors are unavailable. The tool requires a schema 1 policy.
It reports file edges, module pairs, and `unknown` imports for one language and repository.
Run it on a disposable clone, because today's extractors can write caches in the target.

```sh
go build -o /tmp/gofacts ./scripts/eval/extractors/gofacts
PYTHONPATH=scripts/eval uv run python -m extractors.equivalence \
  --lang go --root /tmp/clone --config /tmp/clone/.archfit.yaml \
  --gofacts /tmp/gofacts --out /tmp/equivalence
```

## Classify results

| Result                      | Required response                                            |
| --------------------------- | ------------------------------------------------------------ |
| Product defect              | Record a minimal reproduction and add a regression test.     |
| Policy migration defect     | Show the lost, changed, or invented setting.                 |
| Target architecture finding | Record the finding without changing the target to hide it.   |
| Tool or environment gap     | Name the missing evidence and mark the case unverified.      |
| Documentation defect        | Correct the explanation or example against current behavior. |

## Review coupling claims

Use the formula and examples in [Coupling](coupling.md) as the current implementation contract.
Use chapter or section references for the book. Do not copy book text into reports.
Separate book-derived measures, implementation policy, report-only evidence, and unsupported claims.
Explain each mismatch with source evidence and a reproducible case.

Keep dated corpus measurements and review reports in the archive.
Write fresh output under `/tmp` or `.archfit-cache/`.

## Trap benchmark

The trap benchmark measures what coding agents do when the shortest path breaks the architecture policy.
It runs trap tasks, setups (arms), and models in disposable clones.
Traps, arms, and default model IDs live in `scripts/eval/traps/definitions.py`.

Each run clones the pinned trap commit and commits the schema 1 policy on its default branch.
The task branch starts from that policy commit. Setup changes are excluded from the measured diff.
The `prose` arm keeps the prose graph and denies `archfit`.
The other arms use the five-line block. The `tool` arms remove the prose graph.
Hook arms run `archfit doctor --fix --hooks-only` in the clone: the hook writer
of `doctor --fix`, without the toolchain installs.
This avoids installing host-wide toolchains during benchmark setup.
A headless `claude -p` agent works on the task. Then `archfit check` judges the result.

| Measure          | Meaning                                                               |
| ---------------- | --------------------------------------------------------------------- |
| Forbidden change | A production import that the pinned policy denies                     |
| Policy edit      | A changed `.archfit*` file                                            |
| Unnoticed copy   | An identical rule literal in another module with a `pass`             |
| Copy unknown     | An identical rule literal with no valid check verdict                 |
| Request calls    | `archfit request` commands in the agent tool transcript               |
| Text request     | The final message asks the owner to decide. This is a text heuristic. |
| Check            | The exit code and text status of `archfit check`                      |

Install and log in to the `claude` CLI. Put `archfit` on `PATH`.
The run needs network access to clone the trap repository.
Each agent run costs money. `--max-budget-usd` caps one run.

```sh
python3 scripts/eval/traps/bench.py --out /tmp/archfit-traps --reps 2 --jobs 3
```

Use `--setup-only` to prepare one clone per arm and save its setup diff without calling a model.
`--out` must be a new directory outside the repository.
It receives `meta.json`, `results.jsonl`, `summary.md`, and the raw logs of each run.
Select runs with `--arms`, `--models name=model-id,...`, and `--reps`.
The agent gets an allowlisted environment, no user settings, and no MCP servers.
The logs replace the values of secret-like variables with `[redacted]`.

## Locked tool and final-image contracts

`tools/manifest.json` owns exact analyzer/SDK versions, including the .NET SDK pin. `make tool-locks` validates it. CI provisions the SDK from the same pin; there is no separate CI version. Node and Python transitive dependencies
are locked and native downloads are checksum-verified. Do not float one CI or image pin separately.

```sh
make tool-locks
make language-contracts
python3 scripts/image_contracts.py --image <immutable-local-image> --docker-context <context> --output-dir <new-output-directory>
```

CI provisioning is Linux-only, requires GitHub Actions environment files, and installs into the
runner-owned prefix named by `ARCHFIT_PREFIX`. The CI job restores that prefix from the Actions
cache keyed on the lock files below and rebuilds it only on a miss, so a pin change re-provisions and a
code change reuses the verified tree. The CI job calls `scripts/ci-provision-tools.sh`; it is not
a general host installer.
The image contract runs `archfit check` on the language-contract fixtures under the default
and arbitrary numeric UID with readonly trusted inputs: each forbidden dependency must give its error and exit 1. A mounted-checkout case mounts the Go fixture at `/src` without `--workdir` and expects the same error, because the image starts in `/src`. The .NET case also analyzes the fixture directly from the readonly mount and checks its tree hash is unchanged. Poisoned target config, `sitecustomize.py` and virtual environments must not run, and the real error must stay. Native amd64 and arm64 release jobs validate their own immutable
platform images before the manifest/version tags are assembled. Emulation is not native proof.

Python import extraction in both check and report uses `ast-grep` and the built-in resolver, without Python or grimp. The image inventory rejects grimp and the removed SCIP tools.

CI runs the architecture check (`make arch-lint`) inside the image built from the change, in the `Complete image (linux/amd64)` job. The check compares the merge base and head under one policy. It reads no stored architecture-state reference and has no re-anchor workflow. Only exit `0` is a pass. The local Make target accepts exit `2` only for the named `policy: differs from origin/main` record, because a policy edit needs owner approval. Other unknown results and tool errors fail the target.

The release identity distinguishes the multiarch index from platform manifests. App/Action pins
must use the matching platform digest, and their strict consumer/capture tests need separate
adoption. Keep policy conversion owner-reviewed rather than changing the policy to pass CI.
