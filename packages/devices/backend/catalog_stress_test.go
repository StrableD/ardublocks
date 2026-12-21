//go:build stress

package backend

import (
	"fmt"
	"sync"
	"testing"
)

// TestDeviceCatalogService_ConcurrentFreshInitAndReads verifies that simultaneous ListAll() and
// GetDeviceByFqbn() calls on a freshly instantiated service (no sequential pre-loading) do not
// trigger fatal map read/write races or return incomplete device definitions.
func TestDeviceCatalogService_ConcurrentFreshInitAndReads(t *testing.T) {
	tempDir := t.TempDir()

	boardCount := 10
	var expectedFqbns []string
	for i := 0; i < boardCount; i++ {
		fqbn := fmt.Sprintf("vendor:arch:board%d", i)
		expectedFqbns = append(expectedFqbns, fqbn)
		createDeviceDefinition(t, tempDir, Device{
			Fqbn: fqbn,
			Name: fmt.Sprintf("Board %d", i),
		})
	}

	// Instantiate fresh service with NO pre-loading
	service := NewDeviceCatalogService()
	service.roots = []string{tempDir}
	service.skipEmbedded = true

	var wg sync.WaitGroup
	workers := 30
	iterations := 40

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(workerID int) {
			defer wg.Done()
			for j := 0; j < iterations; j++ {
				if j%2 == 0 {
					devs := service.ListAll()
					if len(devs) != boardCount {
						t.Errorf("Worker %d: expected %d devices, got %d", workerID, boardCount, len(devs))
					}
				} else {
					targetFqbn := expectedFqbns[j%boardCount]
					dev := service.GetDeviceByFqbn(targetFqbn)
					if dev == nil || dev.Fqbn != targetFqbn {
						t.Errorf("Worker %d: expected device for '%s', got %+v", workerID, targetFqbn, dev)
					}
				}
			}
		}(i)
	}

	wg.Wait()
}
