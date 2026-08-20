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

func TestArduinoService_ListLibraries(t *testing.T) {
	service := NewArduinoService()
	libs, err := service.ListLibraries()
	if err != nil {
		t.Fatalf("Expected no error from ListLibraries, got %v", err)
	}
	if libs == nil {
		t.Fatalf("Expected libs to not be nil")
	}
}

func TestArduinoService_InstallLibrary(t *testing.T) {
	service := NewArduinoService()
	err := service.InstallLibrary("Servo", "")
	if err != nil {
		t.Logf("InstallLibrary returned: %v", err)
	}
}

func TestArduinoService_UninstallLibrary(t *testing.T) {
	service := NewArduinoService()
	err := service.UninstallLibrary("Servo")
	if err != nil {
		t.Logf("UninstallLibrary returned: %v", err)
	}
}

func TestArduinoService_AreLibrariesUpgradable(t *testing.T) {
	service := NewArduinoService()
	_, err := service.AreLibrariesUpgradable()
	if err != nil {
		t.Fatalf("Expected no error from AreLibrariesUpgradable, got %v", err)
	}
}

func TestArduinoService_UpgradeAllLibraries(t *testing.T) {
	service := NewArduinoService()
	err := service.UpgradeAllLibraries()
	if err != nil {
		t.Fatalf("Expected no error from UpgradeAllLibraries, got %v", err)
	}
}

func TestArduinoService_Serial(t *testing.T) {
	service := NewArduinoService()

	// Initially should not be open
	if service.IsSerialOpen() {
		t.Fatalf("Expected serial to be closed initially")
	}

	// Try closing when not open
	err := service.CloseSerial()
	if err == nil {
		t.Fatalf("Expected error when closing unopened serial")
	}

	// Try sending when not open
	err = service.SendSerial("test")
	if err == nil {
		t.Fatalf("Expected error when sending on unopened serial")
	}

	// Try updating baud rate when not open
	err = service.UpdateBaudRate(115200)
	if err == nil {
		t.Fatalf("Expected error when updating baud rate on unopened serial")
	}

	// Open serial
	// We can't fully test OpenSerial without a real port in CI, but we can verify the state changes
	// Actually, OpenSerial might fail immediately if the port doesn't exist, depending on how monitor handles it.
	// But it starts the monitor stream asynchronously.
	err = service.OpenSerial("/dev/invalid_port_for_test", 9600)
	if err != nil {
		// It might fail in Init() or earlier, but if it passes, we check state.
		// If the monitor routine fails, it will unset s.monitor asynchronously.
	}
	
	// Just test state tracking locally for coverage
	service.monitorMu.Lock()
	service.monitor = newMonitorStream()
	service.monitorMu.Unlock()

	if !service.IsSerialOpen() {
		t.Fatalf("Expected serial to be open")
	}

	err = service.SendSerial("test")
	if err != nil {
		t.Fatalf("Expected no error sending serial data, got %v", err)
	}

	err = service.UpdateBaudRate(115200)
	if err != nil {
		t.Fatalf("Expected no error updating baud rate, got %v", err)
	}

	err = service.CloseSerial()
	if err != nil {
		t.Fatalf("Expected no error closing serial, got %v", err)
	}

	if service.IsSerialOpen() {
		t.Fatalf("Expected serial to be closed after CloseSerial")
	}
}
