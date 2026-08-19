package backend

import (
	"bytes"
	"log/slog"
	"strings"
	"testing"
)

func TestLoggingService_Log(t *testing.T) {
	var buf bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&buf, &slog.HandlerOptions{
		Level: slog.LevelDebug,
	}))

	service := &LoggingService{
		logger: logger,
	}

	// Test positive flow
	entry := LogEntry{
		Level:   LogInfo,
		Message: "Test log from frontend",
		Meta: map[string]interface{}{
			"foo": "bar",
		},
	}

	service.Log(entry)

	output := buf.String()
	if !strings.Contains(output, "Test log from frontend") {
		t.Errorf("Expected output to contain message, got: %s", output)
	}
	if !strings.Contains(output, `"level":"INFO"`) {
		t.Errorf("Expected output to contain INFO level, got: %s", output)
	}
	if !strings.Contains(output, `"foo":"bar"`) {
		t.Errorf("Expected output to contain metadata foo:bar, got: %s", output)
	}
	if !strings.Contains(output, `"origin":"frontend"`) {
		t.Errorf("Expected output to contain origin:frontend, got: %s", output)
	}
}

func TestLoggingService_Log_UnknownLevel(t *testing.T) {
	var buf bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&buf, &slog.HandlerOptions{
		Level: slog.LevelDebug,
	}))

	service := &LoggingService{
		logger: logger,
	}

	entry := LogEntry{
		Level:   LogLevel("unknown"),
		Message: "Test unknown level",
	}

	service.Log(entry)

	output := buf.String()
	if !strings.Contains(output, `"level":"INFO"`) {
		t.Errorf("Expected unknown level to default to INFO, got: %s", output)
	}
}
