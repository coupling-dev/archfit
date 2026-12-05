package acquisition

import (
	"testing"

	"github.com/coupling-dev/archfit/internal/policy"
)

func TestClassificationHash(t *testing.T) {
	base := policy.PolicySnapshot{
		Relationship: policy.RelationshipPolicy{VolatilityCascadeEnabled: false},
		Assessment:   policy.AssessmentPolicy{FunctionLOCThreshold: policy.DefaultFunctionLOCThreshold},
	}
	with := func(edit func(*policy.PolicySnapshot)) policy.PolicySnapshot {
		p := base
		edit(&p)
		return p
	}
	tests := []struct {
		name    string
		edit    func(*policy.PolicySnapshot)
		changed bool
	}{
		{"same policy", func(*policy.PolicySnapshot) {}, false},
		{"minimum severity is governance", func(p *policy.PolicySnapshot) { p.Relationship.MinimumSeverity = "high" }, false},
		{"volatility cascade", func(p *policy.PolicySnapshot) { p.Relationship.VolatilityCascadeEnabled = true }, true},
		{"metric switched off", func(p *policy.PolicySnapshot) {
			off := false
			p.Gates.Metrics = map[string]policy.MetricConfig{"cycle": {Enabled: &off}}
		}, true},
		{"metric gate is governance", func(p *policy.PolicySnapshot) {
			p.Gates.Metrics = map[string]policy.MetricConfig{"cycle": {Gate: "warn"}}
		}, false},
		{"function loc threshold", func(p *policy.PolicySnapshot) { p.Assessment.FunctionLOCThreshold = 80 }, true},
	}
	want := ClassificationHash(base)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := ClassificationHash(with(tt.edit))
			if (got != want) != tt.changed {
				t.Errorf("hash changed = %v, want %v", got != want, tt.changed)
			}
		})
	}
}
