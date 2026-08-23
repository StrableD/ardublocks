package backend

import (
	"encoding/json"
	"io/fs"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"sync"
)

type DeviceCatalogService struct {
	mu          sync.RWMutex
	once        sync.Once
	deviceCache map[string]Device
	roots       []string
}

func NewDeviceCatalogService() *DeviceCatalogService {
	s := &DeviceCatalogService{
		deviceCache: make(map[string]Device),
	}

	s.roots = []string{
		"dist/devices/builtin",
		"dist/devices/first-party",
	}

	if home, err := os.UserHomeDir(); err == nil {
		s.roots = append(s.roots, filepath.Join(home, ".ardublocks", "devices"))
	}

	if envRoot := os.Getenv("ARDUBLOCKS_THIRD_PARTY_DEVICES_DIR"); envRoot != "" {
		s.roots = append(s.roots, envRoot)
	}

	return s
}

func (s *DeviceCatalogService) load() {
	s.once.Do(func() {
		for _, root := range s.roots {
			_ = filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
				if err != nil {
					return nil
				}
				if !d.IsDir() && filepath.Base(path) == "definition.json" {
					data, readErr := os.ReadFile(path)
					if readErr != nil {
						return nil
					}
					var dev Device
					if jsonErr := json.Unmarshal(data, &dev); jsonErr != nil {
						slog.Warn("Malformed definition.json", "path", path, "error", jsonErr)
						return nil
					}

					parts := strings.Split(dev.Fqbn, ":")
					expectedRelPath := filepath.Join(parts...)
					expectedRelPath = filepath.Join(expectedRelPath, "definition.json")

					rel, relErr := filepath.Rel(root, path)
					if relErr != nil || rel != expectedRelPath {
						slog.Warn("FQBN mismatch", "path", path, "fqbn", dev.Fqbn, "expectedRelPath", expectedRelPath, "rel", rel)
						return nil
					}

					s.mu.Lock()
					s.deviceCache[dev.Fqbn] = dev
					s.mu.Unlock()
				}
				return nil
			})
		}
	})
}

func (s *DeviceCatalogService) ListAll() []Device {
	s.load()
	s.mu.RLock()
	defer s.mu.RUnlock()
	devices := make([]Device, 0, len(s.deviceCache))
	for _, dev := range s.deviceCache {
		devices = append(devices, dev)
	}
	return devices
}

func (s *DeviceCatalogService) GetDeviceByFqbn(fqbn string) *Device {
	s.load()
	s.mu.RLock()
	defer s.mu.RUnlock()
	if dev, ok := s.deviceCache[fqbn]; ok {
		devCopy := dev
		return &devCopy
	}
	return nil
}
