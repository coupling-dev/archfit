package main

import (
	"fmt"

	"github.com/coupling-dev/archfit/internal/application/request"
	"github.com/coupling-dev/archfit/internal/application/setup"
	requestsend "github.com/coupling-dev/archfit/internal/history/github"
	"github.com/coupling-dev/archfit/internal/output/record"
)

type StatusCmd struct {
	Dir string `short:"C" name:"directory" help:"Run in DIR instead of the current directory." placeholder:"DIR"`
}

func (c *StatusCmd) Run(deps *appDeps) error {
	ctx := deps.runContext()
	in := request.StatusInput{}
	co, err := openCheckout(ctx, deps, dirOr(c.Dir))
	if err == nil {
		last, ok, lastErr := (lastReader{co}).Last(ctx)
		current, checkoutErr := (checkoutReader{co}).Checkout(ctx)
		if lastErr == nil && checkoutErr == nil && ok && last.Check != nil && last.Tree != "" && last.Tree == current.Tree {
			in.Fresh = true
			in.Verdict = last.Check.Status
			switch {
			case len(last.Check.Errors) > 0:
				in.CheckNext = record.NextLine(last.Check.Errors[0].Next)
			case len(last.Check.Unknown) > 0:
				in.CheckNext = record.NextLine(last.Check.Unknown[0].Next)
			}
		}
		in.StoryText, _ = requestsend.StoryText(ctx, co.root, co.runner, setup.AppSlug())
	}
	for _, line := range request.Status(in) {
		if _, err := fmt.Fprintln(deps.Stdout, line); err != nil {
			return err
		}
	}
	return nil
}
