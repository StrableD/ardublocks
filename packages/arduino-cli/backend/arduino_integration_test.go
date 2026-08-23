//go:build integration
package backend

import (
	"testing"
	"time"
)

// TestArduinoService_Integration_Initialization verifies that the real Arduino CLI daemon
// can be booted up in-memory and respond to a Version request without mocking.
func TestArduinoService_Integration_Initialization(t *testing.T) {
	service := NewArduinoService()
	
	err := service.Init()
	if err != nil {
		t.Fatalf("Failed to initialize real ArduinoService: %v", err)
	}

	version := service.GetVersion()
	if version == "" || version == "unknown" {
		t.Errorf("Expected valid version from real Arduino CLI daemon, got: %s", version)
	}
	
	t.Logf("Successfully communicated with real Arduino CLI Daemon. Version: %s", version)
}

// TestArduinoService_Integration_ListBoards verifies that the real daemon can
// scan for connected boards. Note: This may return 0 boards if none are plugged in,
// but it should not error.
func TestArduinoService_Integration_ListBoards(t *testing.T) {
	service := NewArduinoService()
	
	err := service.Init()
	if err != nil {
		t.Fatalf("Failed to initialize real ArduinoService: %v", err)
	}

	// Give the daemon a moment to discover local ports
	time.Sleep(500 * time.Millisecond)

	boards, err := service.ListBoards()
	if err != nil {
		t.Fatalf("ListBoards failed against real daemon: %v", err)
	}

	t.Logf("Successfully scanned boards without errors. Found %d boards.", len(boards))
}

// TestArduinoService_Integration_CompileCode_InvalidFQBN verifies that attempting
// to compile code with a completely invalid FQBN is correctly caught by the 
// real Arduino CLI daemon before compilation starts.
func TestArduinoService_Integration_CompileCode_InvalidFQBN(t *testing.T) {
	service := NewArduinoService()

	err := service.Init()
	if err != nil {
		t.Fatalf("Failed to initialize real ArduinoService: %v", err)
	}

	code := "void setup() {} void loop() {}"
	invalidBoard := Board{Name: "Fake Board", Fqbn: "invalid:architecture:fake"}

	_, err = service.CompileCode(code, invalidBoard)
	if err == nil {
		t.Fatalf("Expected CompileCode to fail with an invalid FQBN, but it succeeded")
	}

	t.Logf("Successfully caught invalid compile attempt with error: %v", err)
}
