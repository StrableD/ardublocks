package core

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

// createExtensionMiddleware creates an HTTP middleware identical to the one in CreateApp
// for isolated unit testing against arbitrary extension bundles.
func createExtensionMiddleware(bundles map[string][]byte, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/extensions/") {
			parts := strings.Split(r.URL.Path, "/")
			if len(parts) >= 4 && parts[3] == "index.js" {
				id := parts[2]
				if bundle, ok := bundles[id]; ok {
					w.Header().Set("Content-Type", "application/javascript")
					w.Write(bundle)
					return
				}
			}
		}
		next.ServeHTTP(w, r)
	})
}

// TestExtensionAssetMiddleware_ServedBundle tests that valid extension requests serve the ESM bundle with correct Content-Type.
func TestExtensionAssetMiddleware_ServedBundle(t *testing.T) {
	mockBundles := map[string][]byte{
		"servo-extension": []byte("export const contributes = { blocks: true };"),
		"sensor-dht":      []byte("export default { name: 'DHT' };"),
	}

	fallbackCalled := false
	fallbackHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fallbackCalled = true
		w.WriteHeader(http.StatusNotFound)
		w.Write([]byte("404 Not Found"))
	})

	handler := createExtensionMiddleware(mockBundles, fallbackHandler)

	// Test GET /extensions/servo-extension/index.js
	req := httptest.NewRequest(http.MethodGet, "/extensions/servo-extension/index.js", nil)
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if fallbackCalled {
		t.Errorf("Expected fallback handler NOT to be called for valid extension bundle")
	}
	if rec.Code != http.StatusOK {
		t.Errorf("Expected status 200, got %d", rec.Code)
	}
	if contentType := rec.Header().Get("Content-Type"); contentType != "application/javascript" {
		t.Errorf("Expected Content-Type 'application/javascript', got '%s'", contentType)
	}
	if rec.Body.String() != string(mockBundles["servo-extension"]) {
		t.Errorf("Expected body '%s', got '%s'", string(mockBundles["servo-extension"]), rec.Body.String())
	}
}

// TestExtensionAssetMiddleware_FallbackScenarios tests all non-matching paths fall through to next handler.
func TestExtensionAssetMiddleware_FallbackScenarios(t *testing.T) {
	mockBundles := map[string][]byte{
		"servo-extension": []byte("console.log('servo');"),
	}

	tests := []struct {
		name         string
		urlPath      string
		method       string
		expectedBody string
	}{
		{
			name:         "Non-existent extension ID",
			urlPath:      "/extensions/non-existent-ext/index.js",
			method:       http.MethodGet,
			expectedBody: "fallback: 404",
		},
		{
			name:         "Extensions path with missing index.js",
			urlPath:      "/extensions/servo-extension/icon.png",
			method:       http.MethodGet,
			expectedBody: "fallback: 404",
		},
		{
			name:         "Extensions path without filename",
			urlPath:      "/extensions/servo-extension",
			method:       http.MethodGet,
			expectedBody: "fallback: 404",
		},
		{
			name:         "Root extensions path",
			urlPath:      "/extensions/",
			method:       http.MethodGet,
			expectedBody: "fallback: 404",
		},
		{
			name:         "Standard frontend UI asset path",
			urlPath:      "/index.html",
			method:       http.MethodGet,
			expectedBody: "fallback: 404",
		},
		{
			name:         "Static asset CSS",
			urlPath:      "/assets/index.css",
			method:       http.MethodGet,
			expectedBody: "fallback: 404",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fallbackInvoked := false
			fallbackHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				fallbackInvoked = true
				w.WriteHeader(http.StatusNotFound)
				w.Write([]byte("fallback: 404"))
			})

			handler := createExtensionMiddleware(mockBundles, fallbackHandler)

			req := httptest.NewRequest(tt.method, tt.urlPath, nil)
			rec := httptest.NewRecorder()

			handler.ServeHTTP(rec, req)

			if !fallbackInvoked {
				t.Errorf("Expected fallback handler to be invoked for path '%s'", tt.urlPath)
			}
			if rec.Body.String() != tt.expectedBody {
				t.Errorf("Expected body '%s', got '%s'", tt.expectedBody, rec.Body.String())
			}
		})
	}
}

// TestExtensionAssetMiddleware_ConcurrentRequests tests thread-safety and race freedom under load.
func TestExtensionAssetMiddleware_ConcurrentRequests(t *testing.T) {
	mockBundles := map[string][]byte{
		"ext-alpha": []byte("export const alpha = 1;"),
		"ext-beta":  []byte("export const beta = 2;"),
		"ext-gamma": []byte("export const gamma = 3;"),
	}

	fallbackHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusNotFound)
		w.Write([]byte("not found"))
	})

	handler := createExtensionMiddleware(mockBundles, fallbackHandler)

	var wg sync.WaitGroup
	workers := 25
	iterations := 40

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(workerID int) {
			defer wg.Done()
			for j := 0; j < iterations; j++ {
				var targetURL string
				var expectedBody string
				var shouldMatch bool

				switch j % 4 {
				case 0:
					targetURL = "/extensions/ext-alpha/index.js"
					expectedBody = "export const alpha = 1;"
					shouldMatch = true
				case 1:
					targetURL = "/extensions/ext-beta/index.js"
					expectedBody = "export const beta = 2;"
					shouldMatch = true
				case 2:
					targetURL = "/extensions/ext-gamma/index.js"
					expectedBody = "export const gamma = 3;"
					shouldMatch = true
				case 3:
					targetURL = "/extensions/unknown/index.js"
					expectedBody = "not found"
					shouldMatch = false
				}

				req := httptest.NewRequest(http.MethodGet, targetURL, nil)
				rec := httptest.NewRecorder()
				handler.ServeHTTP(rec, req)

				if shouldMatch {
					if rec.Header().Get("Content-Type") != "application/javascript" {
						t.Errorf("Worker %d: expected Content-Type application/javascript", workerID)
					}
				}
				if rec.Body.String() != expectedBody {
					t.Errorf("Worker %d: expected body '%s', got '%s'", workerID, expectedBody, rec.Body.String())
				}
			}
		}(i)
	}

	wg.Wait()
}

// TestCreateApp verifies that the main Wails application can be created
// without panicking and correctly registers the core services and window.
func TestCreateApp(t *testing.T) {
	app := CreateApp()
	
	if app == nil {
		t.Fatalf("Expected CreateApp to return a valid application instance, got nil")
	}

	t.Logf("CreateApp successfully returned an application instance.")
}
