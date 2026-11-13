package backend

import (
	"context"
	"errors"
	"io"
	"sync"
	"testing"
	"time"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
	"github.com/wailsapp/wails/v3/pkg/application"
)

// TestArduinoService_Serial_LifecycleAndState verifies state transitions, opening, sending,
// updating baud rate, closing, and proper error handling when closed/reopened.
func TestArduinoService_Serial_LifecycleAndState(t *testing.T) {
	t.Run("Initial state is closed", func(t *testing.T) {
		service := NewArduinoService()
		if service.IsSerialOpen() {
			t.Fatalf("Expected serial to be closed initially")
		}
	})

	t.Run("Operations on closed serial return errors", func(t *testing.T) {
		service := NewArduinoService()

		err := service.CloseSerial()
		if err == nil || err.Error() != "serial monitor is not open" {
			t.Errorf("Expected 'serial monitor is not open', got %v", err)
		}

		err = service.SendSerial("data")
		if err == nil || err.Error() != "serial monitor is not open" {
			t.Errorf("Expected 'serial monitor is not open', got %v", err)
		}

		err = service.UpdateBaudRate(115200)
		if err == nil || err.Error() != "serial monitor is not open" {
			t.Errorf("Expected 'serial monitor is not open', got %v", err)
		}
	})

	t.Run("OpenSerial succeeds and enqueues OpenRequest", func(t *testing.T) {
		var monitorStarted sync.WaitGroup
		monitorStarted.Add(1)

		mockSrv := &mockArduinoCoreServer{
			monitorFunc: func(stream rpc.ArduinoCoreService_MonitorServer) error {
				monitorStarted.Done()
				// Read until EOF
				for {
					req, err := stream.Recv()
					if err != nil {
						return err
					}
					if req.GetClose() {
						return nil
					}
				}
			},
		}

		service := &ArduinoService{
			srv:      mockSrv,
			instance: &rpc.Instance{Id: 1},
		}

		err := service.OpenSerial("/dev/ttyACM0", 115200)
		if err != nil {
			t.Fatalf("Expected no error from OpenSerial, got %v", err)
		}

		if !service.IsSerialOpen() {
			t.Fatalf("Expected serial to be open")
		}

		// Double open should fail
		err = service.OpenSerial("/dev/ttyACM0", 115200)
		if err == nil || err.Error() != "serial monitor is already open" {
			t.Errorf("Expected 'serial monitor is already open', got %v", err)
		}

		// Send serial data
		err = service.SendSerial("HELLO ARDUINO\n")
		if err != nil {
			t.Fatalf("Expected no error from SendSerial, got %v", err)
		}

		// Update baud rate
		err = service.UpdateBaudRate(9600)
		if err != nil {
			t.Fatalf("Expected no error from UpdateBaudRate, got %v", err)
		}

		// Close serial
		err = service.CloseSerial()
		if err != nil {
			t.Fatalf("Expected no error from CloseSerial, got %v", err)
		}

		if service.IsSerialOpen() {
			t.Fatalf("Expected serial to be closed after CloseSerial")
		}
	})

	t.Run("OpenSerial auto-initializes instance if nil", func(t *testing.T) {
		initCalled := false
		mockSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				initCalled = true
				return &rpc.CreateResponse{Instance: &rpc.Instance{Id: 7}}, nil
			},
			monitorFunc: func(stream rpc.ArduinoCoreService_MonitorServer) error {
				for {
					_, err := stream.Recv()
					if err != nil {
						return nil
					}
				}
			},
		}

		service := &ArduinoService{srv: mockSrv}
		err := service.OpenSerial("COM3", 9600)
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if !initCalled {
			t.Errorf("Expected Init to be called")
		}
		service.CloseSerial()
	})

	t.Run("OpenSerial propagates Init error", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				return nil, errors.New("cannot create instance")
			},
		}

		service := &ArduinoService{srv: mockSrv}
		err := service.OpenSerial("COM3", 9600)
		if err == nil {
			t.Fatalf("Expected error when Init fails, got nil")
		}
	})

	t.Run("Monitor goroutine exit unsets monitor reference", func(t *testing.T) {
		monitorExited := make(chan struct{})

		mockSrv := &mockArduinoCoreServer{
			monitorFunc: func(stream rpc.ArduinoCoreService_MonitorServer) error {
				// Immediately terminate monitor
				close(monitorExited)
				return errors.New("port disconnected")
			},
		}

		service := &ArduinoService{
			srv:      mockSrv,
			instance: &rpc.Instance{Id: 1},
		}

		err := service.OpenSerial("/dev/ttyUSB0", 9600)
		if err != nil {
			t.Fatalf("Expected no error from OpenSerial, got %v", err)
		}

		<-monitorExited
		// Allow background goroutine to execute cleanup
		time.Sleep(50 * time.Millisecond)

		if service.IsSerialOpen() {
			t.Errorf("Expected s.monitor to be reset to nil after monitor terminates")
		}
	})
}

// TestMonitorStream_Methods tests direct operations on the monitorStream bridge.
func TestMonitorStream_Methods(t *testing.T) {
	stream := newMonitorStream()

	// 1. Context check
	if stream.Context() == nil {
		t.Fatalf("Expected non-nil context from stream.Context()")
	}

	// 2. Enqueue and Recv request
	testReq := &rpc.MonitorRequest{
		Message: &rpc.MonitorRequest_TxData{
			TxData: []byte("ping"),
		},
	}
	stream.reqChan <- testReq

	recvReq, err := stream.Recv()
	if err != nil {
		t.Fatalf("Expected no error from Recv, got %v", err)
	}
	if string(recvReq.GetTxData()) != "ping" {
		t.Errorf("Expected TxData 'ping', got '%s'", string(recvReq.GetTxData()))
	}

	// 3. Send with RX data
	err = stream.Send(&rpc.MonitorResponse{
		Message: &rpc.MonitorResponse_RxData{
			RxData: []byte("pong\n"),
		},
	})
	if err != nil {
		t.Errorf("Expected no error from Send with RxData, got %v", err)
	}

	// 4. Send with Error string
	err = stream.Send(&rpc.MonitorResponse{
		Message: &rpc.MonitorResponse_Error{
			Error: "Buffer overrun warning",
		},
	})
	if err != nil {
		t.Errorf("Expected no error from Send with Error, got %v", err)
	}

	// 5. Cancel context and verify Recv returns io.EOF
	stream.cancel()
	_, err = stream.Recv()
	if err != io.EOF {
		t.Errorf("Expected io.EOF after context cancellation, got %v", err)
	}
}

// TestArduinoService_Serial_ConcurrentOperations tests concurrent SendSerial, IsSerialOpen, and UpdateBaudRate.
func TestArduinoService_Serial_ConcurrentOperations(t *testing.T) {
	mockSrv := &mockArduinoCoreServer{
		monitorFunc: func(stream rpc.ArduinoCoreService_MonitorServer) error {
			for {
				req, err := stream.Recv()
				if err != nil {
					return err
				}
				if req.GetClose() {
					return nil
				}
			}
		},
	}

	service := &ArduinoService{
		srv:      mockSrv,
		instance: &rpc.Instance{Id: 1},
	}

	err := service.OpenSerial("/dev/ttyACM0", 115200)
	if err != nil {
		t.Fatalf("Failed to open serial: %v", err)
	}

	var wg sync.WaitGroup
	workers := 10
	iterations := 50

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(workerID int) {
			defer wg.Done()
			for j := 0; j < iterations; j++ {
				// Concurrent IsSerialOpen
				_ = service.IsSerialOpen()

				// Concurrent SendSerial (only when open)
				if service.IsSerialOpen() {
					_ = service.SendSerial("concurrent packet\n")
				}

				// Concurrent UpdateBaudRate
				if j%10 == 0 && service.IsSerialOpen() {
					_ = service.UpdateBaudRate(9600 + j*100)
				}
			}
		}(i)
	}

	wg.Wait()

	err = service.CloseSerial()
	if err != nil {
		t.Fatalf("Expected clean CloseSerial, got %v", err)
	}
}

// TestArduinoService_Serial_WailsEventEmission verifies that incoming serial data 
// from the hardware daemon successfully triggers a "serial-data" Wails event.
func TestArduinoService_Serial_WailsEventEmission(t *testing.T) {
	// Initialize a dummy Wails app so application.Get() works in the background
	app := application.New(application.Options{
		Name: "test-app",
	})
	
	if application.Get() == nil {
		t.Fatalf("Wails application singleton was not set")
	}

	eventReceived := make(chan string, 1)

	// Subscribe to the global event bus
	app.Event.On("serial-data", func(ctx *application.CustomEvent) {
		eventReceived <- ctx.Data.(string)
	})

	var wg sync.WaitGroup
	wg.Add(1)

	mockSrv := &mockArduinoCoreServer{
		monitorFunc: func(stream rpc.ArduinoCoreService_MonitorServer) error {
			// Simulate hardware sending data
			stream.Send(&rpc.MonitorResponse{
				Message: &rpc.MonitorResponse_RxData{
					RxData: []byte("TEST PAYLOAD FROM HARDWARE"),
				},
			})
			wg.Done()
			<-stream.Context().Done() // Wait for test to close stream
			return nil
		},
	}

	service := &ArduinoService{
		srv:      mockSrv,
		instance: &rpc.Instance{Id: 1},
	}

	err := service.OpenSerial("/dev/ttyACM0", 9600)
	if err != nil {
		t.Fatalf("Failed to open serial: %v", err)
	}
	defer service.CloseSerial()

	wg.Wait() // Wait for mock server to send the data

	select {
	case data := <-eventReceived:
		if data != "TEST PAYLOAD FROM HARDWARE" {
			t.Errorf("Expected event payload 'TEST PAYLOAD FROM HARDWARE', got '%s'", data)
		}
	case <-time.After(2 * time.Second):
		t.Fatalf("Timeout waiting for Wails 'serial-data' event to be emitted")
	}
}
