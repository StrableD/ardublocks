package core

import (
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/wailsapp/wails/v3/pkg/application"
	"ardublocks/packages/ui"
	logging "ardublocks/packages/logging/backend"
	devices "ardublocks/packages/devices/backend"
	arduino "ardublocks/packages/arduino-cli/backend"
	extensions "ardublocks/packages/extensions/backend"
)

func init() {
	application.RegisterEvent[string]("time")
}

func CreateApp() *application.App {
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
	var dialogMu sync.Mutex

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
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(ui.Assets),
			Middleware: func(next http.Handler) http.Handler {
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
							id := parts[2]
							if bundle, ok := extService.GetBundle(id); ok {
								w.Header().Set("Access-Control-Allow-Origin", "*")
								if r.Method == "OPTIONS" {
									w.WriteHeader(http.StatusOK)
									return
								}
								w.Header().Set("Content-Type", "application/javascript")
								io.WriteString(w, bundle)
								return
							}
						}
					}
					if r.URL.Path == "/api/project/save" && r.Method == "POST" {
						var req struct {
							Path    string `json:"path"`
							Content string `json:"content"`
						}
						if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
							http.Error(w, "invalid request", http.StatusBadRequest)
							return
						}
						targetPath := req.Path
						if targetPath == "" && !isServer && app != nil && app.Dialog != nil {
							dialogMu.Lock()
							sf := app.Dialog.SaveFile()
							sf.SetFilename("project.ab")
							sf.AddFilter("Ardublocks Project (*.ab)", "*.ab")
							sf.AddFilter("JSON (*.json)", "*.json")
							chosen, err := sf.PromptForSingleSelection()
							dialogMu.Unlock()
							if err != nil {
								http.Error(w, err.Error(), http.StatusInternalServerError)
								return
							}
							if chosen == "" {
								w.Header().Set("Content-Type", "application/json")
								json.NewEncoder(w).Encode(map[string]any{"cancelled": true})
								return
							}
							targetPath = chosen
						}
						if targetPath == "" {
							http.Error(w, "no file path provided", http.StatusBadRequest)
							return
						}
						if err := os.MkdirAll(filepath.Dir(targetPath), 0755); err != nil {
							http.Error(w, err.Error(), http.StatusInternalServerError)
							return
						}
						if err := os.WriteFile(targetPath, []byte(req.Content), 0644); err != nil {
							http.Error(w, err.Error(), http.StatusInternalServerError)
							return
						}
						w.Header().Set("Content-Type", "application/json")
						json.NewEncoder(w).Encode(map[string]any{"success": true, "path": targetPath})
						return
					}
					if r.URL.Path == "/api/project/read" && r.Method == "POST" {
						var req struct {
							Path string `json:"path"`
						}
						_ = json.NewDecoder(r.Body).Decode(&req)
						targetPath := req.Path
						if targetPath == "" && !isServer && app != nil && app.Dialog != nil {
							dialogMu.Lock()
							of := app.Dialog.OpenFile()
							of.AddFilter("Ardublocks Project (*.ab, *.json)", "*.ab;*.json")
							of.AddFilter("All Files (*.*)", "*.*")
							chosen, err := of.PromptForSingleSelection()
							dialogMu.Unlock()
							if err != nil {
								http.Error(w, err.Error(), http.StatusInternalServerError)
								return
							}
							if chosen == "" {
								w.Header().Set("Content-Type", "application/json")
								json.NewEncoder(w).Encode(map[string]any{"cancelled": true})
								return
							}
							targetPath = chosen
						}
						if targetPath == "" {
							http.Error(w, "no file path provided", http.StatusBadRequest)
							return
						}
						content, err := os.ReadFile(targetPath)
						if err != nil {
							http.Error(w, err.Error(), http.StatusInternalServerError)
							return
						}
						w.Header().Set("Content-Type", "application/json")
						json.NewEncoder(w).Encode(map[string]any{"content": string(content), "path": targetPath})
						return
					}
					next.ServeHTTP(w, r)
				})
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
			Title: "Ardublocks",
			Width:  1000,
			Height: 618,
			BackgroundColour: application.NewRGB(6, 7, 15),
			URL:              "/",
			UseApplicationMenu: true,
		})
	}

	go func() {
		for {
			now := time.Now().Format(time.RFC1123)
			app.Event.Emit("time", now)
			time.Sleep(time.Second)
		}
	}()

	return app
}
