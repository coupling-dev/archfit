---
name: archfit
description: Onboard a repository to Archfit or check a code change against its architecture policy. Use for local trials, GitHub pull request setup, or work in a repo with .archfit.yaml. For owner approval and operator tasks, use the Archfit App guides.
license: Apache-2.0
compatibility: Needs the archfit binary and Git. GitHub setup needs Archfit v0.10.5 or later and a GitHub origin.
metadata:
  author: alexei-led
  tags:
    - architecture
    - archfit
---

# Archfit

Choose the route by the requested outcome. A repository with a policy can still need GitHub setup. If the user only wants to try Archfit, start locally. For installation and tool requirements, see [the user guide](https://github.com/coupling-dev/archfit/blob/main/docs/user-guide.md#install-the-cli).

## Onboard a repository

1. Check `archfit --version`, the Git branch and origin, `.archfit.yaml`, existing workflows, and pending edits. If a tool is missing, report the installation step. Do not install tools, plugins, or hooks without authorization.
2. **Local checks:** If the user authorizes local preparation and there is no policy, run `archfit init --no-hooks`. Show the owner the generated policy, especially owners, module boundaries, dependencies, and dated exceptions. Leave an incompatible policy intact and report the error. Run `archfit check` (add `--base HEAD` if the clone has no `origin/HEAD`) and report its verdict. Do not create a workflow or push for this route.
3. **GitHub pull request checks:** Follow [the first pull request guide](https://github.com/coupling-dev/archfit/blob/main/docs/user-guide.md#check-pull-requests-on-github). No separate `init` is required. Keep `--no-hooks` on each run unless the user authorizes repository hooks. The workflow that `setup` writes sends results to the Archfit App. For an account that the App does not admit, the job is green but proves nothing: use the standalone workflow of the Action instead.
   - Run bare `archfit setup` to prepare local files. Bare `setup` never commits or pushes. Show the setup paths and review them with the user. Name the repository, branch, and intended pull request. Run `archfit setup --publish` only after the user authorizes the commit, push, and pull request. Run bare `setup` again after manual steps to read progress. If `next:` asks for an owner, ask the user for the GitHub login to put in `owners` in `.archfit.yaml`; do not choose one. Report the lines after `next:` that name unread files and their fix.
4. Read `stage:` and `next:` after each run. A zero setup exit code can mean that a person must act. If installation, admission, rerun, or merge is pending, report the actor, exact URL, and resume command. Do not change GitHub permissions, install the App, merge, or enable required checks on the user's behalf without authorization. Passkey confirmation stays with the human owner.

On GitHub, read the App's `archfit/gate` check for the **current pull request commit**. A green Actions job does not prove that the App received the result. A neutral advisory check is not enforcement. For owner answers and branch rulesets, use the [App owner guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md).

## Work in an onboarded repository

1. Run `archfit rules` before editing. Before a new dependency, run `archfit can <file> <target>`.
2. Run `archfit check` before finishing. Exit `0` means the local check passed. Exit `1` means it failed. Exit `2` is not a verdict: report the cause and clear it if authorized.
3. If the current local result asks for an owner, use `archfit request -m "<why>"` only with authorization to post it. After an edit or commit, repeat the original `check` or `can` command first. If only GitHub reported the error, draft `/archfit request <why>` on that pull request instead. Report the request link and wait for the owner.

Do not edit the policy to make a code change pass. Do not copy code to bypass a rule. If the user requests a policy review, show the proposed change to the owner. Policy approval is separate from code review.

The Claude Code marketplace plugin installs hooks only. It does not install the CLI or this skill. See the [hooks section of the user guide](https://github.com/coupling-dev/archfit/blob/main/docs/user-guide.md#hooks) for optional hook installation. Do not combine the plugin with the equivalent repository Claude hooks.

Done when the relevant checks pass on what you changed, or you name each check that did not run and why. Without write access, report proposed changes instead of applying them.
