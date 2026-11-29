# Try Archfit on your first pull request

Start with advisory checks on a pull request in the same repository.
The Archfit Action runs the check. The Archfit App publishes the result as `archfit/gate`.
Advisory checks do not block merges. They need an admitted beta account and an App installation.
Authors can use advisory checks without signing in to the App or registering a passkey.

## Prepare the setup pull request

1. [Install the CLI and check the tools](getting-started.md#install-the-cli).
2. Run `archfit setup --help` to see whether your build supports guided setup.
   The v0.9.0 release has no `setup` command. With that release, run `archfit init` for a missing policy.
   Add the workflow from the [Action workflow reference](https://github.com/coupling-dev/archfit-action#workflow) and open a setup pull request from `archfit/setup`.
   Then continue at [Review the setup check](#review-the-setup-check).
3. For guided setup, start on the default branch of a checkout with a GitHub `origin`.
   Use the candidate CLI supplied for your beta environment if applicable.
   If a policy already exists, review pending edits to setup files **before the first run**.
   Setup can commit those edits and push on that run.
4. Run `archfit setup`. To omit the optional repository hooks, use `archfit setup --no-hooks` each time.
   Setup can create the policy itself.
5. If setup creates a policy, review the local files before you run setup again.
   Check the owners, module boundaries, dependencies, and exception dates.
   The next run can commit the setup files, push `archfit/setup`, and open the pull request.
   If setup prints a compare link, open the pull request yourself. Use the saved body that setup names.

## Review the setup check

1. Install the App for this repository from the setup link for your environment. For production, install [Archfit Review](https://github.com/apps/archfit-review/installations/new).
   If the account needs beta access, use the admission link in the job summary.
2. Look for the App result on the current commit. A green Actions job alone does not confirm an upload.
   If the App requests another upload, rerun the Archfit job for that commit.
3. When the App reports that the setup check finished, review **Files changed** on that pull request. The result is not approval to merge.
   Merge the setup pull request to start advisory checks.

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
