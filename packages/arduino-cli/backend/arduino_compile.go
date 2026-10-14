package backend

import (
	"context"
	"errors"
	"os"
	"path/filepath"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

type dummyCompileServer struct {
	rpc.ArduinoCoreService_CompileServer
}

func (dummyCompileServer) Send(*rpc.CompileResponse) error { return nil }
func (dummyCompileServer) Context() context.Context        { return context.Background() }

func (s *ArduinoService) CompileCode(code string, board Board) (string, error) {
	if err := s.ensureInit(); err != nil {
		return "", err
	}
	tmpDir, err := os.MkdirTemp(os.TempDir(), "ardublocks-sketch-*")
	if err != nil {
		return "", err
	}

	sketchName := filepath.Base(tmpDir) + ".ino"
	sketchPath := filepath.Join(tmpDir, sketchName)
	if err := os.WriteFile(sketchPath, []byte(code), 0644); err != nil {
		return "", err
	}

	buildPath := filepath.Join(tmpDir, "build")
	if err := os.MkdirAll(buildPath, 0755); err != nil {
		return "", err
	}

	exportBinaries := true
	err = s.srv.Compile(&rpc.CompileRequest{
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
	if err := s.ensureInit(); err != nil {
		return err
	}

	if sketchPath == "" {
		return errors.New("sketch path cannot be empty")
	}

	if port == "" {
		return errors.New("port address cannot be empty")
	}

	importDir := sketchPath
	buildDir := filepath.Join(sketchPath, "build")
	if fi, err := os.Stat(buildDir); err == nil && fi.IsDir() {
		importDir = buildDir
	}

	return s.srv.Upload(&rpc.UploadRequest{
		Instance:   s.instance,
		Fqbn:       board.Fqbn,
		SketchPath: sketchPath,
		ImportDir:  importDir,
		Port: &rpc.Port{
			Address: port,
		},
	}, dummyUploadServer{})
}
