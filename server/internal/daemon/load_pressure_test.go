package daemon

import (
	"io"
	"log/slog"
	"os"
	"runtime"
	"strings"
	"testing"
)

func TestParseSysctlLoadavg(t *testing.T) {
	tests := []struct {
		name string
		raw  string
		want float64
		ok   bool
	}{
		{"macos braces", "{ 12.34 5.67 1.23 }", 12.34, true},
		{"no braces", "7.5 3.0 1.0", 7.5, true},
		{"surrounding space", "  {  0.42 0.10 0.05 }  ", 0.42, true},
		{"empty", "", 0, false},
		{"garbage", "{ not-a-number 1 2 }", 0, false},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, ok := parseSysctlLoadavg(tc.raw)
			if ok != tc.ok {
				t.Fatalf("ok = %v, want %v", ok, tc.ok)
			}
			if ok && got != tc.want {
				t.Fatalf("load = %v, want %v", got, tc.want)
			}
		})
	}
}

func TestParseLoadAverageProcStyle(t *testing.T) {
	got, ok := parseLoadAverage("3.25 2.00 1.00 1/512 4242\n")
	if !ok || got != 3.25 {
		t.Fatalf("got %v ok=%v, want 3.25 true", got, ok)
	}
}

// TestClaimsPausedForLoadDisabled proves the gate is a no-op unless explicitly
// configured: hosted daemons must keep claiming exactly as before.
func TestClaimsPausedForLoadDisabled(t *testing.T) {
	d := &Daemon{cfg: Config{MaxLoadPerCore: 0}}
	for range 100 {
		if reason := d.claimsPausedForLoad(); reason != "" {
			t.Fatalf("gate must stay open when disabled, got %q", reason)
		}
	}
}

// TestMaxLoadPerCoreThreshold checks the comparison at the boundary, which is
// where an off-by-one would either starve the queue or never trip.
func TestMaxLoadPerCoreThreshold(t *testing.T) {
	d := &Daemon{cfg: Config{MaxLoadPerCore: 0.75}}
	cases := []struct {
		perCore float64
		paused  bool
	}{
		{0.10, false},
		{0.74, false},
		{0.75, true},
		{2.00, true},
	}
	for _, tc := range cases {
		limit, paused := d.maxLoadPerCoreFor(tc.perCore)
		if paused != tc.paused {
			t.Fatalf("per-core %v: paused = %v, want %v (limit %v)", tc.perCore, paused, tc.paused, limit)
		}
	}
}

func TestClaimsPausedForLoadReportsNumbers(t *testing.T) {
	if _, ok := readLoadAverage(); !ok {
		t.Skip("load average unavailable on this platform")
	}
	d := &Daemon{cfg: Config{MaxLoadPerCore: 1e9}} // unreachable limit
	if reason := d.claimsPausedForLoad(); reason != "" {
		t.Fatalf("huge limit must not pause, got %q", reason)
	}
	d.cfg.MaxLoadPerCore = 0.0000001 // any real load trips this
	reason := d.claimsPausedForLoad()
	if reason == "" {
		t.Fatalf("expected pause reason on %d cores", runtime.NumCPU())
	}
	if !strings.Contains(reason, "cores") {
		t.Fatalf("reason %q should name the core count", reason)
	}
}

func TestLoadPauseLogDedup(t *testing.T) {
	d := &Daemon{
		cfg:    Config{MaxLoadPerCore: 0.5},
		logger: slog.New(slog.NewTextHandler(io.Discard, nil)),
	}
	d.logLoadClaimPause("busy")
	if !d.loadClaimPauseLogged.Load() {
		t.Fatal("pause should be marked logged")
	}
	d.clearLoadClaimPause()
	if d.loadClaimPauseLogged.Load() {
		t.Fatal("clear should re-arm the log line")
	}
}

func init() {
	// Keep the suite hermetic: an operator's env must not enable the gate for
	// every daemon test that constructs a Config by hand.
	_ = os.Unsetenv("MULTICA_DAEMON_MAX_LOAD_PER_CORE")
}

func TestFloatFromEnv(t *testing.T) {
	t.Setenv("MULTICA_TEST_FLOAT", "")
	if got, err := floatFromEnv("MULTICA_TEST_FLOAT", 1.5); err != nil || got != 1.5 {
		t.Fatalf("empty env = %v, %v; want 1.5 nil", got, err)
	}
	t.Setenv("MULTICA_TEST_FLOAT", "0.75")
	if got, err := floatFromEnv("MULTICA_TEST_FLOAT", 1.5); err != nil || got != 0.75 {
		t.Fatalf("parsed env = %v, %v; want 0.75 nil", got, err)
	}
	t.Setenv("MULTICA_TEST_FLOAT", "not-a-number")
	if _, err := floatFromEnv("MULTICA_TEST_FLOAT", 1.5); err == nil {
		t.Fatal("expected an error for a non-numeric value")
	}
}
