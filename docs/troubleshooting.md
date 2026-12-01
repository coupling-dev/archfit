# Troubleshooting

Start with `archfit doctor` for tool and hook status. Read the failed command's `next:` line.

## The CLI has no current local result for a request

After an edit or commit, repeat the command that supplied the result. Use `archfit check` for a code change. Repeat the original `archfit can` query for a proposed dependency. Then retry the request. A GitHub check does not replace the local result.

If the CLI reports `outcome unknown`, the request might already be on GitHub. Inspect the pull request or issue before you send another request.

## Unexpected exit status

Read the record and the error output. If the verdict is `unknown`, restore the input that the record names and run the check again.
Use the [exit code table](results.md#exit-codes) to distinguish a failed rule from a missing verdict.

## Missing or version 2 policy

If the repository has no policy, [create a local policy](getting-started.md#create-a-local-policy).
If it has a version 2 policy, see the [migration notes](configuration.md#version-2-archfit-3).

A path glob that matches nothing, an unknown module, or a malformed rule stops the check. Workers must not change the policy to pass: use `archfit request -m "<why>"` when the approved architecture must change.

See [Configuration](configuration.md).

## Policy from archfit 1.x or older

A legacy file can also say `version: 1`. If the record names the old format, use the [legacy policy notes](configuration.md#version-1-from-archfit-1x).

## Policy differs from the target

A code change cannot judge itself under a policy it changes. Open a separate policy pull request for an owner, and restore the file on your branch: the record names the command. When an owner changed the policy on the target branch after you made your branch, the record says so:

```text
.archfit.yaml: policy: changed on origin/main since this branch started
  why: the check uses the policy on origin/main
  next: git merge origin/main, then run archfit check again
```

Merge the target branch into your branch and run `archfit check` again.

An owner can preview a candidate with `archfit check --policy candidate.yaml`. A preview gives no verdict and saves no output for `archfit request`.

## Target branch cannot be resolved

Fetch the target history, then run `archfit check --base origin/main` (use the repository's target branch name). CI needs enough history to find the merge base. See [CI](ci.md).

## Incomplete evidence

| Symptom                                         | Action                                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| A file is listed as not read.                   | Fix its syntax, permissions, language settings, or the missing tool named in the record.                |
| No source file matches a module path.           | Check the repository selected by `-C` and the policy's `paths`. Ask an owner if the policy must change. |
| A report measurement is partial or unavailable. | Read `evidence not complete:`. Optional report tools do not affect the check.                           |
| `sg` exists but extraction fails.               | Run `sg --version`: another program named `sg` may precede ast-grep on `PATH`.                          |

Run `archfit doctor` to see the check and report tools for the languages in your checkout. See [Language support](languages.md#analyzer-tools).

## Installed tool is missing

Archfit uses the current process's `PATH`. Use `command -v <tool>` and `which -a <tool>` to find which executable runs first. Fix the order if it selects an old or incorrect tool.

`archfit doctor --fix` installs supported missing toolchains and hooks, not every optional report tool.

## Hooks do not run

Run `archfit doctor` to see the detected harnesses and why each hook is inactive. Then run `archfit doctor --fix`.

Check Claude Code's project and local settings for disabled hooks. For Codex, trust the installed hooks. Settings ignored by Git do not reach other clones or worktrees. Archfit leaves foreign pre-commit hooks and shared hooks directories alone; doctor prints what to add instead.

## Stale request output

Run `archfit check` or `archfit can <from> <to>` after each edit. Requests use only output for the current tree. A pass, an unknown result, or an error that requires a code fix gives nothing an owner may allow.

Without a GitHub remote, the request prints `next: ask an owner` and exits `2`. With a GitHub remote, it sends a comment or issue and prints its URL. If credentials are missing, follow `next: gh auth login`. A send with an unknown outcome is not retried: check GitHub before trying again. See [Commands](commands.md#request).

## Clear cached facts

To clear local cached extraction results, delete only `.archfit-cache/facts/` at the repository root. The next run rebuilds them. The check has no `--refresh` flag.
