# Troubleshooting

Start with `archfit doctor` for tool and hook status. Read the failed command's `next:` line.

## The CLI has no current local result for a request

After an edit or commit, repeat the command that supplied the result. Use `archfit check` for a code change. Repeat the original `archfit can` query for a proposed dependency. Then retry the request. A GitHub check does not replace the local result.

If the CLI reports `outcome unknown`, the request might already be on GitHub. Inspect the pull request or issue before you send another request.

## Unexpected exit status

| Exit | Meaning                                                    | Action                                                                              |
| ---- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `0`  | Pass, yes, or done.                                        | No repair is needed. `report` can show errors and still exit 0: it decides nothing. |
| `1`  | The change fails a rule, or a dependency is not allowed.   | Follow `next:`: fix the code or ask an owner.                                       |
| `2`  | Unknown, wrong usage, a tool error, or an interrupted run. | Read stderr and the record. Fix the named cause, then run again.                    |

Unknown commands and flags also exit `2`. Missing evidence never passes. See [Commands](commands.md#exit-codes).

## Missing or version 2 policy

Remove a version 2 `.archfit.yaml` first. Run `archfit init` in the repository. It creates a version 1 policy. Read the result, then open a pull request with it. `check` no longer runs an Archfit 3 check.

A path glob that matches nothing, an unknown module, or a malformed rule stops the check. Workers must not change the policy to pass: use `archfit request -m "<why>"` when the approved architecture must change.

See [Configuration](configuration.md).

## Policy from archfit 1.x or older

Archfit 1.x and older also wrote `version: 1`, with a different schema. When a version 1 file has a key only that format had, `check` stops with one record:

```text
.archfit.yaml: policy: this is a policy from archfit 1.x or older, which this engine does not read
  why: archfit 1.x wrote version 1 too, with other keys, and this engine cannot convert it
  next: move it aside and run archfit init
```

The keys are a top-level `coupling` or `ai`, a `type` in a rule, and `scip` or `clones` under `analyzers`. Move the file aside, run `archfit init`, and read the new policy. A version 1 file with any other unknown key keeps its own error for that key.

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
