package acquisition

import (
	"crypto/sha256"
	"encoding/hex"
	"io"
	"sort"
	"strconv"
	"strings"

	"github.com/coupling-dev/archfit/internal/policy"
)

// ClassificationHash fingerprints the policy leaves that change the compared
// facts without being modules: the volatility cascade, the function-size
// threshold, and the metrics switched off with `enabled: false`.
//
// Comparability reads this hash, never the raw config bytes. Comments, waivers,
// rules, gates and `reviewed_at` decide findings and what blocks, not what is
// measured, so editing them must not make a stored reference non-comparable.
// Absent and explicit-default values hash the same, because the snapshot is
// already normalized. Every config leaf has one class; see internal/config/classification_test.go.
func ClassificationHash(p policy.PolicySnapshot) string {
	h := sha256.New()
	write := func(parts ...string) {
		_, _ = io.WriteString(h, strings.Join(parts, "\x01")+"\x00")
	}
	write("cascade", strconv.FormatBool(p.Relationship.VolatilityCascadeEnabled))
	write("function_loc_threshold", strconv.Itoa(p.Assessment.FunctionLOCThreshold))
	disabled := make([]string, 0, len(p.Gates.Metrics))
	for name, cfg := range p.Gates.Metrics {
		if cfg.Enabled != nil && !*cfg.Enabled {
			disabled = append(disabled, name)
		}
	}
	sort.Strings(disabled)
	write("disabled_metrics", strconv.Quote(strings.Join(disabled, ",")))
	return hex.EncodeToString(h.Sum(nil))
}
