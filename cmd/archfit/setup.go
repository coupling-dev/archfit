package main

import (
	"fmt"
	"strings"

	"github.com/coupling-dev/archfit/internal/application/setup"
)

// SetupCmd advances advisory onboarding on a GitHub repository.
type SetupCmd struct {
	Publish bool   `help:"Commit the reviewed setup files, push archfit/setup and open its pull request."`
	NoHooks bool   `name:"no-hooks" help:"Do not install the Claude Code and Codex hooks."`
	Dir     string `short:"C" name:"directory" help:"Run in DIR instead of the current directory." placeholder:"DIR"`
}

func (*SetupCmd) Help() string {
	return `Set up advisory checks on a GitHub repository.

Setup starts pull request checks on GitHub. It does not need archfit init
first; use init only for a local policy without GitHub checks.

Start on the default branch. Run archfit setup to prepare the local policy,
workflow and optional hooks. Review edits to all setup paths.
Run archfit setup --publish to commit those paths, push archfit/setup and open
its pull request. After each manual GitHub step, run archfit setup for progress.
Without gh, it prints a link and a pull request body.
It never overwrites a workflow or commits unrelated paths.
Use --no-hooks to leave out the Claude Code and Codex hook files.

Exit codes:
  0  done, or waiting for a person
  2  stopped: wrong usage or a tool error`
}

func (c *SetupCmd) Run(deps *appDeps) error {
	service, err := setupDependencies(deps, c.Dir, c.NoHooks)
	if err != nil {
		_, _ = fmt.Fprintln(deps.Stdout, err)
		_, _ = fmt.Fprintln(deps.Stdout, "stage: stopped\nactor: developer")
		_, _ = fmt.Fprintln(deps.Stdout, "next: run "+c.command()+" in a git checkout")
		return exitWith(exitUnknown)
	}
	out := setup.Run(deps.runContext(), service, c.Publish)
	for _, line := range out.Lines {
		if _, err := fmt.Fprintln(deps.Stdout, line); err != nil {
			return noVerdict(err)
		}
	}
	if _, err := fmt.Fprintf(deps.Stdout, "stage: %s\nactor: %s\n", out.State, out.Actor()); err != nil {
		return noVerdict(err)
	}
	if out.Next != "" {
		if _, err := fmt.Fprintf(deps.Stdout, "next: %s\n", c.continuation(strings.TrimPrefix(out.Next, "next: "))); err != nil {
			return noVerdict(err)
		}
	}
	for _, line := range out.After {
		if _, err := fmt.Fprintln(deps.Stdout, c.continuation(line)); err != nil {
			return noVerdict(err)
		}
	}
	if out.Exit == 0 && out.State != setup.Draft {
		if _, err := fmt.Fprintln(deps.Stdout, "check progress: "+c.command()); err != nil {
			return noVerdict(err)
		}
	}
	return exitWith(out.Exit)
}

// command preserves the selected checkout and hook mode when setup is resumed.
func (c *SetupCmd) command() string {
	command := setup.Command
	if c.NoHooks {
		command += " --no-hooks"
	}
	if c.Dir != "" {
		command += " -C " + setup.ShellQuote(c.Dir)
	}
	return command
}

func (c *SetupCmd) continuation(next string) string {
	if c.NoHooks {
		next = strings.ReplaceAll(next, setup.Command+" --no-hooks", setup.Command)
	}
	if c.Dir == "" {
		return strings.ReplaceAll(next, setup.Command, c.command())
	}
	git := "git -C " + setup.ShellQuote(c.Dir)
	return strings.NewReplacer(
		setup.Command, c.command(),
		"git switch ", git+" switch ",
		"git remote ", git+" remote ",
		"git push ", git+" push ",
	).Replace(next)
}
