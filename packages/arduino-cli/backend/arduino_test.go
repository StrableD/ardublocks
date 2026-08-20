package backend

import (
	"testing"
)

func TestArduinoService_Init(t *testing.T) {
	service := NewArduinoService()

	err := service.Init()
	if err != nil {
		t.Fatalf("Expected no error from Init, got %v", err)
	}
}

func TestArduinoService_GetVersion(t *testing.T) {
	service := NewArduinoService()

	version := service.GetVersion()
	if version == "" {
		t.Fatalf("Expected a version string, got empty string")
	}
	// Note: We don't assert the exact version string as it can vary.
}
