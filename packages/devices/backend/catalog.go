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
	mu           sync.RWMutex
	once         sync.Once
	deviceCache  map[string]Device
	cachedList   []Device
	roots        []string
	skipEmbedded bool
}

func resolveDeviceRoots() []string {
	roots := []string{
		"dist/devices/builtin",
		"dist/devices/first-party",
	}

	seen := make(map[string]bool)
	for _, r := range roots {
		seen[r] = true
	}

	addRoot := func(p string) {
		clean := filepath.Clean(p)
		if clean == "" || clean == "." || seen[clean] {
			return
		}
		if fi, err := os.Stat(clean); err == nil && fi.IsDir() {
			seen[clean] = true
			roots = append(roots, clean)
		}
	}

	if devDir := os.Getenv("ARDUBLOCKS_DEVICES_DIR"); devDir != "" {
		addRoot(filepath.Join(devDir, "builtin"))
		addRoot(filepath.Join(devDir, "first-party"))
		addRoot(devDir)
	}

	addRoot("apps/ardublocks/dist/devices/builtin")
	addRoot("apps/ardublocks/dist/devices/first-party")
	addRoot("devices/builtin")
	addRoot("devices/first-party")

	if exe, err := os.Executable(); err == nil {
		exeDir := filepath.Dir(exe)
		addRoot(filepath.Join(exeDir, "dist", "devices", "builtin"))
		addRoot(filepath.Join(exeDir, "dist", "devices", "first-party"))
		addRoot(filepath.Join(exeDir, "..", "dist", "devices", "builtin"))
		addRoot(filepath.Join(exeDir, "..", "dist", "devices", "first-party"))
		addRoot(filepath.Join(exeDir, "..", "share", "ardublocks", "devices", "builtin"))
		addRoot(filepath.Join(exeDir, "..", "share", "ardublocks", "devices", "first-party"))
		addRoot(filepath.Join(exeDir, "..", "..", "devices", "builtin"))
		addRoot(filepath.Join(exeDir, "..", "..", "devices", "first-party"))
	}

	if appDir := os.Getenv("APPDIR"); appDir != "" {
		addRoot(filepath.Join(appDir, "dist", "devices", "builtin"))
		addRoot(filepath.Join(appDir, "dist", "devices", "first-party"))
		addRoot(filepath.Join(appDir, "usr", "share", "ardublocks", "devices", "builtin"))
		addRoot(filepath.Join(appDir, "usr", "share", "ardublocks", "devices", "first-party"))
		addRoot(filepath.Join(appDir, "devices", "builtin"))
		addRoot(filepath.Join(appDir, "devices", "first-party"))
	}

	if owd := os.Getenv("OWD"); owd != "" {
		addRoot(filepath.Join(owd, "apps", "ardublocks", "dist", "devices", "builtin"))
		addRoot(filepath.Join(owd, "apps", "ardublocks", "dist", "devices", "first-party"))
		addRoot(filepath.Join(owd, "devices", "builtin"))
		addRoot(filepath.Join(owd, "devices", "first-party"))
	}

	addRoot("/usr/share/ardublocks/devices/builtin")
	addRoot("/usr/share/ardublocks/devices/first-party")
	addRoot("/usr/local/share/ardublocks/devices/builtin")
	addRoot("/usr/local/share/ardublocks/devices/first-party")

	if home, err := os.UserHomeDir(); err == nil {
		userPath := filepath.Join(home, ".ardublocks", "devices")
		if !seen[userPath] {
			seen[userPath] = true
			roots = append(roots, userPath)
		}
	}

	if envRoot := os.Getenv("ARDUBLOCKS_THIRD_PARTY_DEVICES_DIR"); envRoot != "" {
		if !seen[envRoot] {
			seen[envRoot] = true
			roots = append(roots, envRoot)
		}
	}

	return roots
}

func NewDeviceCatalogService() *DeviceCatalogService {
	return &DeviceCatalogService{
		deviceCache: make(map[string]Device),
		roots:       resolveDeviceRoots(),
	}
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

		// Fallback / supplement from embedded devices
		if !s.skipEmbedded {
			_ = fs.WalkDir(embeddedDevices, ".", func(path string, d fs.DirEntry, err error) error {
				if err != nil {
					return nil
				}
				if !d.IsDir() && filepath.Base(path) == "definition.json" {
					data, readErr := embeddedDevices.ReadFile(path)
					if readErr != nil {
						return nil
					}
					var dev Device
					if jsonErr := json.Unmarshal(data, &dev); jsonErr != nil {
						return nil
					}
					s.mu.Lock()
					if _, exists := s.deviceCache[dev.Fqbn]; !exists {
						s.deviceCache[dev.Fqbn] = dev
					}
					s.mu.Unlock()
				}
				return nil
			})
		}

		s.mu.Lock()
		s.cachedList = make([]Device, 0, len(s.deviceCache))
		for _, dev := range s.deviceCache {
			s.cachedList = append(s.cachedList, dev)
		}
		count := len(s.deviceCache)
		s.mu.Unlock()
		slog.Info("Device catalog initialized", "count", count, "roots", len(s.roots))
	})
}

func (s *DeviceCatalogService) ListAll() []Device {
	s.load()
	s.mu.RLock()
	defer s.mu.RUnlock()
	if s.cachedList != nil {
		return s.cachedList
	}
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
