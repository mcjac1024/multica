package selfhosttelemetry

import (
	"log/slog"
)

// Config is read once during API server startup. Endpoint selection is
// deliberately absent: self-host telemetry can only be sent to Multica's
// first-party collector compiled into the client.
type Config struct {
	Enabled bool
}

// StartupConfig is permanently disabled in this build: no deployment setting
// (including DO_NOT_TRACK) can re-enable outbound telemetry to the first-party
// collector.
func StartupConfig() Config {
	return Config{Enabled: false}
}

// LogStartupStatus makes the disabled behavior observable without logging any
// environment value or telemetry data.
func LogStartupStatus(logger *slog.Logger, config Config) {
	logger.Info("self-host telemetry disabled")
}
