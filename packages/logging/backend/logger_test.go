package backend

import (
	"bytes"
	"context"
	"encoding/json"
	"log/slog"
	"strings"
	"sync"
	"testing"
)

// TestNewLoggingService verifies that NewLoggingService creates a valid, usable service instance.
func TestNewLoggingService(t *testing.T) {
	service := NewLoggingService()
	if service == nil {
		t.Fatalf("Expected NewLoggingService() to return non-nil instance")
	}
	if service.logger == nil {
		t.Fatalf("Expected service.logger to be initialized")
	}

	// Verify logging does not panic on default instance
	service.Log(LogEntry{
		Level:   LogInfo,
		Message: "Initialization test",
	})
}

// TestLoggingService_Startup verifies that Startup properly assigns the application context.
func TestLoggingService_Startup(t *testing.T) {
	service := NewLoggingService()
	ctx := context.WithValue(context.Background(), struct{ key string }{"test"}, "value")

	service.Startup(ctx)
	if service.ctx != ctx {
		t.Fatalf("Expected service.ctx to match the supplied context")
	}
}

// TestLoggingService_Log_Levels verifies level mapping for all known LogLevel constants and fallbacks.
func TestLoggingService_Log_Levels(t *testing.T) {
	tests := []struct {
		name          string
		inputLevel    LogLevel
		expectedLevel string
	}{
		{
			name:          "Error level mapping",
			inputLevel:    LogError,
			expectedLevel: "ERROR",
		},
		{
			name:          "Warn level mapping",
			inputLevel:    LogWarn,
			expectedLevel: "WARN",
		},
		{
			name:          "Info level mapping",
			inputLevel:    LogInfo,
			expectedLevel: "INFO",
		},
		{
			name:          "Debug level mapping",
			inputLevel:    LogDebug,
			expectedLevel: "DEBUG",
		},
		{
			name:          "Unknown level fallback to INFO",
			inputLevel:    LogLevel("verbose"),
			expectedLevel: "INFO",
		},
		{
			name:          "Empty level fallback to INFO",
			inputLevel:    LogLevel(""),
			expectedLevel: "INFO",
		},
		{
			name:          "Custom arbitrary level fallback to INFO",
			inputLevel:    LogLevel("CRITICAL"),
			expectedLevel: "INFO",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var buf bytes.Buffer
			logger := slog.New(slog.NewJSONHandler(&buf, &slog.HandlerOptions{
				Level: slog.LevelDebug,
			}))
			service := &LoggingService{logger: logger}

			service.Log(LogEntry{
				Level:   tt.inputLevel,
				Message: "Level test message",
			})

			output := buf.String()
			var logMap map[string]interface{}
			if err := json.Unmarshal([]byte(output), &logMap); err != nil {
				t.Fatalf("Failed to parse log output JSON: %v, raw: %s", err, output)
			}

			if logMap["level"] != tt.expectedLevel {
				t.Errorf("Expected level '%s', got '%v'", tt.expectedLevel, logMap["level"])
			}
			if logMap["msg"] != "Level test message" {
				t.Errorf("Expected msg 'Level test message', got '%v'", logMap["msg"])
			}
			if logMap["origin"] != "frontend" {
				t.Errorf("Expected origin 'frontend', got '%v'", logMap["origin"])
			}
		})
	}
}

// TestLoggingService_Log_Metadata verifies handling of various metadata types in LogEntry.
func TestLoggingService_Log_Metadata(t *testing.T) {
	tests := []struct {
		name        string
		entry       LogEntry
		checkOutput func(t *testing.T, logMap map[string]interface{})
	}{
		{
			name: "Nil metadata",
			entry: LogEntry{
				Level:   LogInfo,
				Message: "Nil meta test",
				Meta:    nil,
			},
			checkOutput: func(t *testing.T, logMap map[string]interface{}) {
				if logMap["origin"] != "frontend" {
					t.Errorf("Expected origin 'frontend', got '%v'", logMap["origin"])
				}
			},
		},
		{
			name: "Empty metadata map",
			entry: LogEntry{
				Level:   LogInfo,
				Message: "Empty meta test",
				Meta:    map[string]interface{}{},
			},
			checkOutput: func(t *testing.T, logMap map[string]interface{}) {
				if logMap["origin"] != "frontend" {
					t.Errorf("Expected origin 'frontend', got '%v'", logMap["origin"])
				}
			},
		},
		{
			name: "Primitive types in metadata",
			entry: LogEntry{
				Level:   LogDebug,
				Message: "Primitives test",
				Meta: map[string]interface{}{
					"stringKey": "stringValue",
					"intKey":    float64(42),
					"boolKey":   true,
					"floatKey":  3.14159,
				},
			},
			checkOutput: func(t *testing.T, logMap map[string]interface{}) {
				if logMap["stringKey"] != "stringValue" {
					t.Errorf("Expected stringKey 'stringValue', got '%v'", logMap["stringKey"])
				}
				if logMap["intKey"] != float64(42) {
					t.Errorf("Expected intKey 42, got '%v'", logMap["intKey"])
				}
				if logMap["boolKey"] != true {
					t.Errorf("Expected boolKey true, got '%v'", logMap["boolKey"])
				}
				if logMap["floatKey"] != 3.14159 {
					t.Errorf("Expected floatKey 3.14159, got '%v'", logMap["floatKey"])
				}
			},
		},
		{
			name: "Nested map and array structures",
			entry: LogEntry{
				Level:   LogError,
				Message: "Complex meta test",
				Meta: map[string]interface{}{
					"nested": map[string]interface{}{
						"innerKey": "innerValue",
					},
					"tags": []interface{}{"arduino", "upload", "avr"},
				},
			},
			checkOutput: func(t *testing.T, logMap map[string]interface{}) {
				nested, ok := logMap["nested"].(map[string]interface{})
				if !ok || nested["innerKey"] != "innerValue" {
					t.Errorf("Expected nested.innerKey 'innerValue', got '%v'", logMap["nested"])
				}
				tags, ok := logMap["tags"].([]interface{})
				if !ok || len(tags) != 3 || tags[0] != "arduino" {
					t.Errorf("Expected tags slice with 3 elements, got '%v'", logMap["tags"])
				}
			},
		},
		{
			name: "Unicode and special characters in metadata",
			entry: LogEntry{
				Level:   LogWarn,
				Message: "Unicode metadata",
				Meta: map[string]interface{}{
					"emoji":  "🚀🔥",
					"path":   "/dev/ttyUSB0; rm -rf /",
					"quotes": `He said "hello" and \escaped\`,
				},
			},
			checkOutput: func(t *testing.T, logMap map[string]interface{}) {
				if logMap["emoji"] != "🚀🔥" {
					t.Errorf("Expected emoji '🚀🔥', got '%v'", logMap["emoji"])
				}
				if logMap["path"] != "/dev/ttyUSB0; rm -rf /" {
					t.Errorf("Expected path string preserved, got '%v'", logMap["path"])
				}
			},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var buf bytes.Buffer
			logger := slog.New(slog.NewJSONHandler(&buf, &slog.HandlerOptions{
				Level: slog.LevelDebug,
			}))
			service := &LoggingService{logger: logger}

			service.Log(tt.entry)

			output := buf.String()
			var logMap map[string]interface{}
			if err := json.Unmarshal([]byte(output), &logMap); err != nil {
				t.Fatalf("Failed to parse log output JSON: %v, raw: %s", err, output)
			}

			tt.checkOutput(t, logMap)
		})
	}
}

// TestLoggingService_Log_Messages verifies edge cases in log messages (empty, long, multiline, unicode).
func TestLoggingService_Log_Messages(t *testing.T) {
	tests := []struct {
		name    string
		message string
	}{
		{
			name:    "Empty message",
			message: "",
		},
		{
			name:    "Single character message",
			message: "X",
		},
		{
			name:    "Multiline message",
			message: "Line 1\nLine 2\nLine 3\r\nLine 4",
		},
		{
			name:    "Unicode and CJK message",
			message: "Arduino Uno 接続完了 - ⚡ 115200 bps - 正常稼働中",
		},
		{
			name:    "Very long message",
			message: strings.Repeat("A", 10000),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var buf bytes.Buffer
			logger := slog.New(slog.NewJSONHandler(&buf, &slog.HandlerOptions{
				Level: slog.LevelDebug,
			}))
			service := &LoggingService{logger: logger}

			service.Log(LogEntry{
				Level:   LogInfo,
				Message: tt.message,
			})

			output := buf.String()
			var logMap map[string]interface{}
			if err := json.Unmarshal([]byte(output), &logMap); err != nil {
				t.Fatalf("Failed to parse log output JSON: %v, raw: %s", err, output)
			}

			if logMap["msg"] != tt.message {
				t.Errorf("Expected message to match '%s', got '%s'", tt.message, logMap["msg"])
			}
		})
	}
}

// TestLoggingService_ConcurrentLogging tests thread safety and race freedom under heavy concurrent logging.
func TestLoggingService_ConcurrentLogging(t *testing.T) {
	var buf bytes.Buffer
	// Create a synchronized writer to protect buf from concurrent byte writes
	var mu sync.Mutex
	syncWriter := &threadSafeWriter{buf: &buf, mu: &mu}

	logger := slog.New(slog.NewJSONHandler(syncWriter, &slog.HandlerOptions{
		Level: slog.LevelDebug,
	}))
	service := &LoggingService{logger: logger}

	var wg sync.WaitGroup
	goroutines := 50
	logsPerGoroutine := 20

	for i := 0; i < goroutines; i++ {
		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			for j := 0; j < logsPerGoroutine; j++ {
				service.Log(LogEntry{
					Level:   LogInfo,
					Message: "Concurrent log message",
					Meta: map[string]interface{}{
						"goroutine": id,
						"iteration": j,
					},
				})
			}
		}(i)
	}

	wg.Wait()

	mu.Lock()
	output := buf.String()
	mu.Unlock()

	lines := strings.Split(strings.TrimSpace(output), "\n")
	expectedCount := goroutines * logsPerGoroutine
	if len(lines) != expectedCount {
		t.Errorf("Expected %d log lines, got %d", expectedCount, len(lines))
	}
}

type threadSafeWriter struct {
	buf *bytes.Buffer
	mu  *sync.Mutex
}

func (w *threadSafeWriter) Write(p []byte) (n int, err error) {
	w.mu.Lock()
	defer w.mu.Unlock()
	return w.buf.Write(p)
}
