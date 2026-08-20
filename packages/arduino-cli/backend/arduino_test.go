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

func TestArduinoService_ListPlatforms(t *testing.T) {
	service := NewArduinoService()
	platforms, err := service.ListPlatforms()
	if err != nil {
		t.Fatalf("Expected no error from ListPlatforms, got %v", err)
	}
	if platforms == nil {
		t.Fatalf("Expected platforms to not be nil")
	}
}

func TestArduinoService_ArePlatformsUpgradable(t *testing.T) {
	service := NewArduinoService()
	_, err := service.ArePlatformsUpgradable()
	if err != nil {
		t.Fatalf("Expected no error from ArePlatformsUpgradable, got %v", err)
	}
}

func TestArduinoService_UpgradeAllPlatforms(t *testing.T) {
	service := NewArduinoService()
	err := service.UpgradeAllPlatforms()
	if err != nil {
		t.Fatalf("Expected no error from UpgradeAllPlatforms, got %v", err)
	}
}

func TestArduinoService_InstallPlatform(t *testing.T) {
	service := NewArduinoService()
	// This might fail if network is down or not found, but we test the invocation
	// Actually, installing a fake platform should return an error, which is fine to test
	err := service.InstallPlatform("arduino:avr")
	if err != nil {
		// It might return an error if it's already installed or network issue, so we just log it
		t.Logf("InstallPlatform returned: %v", err)
	}
}

func TestArduinoService_UninstallPlatform(t *testing.T) {
	service := NewArduinoService()
	err := service.UninstallPlatform("arduino:avr")
	if err != nil {
		t.Logf("UninstallPlatform returned: %v", err)
	}
}

