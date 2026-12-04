# Archfit

**Find architecture violations before review.**

Tests can pass when a change adds a forbidden dependency or a cycle.
Archfit checks your change against the repository policy in `.archfit.yaml`.
It shows the affected code, the rule, and what to do next.

**[Run a local check](docs/user-guide.md)** · [Try a GitHub pull request](docs/user-guide.md#check-pull-requests-on-github) · [All documentation](docs/README.md)

## From a planned import to the next step

Ask before you add a dependency. If you add the import, check the change itself.
This shortened terminal record comes from a local probe in Archfit's own repository:

```text
$ archfit can internal/scope/scope.go internal/policy
analysis-scope -> architecture-policy: layers: layer support -> layer core goes against the layer order
  next: fix the code

$ archfit check
…
internal/scope/scope.go:6: layers: analysis-scope (support) -> architecture-policy (core) goes against the layer order
…
  next: fix the code
archfit: fail, 2 errors
```

A local check needs no GitHub workflow or App. The same CLI works for developers and coding agents.
See [how to read a result](docs/user-guide.md#the-record) for the rule, reason, and next step in a full record.

## Fix the code or ask the owner

Some violations need a code change. Others let you ask an owner to change the policy.
In Pumba, a [feature pull request](https://github.com/alexei-led/pumba/pull/414) failed a rule.
The author [asked for the dependency](https://github.com/alexei-led/pumba/issues/415).
The owner [allowed it in a separate policy pull request](https://github.com/alexei-led/pumba/pull/418).
Later changes can use that dependency under the updated policy.

## Where Archfit runs

Archfit checks changes in Go, TypeScript, JavaScript, Python, Rust, and .NET repositories.
See [language support](docs/languages.md) for tool requirements and evidence limits.
The [Action](https://github.com/coupling-dev/archfit-action) runs the Engine in GitHub Actions, with or without the [App](https://github.com/coupling-dev/archfit-app).
The App publishes a separate GitHub check and records owner decisions.

[Configuration](docs/configuration.md) · [Engine architecture](docs/architecture.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)
