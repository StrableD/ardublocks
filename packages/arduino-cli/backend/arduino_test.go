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

func TestArduinoService_ListBoards(t *testing.T) {
	service := NewArduinoService()

	boards, err := service.ListBoards()
	if err != nil {
		t.Fatalf("Expected no error from ListBoards, got %v", err)
	}

	// This is a basic test just checking it doesn't panic and returns a valid slice (even if empty)
	if boards == nil {
		t.Fatalf("Expected boards to not be nil")
	}
}

func TestArduinoService_ListInstalledDevices(t *testing.T) {
	service := NewArduinoService()

	boards, err := service.ListInstalledDevices()
	if err != nil {
		t.Fatalf("Expected no error from ListInstalledDevices, got %v", err)
	}

	if boards == nil {
		t.Fatalf("Expected boards to not be nil")
	}
}
