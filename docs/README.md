# Archfit documentation

**Architecture drift, caught at the pull request.** The engine checks a change against the policy. The [Action](https://github.com/coupling-dev/archfit-action) runs the check in CI. The [App](https://github.com/coupling-dev/archfit-app) records owner decisions.

Start with the path for your role. Each page owns its facts, and the other pages link to it.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/docs-map-dark.svg">
    <img src="assets/docs-map-light.svg" alt="Three readers each follow a path through the pages. A developer or coding agent who uses Archfit reads the User guide, then Commands. An owner who writes the policy reads Configuration, then Examples, then the Coupling model. A contributor who changes the engine reads Contributing, then Architecture, then Development. All three readers use the Languages page for tools and trust limits, and the Glossary for the terms. The GitHub side has its own guides: the Action workflow and the App user guide." width="900">
  </picture>
</p>

## Use Archfit

| Page | Read it to |
| --- | --- |
| [User guide](user-guide.md) | Try Archfit in 5 minutes. Check a change, read a result, set up pull request checks, and work with coding agents. |
| [Commands](commands.md) | Look up a command, a flag, an exit code, or the JSON and SARIF output. |

## Own the policy

| Page | Read it to |
| --- | --- |
| [Configuration](configuration.md) | Write `.archfit.yaml`: modules, layers, rules, and exceptions. |
| [Examples](examples.md) | Start from a complete policy for a common repository. |
| [Coupling model](coupling.md) | See how Archfit scores a dependency with the Balanced Coupling model. |

## Change the engine

| Page | Read it to |
| --- | --- |
| [Contributing](../CONTRIBUTING.md) | Build, test, and send a change. Follow the documentation style. |
| [Architecture](architecture.md) | Learn the layers, the decision logic, and the evidence rules of the engine. |
| [Development](development.md) | Run the language contracts and evaluations, and release a version. |

## For every reader

| Page | Read it to |
| --- | --- |
| [Languages](languages.md) | See the tools of each language, what the check reads, and the trust limits. |
| [Glossary](glossary.md) | Find the one name of each concept, and its term in the book. |
| [Changelog](../CHANGELOG.md) | See what changed in each release. |

The GitHub side has its own guides: the [Action workflow](https://github.com/coupling-dev/archfit-action/blob/main/docs/workflow.md) and the [App user guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md).
