package backend

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestExtensionService_Discovery(t *testing.T) {
	tmpDir := t.TempDir()
	extDir := filepath.Join(tmpDir, "test-extension")
	os.MkdirAll(extDir, 0755)

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "test-extension",
		Name:            "Test Extension",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}

	manifestBytes, _ := json.Marshal(manifest)
	os.WriteFile(filepath.Join(extDir, "manifest.json"), manifestBytes, 0644)

	service := &ExtensionService{
		catalog: make([]CatalogExtension, 0),
	}
	service.discoverExtensions(tmpDir, "third-party")

	if len(service.catalog) != 1 {
		t.Fatalf("Expected 1 extension, got %d", len(service.catalog))
	}

	ext := service.catalog[0]
	if ext.Manifest.ID != "test-extension" {
		t.Errorf("Expected ID 'test-extension', got '%s'", ext.Manifest.ID)
	}
}

func TestExtensionService_ListReload(t *testing.T) {
	service := NewExtensionService()
	list, err := service.List()
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}
	if list == nil {
		t.Fatalf("Expected list to not be nil")
	}

	err = service.Reload()
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}
}
