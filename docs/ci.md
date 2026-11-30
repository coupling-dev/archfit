# CI

For a first GitHub pull request, use the [setup walkthrough](try-it-on-your-pull-request.md).
For workflow YAML, permissions, supported events, uploads, and engine image pins, see the [Archfit Action workflow reference](https://github.com/coupling-dev/archfit-action#workflow).

## The workflow `archfit setup` writes

Setup writes `.github/workflows/archfit.yaml` when the workflow is missing.
It uses the default branch and pins the Action by commit.
A release build resolves the matching Action tag. A candidate build can supply a commit and a different App endpoint.
See the [setup command](commands.md#setup) for states and recovery.

## Pin the released Action

Use this step for v0.10.0 after the deployed App accepts the release:

```yaml
- uses: coupling-dev/archfit-action@69fda69b0484b284cc75917026a0ef13f3ae27d8 # v0.10.0
  with:
    endpoint: https://app.coupling.dev
```

To find the commit for the release tag, run:

```sh
git ls-remote https://github.com/coupling-dev/archfit-action.git 'refs/tags/v0.10.0' 'refs/tags/v0.10.0^{}'
```

For an annotated tag, use the SHA on the line ending in `^{}`. That line names the commit, not the tag object.

## Run the check without the Action

Install the CLI and the [tools for the repository languages](languages.md#analyzer-tools) on the runner.
Fetch the target branch and enough history to find the merge base.
In a pull request job, set `TARGET_BRANCH` from the event's base branch.
Run this in the checkout:

```sh
archfit check --base "origin/$TARGET_BRANCH"
```

Fail the job on any exit code other than `0`. Exit `1` means the check failed.
Exit `2` means the result is unknown, the command is invalid, or a tool failed.
For machine-readable results, see [JSON and SARIF](results.md).

A standalone job can report a local verdict. For a required GitHub check, configure the App and the branch ruleset.
See the [App owner guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md) and the [ruleset template](rulesets/archfit-gate.json).

## Run the engine on untrusted code

Target dependencies can access the network. Optional build tools can execute code from the checkout.
Keep runner secrets and private package credentials outside the analyzer container.
See the [evidence limits](evidence.md) before using a result to enforce policy.
