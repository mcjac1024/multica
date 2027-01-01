//go:build darwin

package daemon

import (
	"os/exec"
	"strings"
)

// execSysctlN reads a sysctl value on darwin. Kept in a separate file so the
// Linux build never links it (and tests can stub the parser instead).
func execSysctlN(name string) (string, error) {
	out, err := exec.Command("/usr/sbin/sysctl", "-n", name).Output()
	if err != nil {
		return "", err
	}
	return strings.TrimSpace(string(out)), nil
}
