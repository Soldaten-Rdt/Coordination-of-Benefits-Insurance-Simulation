package api

import (
	"context"
	"errors"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/Soldaten-Rdt/Coordination-of-Benefits-Insurance-Simulation/internal/server"
	"github.com/Soldaten-Rdt/Coordination-of-Benefits-Insurance-Simulation/pkg/response"
)

var (
	initMu            sync.Mutex
	cachedHandler     http.Handler
	errMissingService = errors.New("SERVICE must be hospital, bpjs, or insurer")
)

func resolveHandler() (http.Handler, error) {
	initMu.Lock()
	defer initMu.Unlock()
	if cachedHandler != nil {
		return cachedHandler, nil
	}
	service := strings.TrimSpace(os.Getenv("SERVICE"))
	if service == "" {
		return nil, errMissingService
	}
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	app, err := server.New(ctx, service)
	if err != nil {
		return nil, err
	}
	cachedHandler = app.Handler()
	return cachedHandler, nil
}

// Handler is the Vercel Go Serverless Function entrypoint.
func Handler(w http.ResponseWriter, r *http.Request) {
	h, err := resolveHandler()
	if err != nil {
		response.Fail(w, http.StatusInternalServerError, "SERVICE_INIT_FAILED", err.Error())
		return
	}
	h.ServeHTTP(w, r)
}
