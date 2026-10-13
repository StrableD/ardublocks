//go:build stress

package backend

import (
	"context"
	"sync"
	"testing"
	"time"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

// TestArduinoService_Serial_ConcurrentCloseAndSend verifies no panic: send on closed channel occurs
// when CloseSerial is invoked concurrently with hundreds of SendSerial and UpdateBaudRate calls.
func TestArduinoService_Serial_ConcurrentCloseAndSend(t *testing.T) {
	mockSrv := &mockArduinoCoreServer{
		createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
			return &rpc.CreateResponse{Instance: &rpc.Instance{Id: 1}}, nil
		},
		monitorFunc: func(stream rpc.ArduinoCoreService_MonitorServer) error {
			for {
				req, err := stream.Recv()
				if err != nil {
					return nil
				}
				if req.GetClose() {
					return nil
				}
			}
		},
	}

	service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}

	for cycle := 0; cycle < 10; cycle++ {
		err := service.OpenSerial("/dev/ttyACM0", 115200)
		if err != nil {
			t.Fatalf("Cycle %d: OpenSerial failed: %v", cycle, err)
		}

		var wg sync.WaitGroup
		writers := 20
		operationsPerWriter := 50

		// Concurrent writers
		for w := 0; w < writers; w++ {
			wg.Add(1)
			go func() {
				defer wg.Done()
				for i := 0; i < operationsPerWriter; i++ {
					_ = service.SendSerial("ping data\n")
					_ = service.UpdateBaudRate(9600)
					_ = service.IsSerialOpen()
				}
			}()
		}

		// Concurrent closer after slight delay
		go func() {
			time.Sleep(2 * time.Millisecond)
			_ = service.CloseSerial()
		}()

		wg.Wait()
		_ = service.CloseSerial()
	}
}

// TestArduinoService_Serial_CloseOnSaturatedQueue verifies CloseSerial does not deadlock when reqChan is full.
func TestArduinoService_Serial_CloseOnSaturatedQueue(t *testing.T) {
	// Block reader from consuming
	readerBlocked := make(chan struct{})
	mockSrv := &mockArduinoCoreServer{
		createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
			return &rpc.CreateResponse{Instance: &rpc.Instance{Id: 1}}, nil
		},
		monitorFunc: func(stream rpc.ArduinoCoreService_MonitorServer) error {
			<-readerBlocked
			return nil
		},
	}

	service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
	err := service.OpenSerial("/dev/ttyACM0", 115200)
	if err != nil {
		t.Fatalf("OpenSerial failed: %v", err)
	}

	// Saturate buffer (capacity 100)
	for i := 0; i < 110; i++ {
		_ = service.SendSerial("burst packet")
	}

	closeDone := make(chan error, 1)
	go func() {
		closeDone <- service.CloseSerial()
	}()

	select {
	case err := <-closeDone:
		if err != nil {
			t.Errorf("Expected nil error from CloseSerial, got %v", err)
		}
	case <-time.After(500 * time.Millisecond):
		t.Fatalf("DEADLOCK DETECTED: CloseSerial did not complete within 500ms on full reqChan")
	}

	close(readerBlocked)
}
