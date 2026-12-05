package analysis_test

import (
	"strings"
	"testing"

	"github.com/coupling-dev/archfit/internal/relationship"
	"github.com/coupling-dev/archfit/internal/relationship/analysis"
)

func TestCouplingAdvisoryNeverCallsACriticalEdgeCheap(t *testing.T) {
	for _, sev := range []relationship.Severity{relationship.SeverityCritical, relationship.SeverityHigh, relationship.SeverityMedium} {
		for _, dist := range []relationship.Distance{relationship.DistanceCrossModule, relationship.DistanceCrossDeployUnit} {
			why := analysis.BCAdvisoryWhy(relationship.Edge{
				Strength: relationship.StrengthModel, Distance: dist, Volatility: relationship.VolatilityHigh, Severity: sev,
			})
			if strings.Contains(why, "cheap") {
				t.Errorf("%s at %s: why calls the edge cheap: %s", sev, dist, why)
			}
		}
	}
}

// A use past the surface takes the target's volatility (the surfaces design
// 6.1): a high source never raises it, and the why names the volatility that
// applied without attributing it to the source.
func TestCouplingAdvisoryExplainsEffectiveVolatility(t *testing.T) {
	modules := twoModules()
	source := modules[moduleA]
	source.Volatility = volLow
	modules[moduleA] = source
	got := analysis.Analyze(analysis.Input{
		Graph: graphTo(fileB), Policy: relationshipPolicy(modules),
	})
	if edge := onlyEdge(t, got); edge.Volatility != relationship.VolatilityHigh {
		t.Fatalf("effective volatility = %s, want high from the target", edge.Volatility)
	}
	if len(got.Assessment.AdvisoryCandidates) != 1 {
		t.Fatalf("advisories = %d, want 1", len(got.Assessment.AdvisoryCandidates))
	}
	why := got.Assessment.AdvisoryCandidates[0].Why
	if !strings.Contains(why, "high effective volatility") || strings.Contains(why, "higher of source and target") {
		t.Errorf("why = %q, want the target's high effective volatility only", why)
	}
	if strings.Contains(why, "volatile target") || strings.Contains(why, "forces a change") {
		t.Errorf("why overclaims target volatility or certain propagation: %s", why)
	}
}
