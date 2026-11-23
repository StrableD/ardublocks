package core

import (
	"context"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"runtime"
	"strconv"
	"strings"
	"time"

	arduino "ardublocks/packages/arduino-cli/backend"
	devices "ardublocks/packages/devices/backend"
	extensions "ardublocks/packages/extensions/backend"
	logging "ardublocks/packages/logging/backend"
	"ardublocks/packages/ui"
	"github.com/wailsapp/wails/v3/pkg/application"
)

func init() {
	application.RegisterEvent[string]("time")
}

func CreateApp() *application.App {
	return CreateAppWithContext(context.Background())
}

// BundleProvider provides bundled extension code by extension ID.
type BundleProvider interface {
	GetBundle(id string) (string, bool)
}

// AssetMiddleware handles /wails/custom.js and /extensions/:id/index.js asset serving.
func AssetMiddleware(extService BundleProvider, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/wails/custom.js" || strings.HasSuffix(r.URL.Path, "/custom.js") {
			w.Header().Set("Content-Type", "application/javascript")
			w.WriteHeader(http.StatusOK)
			io.WriteString(w, "// custom.js placeholder\n")
			return
		}

		if strings.HasPrefix(r.URL.Path, "/extensions/") {
			parts := strings.Split(r.URL.Path, "/")
			if len(parts) >= 4 && parts[3] == "index.js" {
				if bundle, ok := extService.GetBundle(parts[2]); ok {
					w.Header().Set("Access-Control-Allow-Origin", "*")
					if r.Method == http.MethodOptions {
						w.WriteHeader(http.StatusOK)
						return
					}
					w.Header().Set("Content-Type", "application/javascript")
					io.WriteString(w, bundle)
					return
				}
			}
		}

		next.ServeHTTP(w, r)
	})
}

func CreateAppWithContext(ctx context.Context) *application.App {
	extService := extensions.NewExtensionService()

	host := os.Getenv("HOST")
	if host == "" {
		host = os.Getenv("WAILS_SERVER_HOST")
	}
	if host == "" {
		host = "0.0.0.0"
	}

	port := 8080
	portStr := os.Getenv("PORT")
	if portStr == "" {
		portStr = os.Getenv("WAILS_SERVER_PORT")
	}
	if portStr != "" {
		if p, err := strconv.Atoi(portStr); err == nil && p > 0 {
			port = p
		}
	}

	var app *application.App

	app = application.New(application.Options{
		Name:        "ardublocks",
		Description: "Ardublocks",
		Server: application.ServerOptions{
			Host: host,
			Port: port,
		},
		Services: []application.Service{
			application.NewService(logging.NewLoggingService()),
			application.NewService(devices.NewDeviceCatalogService()),
			application.NewService(arduino.NewArduinoService()),
			application.NewService(extService),
			application.NewService(NewProjectService()),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(ui.Assets),
			Middleware: func(next http.Handler) http.Handler {
				return AssetMiddleware(extService, next)
			},
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	if isServer {
		slog.Info("Ardublocks web server listening", "host", host, "port", port, "url", fmt.Sprintf("http://%s:%d", host, port))
	} else {
		menu := app.NewMenu()
		if runtime.GOOS == "darwin" {
			menu.AddRole(application.AppMenu)
		}
		menu.AddRole(application.FileMenu)
		menu.AddRole(application.EditMenu)
		menu.AddRole(application.ViewMenu)
		menu.AddRole(application.WindowMenu)
		menu.AddRole(application.HelpMenu)

		app.Menu.Set(menu)

		app.Window.NewWithOptions(application.WebviewWindowOptions{
			Title:              "Ardublocks",
			Width:              1000,
			Height:             618,
			BackgroundColour:   application.NewRGB(6, 7, 15),
			URL:                "/",
			UseApplicationMenu: true,
		})
	}

	go func() {
		ticker := time.NewTicker(time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				now := time.Now().Format(time.RFC1123)
				app.Event.Emit("time", now)
			}
		}
	}()

	return app
}
