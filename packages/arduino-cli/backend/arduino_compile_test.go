package backend

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

// TestArduinoService_CompileCode tests the sketch compilation pipeline, temporary directory creation,
// and gRPC compile request parameterization.
func TestArduinoService_CompileCode(t *testing.T) {
	t.Run("Successful compilation with filesystem verification", func(t *testing.T) {
		var receivedReq *rpc.CompileRequest

		mockSrv := &mockArduinoCoreServer{
			compileFunc: func(req *rpc.CompileRequest, srv rpc.ArduinoCoreService_CompileServer) error {
				receivedReq = req
				return nil
			},
		}

		service := &ArduinoService{
			srv:      mockSrv,
			instance: &rpc.Instance{Id: 1},
		}

		sketchCode := "void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); }"
		board := Board{Name: "Arduino Uno", Fqbn: "arduino:avr:uno"}

		tmpDir, err := service.CompileCode(sketchCode, board)
		if err != nil {
			t.Fatalf("Expected no error from CompileCode, got %v", err)
		}
		if tmpDir == "" {
			t.Fatalf("Expected non-empty temporary directory path")
		}

		// Verify on-disk artifacts created before Compile RPC
		sketchName := filepath.Base(tmpDir) + ".ino"
		sketchFile := filepath.Join(tmpDir, sketchName)
		content, err := os.ReadFile(sketchFile)
		if err != nil {
			t.Fatalf("Expected %s to exist at '%s': %v", sketchName, sketchFile, err)
		}
		if string(content) != sketchCode {
			t.Errorf("Expected sketch code '%s', got '%s'", sketchCode, string(content))
		}

		buildDir := filepath.Join(tmpDir, "build")
		stat, err := os.Stat(buildDir)
		if err != nil || !stat.IsDir() {
			t.Fatalf("Expected build directory to exist at '%s'", buildDir)
		}

		// Verify CompileRequest arguments sent to gRPC
		if receivedReq == nil {
			t.Fatalf("Expected Compile RPC to be invoked")
		}
		if receivedReq.Fqbn != "arduino:avr:uno" {
			t.Errorf("Expected FQBN 'arduino:avr:uno', got '%s'", receivedReq.Fqbn)
		}
		if receivedReq.SketchPath != tmpDir {
			t.Errorf("Expected SketchPath '%s', got '%s'", tmpDir, receivedReq.SketchPath)
		}
		if receivedReq.BuildPath != buildDir {
			t.Errorf("Expected BuildPath '%s', got '%s'", buildDir, receivedReq.BuildPath)
		}
		if receivedReq.ExportBinaries == nil || !*receivedReq.ExportBinaries {
			t.Errorf("Expected ExportBinaries to be true")
		}

		// Clean up created temp directory
		os.RemoveAll(tmpDir)
	})

	t.Run("Compiler error handling from gRPC backend", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			compileFunc: func(req *rpc.CompileRequest, srv rpc.ArduinoCoreService_CompileServer) error {
				return errors.New("C++ compilation error: expected ';' before '}'")
			},
		}

		service := &ArduinoService{
			srv:      mockSrv,
			instance: &rpc.Instance{Id: 1},
		}

		_, err := service.CompileCode("void setup() { invalid c++ }", Board{Fqbn: "arduino:avr:uno"})
		if err == nil {
			t.Fatalf("Expected compiler error to be returned, got nil")
		}
	})

	t.Run("Auto-initialization when instance is nil", func(t *testing.T) {
		initCalled := false
		mockSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				initCalled = true
				return &rpc.CreateResponse{Instance: &rpc.Instance{Id: 42}}, nil
			},
			compileFunc: func(req *rpc.CompileRequest, srv rpc.ArduinoCoreService_CompileServer) error {
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv}
		tmpDir, err := service.CompileCode("void setup(){}", Board{Fqbn: "arduino:avr:uno"})
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if !initCalled {
			t.Errorf("Expected Init() to be automatically called when instance was nil")
		}
		if service.instance == nil || service.instance.Id != 42 {
			t.Errorf("Expected instance to be initialized with Id 42")
		}
		os.RemoveAll(tmpDir)
	})

	t.Run("Init failure propagates as error", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				return nil, errors.New("cannot create instance")
			},
		}

		service := &ArduinoService{srv: mockSrv}
		_, err := service.CompileCode("void setup(){}", Board{Fqbn: "arduino:avr:uno"})
		if err == nil {
			t.Fatalf("Expected Init failure to be returned as error, got nil")
		}
	})

	t.Run("Empty code compilation attempt", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			compileFunc: func(req *rpc.CompileRequest, srv rpc.ArduinoCoreService_CompileServer) error {
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		tmpDir, err := service.CompileCode("", Board{Fqbn: "arduino:avr:uno"})
		if err != nil {
			t.Fatalf("Expected no error from empty code compile request handling, got %v", err)
		}
		os.RemoveAll(tmpDir)
	})
}

// TestArduinoService_UploadCode tests the firmware flashing pipeline and parameter validation.
func TestArduinoService_UploadCode(t *testing.T) {
	t.Run("Successful upload request", func(t *testing.T) {
		var receivedReq *rpc.UploadRequest

		mockSrv := &mockArduinoCoreServer{
			uploadFunc: func(req *rpc.UploadRequest, srv rpc.ArduinoCoreService_UploadServer) error {
				receivedReq = req
				return nil
			},
		}

		service := &ArduinoService{
			srv:      mockSrv,
			instance: &rpc.Instance{Id: 1},
		}

		board := Board{Name: "Arduino Uno", Fqbn: "arduino:avr:uno"}
		sketchPath := "/tmp/mock-sketch"
		port := "/dev/ttyACM0"

		err := service.UploadCode(sketchPath, board, port)
		if err != nil {
			t.Fatalf("Expected no error from UploadCode, got %v", err)
		}

		if receivedReq == nil {
			t.Fatalf("Expected Upload RPC to be invoked")
		}
		if receivedReq.Fqbn != "arduino:avr:uno" {
			t.Errorf("Expected FQBN 'arduino:avr:uno', got '%s'", receivedReq.Fqbn)
		}
		if receivedReq.SketchPath != sketchPath {
			t.Errorf("Expected SketchPath '%s', got '%s'", sketchPath, receivedReq.SketchPath)
		}
		if receivedReq.Port == nil || receivedReq.Port.Address != port {
			t.Errorf("Expected Port address '%s', got '%v'", port, receivedReq.Port)
		}
		if receivedReq.ImportDir == "" {
			t.Errorf("Expected non-empty ImportDir in UploadRequest, got empty")
		}
	})

	t.Run("Upload failure from hardware uploader (avrdude error)", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			uploadFunc: func(req *rpc.UploadRequest, srv rpc.ArduinoCoreService_UploadServer) error {
				return errors.New("avrdude: ser_open(): can't open device '/dev/ttyACM0': Permission denied")
			},
		}

		service := &ArduinoService{
			srv:      mockSrv,
			instance: &rpc.Instance{Id: 1},
		}

		err := service.UploadCode("/tmp/mock-sketch", Board{Fqbn: "arduino:avr:uno"}, "/dev/ttyACM0")
		if err == nil {
			t.Fatalf("Expected error when uploader fails, got nil")
		}
	})

	t.Run("Auto-initialization when instance is nil", func(t *testing.T) {
		initCalled := false
		mockSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				initCalled = true
				return &rpc.CreateResponse{Instance: &rpc.Instance{Id: 100}}, nil
			},
			uploadFunc: func(req *rpc.UploadRequest, srv rpc.ArduinoCoreService_UploadServer) error {
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv}
		err := service.UploadCode("/tmp/sketch", Board{Fqbn: "arduino:avr:uno"}, "COM1")
		if err != nil {
			t.Fatalf("Expected no error, got %v", err)
		}
		if !initCalled {
			t.Errorf("Expected Init to be called automatically")
		}
	})

	t.Run("Init failure propagates on UploadCode", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			createFunc: func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
				return nil, errors.New("init failure")
			},
		}

		service := &ArduinoService{srv: mockSrv}
		err := service.UploadCode("/tmp/sketch", Board{Fqbn: "arduino:avr:uno"}, "COM1")
		if err == nil {
			t.Fatalf("Expected error when Init fails on UploadCode, got nil")
		}
	})

	t.Run("Validation failure on empty port", func(t *testing.T) {
		service := &ArduinoService{instance: &rpc.Instance{Id: 1}} // Skip init by setting instance
		err := service.UploadCode("/tmp/sketch", Board{Fqbn: "arduino:avr:uno"}, "")
		if err == nil {
			t.Fatalf("Expected error when port is empty, got nil")
		}
		if err.Error() != "port address cannot be empty" {
			t.Errorf("Expected 'port address cannot be empty', got '%v'", err)
		}
	})

	t.Run("Validation failure on empty sketchPath", func(t *testing.T) {
		service := &ArduinoService{instance: &rpc.Instance{Id: 1}} // Skip init
		err := service.UploadCode("", Board{Fqbn: "arduino:avr:uno"}, "COM1")
		if err == nil {
			t.Fatalf("Expected error when sketch path is empty, got nil")
		}
		if err.Error() != "sketch path cannot be empty" {
			t.Errorf("Expected 'sketch path cannot be empty', got '%v'", err)
		}
	})

	t.Run("Upload stderr details appended to returned error", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			uploadFunc: func(req *rpc.UploadRequest, srv rpc.ArduinoCoreService_UploadServer) error {
				_ = srv.Send(&rpc.UploadResponse{
					Message: &rpc.UploadResponse_ErrStream{
						ErrStream: []byte("avrdude: ser_open(): can't open device '/dev/ttyACM0': Permission denied\n"),
					},
				})
				_ = srv.Context()
				return errors.New("uploading error: exit status 1")
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		err := service.UploadCode("/tmp/sketch", Board{Fqbn: "arduino:avr:uno"}, "/dev/ttyACM0")
		if err == nil {
			t.Fatalf("Expected error, got nil")
		}
		if !strings.Contains(err.Error(), "Permission denied") {
			t.Errorf("Expected error to contain 'Permission denied', got '%v'", err)
		}
	})

	t.Run("Upload closes active serial monitor before flashing", func(t *testing.T) {
		mockSrv := &mockArduinoCoreServer{
			monitorFunc: func(srv rpc.ArduinoCoreService_MonitorServer) error {
				for {
					_, err := srv.Recv()
					if err != nil {
						return err
					}
				}
			},
			uploadFunc: func(req *rpc.UploadRequest, srv rpc.ArduinoCoreService_UploadServer) error {
				_ = srv.Send(&rpc.UploadResponse{
					Message: &rpc.UploadResponse_OutStream{
						OutStream: []byte("flashing bytes..."),
					},
				})
				return nil
			},
		}

		service := &ArduinoService{srv: mockSrv, instance: &rpc.Instance{Id: 1}}
		_ = service.OpenSerial("/dev/ttyACM0", 9600)
		if !service.IsSerialOpen() {
			t.Fatalf("Expected serial monitor to be open")
		}

		err := service.UploadCode("/tmp/sketch", Board{Fqbn: "arduino:avr:uno"}, "/dev/ttyACM0")
		if err != nil {
			t.Fatalf("Expected successful upload, got %v", err)
		}

		if service.IsSerialOpen() {
			t.Errorf("Expected serial monitor to be closed after upload")
		}
	})

	t.Run("Dummy compile server coverage", func(t *testing.T) {
		srv := dummyCompileServer{}
		_ = srv.Send(nil)
		if srv.Context() == nil {
			t.Errorf("Expected non-nil context")
		}
	})
}
