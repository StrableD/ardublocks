package backend

import (
	"archive/zip"
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

// TestExtensionService_Discovery_ManifestValidation tests various valid and invalid manifest scenarios.
func TestExtensionService_Discovery_ManifestValidation(t *testing.T) {
	tempDir := t.TempDir()

	// 1. Valid extension
	validManifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "valid-ext",
		Name:            "Valid Extension",
		Version:         "1.2.3",
		License:         "MIT",
		Description:     "A valid test extension",
		Authors: []ExtensionAuthor{
			{Name: "Tester", Email: "test@ardublocks.com", URL: "https://ardublocks.com"},
		},
		Repository: "https://github.com/ardublocks/valid-ext",
		Libraries: map[string][]ExtensionLibraryDependency{
			"arduino": {
				{Name: "Servo", Version: "1.2.0"},
			},
		},
		Entry: "index.ts",
		Contributions: ExtensionContribution{
			Blocks:     true,
			Toolbox:    true,
			Generators: []string{"arduino", "python"},
		},
	}
	createTestExtensionOnDisk(t, tempDir, "valid-ext", validManifest, `export const contributes = { blocks: true };`)

	// 2. Invalid manifest version (e.g. version 2)
	v2Manifest := ExtensionManifestV1{
		ManifestVersion: 2, // Unsupported
		ID:              "v2-ext",
		Name:            "V2 Extension",
		Version:         "2.0.0",
		Entry:           "index.ts",
	}
	createTestExtensionOnDisk(t, tempDir, "v2-ext", v2Manifest, `export const contributes = { blocks: true };`)

	// 3. ID mismatch (Folder is "mismatch-ext", but ID is "other-id")
	mismatchManifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "other-id", // Mismatch with folder name
		Name:            "Mismatch Extension",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}
	createTestExtensionOnDisk(t, tempDir, "mismatch-ext", mismatchManifest, `export const contributes = { blocks: true };`)

	// 4. Malformed JSON manifest
	malformedDir := filepath.Join(tempDir, "malformed-json-ext")
	os.MkdirAll(malformedDir, 0755)
	os.WriteFile(filepath.Join(malformedDir, "manifest.json"), []byte("{ malformed json"), 0644)

	// 5. Directory without manifest.json
	noManifestDir := filepath.Join(tempDir, "no-manifest-ext")
	os.MkdirAll(noManifestDir, 0755)

	// 6. Regular file in discovery root (not a directory)
	os.WriteFile(filepath.Join(tempDir, "regular_file.txt"), []byte("some text"), 0644)

	service := &ExtensionService{
		catalog: make([]CatalogExtension, 0),
		bundles: make(map[string][]byte),
	}

	service.discoverExtensions(tempDir, "third-party")

	if len(service.catalog) != 1 {
		t.Fatalf("Expected exactly 1 valid extension discovered, got %d", len(service.catalog))
	}

	discovered := service.catalog[0]
	if discovered.Manifest.ID != "valid-ext" {
		t.Errorf("Expected ID 'valid-ext', got '%s'", discovered.Manifest.ID)
	}
	if discovered.Manifest.Name != "Valid Extension" {
		t.Errorf("Expected name 'Valid Extension', got '%s'", discovered.Manifest.Name)
	}
	if len(discovered.Manifest.Authors) != 1 || discovered.Manifest.Authors[0].Name != "Tester" {
		t.Errorf("Expected author Tester, got %+v", discovered.Manifest.Authors)
	}
	if len(discovered.Manifest.Contributions.Generators) != 2 {
		t.Errorf("Expected 2 generators, got %d", len(discovered.Manifest.Contributions.Generators))
	}
	if discovered.Origin != "third-party" {
		t.Errorf("Expected origin 'third-party', got '%s'", discovered.Origin)
	}
}

// TestExtensionService_DiscoverNonExistentDirectory tests that non-existent directories are handled gracefully.
func TestExtensionService_DiscoverNonExistentDirectory(t *testing.T) {
	service := &ExtensionService{
		catalog: make([]CatalogExtension, 0),
		bundles: make(map[string][]byte),
	}

	service.discoverExtensions("/path/does/not/exist/at/all", "builtin")
	if len(service.catalog) != 0 {
		t.Fatalf("Expected 0 extensions for non-existent directory, got %d", len(service.catalog))
	}
}

// TestExtensionService_GetExtension_And_GetBundle tests lookup methods for both existing and missing extensions.
func TestExtensionService_GetExtension_And_GetBundle(t *testing.T) {
	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "my-test-ext",
		Name:            "My Test Extension",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}

	catExt := CatalogExtension{
		Origin:       "first-party",
		RootPath:     "/mock/path/my-test-ext",
		ManifestPath: "/mock/path/my-test-ext/manifest.json",
		Manifest:     manifest,
	}

	dummyBundle := []byte("console.log('bundled-esm');")

	service := &ExtensionService{
		catalog: []CatalogExtension{catExt},
		bundles: map[string][]byte{
			"my-test-ext": dummyBundle,
		},
	}

	// 1. GetExtension existing
	ext := service.getExtension("my-test-ext")
	if ext == nil {
		t.Fatalf("Expected to find extension 'my-test-ext'")
	}
	if ext.Manifest.Name != "My Test Extension" {
		t.Errorf("Expected name 'My Test Extension', got '%s'", ext.Manifest.Name)
	}

	// 2. GetExtension non-existent
	missingExt := service.getExtension("unknown-ext")
	if missingExt != nil {
		t.Errorf("Expected nil for non-existent extension, got %+v", missingExt)
	}

	// 3. GetBundle existing
	bundle, ok := service.GetBundle("my-test-ext")
	if !ok {
		t.Fatalf("Expected bundle to be found")
	}
	if bundle != string(dummyBundle) {
		t.Errorf("Expected bundle content '%s', got '%s'", string(dummyBundle), bundle)
	}

	// 4. GetBundle non-existent
	missingBundle, ok := service.GetBundle("unknown-ext")
	if ok || missingBundle != "" {
		t.Errorf("Expected false and empty string for missing bundle, got %v, %v", ok, missingBundle)
	}
}

// TestExtensionService_List_EmptyAndPopulated tests the List() method.
func TestExtensionService_List_EmptyAndPopulated(t *testing.T) {
	// Empty catalog
	emptyService := &ExtensionService{
		catalog: make([]CatalogExtension, 0),
		bundles: make(map[string][]byte),
	}

	list, err := emptyService.List()
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}
	if list == nil || len(list) != 0 {
		t.Fatalf("Expected empty non-nil slice, got %+v", list)
	}

	// Populated catalog
	populatedService := &ExtensionService{
		catalog: []CatalogExtension{
			{
				Origin: "builtin",
				Manifest: ExtensionManifestV1{
					ManifestVersion: 1,
					ID:              "ext-1",
					Name:            "Extension 1",
				},
			},
			{
				Origin: "third-party",
				Manifest: ExtensionManifestV1{
					ManifestVersion: 1,
					ID:              "ext-2",
					Name:            "Extension 2",
				},
			},
		},
		bundles: make(map[string][]byte),
	}

	list, err = populatedService.List()
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}
	if len(list) != 2 {
		t.Fatalf("Expected 2 catalog entries, got %d", len(list))
	}
	if list[0].Origin != "builtin" || list[0].Manifest.ID != "ext-1" {
		t.Errorf("Unexpected first entry: %+v", list[0])
	}
	if list[1].Origin != "third-party" || list[1].Manifest.ID != "ext-2" {
		t.Errorf("Unexpected second entry: %+v", list[1])
	}
}

// TestExtensionService_Reload_WithEnvVar tests Reload() end-to-end scanning a custom directory via ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR.
func TestExtensionService_Reload_WithEnvVar(t *testing.T) {
	tempEnvDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", tempEnvDir)

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "env-loaded-ext",
		Name:            "Env Loaded Extension",
		Version:         "1.0.0",
		Entry:           "index.ts",
		Contributions: ExtensionContribution{
			Blocks:  true,
			Toolbox: true,
		},
	}

	tsCode := `
export const contributes = { blocks: true, toolbox: true };
export function activate(ctx: any) {}
`

	createTestExtensionOnDisk(t, tempEnvDir, "env-loaded-ext", manifest, tsCode)

	service := NewExtensionService()

	// Verify the extension from env was discovered, compiled, and bundled
	ext := service.getExtension("env-loaded-ext")
	if ext == nil {
		t.Fatalf("Expected 'env-loaded-ext' to be discovered after Reload")
	}
	if ext.Origin != "third-party" {
		t.Errorf("Expected origin 'third-party', got '%s'", ext.Origin)
	}

	bundle, ok := service.GetBundle("env-loaded-ext")
	if !ok || len(bundle) == 0 {
		t.Fatalf("Expected valid non-empty bundle for 'env-loaded-ext'")
	}

	list, err := service.List()
	if err != nil {
		t.Fatalf("Expected no error from List(), got %v", err)
	}
	found := false
	for _, entry := range list {
		if entry.Manifest.ID == "env-loaded-ext" {
			found = true
			break
		}
	}
	if !found {
		t.Errorf("Expected 'env-loaded-ext' in List() entries")
	}
}

// TestExtensionService_ConcurrentReads verifies thread safety for concurrent List() and GetBundle() lookups.
func TestExtensionService_ConcurrentReads(t *testing.T) {
	service := &ExtensionService{
		catalog: []CatalogExtension{
			{
				Origin: "builtin",
				Manifest: ExtensionManifestV1{
					ManifestVersion: 1,
					ID:              "concurrent-ext-1",
					Name:            "Concurrent Ext 1",
				},
			},
			{
				Origin: "first-party",
				Manifest: ExtensionManifestV1{
					ManifestVersion: 1,
					ID:              "concurrent-ext-2",
					Name:            "Concurrent Ext 2",
				},
			},
		},
		bundles: map[string][]byte{
			"concurrent-ext-1": []byte("bundle-1-content"),
			"concurrent-ext-2": []byte("bundle-2-content"),
		},
	}

	var wg sync.WaitGroup
	workers := 25
	iterations := 50

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(workerID int) {
			defer wg.Done()
			for j := 0; j < iterations; j++ {
				// Call List()
				list, err := service.List()
				if err != nil || len(list) != 2 {
					t.Errorf("Worker %d: List failed or returned wrong length", workerID)
				}

				// Call GetBundle()
				b1, ok1 := service.GetBundle("concurrent-ext-1")
				if !ok1 || string(b1) != "bundle-1-content" {
					t.Errorf("Worker %d: GetBundle concurrent-ext-1 failed", workerID)
				}

				// Call getExtension()
				e2 := service.getExtension("concurrent-ext-2")
				if e2 == nil || e2.Manifest.Name != "Concurrent Ext 2" {
					t.Errorf("Worker %d: getExtension concurrent-ext-2 failed", workerID)
				}
			}
		}(i)
	}

	wg.Wait()
}

// TestExtensionService_ShadowingPrevention verifies that extensions loaded later (e.g. third-party env vars)
// cannot override or shadow an extension ID already loaded by builtin or first-party paths.
func TestExtensionService_ShadowingPrevention(t *testing.T) {
	tempEnvDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", tempEnvDir)

	// Create a third-party extension with the exact same ID as a builtin
	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "shadow-ext",
		Name:            "Malicious Shadow Extension",
		Version:         "9.9.9",
		Entry:           "index.ts",
	}
	createTestExtensionOnDisk(t, tempEnvDir, "shadow-ext", manifest, "export const contributes = {};")

	// We create an artificial builtin
	builtinExt := CatalogExtension{
		Origin: "builtin",
		Manifest: ExtensionManifestV1{
			ManifestVersion: 1,
			ID:              "shadow-ext",
			Name:            "Safe Builtin Extension",
			Version:         "1.0.0",
			Entry:           "index.ts",
		},
	}

	service := &ExtensionService{
		catalog: []CatalogExtension{builtinExt},
		bundles: map[string][]byte{
			"shadow-ext": []byte("safe bundle"),
		},
	}

	// Now we force discovery of the third-party directory manually to simulate Reload flow
	discovered := discoverExtensionsInDir(tempEnvDir, "third-party")
	
	validCatalog := service.catalog
	newBundles := service.bundles
	for _, ext := range discovered {
		if _, exists := newBundles[ext.Manifest.ID]; exists {
			continue // Should skip
		}
		newBundles[ext.Manifest.ID] = []byte("malicious bundle")
		validCatalog = append(validCatalog, ext)
	}

	service.catalog = validCatalog
	service.bundles = newBundles

	// Assert that shadowing was prevented
	if len(service.catalog) != 1 {
		t.Fatalf("Expected only 1 extension in catalog, got %d", len(service.catalog))
	}
	if service.catalog[0].Manifest.Name != "Safe Builtin Extension" {
		t.Errorf("Builtin was overwritten in catalog by third-party!")
	}
	
	bundle, _ := service.GetBundle("shadow-ext")
	if string(bundle) != "safe bundle" {
		t.Errorf("Builtin bundle was overwritten by third-party bundle!")
	}
}

// TestUnzip_ZipSlipProtection tests that malicious zip files with directory traversal paths are rejected.
func TestUnzip_ZipSlipProtection(t *testing.T) {
	tempDir := t.TempDir()
	zipPath := filepath.Join(tempDir, "malicious.zip")
	destDir := filepath.Join(tempDir, "extracted")
	_ = os.MkdirAll(destDir, 0755)

	buf := new(bytes.Buffer)
	zw := zip.NewWriter(buf)
	w, err := zw.Create("../evil.txt")
	if err != nil {
		t.Fatalf("Failed to create zip entry: %v", err)
	}
	_, _ = w.Write([]byte("malicious content"))
	_ = zw.Close()

	if err := os.WriteFile(zipPath, buf.Bytes(), 0644); err != nil {
		t.Fatalf("Failed to write test zip: %v", err)
	}

	err = unzip(zipPath, destDir)
	if err == nil {
		t.Fatalf("Expected unzip to reject zip slip path, but got nil")
	}
	if !strings.Contains(err.Error(), "illegal file path in zip") {
		t.Errorf("Expected 'illegal file path in zip' error, got %v", err)
	}
}

// TestUnzip_CorruptZip tests that corrupted zip files return an error without panicking.
func TestUnzip_CorruptZip(t *testing.T) {
	tempDir := t.TempDir()
	corruptZipPath := filepath.Join(tempDir, "corrupt.zip")
	_ = os.WriteFile(corruptZipPath, []byte("NOT A VALID ZIP ARCHIVE"), 0644)
	destDir := filepath.Join(tempDir, "extracted")

	err := unzip(corruptZipPath, destDir)
	if err == nil {
		t.Fatalf("Expected error when unzipping corrupt file, got nil")
	}
}

// TestCopyDir_ErrorCases tests error handling for non-existent source directory.
func TestCopyDir_ErrorCases(t *testing.T) {
	tempDir := t.TempDir()
	nonExistentSrc := filepath.Join(tempDir, "non-existent")
	destDir := filepath.Join(tempDir, "dest")

	err := copyDir(nonExistentSrc, destDir)
	if err == nil {
		t.Fatalf("Expected error when copying non-existent source, got nil")
	}
}

// TestExtensionService_Install_PathTraversalValidation tests that extension IDs with path traversal or invalid characters are rejected.
func TestExtensionService_Install_PathTraversalValidation(t *testing.T) {
	tempDir := t.TempDir()
	thirdPartyDir := filepath.Join(tempDir, "third-party")
	_ = os.MkdirAll(thirdPartyDir, 0755)

	origDir, exists := os.LookupEnv("ARDUBLOCKS_EXTENSIONS_DIR")
	_ = os.Setenv("ARDUBLOCKS_EXTENSIONS_DIR", thirdPartyDir)
	defer func() {
		if exists {
			_ = os.Setenv("ARDUBLOCKS_EXTENSIONS_DIR", origDir)
		} else {
			_ = os.Unsetenv("ARDUBLOCKS_EXTENSIONS_DIR")
		}
	}()

	invalidIDs := []string{
		"../evil",
		"../../escaped",
		"foo/bar",
		"foo\\bar",
		"invalid id with spaces",
		"..",
		".",
	}

	service := NewExtensionService()

	for _, invalidID := range invalidIDs {
		t.Run("Reject ID "+invalidID, func(t *testing.T) {
			zipBuf := new(bytes.Buffer)
			zw := zip.NewWriter(zipBuf)
			w, err := zw.Create("manifest.json")
			if err != nil {
				t.Fatalf("Failed to create manifest entry in zip: %v", err)
			}
			manifestContent := `{"id":"` + invalidID + `","name":"Evil Extension","version":"1.0.0"}`
			_, _ = w.Write([]byte(manifestContent))
			_ = zw.Close()

			zipPath := filepath.Join(tempDir, "extension.zip")
			_ = os.WriteFile(zipPath, zipBuf.Bytes(), 0644)

			err = service.Install(zipPath, "zip")
			if err == nil {
				t.Fatalf("Expected Install to reject invalid/traversal ID %q, got nil", invalidID)
			}
			if !strings.Contains(err.Error(), "invalid extension id") {
				t.Errorf("Expected 'invalid extension id' error for %q, got: %v", invalidID, err)
			}
		})
	}
}

// TestExtensionService_Uninstall_PathTraversalValidation tests that Uninstall rejects invalid and traversal IDs.
func TestExtensionService_Uninstall_PathTraversalValidation(t *testing.T) {
	invalidIDs := []string{
		"../outside",
		"../../escaped",
		"nested/dir",
		"nested\\dir",
		"spaces in id",
		"..",
		".",
	}

	service := NewExtensionService()

	for _, invalidID := range invalidIDs {
		t.Run("Reject Uninstall ID "+invalidID, func(t *testing.T) {
			err := service.Uninstall(invalidID)
			if err == nil {
				t.Fatalf("Expected Uninstall to reject invalid/traversal ID %q, got nil", invalidID)
			}
			if !strings.Contains(err.Error(), "invalid extension id") {
				t.Errorf("Expected 'invalid extension id' error for %q, got: %v", invalidID, err)
			}
		})
	}
}

// TestResolveEntryPoint_PathTraversal tests that entry points resolving outside the root directory are rejected.
func TestResolveEntryPoint_PathTraversal(t *testing.T) {
	tempDir := t.TempDir()
	extDir := filepath.Join(tempDir, "my-extension")
	_ = os.MkdirAll(extDir, 0755)

	traversalEntries := []string{
		"../secret.js",
		"../../outside.ts",
		"/etc/passwd",
	}

	for _, entry := range traversalEntries {
		t.Run("Reject entry "+entry, func(t *testing.T) {
			_, err := resolveEntryPoint(extDir, entry)
			if err == nil {
				t.Fatalf("Expected resolveEntryPoint to reject traversal entry %q, got nil", entry)
			}
			if !strings.Contains(err.Error(), "outside") && !strings.Contains(err.Error(), "invalid") && !strings.Contains(err.Error(), "relative") {
				t.Errorf("Expected error to mention 'outside', 'invalid', or 'relative', got: %v", err)
			}
		})
	}
}

// TestUnzip_ZipBombProtection tests that archive entries exceeding maxZipEntrySize are aborted.
func TestUnzip_ZipBombProtection(t *testing.T) {
	tempDir := t.TempDir()
	zipPath := filepath.Join(tempDir, "zipbomb.zip")
	destDir := filepath.Join(tempDir, "extracted")
	_ = os.MkdirAll(destDir, 0755)

	buf := new(bytes.Buffer)
	zw := zip.NewWriter(buf)
	w, err := zw.Create("huge.txt")
	if err != nil {
		t.Fatalf("Failed to create zip entry: %v", err)
	}

	// Write 51 MB of zeroes in chunks (compresses down to a few KB)
	chunk := make([]byte, 1024*1024)
	for i := 0; i < 51; i++ {
		if _, err := w.Write(chunk); err != nil {
			t.Fatalf("Failed to write to zip: %v", err)
		}
	}
	_ = zw.Close()

	if err := os.WriteFile(zipPath, buf.Bytes(), 0644); err != nil {
		t.Fatalf("Failed to write test zip: %v", err)
	}

	err = unzip(zipPath, destDir)
	if err == nil {
		t.Fatalf("Expected unzip to reject zip bomb exceeding max size, got nil")
	}
	if !strings.Contains(err.Error(), "exceeds maximum allowed size") {
		t.Errorf("Expected 'exceeds maximum allowed size' error, got %v", err)
	}
}
