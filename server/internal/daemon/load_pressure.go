package daemon

import (
	"fmt"
	"os"
	"runtime"
	"strconv"
	"strings"
)

// DefaultMaxLoadPerCore is the per-core load above which the daemon stops
// claiming new tasks. Zero disables the gate, which keeps hosted/CI daemons
// (where the machine exists only to run tasks) on the pre-existing behavior of
// claiming as fast as slots allow.
//
// A developer machine is different: the user is sitting in front of it, and a
// burst of tasks that each spawn a test runner with one worker per core makes
// the GUI stop responding. Guarding the claim side means queued work simply
// waits for the machine to be free again — tasks stay on the server and are
// picked up on a later poll, nothing is dropped.
const DefaultMaxLoadPerCore = 0.0

// readLoadAverage returns the 1-minute load average.
func readLoadAverage() (float64, bool) {
	if runtime.GOOS == "linux" {
		data, err := os.ReadFile("/proc/loadavg")
		if err != nil {
			return 0, false
		}
		return parseLoadAverage(string(data))
	}
	out, err := execSysctlN("vm.loadavg")
	if err != nil {
		return 0, false
	}
	return parseSysctlLoadavg(out)
}

// parseLoadAverage parses the first field of /proc/loadavg.
func parseLoadAverage(raw string) (float64, bool) {
	fields := strings.Fields(raw)
	if len(fields) == 0 {
		return 0, false
	}
	v, err := strconv.ParseFloat(fields[0], 64)
	if err != nil {
		return 0, false
	}
	return v, true
}

// parseSysctlLoadavg parses `{ 1.23 4.56 7.89 }`.
func parseSysctlLoadavg(raw string) (float64, bool) {
	trimmed := strings.TrimSpace(raw)
	trimmed = strings.TrimPrefix(trimmed, "{")
	trimmed = strings.TrimSuffix(trimmed, "}")
	return parseLoadAverage(trimmed)
}

// maxLoadPerCoreFor resolves the gate threshold for this machine.
func (d *Daemon) maxLoadPerCoreFor(perCore float64) (float64, bool) {
	if d.cfg.MaxLoadPerCore <= 0 {
		return 0, false
	}
	return d.cfg.MaxLoadPerCore, perCore >= d.cfg.MaxLoadPerCore
}

// claimsPausedForLoad reports why new claims are paused under host load
// pressure, or "" when the daemon may claim. The reason is logged by the poll
// loop, so it names the numbers that trip the gate.
func (d *Daemon) claimsPausedForLoad() string {
	if d.cfg.MaxLoadPerCore <= 0 {
		return ""
	}
	avg, ok := readLoadAverage()
	if !ok {
		return ""
	}
	cores := runtime.NumCPU()
	if cores < 1 {
		cores = 1
	}
	perCore := avg / float64(cores)
	limit, exceeded := d.maxLoadPerCoreFor(perCore)
	if !exceeded {
		return ""
	}
	return fmt.Sprintf("host load %.2f (%.2f/core on %d cores) >= %.2f/core", avg, perCore, cores, limit)
}

// logLoadClaimPause records the gate tripping once per contiguous pause, so a
// long busy period does not log the same reason on every poll cycle.
func (d *Daemon) logLoadClaimPause(reason string) {
	if d.loadClaimPauseLogged.Swap(true) {
		return
	}
	d.logger.Info("pausing task claims under host load pressure", "reason", reason)
}

// clearLoadClaimPause re-arms the log line once the host has room again.
func (d *Daemon) clearLoadClaimPause() {
	if !d.loadClaimPauseLogged.Swap(false) {
		return
	}
	d.logger.Info("resuming task claims", "per_core_limit", d.cfg.MaxLoadPerCore)
}
