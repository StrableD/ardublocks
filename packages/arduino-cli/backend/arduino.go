package backend

import (
	"context"
	"encoding/json"
	"log/slog"
	"os"
	"strings"
	"sync"

	"github.com/arduino/arduino-cli/commands"
	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

type ArduinoService struct {
	srv      rpc.ArduinoCoreServiceServer
	instance *rpc.Instance
	initMu   sync.Mutex

	monitorMu sync.Mutex
	monitor   *monitorStream
}

type MatchingBoard struct {
	Name string `json:"name"`
	Fqbn string `json:"fqbn"`
}

type BoardInfo struct {
	Port       *string           `json:"port"`
	HardwareId *string           `json:"hardware_id"`
	Protocol   *string           `json:"protocol"`
	Properties map[string]string `json:"properties"`
	Matching   []MatchingBoard   `json:"matching"`
}

type Board struct {
	Name string `json:"name"`
	Fqbn string `json:"fqbn"`
}

func configureAdditionalUrls(srv rpc.ArduinoCoreServiceServer) {
	defaultUrls := []string{
		"https://arduino.esp8266.com/stable/package_esp8266com_index.json",
		"https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json",
	}
	existing := os.Getenv("ARDUINO_BOARD_MANAGER_ADDITIONAL_URLS")
	for _, u := range defaultUrls {
		if !strings.Contains(existing, u) {
			if existing != "" {
				existing += "," + u
			} else {
				existing = u
			}
		}
	}
	_ = os.Setenv("ARDUINO_BOARD_MANAGER_ADDITIONAL_URLS", existing)

	if srv != nil {
		urlsJSON, err := json.Marshal(defaultUrls)
		if err == nil {
			_, err = srv.SettingsSetValue(context.Background(), &rpc.SettingsSetValueRequest{
				Key:          "board_manager.additional_urls",
				EncodedValue: string(urlsJSON),
				ValueFormat:  "json",
			})
			if err != nil {
				slog.Warn("Failed to set board_manager.additional_urls via SettingsSetValue", "error", err)
			}
		}
	}
}

func NewArduinoService() *ArduinoService {
	return &ArduinoService{
		srv: commands.NewArduinoCoreServer(),
	}
}

type dummyInitServer struct {
	rpc.ArduinoCoreService_InitServer
}

func (dummyInitServer) Send(*rpc.InitResponse) error { return nil }
func (dummyInitServer) Context() context.Context     { return context.Background() }

func (s *ArduinoService) Init() error {
	s.initMu.Lock()
	defer s.initMu.Unlock()

	configureAdditionalUrls(s.srv)

	ctx := context.Background()
	resp, err := s.srv.Create(ctx, &rpc.CreateRequest{})
	if err != nil {
		return err
	}
	s.instance = resp.Instance

	if err := s.srv.Init(&rpc.InitRequest{Instance: s.instance}, dummyInitServer{}); err != nil {
		return err
	}

	if err := s.srv.UpdateIndex(&rpc.UpdateIndexRequest{Instance: s.instance}, dummyUpdateIndexServer{}); err != nil {
		slog.Warn("Failed to update Arduino package index from network; proceeding offline with local packages", "error", err)
	}
	return nil
}

type dummyUpdateIndexServer struct {
	rpc.ArduinoCoreService_UpdateIndexServer
}

func (dummyUpdateIndexServer) Send(*rpc.UpdateIndexResponse) error { return nil }
func (dummyUpdateIndexServer) Context() context.Context            { return context.Background() }

func (s *ArduinoService) ensureInit() error {
	s.initMu.Lock()
	defer s.initMu.Unlock()

	if s.instance != nil {
		return nil
	}
	configureAdditionalUrls(s.srv)
	ctx := context.Background()
	resp, err := s.srv.Create(ctx, &rpc.CreateRequest{})
	if err != nil {
		return err
	}
	s.instance = resp.Instance

	if err := s.srv.Init(&rpc.InitRequest{Instance: s.instance}, dummyInitServer{}); err != nil {
		return err
	}

	if err := s.srv.UpdateIndex(&rpc.UpdateIndexRequest{Instance: s.instance}, dummyUpdateIndexServer{}); err != nil {
		slog.Warn("Failed to update Arduino package index from network; proceeding offline with local packages", "error", err)
	}
	return nil
}

func (s *ArduinoService) GetVersion() string {
	resp, err := s.srv.Version(context.Background(), &rpc.VersionRequest{})
	if err != nil || resp == nil {
		return "unknown"
	}
	return resp.Version
}

var systemPortScanner = scanSystemSerialPorts

func (s *ArduinoService) ListBoards() ([]BoardInfo, error) {
	if err := s.ensureInit(); err != nil {
		return nil, err
	}

	boards := make([]BoardInfo, 0)
	seenPorts := make(map[string]int)

	resp, err := s.srv.BoardList(context.Background(), &rpc.BoardListRequest{
		Instance:                      s.instance,
		Timeout:                       5000,
		SkipCloudApiForBoardDetection: true,
	})
	if err != nil {
		slog.Warn("BoardList gRPC call failed, continuing with system serial ports", "error", err)
	} else if resp != nil {
		for _, port := range resp.Ports {
			info := BoardInfo{
				Properties: make(map[string]string),
				Matching:   make([]MatchingBoard, 0),
			}

			if port.Port != nil {
				info.Port = &port.Port.Address
				info.HardwareId = &port.Port.HardwareId
				info.Protocol = &port.Port.Protocol
				if port.Port.Properties != nil {
					info.Properties = port.Port.Properties
				}
				if port.Port.Address != "" {
					seenPorts[port.Port.Address] = len(boards)
				}
			}

			for _, match := range port.MatchingBoards {
				info.Matching = append(info.Matching, MatchingBoard{
					Name: match.Name,
					Fqbn: match.Fqbn,
				})
			}

			boards = append(boards, info)
		}
	}

	// Merge native OS system serial ports
	systemPorts := systemPortScanner()
	for _, sysBoard := range systemPorts {
		if sysBoard.Port == nil || *sysBoard.Port == "" {
			continue
		}
		addr := *sysBoard.Port
		if idx, found := seenPorts[addr]; found {
			if boards[idx].HardwareId == nil && sysBoard.HardwareId != nil {
				boards[idx].HardwareId = sysBoard.HardwareId
			}
			for k, v := range sysBoard.Properties {
				if _, ok := boards[idx].Properties[k]; !ok {
					boards[idx].Properties[k] = v
				}
			}
			if len(boards[idx].Matching) == 0 && len(sysBoard.Matching) > 0 {
				boards[idx].Matching = append(boards[idx].Matching, sysBoard.Matching...)
			}
		} else {
			seenPorts[addr] = len(boards)
			boards = append(boards, sysBoard)
		}
	}

	slog.Info("Discovered boards and serial ports", "count", len(boards))
	return boards, nil
}

func (s *ArduinoService) ListInstalledDevices() ([]Board, error) {
	if err := s.ensureInit(); err != nil {
		return nil, err
	}

	resp, err := s.srv.BoardListAll(context.Background(), &rpc.BoardListAllRequest{
		Instance: s.instance,
	})
	if err != nil {
		return nil, err
	}

	boards := make([]Board, 0)
	for _, board := range resp.Boards {
		boards = append(boards, Board{
			Name: board.Name,
			Fqbn: board.Fqbn,
		})
	}

	return boards, nil
}
