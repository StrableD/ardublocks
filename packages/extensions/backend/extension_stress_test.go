//go:build stress

package backend

import (
	"sync"
	"testing"
)

// TestExtensionService_ConcurrentReloadAndAccess verifies thread-safe concurrent reads (GetBundle, List)
// while Reload() is executing in parallel.
func TestExtensionService_ConcurrentReloadAndAccess(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "stress-ext",
		Name:            "Stress Ext",
		Version:         "1.0.0",
		Entry:           "index.ts",
		Contributions: ExtensionContribution{
			Blocks: true,
		},
	}
	createTestExtensionOnDisk(t, tempDir, "stress-ext", manifest, `export const contributes = { blocks: true };`)

	t.Setenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR", tempDir)

	service := NewExtensionService()

	var wg sync.WaitGroup
	readers := 30
	reloaderCount := 5
	iterations := 30

	// Readers calling GetBundle and List
	for i := 0; i < readers; i++ {
		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			for j := 0; j < iterations; j++ {
				_, _ = service.List()
				_, _ = service.GetBundle("stress-ext")
				_ = service.getExtension("stress-ext")
			}
		}(i)
	}

	// Concurrent Reloaders
	for i := 0; i < reloaderCount; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := 0; j < 5; j++ {
				_ = service.Reload()
			}
		}()
	}

	wg.Wait()
}
