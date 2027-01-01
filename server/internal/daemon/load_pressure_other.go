//go:build !darwin

package daemon

import "errors"

// execSysctlN is a darwin-only helper; other platforms report failure so the
// load gate stays open instead of blocking claims on a probe it cannot run.
func execSysctlN(name string) (string, error) {
	return "", errors.New("sysctl unavailable on this platform")
}
