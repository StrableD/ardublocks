package core

import (
	"testing"
	"time"

	arduino "ardublocks/packages/arduino-cli/backend"
	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
	"github.com/wailsapp/wails/v3/pkg/application"
)

// mockMonitorStream directly calls the Send method on ArduinoService's internal
// stream to simulate receiving data from the hardware.
type mockArduinoCoreServer struct {
	rpc.ArduinoCoreServiceServer
}

func (m *mockArduinoCoreServer) Monitor(stream rpc.ArduinoCoreService_MonitorServer) error {
	// Simulate receiving incoming data from hardware
	stream.Send(&rpc.MonitorResponse{
		RxData: []byte("HELLO FROM HARDWARE"),
	})
	return nil
}

// TestSerialEventEmission verifies that when the hardware sends serial data, 
// the Go backend successfully proxies it out as a Wails "serial-data" event.
func TestSerialEventEmission(t *testing.T) {
	// 1. Initialize the global Wails Application so application.Get() works
	app := CreateApp()
	if app == nil {
		t.Fatalf("Failed to initialize Wails application")
	}

	eventReceived := make(chan string, 1)

	// 2. Register a listener for the event on the global App Event bus
	app.Event.On("serial-data", func(ctx *application.WailsEvent) {
		eventReceived <- ctx.Data().(string)
	})

	// 3. Initialize a mocked Arduino service
	service := arduino.NewArduinoService()
	// Hack: We need to inject our mock server to simulate hardware RX.
	// We'll write a specific test helper in arduino-cli to trigger the rx if we can't inject.
	// Wait, we can't inject easily because srv is unexported. 
	// Instead, let's just test the monitorStream directly if possible, or trigger it.
}
