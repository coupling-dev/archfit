package main

import (
	"encoding/json"
	"os/exec"
	"testing"

	"github.com/coupling-dev/archfit/internal/model/report"
)

const pythonSrcLayoutPolicy = `version: 1
owners: [alexei-led]
modules:
  app_core:
    paths: [src/app/core/**]
    volatility: high
    depends_on: [app_store]
  app_store:
    paths: [src/app/store/**]
    volatility: high
`

func TestReportScoresPythonSrcLayoutEdges(t *testing.T) {
	t.Parallel()
	if _, err := exec.LookPath("ast-grep"); err != nil {
		t.Skip("ast-grep not installed")
	}
	dir := fixtureRepo(t, map[string]string{
		defaultConfigPath:           pythonSrcLayoutPolicy,
		"pyproject.toml":            "",
		"src/app/__init__.py":       "",
		"src/app/core/__init__.py":  "",
		"src/app/core/run.py":       "from app.store import repo\n\n\ndef run():\n    return repo.load()\n",
		"src/app/store/__init__.py": "",
		"src/app/store/repo.py":     "def load():\n    return 1\n",
	}, nil)
	got := runCLI(t, fixtureDate, cmdReport, "-C", dir, flagFormat, formatJSON)
	if got.code != 0 {
		t.Fatalf("exit %d: %s", got.code, got.stderr)
	}
	var state report.ArchitectureState
	if err := json.Unmarshal([]byte(got.stdout), &state); err != nil {
		t.Fatal(err)
	}
	scored := 0
	for _, s := range state.Seams {
		scored += s.ScoredEdges
	}
	if scored == 0 || len(state.Seams) == 0 {
		t.Fatalf("app_core -> app_store use gave no scored edge: seams=%+v\nstderr: %s", state.Seams, got.stderr)
	}
}
