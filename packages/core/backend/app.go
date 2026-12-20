package core

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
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

func isAllowedOrigin(origin string) bool {
	if origin == "" {
		return false
	}
	if custom := strings.TrimSpace(os.Getenv("ARDUBLOCKS_ALLOWED_ORIGIN")); custom != "" && origin == custom {
		return true
	}
	u, err := url.Parse(origin)
	if err != nil {
		return false
	}
	host := u.Hostname()
	return host == "localhost" || host == "127.0.0.1" || host == "::1" || host == "wails.localhost"
}

func resolveServerAddress() (string, int) {
	host := os.Getenv("HOST")
	if host == "" {
		host = os.Getenv("WAILS_SERVER_HOST")
	}
	if host == "" {
		host = "127.0.0.1"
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
	return host, port
}

func resolveServerToken() string {
	if tok := strings.TrimSpace(os.Getenv("ARDUBLOCKS_SERVER_TOKEN")); tok != "" {
		return tok
	}
	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		return ""
	}
	return hex.EncodeToString(buf)
}

func constantTimeEqual(a, b string) bool {
	if a == "" || b == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1
}

// ServerAuthMiddleware enforces bearer/cookie token authentication in server mode.
func ServerAuthMiddleware(token string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if token == "" {
			next.ServeHTTP(w, r)
			return
		}
		if r.Method == http.MethodOptions && strings.HasPrefix(r.URL.Path, "/extensions/") && isAllowedOrigin(r.Header.Get("Origin")) {
			next.ServeHTTP(w, r)
			return
		}
		if qTok := r.URL.Query().Get("token"); constantTimeEqual(qTok, token) {
			isHTTPS := r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https")
			http.SetCookie(w, &http.Cookie{
				Name:     "ardublocks_token",
				Value:    token,
				Path:     "/",
				HttpOnly: true,
				Secure:   isHTTPS,
				SameSite: http.SameSiteStrictMode,
			})
			q := r.URL.Query()
			q.Del("token")
			target := r.URL.Path
			if target == "" {
				target = "/"
			}
			if encoded := q.Encode(); encoded != "" {
				target += "?" + encoded
			}
			http.Redirect(w, r, target, http.StatusFound)
			return
		}
		if auth := r.Header.Get("Authorization"); strings.HasPrefix(auth, "Bearer ") {
			if constantTimeEqual(strings.TrimPrefix(auth, "Bearer "), token) {
				next.ServeHTTP(w, r)
				return
			}
		}
		if constantTimeEqual(r.Header.Get("X-Ardublocks-Token"), token) {
			next.ServeHTTP(w, r)
			return
		}
		if c, err := r.Cookie("ardublocks_token"); err == nil && constantTimeEqual(c.Value, token) {
			next.ServeHTTP(w, r)
			return
		}
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
	})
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
					if origin := r.Header.Get("Origin"); isAllowedOrigin(origin) {
						w.Header().Set("Access-Control-Allow-Origin", origin)
						w.Header().Set("Vary", "Origin")
					}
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

	host, port := resolveServerAddress()
	var serverToken string
	if isServer {
		serverToken = resolveServerToken()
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
				h := AssetMiddleware(extService, next)
				if isServer {
					return ServerAuthMiddleware(serverToken, h)
				}
				return h
			},
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	if isServer {
		slog.Info("Ardublocks web server listening", "host", host, "port", port, "url", fmt.Sprintf("http://%s:%d/?token=%s", host, port, serverToken))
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
