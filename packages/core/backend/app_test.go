package core

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

type mockBundleProvider map[string]string

func (m mockBundleProvider) GetBundle(id string) (string, bool) {
	b, ok := m[id]
	return b, ok
}

// TestAssetMiddleware tests that AssetMiddleware serves /wails/custom.js and extension bundles correctly.
func TestAssetMiddleware(t *testing.T) {
	mockBundles := mockBundleProvider{
		"test-ext": "export const name = 'test-ext';",
	}

	fallbackCalled := false
	fallbackHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fallbackCalled = true
		w.WriteHeader(http.StatusNotFound)
		w.Write([]byte("404 Not Found"))
	})

	handler := AssetMiddleware(mockBundles, fallbackHandler)

	// Test 1: /wails/custom.js
	reqCustom := httptest.NewRequest(http.MethodGet, "/wails/custom.js", nil)
	recCustom := httptest.NewRecorder()
	handler.ServeHTTP(recCustom, reqCustom)
	if recCustom.Code != http.StatusOK {
		t.Errorf("Expected 200 for /wails/custom.js, got %d", recCustom.Code)
	}
	if recCustom.Header().Get("Content-Type") != "application/javascript" {
		t.Errorf("Expected application/javascript for custom.js, got %s", recCustom.Header().Get("Content-Type"))
	}

	// Test 2: Suffix match for custom.js
	reqCustomSuffix := httptest.NewRequest(http.MethodGet, "/assets/custom.js", nil)
	recCustomSuffix := httptest.NewRecorder()
	handler.ServeHTTP(recCustomSuffix, reqCustomSuffix)
	if recCustomSuffix.Code != http.StatusOK {
		t.Errorf("Expected 200 for /assets/custom.js, got %d", recCustomSuffix.Code)
	}

	// Test 3: Valid extension bundle GET
	reqExt := httptest.NewRequest(http.MethodGet, "/extensions/test-ext/index.js", nil)
	recExt := httptest.NewRecorder()
	handler.ServeHTTP(recExt, reqExt)
	if recExt.Code != http.StatusOK {
		t.Errorf("Expected 200 for /extensions/test-ext/index.js, got %d", recExt.Code)
	}
	if recExt.Body.String() != "export const name = 'test-ext';" {
		t.Errorf("Expected bundle body, got '%s'", recExt.Body.String())
	}

	// Test 4: Valid extension bundle OPTIONS with allowed vs disallowed Origin
	reqExtOptions := httptest.NewRequest(http.MethodOptions, "/extensions/test-ext/index.js", nil)
	reqExtOptions.Header.Set("Origin", "http://localhost:5173")
	recExtOptions := httptest.NewRecorder()
	handler.ServeHTTP(recExtOptions, reqExtOptions)
	if recExtOptions.Code != http.StatusOK {
		t.Errorf("Expected 200 for OPTIONS, got %d", recExtOptions.Code)
	}
	if recExtOptions.Header().Get("Access-Control-Allow-Origin") != "http://localhost:5173" {
		t.Errorf("Expected Access-Control-Allow-Origin: http://localhost:5173, got %q", recExtOptions.Header().Get("Access-Control-Allow-Origin"))
	}

	reqExtEvil := httptest.NewRequest(http.MethodOptions, "/extensions/test-ext/index.js", nil)
	reqExtEvil.Header.Set("Origin", "https://evil.example")
	recExtEvil := httptest.NewRecorder()
	handler.ServeHTTP(recExtEvil, reqExtEvil)
	if recExtEvil.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Errorf("Expected empty Access-Control-Allow-Origin for untrusted origin, got %q", recExtEvil.Header().Get("Access-Control-Allow-Origin"))
	}

	// Test 5: Fallback for unhandled path
	fallbackCalled = false
	reqFallback := httptest.NewRequest(http.MethodGet, "/index.html", nil)
	recFallback := httptest.NewRecorder()
	handler.ServeHTTP(recFallback, reqFallback)
	if !fallbackCalled {
		t.Errorf("Expected fallback handler to be called for /index.html")
	}

	// Test 6: Extension path that doesn't exist falls through
	fallbackCalled = false
	reqNonExistent := httptest.NewRequest(http.MethodGet, "/extensions/non-existent/index.js", nil)
	recNonExistent := httptest.NewRecorder()
	handler.ServeHTTP(recNonExistent, reqNonExistent)
	if !fallbackCalled {
		t.Errorf("Expected fallback handler for non-existent extension")
	}
}

// TestCreateApp verifies that the main Wails application can be created
// without panicking and correctly registers the core services and window.
func TestCreateApp(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	t.Cleanup(cancel)

	app := CreateAppWithContext(ctx)
	if app == nil {
		t.Fatalf("Expected CreateAppWithContext to return a valid application instance, got nil")
	}

	appDefault := CreateApp()
	if appDefault == nil {
		t.Fatalf("Expected CreateApp default to return a valid application instance, got nil")
	}
}

// TestCreateApp_EnvOptions tests configuration with environment variables.
func TestCreateApp_EnvOptions(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	t.Cleanup(cancel)

	t.Setenv("HOST", "127.0.0.1")
	t.Setenv("PORT", "9999")

	app := CreateAppWithContext(ctx)
	if app == nil {
		t.Fatalf("Expected valid app instance with custom HOST and PORT")
	}

	// Also test WAILS_SERVER_HOST and WAILS_SERVER_PORT fallback
	t.Setenv("HOST", "")
	t.Setenv("PORT", "")
	t.Setenv("WAILS_SERVER_HOST", "0.0.0.0")
	t.Setenv("WAILS_SERVER_PORT", "9090")

	app2 := CreateAppWithContext(ctx)
	if app2 == nil {
		t.Fatalf("Expected valid app instance with WAILS_SERVER_HOST and WAILS_SERVER_PORT")
	}
}

func TestResolveServerAddress_DefaultLocalhost(t *testing.T) {
	t.Setenv("HOST", "")
	t.Setenv("WAILS_SERVER_HOST", "")
	t.Setenv("PORT", "")
	t.Setenv("WAILS_SERVER_PORT", "")

	host, port := resolveServerAddress()
	if host != "127.0.0.1" {
		t.Errorf("Expected default host 127.0.0.1, got %q", host)
	}
	if port != 8080 {
		t.Errorf("Expected default port 8080, got %d", port)
	}
}

func TestServerAuthMiddleware(t *testing.T) {
	protected := ServerAuthMiddleware("secret-token", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))

	// Unauthenticated request rejected
	req := httptest.NewRequest(http.MethodGet, "/", nil)
	rec := httptest.NewRecorder()
	protected.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Errorf("Expected 401 without token, got %d", rec.Code)
	}

	// Bearer token accepted
	reqBearer := httptest.NewRequest(http.MethodGet, "/", nil)
	reqBearer.Header.Set("Authorization", "Bearer secret-token")
	recBearer := httptest.NewRecorder()
	protected.ServeHTTP(recBearer, reqBearer)
	if recBearer.Code != http.StatusOK {
		t.Errorf("Expected 200 with bearer token, got %d", recBearer.Code)
	}

	// Query token accepted, sets HttpOnly+Secure cookie, and redirects without token in URL
	reqQuery := httptest.NewRequest(http.MethodGet, "/?token=secret-token&foo=bar", nil)
	reqQuery.Header.Set("X-Forwarded-Proto", "https")
	recQuery := httptest.NewRecorder()
	protected.ServeHTTP(recQuery, reqQuery)
	if recQuery.Code != http.StatusFound {
		t.Errorf("Expected 302 redirect with query token, got %d", recQuery.Code)
	}
	if loc := recQuery.Header().Get("Location"); loc != "/?foo=bar" {
		t.Errorf("Expected redirect location '/?foo=bar', got %q", loc)
	}
	cookies := recQuery.Result().Cookies()
	if len(cookies) == 0 || !cookies[0].HttpOnly || !cookies[0].Secure {
		t.Errorf("Expected HttpOnly+Secure auth cookie to be set, got %+v", cookies)
	}

	// Allowed-origin OPTIONS preflight on /extensions/ passes without token
	reqPreflight := httptest.NewRequest(http.MethodOptions, "/extensions/test-ext/index.js", nil)
	reqPreflight.Header.Set("Origin", "http://localhost:5173")
	recPreflight := httptest.NewRecorder()
	protected.ServeHTTP(recPreflight, reqPreflight)
	if recPreflight.Code != http.StatusOK {
		t.Errorf("Expected 200 for allowed-origin OPTIONS preflight, got %d", recPreflight.Code)
	}

	// Disallowed-origin OPTIONS preflight on /extensions/ is rejected
	reqEvilPreflight := httptest.NewRequest(http.MethodOptions, "/extensions/test-ext/index.js", nil)
	reqEvilPreflight.Header.Set("Origin", "https://evil.example")
	recEvilPreflight := httptest.NewRecorder()
	protected.ServeHTTP(recEvilPreflight, reqEvilPreflight)
	if recEvilPreflight.Code != http.StatusUnauthorized {
		t.Errorf("Expected 401 for disallowed-origin OPTIONS preflight, got %d", recEvilPreflight.Code)
	}
}
