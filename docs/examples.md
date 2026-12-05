# Example policies

Each example is a complete `.archfit.yaml`. Copy the example that is nearest to your repository. Then replace the module names, the paths, and `your-github-login`. To write a first policy from your code, run `archfit init`. See [Create a policy](user-guide.md#create-a-policy). For each key, see [Configuration](configuration.md).

| Your repository | Example | It shows |
| --- | --- | --- |
| Any repository, before you block merges | [Advisory start](#advisory-start) | `gate: advisory`, `depends_on`, `public` |
| A Go service with a domain core | [Go service with layers](#go-service-with-layers) | `layers`, `subdomain`, `volatility`, `gate: required` |
| A Python package in `src/` | [Python package with a src layout](#python-package-with-a-src-layout) | File paths for Python, `languages.python.package` |
| A pnpm or npm workspace | [TypeScript monorepo of workspace packages](#typescript-monorepo-of-workspace-packages) | One entry file as the surface, `exclude` |
| Code that already breaks the target design | [Custom rules and exceptions](#custom-rules-and-exceptions) | `deny`, `only`, `note`, dated `exceptions` |

## Advisory start

See what the check reports before it blocks anything.

```yaml
version: 1
owners: [your-github-login]
gate: advisory                 # report; do not block merges
modules:
  httpapi:
    paths: [internal/httpapi/**]
    public: [internal/httpapi]
    depends_on: [template]     # httpapi can use template, not billing
  template:
    paths: [internal/template/**]
    public: [internal/template]
  billing:
    paths: [internal/billing/**]
    public: [internal/billing]
```

- A new import from `httpapi` into `billing` is a `graph` error. Its `next:` line asks for an owner.
- To allow it, an owner adds `billing` to `httpapi.depends_on` in a reviewed pull request. See [Layers and modules](configuration.md#layers-and-modules).

## Go service with layers

A domain core, an application layer, adapters, and a command.

```yaml
version: 1
owners: [your-github-login]
gate: required                 # blocks a merge when a ruleset requires archfit/gate
layers: [domain, application, adapter, cmd]   # inner layer first
modules:
  orders:
    paths: [internal/orders/**]
    public: [internal/orders]  # only the root package is the surface
    subdomain: core            # core gives high volatility
    layer: domain
  checkout:
    paths: [internal/checkout/**]
    public: [internal/checkout]
    volatility: medium
    layer: application
    depends_on: [orders]
  postgres:
    paths: [internal/postgres/**]
    volatility: low
    layer: adapter
    depends_on: [orders]
  httpapi:
    paths: [internal/httpapi/**]
    volatility: low
    layer: adapter
    depends_on: [checkout, orders]
  cmd:
    paths: [cmd/**]
    layer: cmd
    depends_on: [checkout, postgres, httpapi]
tests: ["**/*_test.go", "**/testdata/**"]
generated: ["**/*_moq.go", "**/*.pb.go"]
```

- An import from `orders` into `postgres` goes from an inner layer to an outer layer. It is a `layers` error.
- An import of `internal/orders/pricing` from `checkout` is past the surface of a `high` module: balance 2, below the minimum of 7. See [The `coupling` rule](coupling.md#the-coupling-rule).
- `gate: required` blocks a pull request only when a branch ruleset also requires the check. See [Make the check required](user-guide.md#make-the-check-required).

## Python package with a src layout

A package in `src/shop`, with the tests outside it.

```yaml
version: 1
owners: [your-github-login]
modules:
  domain:
    paths: [src/shop/domain/**]
    public: [src/shop/domain/__init__.py, src/shop/domain/models.py]
    subdomain: core
  services:
    paths: [src/shop/services/**]
    depends_on: [domain]
  api:
    paths: [src/shop/api/**, src/shop/__init__.py, src/shop/__main__.py]
    depends_on: [services, domain]
tests: ["tests/**", "**/test_*.py", "**/conftest.py"]
exclude: [src/shop/_version.py]
languages:
  python:
    enabled: true
    package: shop              # optional: the check finds src/shop by itself
```

- Module paths are file paths, not dotted module names: `src/shop/domain/**`, not `shop.domain`.
- `services` can use `shop.domain.models`, but not `shop.domain.repository`. See [Python](languages.md#python).

## TypeScript monorepo of workspace packages

A pnpm or npm workspace with two shared packages and one app.

```yaml
version: 1
owners: [your-github-login]
modules:
  ui:
    paths: [packages/ui/**]
    public: [packages/ui/src/index.ts]          # the entry file is the surface
    volatility: medium
  api-client:
    paths: [packages/api-client/**]
    public: [packages/api-client/src/index.ts]
    volatility: low
  web:
    paths: [apps/web/**]
    depends_on: [ui, api-client]
tests: ["**/*.test.ts", "**/*.test.tsx", "**/__tests__/**"]
generated: [packages/api-client/src/generated/**]
exclude: ["**/dist/**", "**/.next/**"]          # build output
languages:
  typescript:
    enabled: true
```

- An import in `web` that resolves to `packages/ui/src/index.ts` is a `contract` use. Its balance is 9.
- An import that resolves to `packages/ui/src/button/styles.ts` is past the surface of a `medium` module. Its balance is 5, so the `coupling` rule fails it.
- `generated` code is still read, so an import of it from another module counts. See [Tests and generated code](configuration.md#tests-and-generated-code).

## Custom rules and exceptions

A repository that already breaks its target design. The rules state the target. The exceptions accept today's errors until a date.

```yaml
version: 1
owners: [your-github-login]
modules:
  chaos:
    paths: [pkg/chaos/**]
    public: [pkg/chaos]
    depends_on: [container, util]
  container:
    paths: [pkg/container/**]
    public: [pkg/container]
    volatility: low
  runtime:
    paths: [pkg/runtime/**]
  util:
    paths: [pkg/util/**]
    volatility: low
  cmd:
    paths: [cmd/**]
    depends_on: [chaos, container, runtime]
builtin: { graph: deny, duplication: deny, min_balance: 8 }
rules:
  - id: no-chaos-to-runtime
    deny: { from: chaos, to: pkg/runtime/** }
    why: A direct import ties a chaos action to one runtime.
    instead: Add a method to container.Client.
  - id: docker-only-in-container
    only: { use: github.com/docker/docker, in: container }
    why: One adapter owns the Docker API version and its errors.
  - id: processes-only-in-container
    only: { use: process, in: [container] }
    why: Process launches need the same timeout and cleanup everywhere.
  - id: fan-out-through-runner
    note: Chaos actions fan out through RunOnContainers.
    why: One place checks the target limit before injection.
exceptions:
  - rule: no-chaos-to-runtime
    from: chaos
    to: runtime
    expires: "2027-03-31"
    why: "Request #431 moves the netem action behind container.Client."   # quoted: # starts a YAML comment
  - rule: docker-only-in-container
    from: cmd
    expires: "2027-03-31"
    why: The version command reads the Docker server version until it moves to container.
  - rule: unowned
    from: scripts/**
    why: Release scripts are not product code and belong to no module.
tests: ["**/*_test.go"]
```

| Entry | Effect |
| --- | --- |
| `builtin` | `graph` and `duplication` errors say `fix the code`, not `archfit request`. A use of the model part passes only into a `low` module. |
| `deny` | Forbids one direct dependency. `instead` tells the author what to do. |
| `only` | Keeps a library, or a package set such as `process`, in the listed modules. |
| `note` | A rule that nothing checks. `archfit rules` and the report show it as `not checked`. |
| `exceptions` | Each one accepts the errors of one rule in one place. After `2027-03-31`, every change fails while the code still breaks the rule. For the first exception, that error says `next: wait for an owner: #431`, because its `why` names the request. An exception without `expires` holds until an owner removes it. |

See [Custom rules](configuration.md#custom-rules), [Built-in rules](configuration.md#built-in-rules), and [Exceptions](configuration.md#exceptions).
