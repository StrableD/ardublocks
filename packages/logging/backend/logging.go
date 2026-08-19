package backend

import (
	"context"
	"log/slog"
	"os"
)

// LogLevel represents the severity of the log.
type LogLevel string

const (
	LogError LogLevel = "error"
	LogWarn  LogLevel = "warn"
	LogInfo  LogLevel = "info"
	LogDebug LogLevel = "debug"
)

// LogEntry represents a log message from the frontend.
type LogEntry struct {
	Level   LogLevel               `json:"level"`
	Message string                 `json:"message"`
	Meta    map[string]interface{} `json:"meta,omitempty"`
}

// LoggingService provides methods for the Wails frontend to send logs.
type LoggingService struct {
	ctx    context.Context
	logger *slog.Logger
}

// NewLoggingService creates a new LoggingService instance.
func NewLoggingService() *LoggingService {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelDebug,
	}))
	return &LoggingService{
		logger: logger,
	}
}

// Startup is called at application startup.
func (s *LoggingService) Startup(ctx context.Context) {
	s.ctx = ctx
}

// Log handles incoming log messages from the frontend.
func (s *LoggingService) Log(entry LogEntry) {
	var level slog.Level
	switch entry.Level {
	case LogError:
		level = slog.LevelError
	case LogWarn:
		level = slog.LevelWarn
	case LogInfo:
		level = slog.LevelInfo
	case LogDebug:
		level = slog.LevelDebug
	default:
		level = slog.LevelInfo
	}

	var attrs []any
	attrs = append(attrs, slog.String("origin", "frontend"))
	for k, v := range entry.Meta {
		attrs = append(attrs, slog.Any(k, v))
	}

	s.logger.Log(context.Background(), level, entry.Message, attrs...)
}
