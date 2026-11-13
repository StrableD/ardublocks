package backend

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"strings"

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

type uploadStreamServer struct {
	rpc.ArduinoCoreService_UploadServer
	outBuf bytes.Buffer
	errBuf bytes.Buffer
}

func (s *uploadStreamServer) Send(res *rpc.UploadResponse) error {
	if out := res.GetOutStream(); len(out) > 0 {
		s.outBuf.Write(out)
		slog.Info("Upload output", "stdout", string(out))
	}
	if errData := res.GetErrStream(); len(errData) > 0 {
		s.errBuf.Write(errData)
		slog.Warn("Upload stderr", "stderr", string(errData))
	}
	return nil
}
func (s *uploadStreamServer) Context() context.Context { return context.Background() }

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

	// Close serial monitor if open to release serial port for uploading
	s.monitorMu.Lock()
	if s.monitor != nil {
		slog.Info("Closing serial monitor prior to upload to free port", "port", port)
		stream := s.monitor
		s.monitor = nil
		stream.cancel()
		select {
		case stream.reqChan <- &rpc.MonitorRequest{
			Message: &rpc.MonitorRequest_Close{Close: true},
		}:
		default:
		}
	}
	s.monitorMu.Unlock()

	importDir := sketchPath
	buildDir := filepath.Join(sketchPath, "build")
	if fi, err := os.Stat(buildDir); err == nil && fi.IsDir() {
		importDir = buildDir
	}

	uploadSrv := &uploadStreamServer{}
	err := s.srv.Upload(&rpc.UploadRequest{
		Instance:   s.instance,
		Fqbn:       board.Fqbn,
		SketchPath: sketchPath,
		ImportDir:  importDir,
		Port: &rpc.Port{
			Address: port,
		},
	}, uploadSrv)

	if err != nil {
		errDetail := strings.TrimSpace(uploadSrv.errBuf.String())
		if errDetail == "" {
			errDetail = strings.TrimSpace(uploadSrv.outBuf.String())
		}
		if errDetail != "" {
			return fmt.Errorf("failed uploading: %w\n%s", err, errDetail)
		}
		return err
	}

	return nil
}

