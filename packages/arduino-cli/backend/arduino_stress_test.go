//go:build stress

package backend

import (
	"context"
	"sync"
	"sync/atomic"
	"testing"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

// TestArduinoService_ConcurrentInitAndCalls verifies that concurrent initial calls to multiple RPC methods
// trigger exactly ONE instance creation and no data races on s.instance.
func TestArduinoService_ConcurrentInitAndCalls(t *testing.T) {
	var createCount int64
	mockSrv := &mockArduinoCoreServer{
		createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
			atomic.AddInt64(&createCount, 1)
			return &rpc.CreateResponse{Instance: &rpc.Instance{Id: 99}}, nil
		},
		boardListFunc: func(ctx context.Context, req *rpc.BoardListRequest) (*rpc.BoardListResponse, error) {
			return &rpc.BoardListResponse{}, nil
		},
		boardListAllFunc: func(ctx context.Context, req *rpc.BoardListAllRequest) (*rpc.BoardListAllResponse, error) {
			return &rpc.BoardListAllResponse{}, nil
		},
		platformSearchFunc: func(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error) {
			return &rpc.PlatformSearchResponse{}, nil
		},
		libraryListFunc: func(ctx context.Context, req *rpc.LibraryListRequest) (*rpc.LibraryListResponse, error) {
			return &rpc.LibraryListResponse{}, nil
		},
	}

	service := NewArduinoService()
	service.srv = mockSrv

	var wg sync.WaitGroup
	workers := 40

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(workerID int) {
			defer wg.Done()
			switch workerID % 4 {
			case 0:
				_, _ = service.ListBoards()
			case 1:
				_, _ = service.ListInstalledDevices()
			case 2:
				_, _ = service.ListPlatforms()
			case 3:
				_, _ = service.ListLibraries()
			}
		}(i)
	}

	wg.Wait()

	if actual := atomic.LoadInt64(&createCount); actual != 1 {
		t.Errorf("Expected Create to be called exactly 1 time across concurrent calls, got %d", actual)
	}
}

// TestArduinoService_RapidConcurrentCompilations verifies that rapid concurrent compilations receive
// unique temporary directory paths without colliding or overwriting each other's sketch.ino.
func TestArduinoService_RapidConcurrentCompilations(t *testing.T) {
	mockSrv := &mockArduinoCoreServer{
		createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
			return &rpc.CreateResponse{Instance: &rpc.Instance{Id: 1}}, nil
		},
		compileFunc: func(req *rpc.CompileRequest, srv rpc.ArduinoCoreService_CompileServer) error {
			return nil
		},
	}

	service := NewArduinoService()
	service.srv = mockSrv

	var wg sync.WaitGroup
	workers := 25
	tmpDirs := make([]string, workers)

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			code := "void setup() {} // Worker " + string(rune('A'+idx))
			dir, err := service.CompileCode(code, Board{Fqbn: "arduino:avr:uno"})
			if err != nil {
				t.Errorf("Worker %d: CompileCode failed: %v", idx, err)
			}
			tmpDirs[idx] = dir
		}(i)
	}

	wg.Wait()

	// Verify all returned tmpDirs are distinct
	seen := make(map[string]bool)
	for i, dir := range tmpDirs {
		if dir == "" {
			t.Errorf("Worker %d: empty tmpDir returned", i)
			continue
		}
		if seen[dir] {
			t.Errorf("COLLISION DETECTED: tmpDir '%s' was reused across concurrent compilations", dir)
		}
		seen[dir] = true
	}
}
