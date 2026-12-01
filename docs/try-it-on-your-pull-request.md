# Try Archfit on your first pull request

Start with advisory checks on a pull request in the same repository.
The Archfit Action runs the check. The Archfit App publishes the result as `archfit/gate`.
Advisory checks do not block merges. They need an admitted beta account and an App installation.
Authors can use advisory checks without signing in to the App or registering a passkey.

## Prepare the setup pull request

1. [Install the CLI and check the tools](getting-started.md#install-the-cli).
2. Start on the default branch of a checkout with a GitHub `origin`.
   Check `archfit setup --help` for `--publish`, added in v0.10.1. For v0.10.0, follow the [guide at that tag](https://github.com/coupling-dev/archfit/blob/v0.10.0/docs/try-it-on-your-pull-request.md). Bare setup in that version can publish an existing policy or draft.
3. On a CLI with `--publish`, run `archfit setup`. It prepares missing local files. To omit the optional repository hooks, add `--no-hooks` to each setup command.
4. Review the listed files, including owners, module boundaries, dependencies, exception dates and the workflow pin.
   If `next:` asks for an owner, put your GitHub login in `owners` in `.archfit.yaml` and run `archfit setup` again. Lines after `next:` name any file that setup could not read and the step that fixes it.
5. Run `archfit setup --publish` to commit the reviewed setup paths, push `archfit/setup`, and open its pull request.
   For manual setup, open the compare link and use the body saved by the current `--publish` run. If setup stopped before saving it, rerun `--publish`.
   With a signed-in `gh`, bare setup on the pushed branch lists pending edits first, then reports PR progress when the setup files are clean.

## Review the setup check

1. Install the App for this repository from the setup link for your environment. For production, install [Archfit Review](https://github.com/apps/archfit-review/installations/new).
   If the account needs beta access, use the admission link in the job summary.
2. Open **Checks** on the setup pull request and read `archfit/gate` on the current commit. A green Actions job alone does not confirm an upload.
   If the App requests another upload, rerun the Archfit job for that commit.
3. When the App confirms setup is ready to start advisory checks, review the policy and workflow in **Files changed**. The reviewer decides whether to merge.

## Check a feature pull request

1. Commit and push your feature change. Open a pull request against the default branch.
2. Run `archfit check` in the feature checkout. Read the result and its `next:` line.
3. If the check passes, continue normal review. If it asks for an owner, send the reason.
   After any edit or commit, repeat the local check before sending the request.
   For example, run `archfit request -m "The invoice endpoint needs the billing contract."`.
   Alternatively, comment `/archfit request <reason>` on the pull request.
4. Find the request issue named in the feature pull request. Open that issue in the App. Before the first answer, a repository administrator listed in `owners` must approve the first policy with a passkey.
   A listed owner then answers the request separately. See the [App owner guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#answer-a-request).
5. After the policy change merges, read the new result on the original pull request.
   If the App requests a new push, update the feature branch and push it.

For a worked example, see Pumba's [feature pull request](https://github.com/alexei-led/pumba/pull/414), [request](https://github.com/alexei-led/pumba/issues/415), and [policy change](https://github.com/alexei-led/pumba/pull/418).

## Optional enforcement and removal

To block merges, configure required mode and a branch ruleset that requires `archfit/gate` from the App.
See the [App owner guide](https://github.com/coupling-dev/archfit-app/blob/main/docs/user-guide.md#configure-the-ruleset) for ruleset instructions.
Fork pull requests cannot upload the record. Use a [local check](ci.md#run-the-check-without-the-action) for these changes.

To leave the beta, first remove any requirement for `archfit/gate` from the ruleset.
Uninstall the App and remove the policy and workflow in a pull request.
Review agent instructions, hook entries, and the cache entry in `.gitignore` before removing them.
Keep unrelated settings.
