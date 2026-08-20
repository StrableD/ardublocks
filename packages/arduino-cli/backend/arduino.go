package backend

import (
	"context"

	"github.com/arduino/arduino-cli/commands"
	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

type ArduinoService struct {
	srv rpc.ArduinoCoreServiceServer
}

func NewArduinoService() *ArduinoService {
	return &ArduinoService{
		srv: commands.NewArduinoCoreServer(),
	}
}

func (s *ArduinoService) Init() error {
	// For the spike, we just initialize the basic service
	return nil
}

func (s *ArduinoService) GetVersion() string {
	resp, err := s.srv.Version(context.Background(), &rpc.VersionRequest{})
	if err != nil || resp == nil {
		return "unknown"
	}
	return resp.Version
}
