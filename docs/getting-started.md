# Start here

Use this guide to check a change on your machine.
You need the CLI, a repository policy, and the tools for the repository languages.
You do not need a GitHub workflow or the App.

If you prefer not to install tools, [run the engine image in Docker](#use-the-engine-image).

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
   If the repository has no remote target branch, run `archfit check --base HEAD`. It checks the last commit and the uncommitted changes.
   See [the check command](commands.md#check) for `--base`.
4. Read each `next:` line. Fix the code, restore missing evidence, or ask the owner as directed.

If the result is `unknown`, resolve the named cause before you continue.
See [Results](results.md#exit-codes) for exit codes and [Troubleshooting](troubleshooting.md) for recovery.

## Use the engine image

The engine image runs the check in a container. It needs no GitHub App and no workflow.
The check needs `.archfit.yaml` in the repository. If you have no policy, [create a local policy](#create-a-local-policy) first.
To create the policy without the CLI, run the same command with `init --no-hooks` in place of `check`. Then review `.archfit.yaml`.

From the repository root, run:

```sh
docker run --rm \
  -v "$PWD:/src" -w /src \
  --user "$(id -u):$(id -g)" \
  -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e GIT_CONFIG_VALUE_0=/src \
  ghcr.io/coupling-dev/archfit:v0.10.4 check
```

- `-v "$PWD:/src"` mounts the repository. `-w /src` starts the check in it.
- `--user` runs the container as your user. The check writes `.archfit-cache/` in the repository, and the default container user (UID 65532) cannot write to a checkout that another user owns.
- Do not mount the repository read-only. The check writes `.archfit-cache/` and ends with exit code `2` on a read-only mount.
- The three `GIT_CONFIG_*` variables make git trust `/src`. Without them, git can refuse the mounted repository with `detected dubious ownership`, and the check ends with exit code `2`.
- `v0.10.4` is an image release tag. Use a tag, not `latest`, so that the result does not change when a new image is published.

If the record asks for `--base`, see step 3 of [Work on a change](#work-on-a-change).
To keep `.archfit-cache/` out of git, add it to `.gitignore`. [`archfit init`](commands.md#init) does this.

The image runs as a non-root user. Target dependencies can need network access.
Optional indexers and Rust build tools can execute code from the checkout.
Keep credentials outside the container. See [Language support](languages.md) for image contents and limits.
