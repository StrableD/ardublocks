package backend

import (
	"context"
	"os"
	"path/filepath"
	"time"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

type dummyCompileServer struct {
	rpc.ArduinoCoreService_CompileServer
}

func (dummyCompileServer) Send(*rpc.CompileResponse) error { return nil }
func (dummyCompileServer) Context() context.Context        { return context.Background() }

func (s *ArduinoService) CompileCode(code string, board Board) (string, error) {
	if s.instance == nil {
		if err := s.Init(); err != nil {
			return "", err
		}
	}

	tmpDir := filepath.Join(os.TempDir(), "ardublocks-sketch-"+time.Now().Format("20060102150405"))
	if err := os.MkdirAll(tmpDir, 0755); err != nil {
		return "", err
	}
	
	sketchPath := filepath.Join(tmpDir, "sketch.ino")
	if err := os.WriteFile(sketchPath, []byte(code), 0644); err != nil {
		return "", err
	}

	buildPath := filepath.Join(tmpDir, "build")
	if err := os.MkdirAll(buildPath, 0755); err != nil {
		return "", err
	}

	exportBinaries := true
	err := s.srv.Compile(&rpc.CompileRequest{
		Instance:       s.instance,
		Fqbn:           board.Fqbn,
		SketchPath:     tmpDir,
		BuildPath:      buildPath,
		ExportBinaries: &exportBinaries,
	}, dummyCompileServer{})

	if err != nil {
		return "", err
	}

	return tmpDir, nil
}

type dummyUploadServer struct {
	rpc.ArduinoCoreService_UploadServer
}

func (dummyUploadServer) Send(*rpc.UploadResponse) error { return nil }
func (dummyUploadServer) Context() context.Context       { return context.Background() }

func (s *ArduinoService) UploadCode(sketchPath string, board Board, port string) error {
	if s.instance == nil {
		if err := s.Init(); err != nil {
			return err
		}
	}

	return s.srv.Upload(&rpc.UploadRequest{
		Instance:   s.instance,
		Fqbn:       board.Fqbn,
		SketchPath: sketchPath,
		Port: &rpc.Port{
			Address: port,
		},
	}, dummyUploadServer{})
}
