# Try it on your pull request

In [Pumba](https://github.com/alexei-led/pumba), a change added a dependency and [the check failed](https://github.com/alexei-led/pumba/pull/414). The author [requested it](https://github.com/alexei-led/pumba/issues/415), and the owner [answered](https://github.com/alexei-led/pumba/pull/418) with one line in the policy. The answer is remembered for the next change.

## Set up advisory checks

1. Install the CLI. On macOS or Linux with Homebrew:

   ```sh
   brew install coupling-dev/tap/archfit
   ```

   On Linux without Homebrew, download the binary for your architecture from the [releases page](https://github.com/coupling-dev/archfit/releases), verify it against `SHA256SUMS`, and put it on your `PATH`.
2. Start on the default branch of a checkout with a GitHub `origin`. If `.archfit.yaml` exists, review pending setup-file edits now: the first run can commit and push them. To omit the repository hooks, use `archfit setup --no-hooks` from the first run. Otherwise use `archfit setup`. If there is no policy, the first run prepares local files without a push. Review those files before you run setup again to publish the branch.
3. Install the App for the repository. A green Actions job does not prove that the App received a result. If there is no App check, read the job summary. If the account needs beta access, follow the admission link. If the App needs a new upload, rerun the Archfit job for the current pull request head. When the setup check finishes, review the proposed files on that pull request.
4. Review and merge the setup pull request. Run `archfit setup` again on the default branch:

   ```text
   advisory: checks report on each pull request and do not block a merge
   state: advisory checks on
   next: open the setup page: https://app.coupling.dev
   an owner approves the first policy there, then makes the check required
   ```

   A repository administrator listed in `owners` approves the first policy with a passkey before an owner can answer a request. When the policy has `gate: required`, setup says `required checks on` and asks you to check that a branch ruleset requires `archfit/gate`: only the ruleset makes a fail block a merge.

No sign-in or passkey is required for initial advisory checks. See the [setup command reference](commands.md#setup) for its states and recovery steps.

## What to expect

- The setup pull request shows a neutral check until it is merged. After the merge, checks are advisory, not required.
- On a later pull request, a change that follows the policy can pass; a change that breaks a rule reports the problem and its next step. An owner can answer a request for an exception.

Fork pull requests cannot upload the record: GitHub does not grant them the `id-token: write` permission needed by the Action. They are not supported by the required check. See [CI](ci.md) for a local check.

## When a feature needs an owner

On the feature branch, commit and push the change and open its pull request against the default branch. Run `archfit check` locally. If it asks for an owner, use `archfit request -m "<why you need it>"`, or reply to the pull request with `/archfit request <why you need it>`. Use one route, not both.

The owner reviews the affected code and the policy change in the App. A repository administrator listed in `owners` approves the first policy with a passkey. That approval does **not** answer the request. A listed policy owner answers it separately. After the policy update merges, the App re-checks the original pull request. If the request page asks for a new push, update the feature branch and push it. Once the original pull request passes, continue normal review and merge.

## How to leave

Uninstall the Archfit App from the repository, then delete `.archfit.yaml` and `.github/workflows/archfit.yaml` in a pull request. Setup may also have added agent instructions, hooks and a `.gitignore` entry; review and remove those separately if you no longer want them.
