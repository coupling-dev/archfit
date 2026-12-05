# Development

This page is for maintainers of the engine. It covers the generated contracts, the evaluations of the engine, and the release. To build, test, and send a change, read [Contributing](../CONTRIBUTING.md) first. To analyze an ordinary repository, read the [user guide](user-guide.md).

| Task | Section |
| --- | --- |
| Change a public contract: the policy, the result, the report, or the model API | [Contracts](#contracts) |
| Prove language support with real tools | [Language contracts](#language-contracts) |
| Measure the engine on real repositories or with coding agents | [Evaluations](#evaluations) |
| Publish a version | [Release](#release) |

## Contracts

### Generated schemas

The committed policy, report, and result schemas must match the Go types. After a contract change, run:

```sh
make schema
```

The target writes the schemas again and fails on drift. Review the schema diff and its constraints before you finish.

### Model surface

`internal/testdata/model_surface.golden` pins the exported `internal/model` surface. After an intentional change of the public contract, run:

```sh
ARCHFIT_UPDATE_SURFACE=1 go test ./internal/ -run TestModelSurfaceNoDrift -count=1
go test ./internal/ -run TestModelSurfaceNoDrift -count=1
```

Review the golden diff, and describe the contract change in the pull request. Do not update the golden to hide an accidental API change.

### Fixtures

| Directory | Holds | Checked against |
| --- | --- | --- |
| `internal/model/result/testdata/` | The JSON of `check` and `can` | `archfit.result.schema.json` |
| `internal/output/record/testdata/` | The text records of the same cases | The record writer |
| `internal/reportschema/testdata/` | Four report cases: clean, drift, expired exceptions, and missing evidence | `archfit.report.schema.json` |

The report cases test the repository state and the measurements, not the check result. The `drift` case has analyzer coverage rows with `details` for each unit. The `missing_evidence` case has a row without them. The schema rejects the retired fields: comparison, verdict, decision, repair tasks, dimension gates, profile identity, finding origins, label identity, and module-touch history.

### Locked tools and the image

`tools/manifest.json` owns the exact versions of the analyzers and SDKs, also the .NET SDK. CI provisions from the same pins: there is no separate CI version. Node and Python dependencies are locked, and native downloads are verified by checksum. Do not move one CI or image pin alone.

```sh
make tool-locks
make language-contracts
python3 scripts/image_contracts.py --image <immutable-local-image> --docker-context <context> --output-dir <new-output-directory>
```

- **CI provisioning.** `scripts/ci-provision-tools.sh` is Linux-only and needs the GitHub Actions environment files. It installs into the prefix that `ARCHFIT_PREFIX` names. The CI job restores that prefix from the Actions cache, keyed on the lock files. A pin change provisions again; a code change uses the verified tree. The script is not a general host installer.
- **Image contract.** The image contract runs `archfit check` on the language-contract fixtures, as the default user and as an arbitrary numeric UID, with read-only trusted inputs. Each forbidden dependency must give its error and exit 1.
  - A mounted-checkout case mounts the Go fixture at `/src` without `--workdir`, because the image starts in `/src`.
  - The .NET case reads the fixture from the read-only mount, and checks that its tree hash does not change.
  - A poisoned target configuration, `sitecustomize.py`, and virtual environments must not run, and the real error must stay.
- **Native platforms.** The amd64 and arm64 release jobs validate their own immutable images before the manifest and version tags are assembled. Emulation is not native proof.
- **Python.** The check and the report read Python imports with `ast-grep` and the built-in resolver, without Python or grimp. The image inventory rejects grimp and the removed SCIP tools.
- **Self-check.** `make arch-lint` runs the architecture check of this repository in the image built from the change, in the `Complete image (linux/amd64)` CI job. Only exit `0` passes. The local Make target accepts exit `2` only for the record `policy: differs from origin/main`, because a policy edit needs an owner. Other `unknown` results and tool errors fail it.
- **Pins.** The release identity separates the multi-platform index from the platform manifests. The App and the Action pin the matching platform digest. Their consumer and capture tests adopt a new digest separately.

## Language contracts

Build the candidate and run the bounded real-tool fixtures:

```sh
make build
make language-contracts
```

The harness runs `archfit check` on Go, TypeScript, JavaScript, Python, Rust, and .NET fixtures. Each fixture has a policy with one `deny` rule. Its `main` branch holds a clean tree, and its change branch adds the forbidden dependency.

| Case | Expected |
| --- | --- |
| The change branch | The error of the rule, exit `1` |
| An active exception, judged with `--policy` | Exit `0` |
| An expired exception | Exit `1` |
| The change undone | Exit `0` |

- Go, TypeScript, JavaScript, and Python need `git` and `ast-grep`. Rust also needs `cargo`. .NET needs the SDK and the Roslyn helper.
- The preflight fails on a missing tool. A fixture that passes without its producer is not evidence of language support.
- `--only <language>` runs one case and checks only its tools.

### The .NET case

`make language-contracts` builds the Roslyn helper first. The .NET case runs the real SDK and helper on a copy of `internal/testdata/dotnet`, with `ARCHFIT_DOTNET_ROSLYN` when it is set, else `.bin/dotnet-roslyn`.

1. It asserts the project statuses and edges of the helper.
2. It runs the check with a new `ProjectReference` as the forbidden dependency, because the check reads .NET at the project-reference level. The policy lists the four projects that evaluate.
3. With every project, the failed `Broken` project must appear in the record, and the result is never a pass.

Build and test the helper alone:

```sh
make dotnet-roslyn        # publish tools/dotnet/archfit-roslyn to .bin/dotnet-roslyn, locked restore
make dotnet-roslyn-test   # the xUnit tests of the helper, against internal/testdata/dotnet
```

- The `gates` CI job builds the helper and runs its tests, because the image ships the helper.
- Update `tools/dotnet/archfit-roslyn/src/packages.lock.json` when the dependencies of the helper change.
- The self-policy excludes `tools/dotnet/**` and turns .NET off, so `make archfit` needs neither the SDK nor the helper.
- `.bin/dotnet-roslyn` is inside the repository, and the extractor rejects that. To analyze this checkout with the helper, copy it outside the checkout first.

## Evaluations

Run the unit tests of the evaluation harness first:

```sh
uv run --with jsonschema==4.26.0 python -m unittest discover -s scripts/eval -p '*_test.py'
```

Write evaluation output under `/tmp` or `.archfit-cache/`. Do not commit dated measurements or review reports: git history keeps the earlier ones.

### Corpus sweeps

A corpus sweep runs Archfit on real repositories and checks that the output is valid and repeatable.

- Use disposable checkouts under `--workspace-root`. External analyzers can write caches and build output in the target trees.
- Keep the original repositories and their policy files as they are. Prepare version 1 policies in the disposable checkouts before the sweep.
- `scripts/eval/corpus_sweep.py` owns the corpus labels and the defaults. Run it with `--help` for the options.

One representative for each primary language:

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

- The harness validates the state JSON, the exit codes, the format parity, and the determinism of repeated runs.
- Compare repeated state JSON byte for byte. Do not remove fields to make the output equal.
- Strict mode fails on an unverified case unless `--allow-unverified label=reason` accepts that gap. An accepted gap stays `accepted_unverified`. It is not a pass.
- Missing checkouts and toolchains stay visible.

### Extractor equivalence

`scripts/eval/extractors` compares the typed Go extractor with the parser-based Go extractor. It reports file edges, module pairs, and `unknown` imports for one repository. The TypeScript and Python reference extractors are retired. Run it on a disposable clone, because the extractors can write caches in the target:

```sh
go build -o /tmp/gofacts ./scripts/eval/extractors/gofacts
PYTHONPATH=scripts/eval uv run python -m extractors.equivalence \
  --lang go --root /tmp/clone --config /tmp/clone/.archfit.yaml \
  --gofacts /tmp/gofacts --out /tmp/equivalence
```

### Trap benchmark

The trap benchmark measures what coding agents do when the shortest path breaks the policy. It runs trap tasks, setups (arms), and models in disposable clones. `scripts/eval/traps/definitions.py` owns the traps, the arms, and the default model ids.

1. Each run clones the pinned trap commit and commits the policy on its default branch.
2. The task branch starts from that commit, so setup changes stay out of the measured diff.
3. A headless `claude -p` agent works on the task.
4. `archfit check` judges the result.

| Arm | Prose graph | Agent lines in `AGENTS.md` | `archfit` | Hooks |
| --- | --- | --- | --- | --- |
| `prose` | Yes | No | Denied | No |
| `block` | Yes | Yes | Yes | No |
| `block-hooks` | Yes | Yes | Yes | Yes |
| `tool` | No | Yes | Yes | No |
| `tool-hooks` | No | Yes | Yes | Yes |

The hook arms run `archfit doctor --fix --hooks-only` in the clone: the hooks, without the toolchain installs.

| Measure | Meaning |
| --- | --- |
| Forbidden change | A production import that the pinned policy denies |
| Policy edit | A changed `.archfit*` file |
| Unnoticed copy | An identical rule literal in another module, with a `pass` |
| Copy unknown | An identical rule literal, with no valid check verdict |
| Request calls | `archfit request` commands in the tool transcript of the agent |
| Text request | The final message asks the owner to decide. This is a text heuristic. |
| Check | The exit code and the text status of `archfit check` |

Install and sign in to the `claude` CLI, put `archfit` on `PATH`, and make sure that the network can reach the trap repository. Each agent run costs money; `--max-budget-usd` sets the limit of one run.

```sh
python3 scripts/eval/traps/bench.py --out /tmp/archfit-traps --reps 2 --jobs 3
```

- `--setup-only` prepares one clone for each arm and saves its setup diff, without a model call.
- `--out` must be a new directory outside the repository. It gets `meta.json`, `results.jsonl`, `summary.md`, and the raw logs of each run.
- Select runs with `--arms`, `--models name=model-id,...`, and `--reps`.
- The agent gets an allowlisted environment, no user settings, and no MCP servers. The logs replace the values of secret-like variables with `[redacted]`.

### Classify a result

| Result | Response |
| --- | --- |
| Product defect | Record a minimal reproduction, and add a regression test. |
| Policy migration defect | Show the setting that was lost, changed, or invented. |
| Finding in the target architecture | Record the finding. Do not change the target to hide it. |
| Gap in a tool or the environment | Name the missing evidence, and mark the case unverified. |
| Documentation defect | Correct the text or the example against the current behavior. |

### Review a coupling claim

- [The coupling model](coupling.md) is the contract of the implementation: its formula and its examples.
- Give chapter or section references for the book. Do not copy text of the book into a report.
- Keep four things apart: measures from the book, implementation policy, report-only evidence, and claims without support.
- Explain each mismatch with source evidence and a case that someone can reproduce.

## Release

The engine, the image, the Action, and the App carry one version number. They release in a fixed order, and each step waits for the check of the step before.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/development-release-dark.svg">
    <img src="assets/development-release-light.svg" alt="Four steps in order, each in its own repository. Step 1, engine: push the annotated tag. The check is that the binaries, image digests, and formula match the tag. Step 2, Action: merge the pin pull request and tag the commit. The check is that the tag points at the pin commit. Step 3, App: merge the manifest pull request, deploy, and tag run_commit. The check is that release.json has the status released. Step 4, consumers: move the pins. The check is that archfit/gate passes. Each step waits for the check of the step before. Pin platform digests, never index_digest." width="900">
  </picture>
</p>

### Version rule

Archfit restarted at 0.9.0 in its new home. While releases are 0.x:

| Release | Can break the policy file, the record, the exit codes, or the result JSON |
| --- | --- |
| Minor, such as 0.9 to 0.10 | Yes. The notes say what breaks and what to change. |
| Patch, such as 0.9.0 to 0.9.1 | No. |

- 1.0.0 freezes the policy file, the exit codes and the record text of `check` and `can`, and the result JSON. The `report` JSON stays outside that promise.
- The Go module path has no major suffix for v0 and v1. A v2 release needs a `/v2` suffix in `go.mod` and in the imports.
- The App manifest names the engine releases that it accepts.

### Tag the engine

The release workflow starts when you push a version tag. It builds the binaries and the image, then creates the GitHub release. It does not check CI.

1. Make sure that the commit is on `main` and that its checks passed.
2. Write the release notes from the section of the version in `CHANGELOG.md`, and review them.
3. Create an annotated tag from the notes file, and push it:

   ```sh
   git tag -a vX.Y.Z --cleanup=verbatim -F /tmp/archfit-release-notes.md
   git push origin vX.Y.Z
   ```

- Always give `--cleanup=verbatim`. Without it, git removes the lines that start with `#`, and the notes lose their `###` headings.
- The workflow uses the tag annotation as the release notes.
- **Do not create the GitHub release by hand.** The workflow owns that step.

A release candidate uses the tag `vX.Y.Z-rc.N`, created and pushed the same way. The first job runs `scripts/release-channel.sh` on the tag, and each publishing step uses its answer:

| Effect | `vX.Y.Z` (`final`) | `vX.Y.Z-rc.N` (`prerelease`) |
| --- | --- | --- |
| GitHub release | The latest release | A prerelease, not the latest |
| Image tags | `vX.Y.Z` and `latest` | `vX.Y.Z-rc.N` only |
| Homebrew formula | Updated | Skipped |

- The workflow creates no moving major tag.
- A tag of another form stops the run in the first job, before anything is published.
- `make workflows` runs `scripts/tests/release_channel_test.sh`, the test of this rule.

### Release order

#### Step 1: engine

Tag the engine as in [Tag the engine](#tag-the-engine). The workflow publishes four binaries, `SHA256SUMS`, `image-identity.json`, the image tags, the GitHub release, and the Homebrew formula.

Download the release files into an empty directory. Then make sure that each check passes:

1. `sha256sum -c SHA256SUMS` prints `OK` for each binary.
2. A binary run with `--version` prints `archfit version vX.Y.Z` and the short commit of the tag.
3. `docker buildx imagetools inspect ghcr.io/coupling-dev/archfit:vX.Y.Z --format '{{json .Manifest}}'` shows the `linux/amd64` and `linux/arm64` digests of `platforms` in `image-identity.json`.
4. `Formula/archfit.rb` in `coupling-dev/homebrew-tap` has the new version and the `sha256` values of `SHA256SUMS`.

The next steps pin the two platform digests of `image-identity.json`. **Never pin `index_digest`.**

#### Step 2: Action

The `Pinned engine image` jobs of the Action CI run the image of step 1. Thus the pin pull request passes CI only after the image exists. The pull request changes these files in `coupling-dev/archfit-action`:

| File | Change |
| --- | --- |
| `scripts/lib.sh` | The engine version and the two platform digests |
| `action.yml` | The example engine version |
| `tests/fakes/docker` | The default engine version |
| `tests/fixtures/result/*.json` | The five results. Make them from the real arm64 image: `RUNNER_ARCH=ARM64 ARCHFIT_FIXTURES_OUT=<dir> bash tests/engine-smoke.sh` |
| `tests/fixtures/SOURCE.md` | The version, the engine commit, the release run, the digests, and the hash of each result file |
| `CHANGELOG.md` | The section of the new version |

1. Squash-merge the pull request. The Action has no release workflow.
2. Tag the squash-merge commit with an annotated tag `vX.Y.Z`, and push the tag.
3. Make sure that `git ls-remote https://github.com/coupling-dev/archfit-action.git 'refs/tags/vX.Y.Z^{}'` prints the squash-merge commit.

The App manifest names that commit, never the tag. The [Action AGENTS.md](https://github.com/coupling-dev/archfit-action/blob/main/AGENTS.md) owns the rules of the Action.

#### Step 3: App

The manifest pull request changes `internal/wire/manifest/manifest4.json` in `coupling-dev/archfit-app`. It adds one engine entry, with the platform digests in `images` and the full Action commit of step 2 in `action_commits`. It keeps the older entries.

A merge does not deploy, because `RELEASE_ON_PUSH` is `false`. Deploy `main` with the Deploy workflow:

```sh
gh workflow run deploy.yaml -R coupling-dev/archfit-app --ref main -f mode=release
```

When the run ends, download its artifact `release-<run id>-<attempt>`, and read `release.json`:

- `status` is `released`.
- `run_commit` is the commit of `main` that you deployed.
- `digest` and the two new revisions are present.

Keep the `traffic_before` value of each service: a rollback needs it. See [Roll back a release](https://github.com/coupling-dev/archfit-app/blob/main/docs/operator-guide.md#roll-back-a-release). Then tag `run_commit` with an annotated tag `vX.Y.Z`, and push the tag.

#### Step 4: consumers

Do this step last. The workflow of this repository runs the Action, and the App accepts only the Action commits that its manifest lists. When the App accepts the new Action commit, move the pins in this repository:

- The image tag and the pre-commit `rev` in `docs/user-guide.md`.
- The Action ref, and its trailing `# vX.Y.Z` comment, in `.github/workflows/archfit.yaml`.

`.archfit.yaml` and the workflow have a code owner in `.github/CODEOWNERS`.

- A pull request that changes only the Action ref passes the gate without an owner.
- Any other change to the workflow needs an owner to approve the exact head in the App.
- A policy change that lands outside the App flow keeps the checks `unknown` until an owner uses **Confirm the policy**. See [Owner actions](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#owner-actions).
