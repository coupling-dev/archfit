# Example policies

Each example is a complete `.archfit.yaml` for a common case. Copy the one closest to your repository, then replace the module names, paths, and owners. Every key is described in [Configuration](configuration.md). To generate a first policy from your code instead, see [Create a policy](user-guide.md#create-a-policy).

Replace `your-github-login` with the GitHub logins of the people who write the policy and answer requests.

## Advisory start

Start here when you want to see what the check reports before it blocks anything. Without `gate: required`, the check reports and does not block. Here `httpapi` may use `template` but not `billing`; an owner who allows `httpapi → billing` adds `billing` to `httpapi.depends_on`. See [Layers and modules](configuration.md#layers-and-modules).

```yaml
version: 1
owners: [your-github-login]
gate: advisory
modules:
  httpapi:
    paths: [internal/httpapi/**]
    public: [internal/httpapi]
    depends_on: [template]
  template:
    paths: [internal/template/**]
    public: [internal/template]
  billing:
    paths: [internal/billing/**]
    public: [internal/billing]
```

## Go service with layers

A Go service with a domain core, an application layer, adapters, and a command. `layers` lists the layers inner first, so an import from `orders` into `postgres` is an error of the `layers` rule. The domain is `high` volatility and exposes only its root package; the adapters are `low`. `gate: required` blocks a pull request once you also require the check in a branch ruleset: see [Check pull requests on GitHub](user-guide.md#check-pull-requests-on-github).

```yaml
version: 1
owners: [your-github-login]
gate: required
layers: [domain, application, adapter, cmd]
modules:
  orders:
    paths: [internal/orders/**]
    public: [internal/orders]
    subdomain: core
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

## Python package with a src layout

A Python package under `src/shop`, with tests outside it. Module paths are file paths, not dotted module names. `languages.python.package` selects the package; without it, the check discovers it from the layout and a `src/` layout wins. See [Languages](configuration.md#languages).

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
    package: shop
```

## TypeScript monorepo of workspace packages

A pnpm or npm workspace with two shared packages and one app. Each shared package exposes only its entry file, so an import of any other file of the package is a use past the surface. `exclude` keeps build output out of the check. See [Paths and globs](configuration.md#paths-and-globs) and [Tests and generated code](configuration.md#tests-and-generated-code).

```yaml
version: 1
owners: [your-github-login]
modules:
  ui:
    paths: [packages/ui/**]
    public: [packages/ui/src/index.ts]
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
exclude: ["**/dist/**", "**/.next/**"]
languages:
  typescript:
    enabled: true
```

## Custom rules and exceptions

A repository that already has code which breaks its target architecture. The custom rules forbid one dependency, keep process launches and the Docker client in one adapter, and record a rule nothing checks. Each exception accepts the existing errors of one rule in one place until a date; after that date, every change fails while the code still breaks the rule. See [Custom rules](configuration.md#custom-rules), [Built-in rules](configuration.md#built-in-rules), and [Exceptions](configuration.md#exceptions).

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
    why: The netem action still calls the runtime; request 431 moves it behind container.Client.
  - rule: docker-only-in-container
    from: cmd
    expires: "2027-03-31"
    why: The version command reads the Docker server version until it moves to container.
  - rule: unowned
    from: scripts/**
    why: Release scripts are not product code and belong to no module.
tests: ["**/*_test.go"]
```
