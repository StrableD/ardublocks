package backend

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestDeviceCatalogService_Success(t *testing.T) {
	tempDir := t.TempDir()
	devicesDir := filepath.Join(tempDir, "mock", "vendor", "device")
	err := os.MkdirAll(devicesDir, 0755)
	if err != nil {
		t.Fatalf("failed to create mock devices dir: %v", err)
	}

	mockDevice := Device{
		Fqbn:         "mock:vendor:device",
		Name:         "Mock Device",
		Description:  "A mock device for testing",
		Pins:         []DevicePin{},
		Capabilities: []string{"test"},
		Manufacturer: "Mock Vendor",
		Vendors:      []VendorInfo{},
	}

	data, err := json.Marshal(mockDevice)
	if err != nil {
		t.Fatalf("failed to marshal mock device: %v", err)
	}

	err = os.WriteFile(filepath.Join(devicesDir, "definition.json"), data, 0644)
	if err != nil {
		t.Fatalf("failed to write mock definition.json: %v", err)
	}

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir} // Inject TempDir

	devices := service.ListAll()
	if len(devices) != 1 {
		t.Fatalf("expected exactly 1 device, got %d", len(devices))
	}

	if devices[0].Name != "Mock Device" {
		t.Errorf("expected name 'Mock Device', got '%s'", devices[0].Name)
	}

	devByFqbn := service.GetDeviceByFqbn("mock:vendor:device")
	if devByFqbn == nil {
		t.Fatalf("expected to find mock device by fqbn")
	}

	if devByFqbn.Name != "Mock Device" {
		t.Errorf("expected name 'Mock Device', got '%s'", devByFqbn.Name)
	}

	notFound := service.GetDeviceByFqbn("non:existent:device")
	if notFound != nil {
		t.Fatalf("expected not to find non-existent device")
	}
}

func TestDeviceCatalogService_MalformedJson(t *testing.T) {
	tempDir := t.TempDir()
	devicesDir := filepath.Join(tempDir, "mock", "vendor", "device")
	err := os.MkdirAll(devicesDir, 0755)
	if err != nil {
		t.Fatalf("failed to create mock devices dir: %v", err)
	}

	// Write invalid JSON
	err = os.WriteFile(filepath.Join(devicesDir, "definition.json"), []byte("{malformed"), 0644)
	if err != nil {
		t.Fatalf("failed to write malformed definition.json: %v", err)
	}

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir} // Inject TempDir

	devices := service.ListAll()
	if len(devices) != 0 {
		t.Fatalf("expected 0 devices due to malformed JSON, got %d", len(devices))
	}
}

func TestDeviceCatalogService_FqbnMismatch(t *testing.T) {
	tempDir := t.TempDir()
	// FQBN is mock:vendor:device, but folder structure is wrong: "mock/wrong/device"
	devicesDir := filepath.Join(tempDir, "mock", "wrong", "device")
	err := os.MkdirAll(devicesDir, 0755)
	if err != nil {
		t.Fatalf("failed to create mock devices dir: %v", err)
	}

	mockDevice := Device{
		Fqbn:         "mock:vendor:device", // FQBN doesn't match folder structure
		Name:         "Mock Device",
	}

	data, err := json.Marshal(mockDevice)
	if err != nil {
		t.Fatalf("failed to marshal mock device: %v", err)
	}

	err = os.WriteFile(filepath.Join(devicesDir, "definition.json"), data, 0644)
	if err != nil {
		t.Fatalf("failed to write mock definition.json: %v", err)
	}

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir} // Inject TempDir

	devices := service.ListAll()
	if len(devices) != 0 {
		t.Fatalf("expected 0 devices due to FQBN mismatch, got %d", len(devices))
	}
}

func TestDeviceCatalogService_MissingDirectory(t *testing.T) {
	tempDir := t.TempDir()
	missingDir := filepath.Join(tempDir, "non_existent")

	service := NewDeviceCatalogService()
	service.roots = []string{missingDir} // Inject missing dir

	devices := service.ListAll()
	if len(devices) != 0 {
		t.Fatalf("expected 0 devices due to missing directory, got %d", len(devices))
	}
}
