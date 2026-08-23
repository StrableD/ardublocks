package backend

import (
	"context"
	"errors"
	"fmt"
	"io"
	"strconv"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
	"github.com/wailsapp/wails/v3/pkg/application"
	"google.golang.org/grpc"
)

type monitorStream struct {
	grpc.ServerStream
	reqChan chan *rpc.MonitorRequest
	ctx     context.Context
	cancel  context.CancelFunc
}

func newMonitorStream() *monitorStream {
	ctx, cancel := context.WithCancel(context.Background())
	return &monitorStream{
		reqChan: make(chan *rpc.MonitorRequest, 100),
		ctx:     ctx,
		cancel:  cancel,
	}
}

func (m *monitorStream) Recv() (*rpc.MonitorRequest, error) {
	select {
	case <-m.ctx.Done():
		return nil, io.EOF
	case req, ok := <-m.reqChan:
		if !ok {
			return nil, io.EOF
		}
		return req, nil
	}
}

func (m *monitorStream) Send(res *rpc.MonitorResponse) error {
	if rx := res.GetRxData(); rx != nil {
		app := application.Get()
		if app != nil {
			app.Event.Emit("serial-data", string(rx))
		}
	} else if errRes := res.GetError(); errRes != "" {
		fmt.Printf("Serial Monitor Error: %s\n", errRes)
	}
	return nil
}

func (m *monitorStream) Context() context.Context {
	return m.ctx
}

func (s *ArduinoService) OpenSerial(port string, baudRate int) error {
	if err := s.ensureInit(); err != nil {
		return err
	}

	s.monitorMu.Lock()
	defer s.monitorMu.Unlock()

	if s.monitor != nil {
		return errors.New("serial monitor is already open")
	}

	stream := newMonitorStream()
	s.monitor = stream

	go func() {
		// Run monitor blocking
		err := s.srv.Monitor(stream)
		if err != nil {
			fmt.Printf("Monitor ended with error: %v\n", err)
		}
		s.monitorMu.Lock()
		if s.monitor == stream {
			s.monitor = nil
		}
		s.monitorMu.Unlock()
		stream.cancel()
	}()

	// Send open request
	req := &rpc.MonitorRequest{
		Message: &rpc.MonitorRequest_OpenRequest{
			OpenRequest: &rpc.MonitorPortOpenRequest{
				Instance: s.instance,
				Port: &rpc.Port{
					Address:  port,
					Protocol: "serial",
				},
				PortConfiguration: &rpc.MonitorPortConfiguration{
					Settings: []*rpc.MonitorPortSetting{
						{SettingId: "baudrate", Value: strconv.Itoa(baudRate)},
					},
				},
			},
		},
	}

	stream.reqChan <- req
	return nil
}

func (s *ArduinoService) CloseSerial() error {
	s.monitorMu.Lock()
	defer s.monitorMu.Unlock()

	if s.monitor == nil {
		return errors.New("serial monitor is not open")
	}

	stream := s.monitor
	s.monitor = nil
	stream.cancel()

	req := &rpc.MonitorRequest{
		Message: &rpc.MonitorRequest_Close{
			Close: true,
		},
	}
	select {
	case stream.reqChan <- req:
	default:
	}
	return nil
}

func (s *ArduinoService) SendSerial(data string) error {
	s.monitorMu.Lock()
	defer s.monitorMu.Unlock()

	if s.monitor == nil {
		return errors.New("serial monitor is not open")
	}

	req := &rpc.MonitorRequest{
		Message: &rpc.MonitorRequest_TxData{
			TxData: []byte(data),
		},
	}
	select {
	case <-s.monitor.ctx.Done():
		return errors.New("serial monitor is closed")
	case s.monitor.reqChan <- req:
		return nil
	default:
		return errors.New("serial monitor buffer full")
	}
}

func (s *ArduinoService) IsSerialOpen() bool {
	s.monitorMu.Lock()
	defer s.monitorMu.Unlock()
	return s.monitor != nil
}

func (s *ArduinoService) UpdateBaudRate(baudRate int) error {
	s.monitorMu.Lock()
	defer s.monitorMu.Unlock()

	if s.monitor == nil {
		return errors.New("serial monitor is not open")
	}

	req := &rpc.MonitorRequest{
		Message: &rpc.MonitorRequest_UpdatedConfiguration{
			UpdatedConfiguration: &rpc.MonitorPortConfiguration{
				Settings: []*rpc.MonitorPortSetting{
					{SettingId: "baudrate", Value: strconv.Itoa(baudRate)},
				},
			},
		},
	}
	select {
	case <-s.monitor.ctx.Done():
		return errors.New("serial monitor is closed")
	case s.monitor.reqChan <- req:
		return nil
	default:
		return errors.New("serial monitor buffer full")
	}
}
