# Start here

Archfit checks a change against the repository policy in `.archfit.yaml`.
It reports new dependencies, cycles, and other rule violations.
Developers and coding agents use the same CLI.

| What do you want to do? | Start here |
| --- | --- |
| Try Archfit on a GitHub pull request | [First pull request](try-it-on-your-pull-request.md) |
| Try Archfit on your machine | [Install the CLI](#install-the-cli), then [create a local policy](#create-a-local-policy) |
| Change code in a repository that already has a policy | [Work on a change](#work-on-a-change) |
| Run Archfit in a coding agent | [Agent instructions and optional hooks](agents.md) |
| Write or review a policy | [Configuration](configuration.md) and [rules](rules.md) |
| Read repository measurements | [Report metrics](metrics.md) and [coupling](coupling.md) |
| Approve a request or require a check | [Archfit App owner guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md) |
| Configure a GitHub workflow | [Archfit Action workflow reference](https://github.com/coupling-dev/archfit-action#workflow) |

## Install the CLI

On macOS or Linux with Homebrew, run:

```sh
brew install coupling-dev/tap/archfit
```

With Go 1.27 or later, you can install the CLI with `go install github.com/coupling-dev/archfit/cmd/archfit@latest`.
Alternatively, download a [release binary](https://github.com/coupling-dev/archfit/releases).
Verify the file against the release's `SHA256SUMS` before installation.

Run `archfit --version` to identify the installed build.
Run `archfit doctor` to see which tools the repository needs.
Install the tools it lists for the check. Report tools are optional.
See [Language support](languages.md#analyzer-tools) for the requirements.

## Create a local policy

From the repository root, run:

```sh
archfit init
```

Review the owners, modules, dependencies, and dated exceptions in `.archfit.yaml`.
If a tool is missing, review the unread paths before you accept the policy.
The [configuration reference](configuration.md) explains each field.

`init` also writes agent instructions and installs repository hooks for Claude Code and Codex.
To skip hook installation, use `archfit init --no-hooks`.
The Git pre-commit hook is optional. Local checks do not require the App or a workflow.

## Work on a change

1. Run `archfit rules` to see which rules apply. To inspect a planned change, pass its file paths.
2. Before adding a dependency, run `archfit can <from> <to>` with the actual paths or module names.
3. Run `archfit check` to compare your change with the target branch.
4. Read each `next:` line. Fix the code, restore missing evidence, or ask the owner as directed.

| Exit | Meaning |
| --- | --- |
| `0` | The check passed. |
| `1` | The check failed. Read the findings. |
| `2` | The verdict is unknown, the command is invalid, or a tool failed. Resolve the cause before proceeding. |

See [Commands](commands.md) for flags, [Results](results.md) for output, and [Troubleshooting](troubleshooting.md) for recovery.

## Use the engine image

```sh
docker run --rm -v "$(pwd):/src" ghcr.io/coupling-dev/archfit:latest check
```

The image runs as a non-root user. Target dependencies can need network access.
Optional indexers and Rust build tools can execute code from the checkout.
Keep credentials outside the container. See [Language support](languages.md) for image contents and limits.
