package server

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHandlerCORSDefaultsToLocalhost(t *testing.T) {
	t.Setenv("CORS_ALLOWED_ORIGINS", "")
	app := &App{mux: http.NewServeMux()}
	handler := app.Handler()

	req := httptest.NewRequest(http.MethodOptions, "/api/cases", nil)
	req.Header.Set("Origin", "http://localhost:3001")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusNoContent {
		t.Fatalf("expected 204 for preflight, got %d", rec.Code)
	}
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:3001" {
		t.Fatalf("expected localhost:3001 to be allowed, got %q", got)
	}

	reqBlocked := httptest.NewRequest(http.MethodOptions, "/api/cases", nil)
	reqBlocked.Header.Set("Origin", "https://untrusted.example")
	recBlocked := httptest.NewRecorder()
	handler.ServeHTTP(recBlocked, reqBlocked)
	if got := recBlocked.Header().Get("Access-Control-Allow-Origin"); got != "" {
		t.Fatalf("expected untrusted origin to be rejected, got %q", got)
	}
}

func TestHandlerCORSConfiguredAndWildcardSubdomain(t *testing.T) {
	t.Setenv("CORS_ALLOWED_ORIGINS", "https://kapj-hospital.vercel.app/, https://*.vercel.app")
	app := &App{mux: http.NewServeMux()}
	handler := app.Handler()

	cases := []struct {
		origin string
		want   string
	}{
		{"https://kapj-hospital.vercel.app", "https://kapj-hospital.vercel.app"},
		{"https://preview-123.vercel.app", "https://preview-123.vercel.app"},
		{"https://vercel.app", ""},
		{"https://evil-vercel.app", ""},
		{"https://foo.vercel.app.evil.com", ""},
		{"http://localhost:3001", ""},
	}

	for _, tc := range cases {
		req := httptest.NewRequest(http.MethodGet, "/health", nil)
		req.Header.Set("Origin", tc.origin)
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		if got := rec.Header().Get("Access-Control-Allow-Origin"); got != tc.want {
			t.Errorf("origin %q: expected Allow-Origin %q, got %q", tc.origin, tc.want, got)
		}
	}
}
