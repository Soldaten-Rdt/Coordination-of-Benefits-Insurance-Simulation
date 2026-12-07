package openapi

import (
	"embed"
	"fmt"
)

//go:embed *.yaml
var specs embed.FS

// Spec returns the embedded OpenAPI YAML specification for the given service.
func Spec(service string) ([]byte, error) {
	return specs.ReadFile(fmt.Sprintf("%s-api.yaml", service))
}
