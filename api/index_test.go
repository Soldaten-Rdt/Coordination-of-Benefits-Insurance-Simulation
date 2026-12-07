package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHandlerReturnsErrorJSONWhenServiceUnset(t *testing.T) {
	t.Setenv("SERVICE", "")
	initMu.Lock()
	cachedHandler = nil
	initMu.Unlock()

	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	rec := httptest.NewRecorder()
	Handler(rec, req)

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 when SERVICE is unset, got %d", rec.Code)
	}
	var body map[string]interface{}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("expected JSON error body, got %v", err)
	}
	if success, _ := body["success"].(bool); success {
		t.Fatalf("expected success=false, got %#v", body)
	}
}
