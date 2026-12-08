package server

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestSwaggerSpecUsesEmbeddedSpecsForAllServices(t *testing.T) {
	for _, svc := range []string{"hospital", "bpjs", "insurer"} {
		app := &App{service: svc}
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodGet, "/swagger/openapi.yaml", nil)
		app.swaggerSpec(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("%s: expected 200, got %d (%s)", svc, rec.Code, rec.Body.String())
		}
		if !strings.Contains(rec.Body.String(), "openapi: 3.0.3") {
			t.Fatalf("%s: expected OpenAPI 3.0.3 YAML content", svc)
		}
	}
}

func TestUploadDirUsesTempDirOnVercelWhenUnset(t *testing.T) {
	t.Setenv("UPLOAD_DIR", "")
	t.Setenv("VERCEL", "1")
	got := uploadDir()
	want := filepath.Join(os.TempDir(), "kapj-uploads")
	if got != want {
		t.Fatalf("expected %q, got %q", want, got)
	}

	t.Setenv("VERCEL", "")
	if gotLocal := uploadDir(); gotLocal != "uploads" {
		t.Fatalf("expected local fallback %q, got %q", "uploads", gotLocal)
	}
}
