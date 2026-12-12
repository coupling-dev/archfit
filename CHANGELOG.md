# Changelog

History before 0.9.0 is in [docs/archived/CHANGELOG-v0-v5.md](https://github.com/coupling-dev/archfit/blob/c682036fcd12c16387dba075dcdb2ebd99f46edb/docs/archived/CHANGELOG-v0-v5.md).

## Unreleased

### Changed

- Build with Go 1.27.5 (CI and the release image). It fixes four standard-library vulnerabilities that `govulncheck` reports for Go 1.27.4: GO-2026-7038 in `encoding/json`, GO-2026-7049 and GO-2026-7051 in `net/http`, and GO-2026-7052 in `net/http/internal/http2`.
- The tagline is "Architecture drift, caught at the pull request." in the README, the documentation index, and `archfit --help`. Each page adds one line for the role of the engine, the Action, and the App.
- The README leads with the loop (declare, check, take the `next:` step, let an owner decide) and a five-minute local trial that you can run with no account. It shows the nine scores of the balance model as the strictness rule. The formula stays in `docs/coupling.md`.
- `docs/coupling.md` says that the balance has five values, that `min_balance: 10` rejects every use, that an undeclared surface is permissive while an undeclared volatility is strict, that `medium` = 6 is Archfit's choice, and that lowering a volatility needs an owner. The comment at the scorer says which values are the book's.
- The GitHub section of the user guide links to the App guide for the setup steps. Install the App first, then run `archfit setup --publish`. The docs say that the workflow of `setup` connects to the App, and point to the standalone workflow of the Action for an account with no admission.
- The documentation says to make the check required with the App button, not with a `gate: required` policy pull request. It says what `archfit init` writes by default and how to tighten the first policy, and it puts the `origin/HEAD` requirement and `check --base HEAD` together.
- The beta-access issue form says to email the issue link and that the first-policy approver must be a repository admin in `owners`.
- `docs/architecture.md` maps each layer to its packages and explains the use cases `request`, `setup`, `replay`, and `rulesquery`. The user guide and the commands page shorten the key list, the hooks choice, `request`, and the report measurements. The word drift names the concept in prose and an output name in code font.
- The Archfit skill describes v0.10.5, and the contributor guide names the right output tests.
- The figures show one idea each. New figures: `system` (one policy, four places), `coupling-path` (how a new dependency passes or fails), and `status` (what each status means). Twelve figures that drew a table, a list, or a repeat are gone. Text, tables, and command output replace them.

## v0.10.5

### Summary

This patch release fixes the report for Python, and makes `replay` and `status` give a step that you can act on. The documentation is rewritten for the open beta, with one path from beta access to a required check.

- `archfit report` now scores Python dependencies between modules. Before, a `src/` layout scored no edges, and the coupling dimension was `unmeasured`.
- `archfit replay` now judges the older changes of a repository whose modules grew over time, and names the changes to look at first.
- The Action pins the new engine. The Action and the hosted App change their documentation only.

Existing pull request workflows keep running their pinned Action. This patch release does not change the policy format, the `check` record, the result JSON, or the exit codes. The `report` JSON loses fields that were always empty, or that named policy keys that do not exist.

### Changed

- The architecture page shows eleven generated SVG figures, and the README workflow is one more, in place of Mermaid. Each figure has a light and a dark variant. `npm --prefix scripts/eval/docs run figures` rebuilds them, and `make docs` fails when a committed figure is stale.
- The documentation has nine pages and a glossary. The new user guide replaces the getting started, first pull request, CI, coding agent, and troubleshooting pages. Results, rules, metrics, and evidence moved into the commands, configuration, languages, and architecture pages.
- The `--help` footer links to the user guide. The `--help` of v0.10.4 and earlier links to removed pages: use the [documentation index](docs/README.md) instead.
- The README is a front page: the problem, the Balanced Coupling model, a replay-first start, and what Archfit does not do. `docs/coupling.md` cites the book that the model comes from, and `docs/commands.md` says that a `clean` repository can list a `critical` measurement.
- Example policies are in `docs/examples.md`, and the `examples/` directory is removed. `make docs` loads every documented policy that starts with `version: 1` with the policy reader.
- `docs/configuration.md` starts from one complete policy and gives the default of each key, with figures for the module graph, the module surface, and a dated exception. It corrects three statements: overlapping module paths are valid when one glob is more specific, `duplication` finds identical string literals only, and a custom rule prints both `instead:` and `next: fix the code`.
- The user guide has one GitHub path in five steps, each with who does it: beta access, the setup pull request, the setup check, the first policy approval, and required mode. It explains why a check fails, with a real `graph` record, and how to review the first policy. Three new figures show the three results that are not `pass`, a policy file with its module map, and what works with no account.
- `docs/coupling.md` says that a module with no volatility counts as `high`, and that this is Archfit's choice, not the book's. It no longer describes the `coupling_balance` measurement, which `archfit report` does not print.
- `docs/commands.md` gives the `stage:` and `actor:` lines of `setup`, and says that a harness without an installer can call `archfit hook run`.

### Fixed

- `archfit report` scores Python dependencies between modules. It named Python nodes by dotted module, so no Python edge matched a module glob, and a `src/` layout scored no edges.
- `archfit replay` judges an older change when a glob of today's policy matches no file of that change. Before, a module added later made each older change `unknown`.
- `archfit replay` names up to 3 changes to look at first, each with its cause.
- `archfit status` gives the `next:` line of the check record after a failed or `unknown` check. Before, it always suggested `archfit request`, or `archfit check` again.
- `archfit can --help` shows both arguments as required.

### Removed

- The report no longer has the `distance_config_candidates` block, the `declared_external_edges` and `declared_external_systems` metrics, or the `declared_external` fields. The block suggested policy keys that version 1 does not have, and the rest was always empty.

## v0.10.4

### Summary

This patch release updates two Go libraries in the engine and corrects the owner texts of the hosted App. Engine checks and reports gave the same results before and after the library update on the repository's test projects.

### Changed

- Update `doublestar` to 4.10.7 and `golang.org/x/tools` to 0.53.0.
- A glob with a character class that starts with `]`, such as `[]a]`, now reads that `]` as a literal character. Before, the pattern was invalid and matched no path. If your policy has such a glob, run `archfit check` after the upgrade and review the result.
- Hosted App: after a combined policy and workflow approval, the approval page, the check, and the pull request comment say that a second passkey confirmation follows the merge.
- Hosted App: texts about a re-run, a waiting request, a void setup, and a change outside the approval flow now describe what happens and what you can do next.

Existing pull request workflows keep running their pinned Action. This patch release does not change the policy format, result JSON, or exit codes.

## v0.10.3

### Summary

This patch release keeps the engine behavior of v0.10.2. The CLI, the image, and the result JSON are unchanged. It updates CI tools and documentation, and it records the release order in `docs/development.md`.

### Changed

- Update `setup-uv` in CI to 10.4.0 and `markdownlint` in the documentation checks to 0.42.2.
- Add the release order of the engine, the Action, and the App to `docs/development.md`.
- Forbid imports between the report formats in the policy, so that text, JSON, and SARIF output stay independent.
- Keep background git maintenance out of the image contract, so that a release gate run does not fail on a lock file.
- Raise the `go test` timeout in `make test` to 30 minutes. The CLI tests take about 9 minutes on a laptop, so the default 10-minute limit can stop a pre-push run.

Existing pull request workflows keep running their pinned Action. This patch release does not change the policy, result JSON, or exit codes.

## v0.10.2

### Summary

The engine image now starts in `/src`, so a repository mounted there is the working directory.
`archfit setup` names the policy owner as its first step when the policy has none.
The start guide now has a Docker command that works from a repository root.

### Fixed

- The engine image starts in `/src`. Before, it started in `/`, and a checkout mounted at `/src` was not found unless you passed the Docker option `-w /src`.
- The Docker command in the start guide failed because the image started in `/` and git refused the mounted repository. The guide now shows a command that sets the working directory, runs as your user, and trusts `/src`.
- The start guide now tells a repository without a remote target branch to run `archfit check --base HEAD`.
- The beta access form no longer requires a repository name.

### Changed

- When the policy names no owner, `archfit setup` puts the owner step first in `next:`. It shows the publish command on a `then:` line after it. Setup still publishes only with `--publish`.
- When `archfit setup` writes the policy and cannot read a file, it lists the path after `next:`. It also lists the step that fixes it, for example installing `ast-grep`.

Existing pull request workflows keep running their pinned Action. This patch release does not change the policy, result JSON, or exit codes.

## v0.10.1

### Summary

`archfit setup` prepares local files or reports progress. It does not commit, push, or open a pull request. On a pushed branch, it lists pending setup edits before it reports checks on the current pull request commit.

### Upgrade

1. Review the files listed by `archfit setup`. Run `archfit setup --publish` to commit those paths, push the setup branch, and open its pull request.
2. Update scripts that call bare `archfit setup` to publish. Without `--publish`, they will no longer publish the setup branch.

Existing pull request workflows do not need to change to keep running their pinned Action. This pre-beta change does not change the policy, result JSON, or exit codes.

## v0.10.0

- Use `archfit setup` to prepare advisory checks. When the repository has no policy, the first run prepares files locally. Review those files before the next run publishes the setup branch.
- Use `archfit init` for a local policy without a GitHub workflow. Initialization names a person as the first owner when it can. `archfit doctor` identifies a policy that has no person who can approve it.
- Setup reports workflows that use a path the App cannot accept. It does not overwrite or move workflow files.
- `archfit setup` names the changes to show an owner, says what it commits and pushes before the commit, explains a `# candidate` pin in the pull request body, and no longer prints a pin line it cannot act on.

- Use `archfit replay` to see how recent merged changes would fare under the policy. Use `archfit status` to see the current change and request state.
- If the local result is stale, `archfit request` tells you to repeat the check or dependency query that supplied it. The CLI does not reuse the GitHub result.
- The CLI gives clearer recovery instructions when the target policy has changed or an old policy file is not supported.

- The project still uses policy file `version: 1`. `go install` requires Go 1.27 or later. The release binaries and Homebrew formula do not require a local Go toolchain.
- For GitHub checks, use the Action commit accepted by your App. Wait for the App deployment before changing existing workflow pins. The App and Action updates follow the engine release.
- See the [onboarding guide](https://github.com/coupling-dev/archfit/blob/38f789a5a801571d7c2bf8b32a141e8c18033f7d/docs/try-it-on-your-pull-request.md). The associated App update improves first-approval recovery and links owners to their request and the code under review.

## v0.9.0

### Summary

Archfit has a new home in the `coupling-dev` organization and restarts at 0.9.0.
The engine, the image, the Action, the Homebrew formula and the App carry this one number.
The policy file starts again at `version: 1`.
A dependency now takes its strength from the surface its target declares.
Each balance names its inputs, and a use past a surface has a legal next step.
`init` gives a first run that does not end in an error.
While releases are 0.x, a minor release may break the policy, the record, the exit codes or the result JSON.
A patch release never breaks them. See [Version rule](docs/development.md#version-rule).

### Breaking changes

- **New home and install lines.** Install with one of these:

  ```sh
  go install github.com/coupling-dev/archfit/cmd/archfit@v0.9.0
  brew install coupling-dev/tap/archfit
  docker pull ghcr.io/coupling-dev/archfit:v0.9.0
  ```

  The Go module is `github.com/coupling-dev/archfit`, with no major suffix.
  The schema `$id` values point at `https://raw.githubusercontent.com/coupling-dev/archfit/main/`.
  Releases up to v5.0.0 stay in the old home. Nothing there is retagged or deleted.

- **Change control needs the new Action.** `policy.protected` is true only when a workflow uses `coupling-dev/archfit-action`.
  A repository whose workflow still pins the Action from the old home shows `policy: not protected` after the status line.
  The result is then a local guide, not change control. Move the `uses:` line to `coupling-dev/archfit-action` to restore it.
- **Policy `version: 1`.** Every command refuses another version with one error.
  To upgrade, keep a copy of the old `.archfit.yaml`, remove it and run `archfit init` to write a fresh policy.
  Then carry your rules and decisions over from the copy.
  `init` no longer converts an Archfit 3 policy, and the migration guide is gone.
- **Strength from the declared surface.** One function gives every dependency its strength.
  `check`, `can`, the request preview and `report` call it.
  - A use of a `public` path is `contract`.
  - A use of a `model` path is `model`.
  - A use of any other path in the target module is `intrusive`.
  - Every strength takes the volatility of the target module.

  `balance.strength` no longer takes `functional`. Earlier, a use past the surface took the higher volatility of the two modules.

- **`report` balances change.** The report no longer guesses a strength from Go or .NET types.
  Type facts stay on the graph as evidence. On this repository, 49 of 67 seams in the report changed.
  `check` verdicts did not change on the four repositories that run Archfit.
- **New policy errors.** The same glob in `public` and `model` is an error.
  A file in both parts is an error. A `model` glob that matches no file of its module is an error.

### New

- **Policy key `model`.** `modules.<name>.model` lists the paths of a module that others may use as its model.
  When a module names `model` and not `public`, it has no public part.
  An added `model` glob loosens the policy, and a removed one tightens it.
- **The balance names its inputs.** The record, `can`, the request preview and SARIF show the strength, the target module and its volatility:

  ```text
  balance: 9/10 (min 7): contract, pkg_util is low
  ```

- **A legal next step past a surface.** A `coupling` error for a use past the surface names the package and the declared surface.
  It offers `archfit request` in both `deny` and `ask` mode:

  ```text
  pkg_tc -> pkg_util: coupling: pkg/util/retry is past the surface
    balance: 2/10 (min 7): intrusive, pkg_util is high
    surface: pkg/util (public), pkg/util/types (model)
    next: use the surface, or: archfit request -m "<why retry belongs to the surface>"
  ```

  `archfit request` asks one question for such an error: should the package be part of the surface of its module?
  The owner changes the declaration. The use is never approved as it is.
  `archfit rules` lists the surface of each allowed dependency and the module's own `model` part.

- **Dated exceptions.** `init` writes `expires` on each exception it creates, 90 days after the run.
  It ends with the list of those exceptions as decisions for the owner.
- **Agent hooks by default.** `init` installs the Claude Code and Codex repository hooks, also when a policy exists.
  Use `--no-hooks` to leave hook files alone. The git pre-commit hook stays opt-in.
- **A first run without an error.** When an analyzer is missing, `init` writes a draft from the code it can read.
  It lists the paths it could not read and prints each install line once.
  `check` stays `unknown` while a required analyzer is missing.
  `init` adds `.archfit-cache/` to `.gitignore`.
- **`doctor` matches the workflow pin.** `doctor` lists only the tools for the languages it finds.
  It compares the local engine with the `# vX` comment at the end of the Action's `uses:` line.
  A missing or conflicting comment gives "cannot tell", never a mismatch. `doctor` makes no network call.

### Changed

- The `report` text uses the words of the record: declared, assumed and seen.
  It groups repeated reasons for unread evidence, with a count and up to three paths. The JSON keeps every path.
- `archfit request` ignores a stored result of another engine version, so it never sends empty balance inputs.
- The README starts from the problem and the ask-once loop, with an animated example.

### Result JSON

- `balance.strength` (`contract`, `model` or `intrusive`) and `balance.volatility` are new and always present.
- `surface` (`public` and `model` path lists) is new on an error and on a `can` answer.
  It is set for a use past the surface.
- `package` is new on an error and on a `can` answer. It names the package past the surface.
- Exit codes do not change: `check` exits `0` for `pass`, `1` for `fail` and `2` for `unknown`.
