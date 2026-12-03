package backend

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

// createTestZip creates an in-memory zip archive containing the given files.
func createTestZip(t *testing.T, files map[string][]byte) []byte {
	t.Helper()
	buf := new(bytes.Buffer)
	zw := zip.NewWriter(buf)

	for name, content := range files {
		f, err := zw.Create(name)
		if err != nil {
			t.Fatalf("failed to create zip file entry %s: %v", name, err)
		}
		if _, err := f.Write(content); err != nil {
			t.Fatalf("failed to write content to zip entry %s: %v", name, err)
		}
	}

	if err := zw.Close(); err != nil {
		t.Fatalf("failed to close zip writer: %v", err)
	}
	return buf.Bytes()
}

// TestExtensionService_Install_Local tests installing an extension from a local directory.
func TestExtensionService_Install_Local(t *testing.T) {
	thirdPartyDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", thirdPartyDir)

	srcDir := t.TempDir()
	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "local-ext",
		Name:            "Local Extension",
		Version:         "1.0.0",
		License:         "MIT",
		Entry:           "index.js",
	}
	manifestBytes, _ := json.Marshal(manifest)
	if err := os.WriteFile(filepath.Join(srcDir, "manifest.json"), manifestBytes, 0644); err != nil {
		t.Fatalf("failed to write manifest: %v", err)
	}
	if err := os.WriteFile(filepath.Join(srcDir, "index.js"), []byte("console.log('local');"), 0644); err != nil {
		t.Fatalf("failed to write index.js: %v", err)
	}

	service := NewExtensionService()
	if err := service.Install(srcDir, "local"); err != nil {
		t.Fatalf("Install(local) failed: %v", err)
	}

	// Verify target directory exists and files were copied
	targetDir := filepath.Join(thirdPartyDir, "local-ext")
	if _, err := os.Stat(filepath.Join(targetDir, "manifest.json")); err != nil {
		t.Errorf("expected installed manifest.json to exist: %v", err)
	}
	if _, err := os.Stat(filepath.Join(targetDir, "index.js")); err != nil {
		t.Errorf("expected installed index.js to exist: %v", err)
	}
}

// TestExtensionService_Install_Zip tests installing an extension from a zip archive.
func TestExtensionService_Install_Zip(t *testing.T) {
	thirdPartyDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", thirdPartyDir)

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "zip-ext",
		Name:            "Zip Extension",
		Version:         "2.0.0",
		License:         "Apache-2.0",
		Entry:           "index.js",
	}
	manifestBytes, _ := json.Marshal(manifest)

	zipBytes := createTestZip(t, map[string][]byte{
		"manifest.json": manifestBytes,
		"index.js":      []byte("export default { name: 'zip' };"),
	})

	zipPath := filepath.Join(t.TempDir(), "extension.zip")
	if err := os.WriteFile(zipPath, zipBytes, 0644); err != nil {
		t.Fatalf("failed to write zip file: %v", err)
	}

	service := NewExtensionService()
	if err := service.Install(zipPath, "zip"); err != nil {
		t.Fatalf("Install(zip) failed: %v", err)
	}

	targetDir := filepath.Join(thirdPartyDir, "zip-ext")
	if _, err := os.Stat(filepath.Join(targetDir, "manifest.json")); err != nil {
		t.Errorf("expected installed manifest.json to exist in %s: %v", targetDir, err)
	}
}

// TestExtensionService_Install_ZipWithSubfolder tests installing from a zip with an archive root subfolder.
func TestExtensionService_Install_ZipWithSubfolder(t *testing.T) {
	thirdPartyDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", thirdPartyDir)

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "nested-ext",
		Name:            "Nested Zip Extension",
		Version:         "1.0.0",
		License:         "MIT",
		Entry:           "index.js",
	}
	manifestBytes, _ := json.Marshal(manifest)

	zipBytes := createTestZip(t, map[string][]byte{
		"nested-ext-main/manifest.json": manifestBytes,
		"nested-ext-main/index.js":      []byte("console.log('nested');"),
	})

	zipPath := filepath.Join(t.TempDir(), "nested.zip")
	if err := os.WriteFile(zipPath, zipBytes, 0644); err != nil {
		t.Fatalf("failed to write zip file: %v", err)
	}

	service := NewExtensionService()
	if err := service.Install(zipPath, "zip"); err != nil {
		t.Fatalf("Install(nested zip) failed: %v", err)
	}

	targetDir := filepath.Join(thirdPartyDir, "nested-ext")
	if _, err := os.Stat(filepath.Join(targetDir, "manifest.json")); err != nil {
		t.Errorf("expected nested manifest.json to be installed in %s: %v", targetDir, err)
	}
}

// TestExtensionService_Install_ZipSlipSecurity verifies that path traversal in zip archives is rejected.
func TestExtensionService_Install_ZipSlipSecurity(t *testing.T) {
	thirdPartyDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", thirdPartyDir)

	// Create a zip with illegal path traversal
	zipBytes := createTestZip(t, map[string][]byte{
		"manifest.json":      []byte(`{"id":"evil","name":"Evil","version":"1.0","manifestVersion":1,"license":"MIT","entry":"index.js"}`),
		"../escape_root.txt": []byte("malicious payload"),
	})

	zipPath := filepath.Join(t.TempDir(), "evil.zip")
	if err := os.WriteFile(zipPath, zipBytes, 0644); err != nil {
		t.Fatalf("failed to write evil zip: %v", err)
	}

	service := NewExtensionService()
	err := service.Install(zipPath, "zip")
	if err == nil {
		t.Fatalf("expected Install to reject zip with path traversal, but it succeeded")
	}
}

// TestExtensionService_Install_InvalidScenarios tests error handling for invalid sources or manifests.
func TestExtensionService_Install_InvalidScenarios(t *testing.T) {
	thirdPartyDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", thirdPartyDir)
	service := NewExtensionService()

	t.Run("Unsupported install type", func(t *testing.T) {
		err := service.Install("/some/path", "ftp")
		if err == nil {
			t.Errorf("expected error for unsupported install type 'ftp'")
		}
	})

	t.Run("Missing manifest in local dir", func(t *testing.T) {
		emptyDir := t.TempDir()
		err := service.Install(emptyDir, "local")
		if err == nil {
			t.Errorf("expected error when manifest.json is missing")
		}
	})

	t.Run("Manifest missing id", func(t *testing.T) {
		dir := t.TempDir()
		_ = os.WriteFile(filepath.Join(dir, "manifest.json"), []byte(`{"name":"No ID","manifestVersion":1}`), 0644)
		err := service.Install(dir, "local")
		if err == nil {
			t.Errorf("expected error when manifest is missing 'id'")
		}
	})

	t.Run("Corrupted manifest JSON", func(t *testing.T) {
		dir := t.TempDir()
		_ = os.WriteFile(filepath.Join(dir, "manifest.json"), []byte(`{invalid json`), 0644)
		err := service.Install(dir, "local")
		if err == nil {
			t.Errorf("expected error for corrupted manifest json")
		}
	})
}

// TestExtensionService_Uninstall verifies uninstalling existing and non-existent extensions.
func TestExtensionService_Uninstall(t *testing.T) {
	thirdPartyDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", thirdPartyDir)

	// Create a dummy installed extension directory
	extDir := filepath.Join(thirdPartyDir, "test-remove-ext")
	if err := os.MkdirAll(extDir, 0755); err != nil {
		t.Fatalf("failed to create ext dir: %v", err)
	}
	_ = os.WriteFile(filepath.Join(extDir, "manifest.json"), []byte(`{"id":"test-remove-ext","manifestVersion":1}`), 0644)

	service := NewExtensionService()

	t.Run("Uninstall existing extension", func(t *testing.T) {
		if err := service.Uninstall("test-remove-ext"); err != nil {
			t.Fatalf("Uninstall failed: %v", err)
		}
		if _, err := os.Stat(extDir); !os.IsNotExist(err) {
			t.Errorf("expected directory %s to be removed", extDir)
		}
	})

	t.Run("Uninstall non-existent extension returns error", func(t *testing.T) {
		err := service.Uninstall("unknown-never-installed-ext")
		if err == nil {
			t.Errorf("expected error when uninstalling non-existent extension")
		}
	})
}

func TestExtensionService_Install_Security(t *testing.T) {
	thirdPartyDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", thirdPartyDir)
	service := NewExtensionService()

	badSources := []string{
		"--upload-pack=evil",
		"-u evil",
		"file:///etc/passwd",
		"ext::sh -c id",
		"http://insecure.example/repo.git",
	}
	for _, src := range badSources {
		if err := service.Install(src, "git"); err == nil {
			t.Errorf("expected git source %q to be rejected", src)
		}
	}

	// Symlink in local directory must be rejected
	srcDir := t.TempDir()
	_ = os.WriteFile(filepath.Join(srcDir, "manifest.json"), []byte(`{"manifestVersion":1,"id":"sym-ext","name":"Sym","version":"1.0.0","license":"MIT","entry":"index.js"}`), 0644)
	if err := os.Symlink("/etc/passwd", filepath.Join(srcDir, "leak.txt")); err == nil {
		if err := service.Install(srcDir, "local"); err == nil {
			t.Errorf("expected local extension containing symlink to be rejected")
		}
	}
}
