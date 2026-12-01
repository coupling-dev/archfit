# Archfit documentation

## Start

- [Run your first local check](getting-started.md). Install the CLI, review a local policy, and check a change without GitHub.
- [Try your first GitHub pull request](try-it-on-your-pull-request.md). Prepare setup, add the workflow, and read a result.

## Use Archfit

- [Work with a coding agent](agents.md). Use the CLI, hooks, and the portable skill.
- [Run Archfit in CI](ci.md). See what `archfit setup` writes or run the CLI in another CI system.
- [Configure the GitHub Action](https://github.com/coupling-dev/archfit-action#workflow). Choose standalone checks or connect the App.
- [Answer an owner request or require the App check](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md).

## Reference

| Question | Read |
| --- | --- |
| Which command or flag do I need? | [Commands](commands.md) |
| How do I write `.archfit.yaml`? | [Configuration](configuration.md) and [rules](rules.md) |
| What does the result mean? | [Results and JSON contracts](results.md) |
| Which languages and tools can the Engine use? | [Language support](languages.md) |
| What evidence does a check or report use? | [Evidence contracts](evidence.md) |
| How does Archfit measure dependencies and architecture? | [Coupling model](coupling.md) and [metrics](metrics.md) |

## Troubleshoot

- [Recover a local result](troubleshooting.md). Resolve missing tools, policy errors, incomplete evidence, and stale requests.
- [Find a GitHub result](https://github.com/coupling-dev/archfit-action#one-failure-two-places-to-read-it). Identify the check to read for your workflow mode.

## Contribute

- [Build and change the Engine](../CONTRIBUTING.md).
- [Read the Engine architecture](architecture.md) and [development checks](development.md).
- [Read current engineering handoffs](plans/current.md) or the [changelog](../CHANGELOG.md).
