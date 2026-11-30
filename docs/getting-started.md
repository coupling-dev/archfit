# Start here

Use this guide to check a change on your machine.
You need the CLI, a repository policy, and the tools for the repository languages.
You do not need a GitHub workflow or the App.

For a GitHub trial, use the [first pull request walkthrough](try-it-on-your-pull-request.md).
For other tasks, see the [documentation index](README.md).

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

If the result is `unknown`, resolve the named cause before you continue.
See [Results](results.md#exit-codes) for exit codes and [Troubleshooting](troubleshooting.md) for recovery.

## Use the engine image

```sh
docker run --rm -v "$(pwd):/src" ghcr.io/coupling-dev/archfit:latest check
```

The image runs as a non-root user. Target dependencies can need network access.
Optional indexers and Rust build tools can execute code from the checkout.
Keep credentials outside the container. See [Language support](languages.md) for image contents and limits.
