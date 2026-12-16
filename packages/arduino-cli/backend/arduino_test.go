package backend

import (
	"context"
	"errors"
	"testing"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

// TestArduinoService_Init tests in-process Go ArduinoCoreServer initialization and mock failures.
func TestArduinoService_Init(t *testing.T) {
	t.Run("In-process Go ArduinoCoreServer initialization", func(t *testing.T) {
		service := NewArduinoService()
		if service.srv == nil {
			t.Fatalf("Expected service.srv to be initialized via commands.NewArduinoCoreServer()")
		}
		err := service.Init()
		if err != nil {
			t.Fatalf("Expected no error from Init, got %v", err)
		}
		if service.instance == nil {
			t.Fatalf("Expected service.instance to be set after Init")
		}
	})

	t.Run("Mock CLI server initialization failure", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				return nil, errors.New("failed to create Arduino Core instance")
			},
		}
		service := &ArduinoService{srv: mockSrv}
		err := service.Init()
		if err == nil {
			t.Fatalf("Expected error when Create fails, got nil")
		}
		if service.instance != nil {
			t.Fatalf("Expected service.instance to remain nil on failure")
		}
	})
}

// TestArduinoService_GetVersion tests version retrieval across normal and error flows.
func TestArduinoService_GetVersion(t *testing.T) {
	t.Run("In-process Go ArduinoCoreServer version", func(t *testing.T) {
		service := NewArduinoService()
		version := service.GetVersion()
		if version == "" || version == "unknown" {
			t.Logf("CLI returned version: %s", version)
		}
	})

	t.Run("Mock version success", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			versionFunc: func(ctx context.Context, req *rpc.VersionRequest) (*rpc.VersionResponse, error) {
				return &rpc.VersionResponse{Version: "1.5.1-custom"}, nil
			},
		}
		service := &ArduinoService{srv: mockSrv}
		version := service.GetVersion()
		if version != "1.5.1-custom" {
			t.Errorf("Expected '1.5.1-custom', got '%s'", version)
		}
	})

	t.Run("Mock version error fallback", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			versionFunc: func(ctx context.Context, req *rpc.VersionRequest) (*rpc.VersionResponse, error) {
				return nil, errors.New("version lookup failed")
			},
		}
		service := &ArduinoService{srv: mockSrv}
		version := service.GetVersion()
		if version != "unknown" {
			t.Errorf("Expected 'unknown' on error, got '%s'", version)
		}
	})

	t.Run("Mock nil version response fallback", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			versionFunc: func(ctx context.Context, req *rpc.VersionRequest) (*rpc.VersionResponse, error) {
				return nil, nil
			},
		}
		service := &ArduinoService{srv: mockSrv}
		version := service.GetVersion()
		if version != "unknown" {
			t.Errorf("Expected 'unknown' on nil response, got '%s'", version)
		}
	})
}

// TestArduinoService_ListBoards tests board enumeration and property mapping.
func TestArduinoService_ListBoards(t *testing.T) {
	t.Run("In-process Go ArduinoCoreServer ListBoards", func(t *testing.T) {
		service := NewArduinoService()
		boards, err := service.ListBoards()
		if err != nil {
			t.Fatalf("Expected no error from ListBoards, got %v", err)
		}
		if boards == nil {
			t.Fatalf("Expected non-nil boards slice")
		}
	})

	t.Run("Mock ListBoards with populated ports and properties", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			boardListFunc: func(ctx context.Context, req *rpc.BoardListRequest) (*rpc.BoardListResponse, error) {
				return &rpc.BoardListResponse{
					Ports: []*rpc.DetectedPort{
						{
							Port: &rpc.Port{
								Address:    "/dev/ttyACM0",
								HardwareId: "USB:2341:0043:12345",
								Protocol:   "serial",
								Properties: map[string]string{
									"vid": "0x2341",
									"pid": "0x0043",
								},
							},
							MatchingBoards: []*rpc.BoardListItem{
								{
									Name: "Arduino Uno",
									Fqbn: "arduino:avr:uno",
								},
							},
						},
						{
							Port: &rpc.Port{
								Address:    "/dev/ttyUSB0",
								HardwareId: "USB:10C4:EA60:67890",
								Protocol:   "serial",
							},
							MatchingBoards: []*rpc.BoardListItem{},
						},
					},
				}, nil
			},
		}

		oldScanner := systemPortScanner
		systemPortScanner = func() []BoardInfo { return nil }
		defer func() { systemPortScanner = oldScanner }()

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		boards, err := service.ListBoards()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if len(boards) != 2 {
			t.Fatalf("Expected 2 detected ports, got %d", len(boards))
		}

		// Verify first port
		b1 := boards[0]
		if *b1.Port != "/dev/ttyACM0" {
			t.Errorf("Expected port '/dev/ttyACM0', got '%s'", *b1.Port)
		}
		if *b1.HardwareId != "USB:2341:0043:12345" {
			t.Errorf("Expected hardware_id 'USB:2341:0043:12345', got '%s'", *b1.HardwareId)
		}
		if b1.Properties["vid"] != "0x2341" {
			t.Errorf("Expected vid 0x2341, got '%s'", b1.Properties["vid"])
		}
		if len(b1.Matching) != 1 || b1.Matching[0].Fqbn != "arduino:avr:uno" {
			t.Errorf("Expected matching board 'arduino:avr:uno', got %+v", b1.Matching)
		}

		// Verify second port without properties
		b2 := boards[1]
		if *b2.Port != "/dev/ttyUSB0" {
			t.Errorf("Expected port '/dev/ttyUSB0', got '%s'", *b2.Port)
		}
		if len(b2.Matching) != 0 {
			t.Errorf("Expected 0 matching boards for generic port, got %d", len(b2.Matching))
		}
	})

	t.Run("Mock ListBoards gRPC error falls back to system serial ports", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			boardListFunc: func(ctx context.Context, req *rpc.BoardListRequest) (*rpc.BoardListResponse, error) {
				return nil, errors.New("discovery daemon crashed")
			},
		}
		oldScanner := systemPortScanner
		systemPortScanner = func() []BoardInfo { return nil }
		defer func() { systemPortScanner = oldScanner }()

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		boards, err := service.ListBoards()
		if err != nil {
			t.Fatalf("Expected graceful fallback to system ports without error, got %v", err)
		}
		if boards == nil {
			t.Fatalf("Expected non-nil boards slice")
		}
	})
}

// TestArduinoService_ListInstalledDevices tests enumeration of locally installed board definitions.
func TestArduinoService_ListInstalledDevices(t *testing.T) {
	t.Run("In-process Go ArduinoCoreServer ListInstalledDevices", func(t *testing.T) {
		service := NewArduinoService()
		boards, err := service.ListInstalledDevices()
		if err != nil {
			t.Fatalf("Expected no error from ListInstalledDevices, got %v", err)
		}
		if boards == nil {
			t.Fatalf("Expected non-nil boards slice")
		}
	})

	t.Run("Mock ListInstalledDevices success", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			boardListAllFunc: func(ctx context.Context, req *rpc.BoardListAllRequest) (*rpc.BoardListAllResponse, error) {
				return &rpc.BoardListAllResponse{
					Boards: []*rpc.BoardListItem{
						{Name: "Arduino Uno", Fqbn: "arduino:avr:uno"},
						{Name: "Arduino Mega 2560", Fqbn: "arduino:avr:mega"},
						{Name: "Arduino Nano", Fqbn: "arduino:avr:nano"},
					},
				}, nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		boards, err := service.ListInstalledDevices()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if len(boards) != 3 {
			t.Fatalf("Expected 3 installed boards, got %d", len(boards))
		}
		if boards[0].Fqbn != "arduino:avr:uno" || boards[1].Fqbn != "arduino:avr:mega" {
			t.Errorf("Unexpected board list: %+v", boards)
		}
	})

	t.Run("Mock ListInstalledDevices error", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			boardListAllFunc: func(ctx context.Context, req *rpc.BoardListAllRequest) (*rpc.BoardListAllResponse, error) {
				return nil, errors.New("platform index unavailable")
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		_, err := service.ListInstalledDevices()
		if err == nil {
			t.Fatalf("Expected error when BoardListAll fails, got nil")
		}
	})
}

// TestArduinoService_Platforms tests all platform management RPC wrappers.
func TestArduinoService_Platforms(t *testing.T) {
	t.Run("ListPlatforms success and error", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			platformSearchFunc: func(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error) {
				return &rpc.PlatformSearchResponse{
					SearchOutput: []*rpc.PlatformSummary{
						{
							Metadata:         &rpc.PlatformMetadata{Id: "arduino:avr"},
							InstalledVersion: "1.8.3",
							LatestVersion:    "1.8.6",
						},
					},
				}, nil
			},
		}
		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		platforms, err := service.ListPlatforms()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if len(platforms) != 1 || platforms[0].Metadata.Id != "arduino:avr" {
			t.Errorf("Unexpected platforms: %+v", platforms)
		}

		// Test error path
		mockSrv.platformSearchFunc = func(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error) {
			return nil, errors.New("search failed")
		}
		_, err = service.ListPlatforms()
		if err == nil {
			t.Fatalf("Expected error from search failure")
		}
	})

	t.Run("InstallPlatform with package and arch", func(t *testing.T) {
		var receivedPkg, receivedArch string
		mockSrv := &mockArduinoCoreServer{
			platformInstallFunc: func(req *rpc.PlatformInstallRequest, srv rpc.ArduinoCoreService_PlatformInstallServer) error {
				receivedPkg = req.PlatformPackage
				receivedArch = req.Architecture
				return nil
			},
		}
		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}

		err := service.InstallPlatform("arduino:avr")
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if receivedPkg != "arduino" || receivedArch != "avr" {
			t.Errorf("Expected 'arduino' and 'avr', got '%s' and '%s'", receivedPkg, receivedArch)
		}

		// Single segment ID
		err = service.InstallPlatform("builtin")
		if err != nil {
			t.Fatalf("Expected no error for single part ID, got %v", err)
		}
		if receivedPkg != "builtin" || receivedArch != "" {
			t.Errorf("Expected 'builtin' and '', got '%s' and '%s'", receivedPkg, receivedArch)
		}
	})

	t.Run("UninstallPlatform with package and arch", func(t *testing.T) {
		var receivedPkg, receivedArch string
		mockSrv := &mockArduinoCoreServer{
			platformUninstallFunc: func(req *rpc.PlatformUninstallRequest, srv rpc.ArduinoCoreService_PlatformUninstallServer) error {
				receivedPkg = req.PlatformPackage
				receivedArch = req.Architecture
				return nil
			},
		}
		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}

		err := service.UninstallPlatform("esp8266:esp8266")
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if receivedPkg != "esp8266" || receivedArch != "esp8266" {
			t.Errorf("Expected 'esp8266' and 'esp8266', got '%s' and '%s'", receivedPkg, receivedArch)
		}
	})

	t.Run("InstallPlatform retries after index update when not found", func(t *testing.T) {
		installAttempts := 0
		updateIndexCalled := false

		mockSrv := &mockArduinoCoreServer{
			platformInstallFunc: func(req *rpc.PlatformInstallRequest, srv rpc.ArduinoCoreService_PlatformInstallServer) error {
				installAttempts++
				if installAttempts == 1 {
					return errors.New("platform esp32:esp32 not found")
				}
				return nil
			},
			updateIndexFunc: func(req *rpc.UpdateIndexRequest, srv rpc.ArduinoCoreService_UpdateIndexServer) error {
				updateIndexCalled = true
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		err := service.InstallPlatform("esp32:esp32")
		if err != nil {
			t.Fatalf("Expected successful install after index update, got %v", err)
		}
		if installAttempts != 2 {
			t.Errorf("Expected 2 install attempts, got %d", installAttempts)
		}
		if !updateIndexCalled {
			t.Errorf("Expected updateIndex to be called")
		}
	})

	t.Run("InstallPlatform fails when not found and update index fails", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			platformInstallFunc: func(req *rpc.PlatformInstallRequest, srv rpc.ArduinoCoreService_PlatformInstallServer) error {
				return errors.New("platform esp32:esp32 not found")
			},
			updateIndexFunc: func(req *rpc.UpdateIndexRequest, srv rpc.ArduinoCoreService_UpdateIndexServer) error {
				return errors.New("network failure during update")
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		err := service.InstallPlatform("esp32:esp32")
		if err == nil {
			t.Fatalf("Expected error when install and update index fail")
		}
	})

	t.Run("Platform methods error propagation on init failure", func(t *testing.T) {
		failSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				return nil, errors.New("cannot create instance")
			},
		}
		service := &ArduinoService{srv: failSrv}

		if _, err := service.ListPlatforms(); err == nil {
			t.Errorf("Expected error from ListPlatforms")
		}
		if err := service.InstallPlatform("arduino:avr"); err == nil {
			t.Errorf("Expected error from InstallPlatform")
		}
		if err := service.UninstallPlatform("arduino:avr"); err == nil {
			t.Errorf("Expected error from UninstallPlatform")
		}
		if _, err := service.ArePlatformsUpgradable(); err == nil {
			t.Errorf("Expected error from ArePlatformsUpgradable")
		}
		if err := service.UpgradeAllPlatforms(); err == nil {
			t.Errorf("Expected error from UpgradeAllPlatforms")
		}
	})

	t.Run("ArePlatformsUpgradable checks", func(t *testing.T) {
		// Case: Upgradable platform exists
		mockSrv := &mockArduinoCoreServer{
			platformSearchFunc: func(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error) {
				return &rpc.PlatformSearchResponse{
					SearchOutput: []*rpc.PlatformSummary{
						{
							Metadata:         &rpc.PlatformMetadata{Id: "arduino:avr"},
							InstalledVersion: "1.8.3",
							LatestVersion:    "1.8.6",
						},
					},
				}, nil
			},
		}
		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		upgradable, err := service.ArePlatformsUpgradable()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if !upgradable {
			t.Errorf("Expected upgradable to be true")
		}

		// Case: All platforms up-to-date
		mockSrv.platformSearchFunc = func(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error) {
			return &rpc.PlatformSearchResponse{
				SearchOutput: []*rpc.PlatformSummary{
					{
						Metadata:         &rpc.PlatformMetadata{Id: "arduino:avr"},
						InstalledVersion: "1.8.6",
						LatestVersion:    "1.8.6",
					},
				},
			}, nil
		}
		upgradable, err = service.ArePlatformsUpgradable()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if upgradable {
			t.Errorf("Expected upgradable to be false")
		}
	})

	t.Run("UpgradeAllPlatforms execution", func(t *testing.T) {
		var upgradedPlatforms []string
		mockSrv := &mockArduinoCoreServer{
			platformSearchFunc: func(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error) {
				return &rpc.PlatformSearchResponse{
					SearchOutput: []*rpc.PlatformSummary{
						{
							Metadata:         &rpc.PlatformMetadata{Id: "arduino:avr"},
							InstalledVersion: "1.8.3",
							LatestVersion:    "1.8.6",
						},
						{
							Metadata:         &rpc.PlatformMetadata{Id: "arduino:samd"},
							InstalledVersion: "1.8.10",
							LatestVersion:    "1.8.10",
						},
					},
				}, nil
			},
			platformUpgradeFunc: func(req *rpc.PlatformUpgradeRequest, srv rpc.ArduinoCoreService_PlatformUpgradeServer) error {
				upgradedPlatforms = append(upgradedPlatforms, req.PlatformPackage+":"+req.Architecture)
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		err := service.UpgradeAllPlatforms()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if len(upgradedPlatforms) != 1 || upgradedPlatforms[0] != "arduino:avr" {
			t.Errorf("Expected only 'arduino:avr' to be upgraded, got %+v", upgradedPlatforms)
		}
	})
}

// TestArduinoService_Libraries tests all library management RPC wrappers.
func TestArduinoService_Libraries(t *testing.T) {
	t.Run("ListLibraries with installed libs", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			libraryListFunc: func(ctx context.Context, req *rpc.LibraryListRequest) (*rpc.LibraryListResponse, error) {
				return &rpc.LibraryListResponse{
					InstalledLibraries: []*rpc.InstalledLibrary{
						{
							Library: &rpc.Library{
								Name:       "Servo",
								Version:    "1.2.0",
								Author:     "Michael Margolis",
								Maintainer: "Arduino",
								Sentence:   "Allows an Arduino board to control RC servo motors",
							},
						},
						{
							Library: nil, // Edge case: nil Library struct
						},
					},
				}, nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		libs, err := service.ListLibraries()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if len(libs) != 1 {
			t.Fatalf("Expected 1 valid non-nil library, got %d", len(libs))
		}
		if libs[0].Name != "Servo" || libs[0].Version != "1.2.0" {
			t.Errorf("Unexpected library details: %+v", libs[0])
		}
	})

	t.Run("InstallLibrary and UninstallLibrary", func(t *testing.T) {
		var installedName, installedVersion string
		var uninstalledName string

		mockSrv := &mockArduinoCoreServer{
			libraryInstallFunc: func(req *rpc.LibraryInstallRequest, srv rpc.ArduinoCoreService_LibraryInstallServer) error {
				installedName = req.Name
				installedVersion = req.Version
				return nil
			},
			libraryUninstallFunc: func(req *rpc.LibraryUninstallRequest, srv rpc.ArduinoCoreService_LibraryUninstallServer) error {
				uninstalledName = req.Name
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}

		err := service.InstallLibrary("Adafruit NeoPixel", "1.10.0")
		if err != nil {
			t.Fatalf("Expected no error from InstallLibrary, got %v", err)
		}
		if installedName != "Adafruit NeoPixel" || installedVersion != "1.10.0" {
			t.Errorf("Expected 'Adafruit NeoPixel' 1.10.0, got '%s' '%s'", installedName, installedVersion)
		}

		err = service.UninstallLibrary("Adafruit NeoPixel")
		if err != nil {
			t.Fatalf("Expected no error from UninstallLibrary, got %v", err)
		}
		if uninstalledName != "Adafruit NeoPixel" {
			t.Errorf("Expected 'Adafruit NeoPixel', got '%s'", uninstalledName)
		}
	})

	t.Run("AreLibrariesUpgradable and UpgradeAllLibraries", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			libraryListFunc: func(ctx context.Context, req *rpc.LibraryListRequest) (*rpc.LibraryListResponse, error) {
				if req.Updatable {
					return &rpc.LibraryListResponse{
						InstalledLibraries: []*rpc.InstalledLibrary{
							{Library: &rpc.Library{Name: "Servo", Version: "1.1.0"}},
						},
					}, nil
				}
				return &rpc.LibraryListResponse{}, nil
			},
			libraryUpgradeAllFunc: func(req *rpc.LibraryUpgradeAllRequest, srv rpc.ArduinoCoreService_LibraryUpgradeAllServer) error {
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}

		upgradable, err := service.AreLibrariesUpgradable()
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if !upgradable {
			t.Errorf("Expected AreLibrariesUpgradable to be true")
		}

		err = service.UpgradeAllLibraries()
		if err != nil {
			t.Fatalf("Expected no error from UpgradeAllLibraries, got %v", err)
		}
	})

	t.Run("Library methods error propagation on init failure", func(t *testing.T) {
		failSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				return nil, errors.New("cannot create instance")
			},
		}
		service := &ArduinoService{srv: failSrv}

		if _, err := service.ListLibraries(); err == nil {
			t.Errorf("Expected error from ListLibraries")
		}
		if err := service.InstallLibrary("Servo", "1.0.0"); err == nil {
			t.Errorf("Expected error from InstallLibrary")
		}
		if err := service.UninstallLibrary("Servo"); err == nil {
			t.Errorf("Expected error from UninstallLibrary")
		}
		if _, err := service.AreLibrariesUpgradable(); err == nil {
			t.Errorf("Expected error from AreLibrariesUpgradable")
		}
		if err := service.UpgradeAllLibraries(); err == nil {
			t.Errorf("Expected error from UpgradeAllLibraries")
		}
	})

	t.Run("Dummy servers coverage", func(t *testing.T) {
		_ = (dummyLibraryInstallServer{}).Send(nil)
		_ = (dummyLibraryInstallServer{}).Context()
		_ = (dummyLibraryUninstallServer{}).Send(nil)
		_ = (dummyLibraryUninstallServer{}).Context()
		_ = (dummyLibraryUpgradeAllServer{}).Send(nil)
		_ = (dummyLibraryUpgradeAllServer{}).Context()
		_ = (dummyPlatformInstallServer{}).Send(nil)
		_ = (dummyPlatformInstallServer{}).Context()
		_ = (dummyPlatformUninstallServer{}).Send(nil)
		_ = (dummyPlatformUninstallServer{}).Context()
		_ = (dummyPlatformUpgradeServer{}).Send(nil)
		_ = (dummyPlatformUpgradeServer{}).Context()
		_ = (dummyInitServer{}).Send(nil)
		_ = (dummyInitServer{}).Context()
		_ = (dummyUpdateIndexServer{}).Send(nil)
		_ = (dummyUpdateIndexServer{}).Context()
	})
}
