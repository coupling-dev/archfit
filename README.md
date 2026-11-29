# Archfit

Tests can pass while a change adds a forbidden dependency, a cycle, or a copy of code from another module.
Archfit checks the change against the repository policy in `.archfit.yaml`.
If an owner allows a dependency in the policy, the next change can use it.

**[Start here](docs/getting-started.md)** to try Archfit on a pull request, run it locally, or use it with a coding agent.

![A change fails the check. The author asks for the dependency. The owner allows it in the policy. The check passes.](docs/assets/hero-loop.svg)

In Pumba, a [feature pull request](https://github.com/alexei-led/pumba/pull/414) failed the check.
The author [asked for the dependency](https://github.com/alexei-led/pumba/issues/415).
The owner [allowed it in the policy](https://github.com/alexei-led/pumba/pull/418).

## Read a check result

This recorded probe added an import to a local checkout of [the engine](https://github.com/coupling-dev/archfit/tree/954c72c8c024e67abee3507d4bd4524dbbae2b75).
The dependency allowed an owner request. The layer violation required a code change.

```text
$ archfit check
internal/scope/scope.go:12: graph: analysis-scope -> architecture-policy is not an allowed dependency
  why: a new dependency between modules needs an owner
  balance: 9/10 (min 7): contract, architecture-policy is high
  next: archfit request -m "<why you need it>"     (do not copy the code)
internal/scope/scope.go:12: layers: analysis-scope (support) -> architecture-policy (core) goes against the layer order
  why: a module may depend only on its own layer or an inner one
  next: fix the code
archfit: fail, 2 errors
policy: not protected
```

## Where Archfit runs

Archfit checks changes in Go, TypeScript, JavaScript, Python, Rust, and .NET repositories.
ArchUnit expresses architecture rules as JVM tests. Import Linter checks Python import contracts.
See [language support](docs/languages.md) for the evidence Archfit can collect.

This repository contains the CLI, the engine image, the [policy reference](docs/configuration.md), and the [first pull request walkthrough](docs/try-it-on-your-pull-request.md).
The Archfit Action runs the engine on the GitHub Actions runner. The Archfit App records owner decisions.

For engine development, see [Contributing](CONTRIBUTING.md), [Architecture](docs/architecture.md), and [Evidence](docs/evidence.md).
For released changes, see the [changelog](CHANGELOG.md).
