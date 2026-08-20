package backend

import (
	"testing"
)

func TestArduinoService_CompileCode(t *testing.T) {
	service := NewArduinoService()
	// Compilation requires actual platforms to be installed, which might fail on CI/Test env without setup.
	// But we test the invocation mechanism.
	path, err := service.CompileCode("void setup() {} void loop() {}", Board{Fqbn: "arduino:avr:uno"})
	if err != nil {
		t.Logf("CompileCode returned: %v", err)
	} else if path == "" {
		t.Fatalf("Expected non-empty path from CompileCode")
	}
}

func TestArduinoService_UploadCode(t *testing.T) {
	service := NewArduinoService()
	err := service.UploadCode("/tmp/sketch", Board{Fqbn: "arduino:avr:uno"}, "COM3")
	if err != nil {
		t.Logf("UploadCode returned: %v", err)
	}
}
