package backend

import (
	"encoding/json"
	"log/slog"
	"os"
	"path/filepath"
	"sync"
)

type ExtensionAuthor struct {
	Name  string `json:"name"`
	Email string `json:"email,omitempty"`
	URL   string `json:"url,omitempty"`
}

type ExtensionContribution struct {
	Blocks     bool     `json:"blocks"`
	Toolbox    bool     `json:"toolbox"`
	Generators []string `json:"generators"`
}

type ExtensionLibraryDependency struct {
	Name    string `json:"name"`
	Version string `json:"version,omitempty"`
}

type ExtensionManifestV1 struct {
	ManifestVersion int                                           `json:"manifestVersion"`
	ID              string                                        `json:"id"`
	Name            string                                        `json:"name"`
	Version         string                                        `json:"version"`
	License         string                                        `json:"license"`
	Description     string                                        `json:"description,omitempty"`
	Authors         []ExtensionAuthor                             `json:"authors,omitempty"`
	Repository      string                                        `json:"repository,omitempty"`
	Libraries       map[string][]ExtensionLibraryDependency       `json:"libraries,omitempty"`
	Entry           string                                        `json:"entry"`
	Contributions   ExtensionContribution                         `json:"contributions"`
}

type CatalogExtension struct {
	Origin       string              `json:"origin"`
	RootPath     string              `json:"rootPath"`
	ManifestPath string              `json:"manifestPath"`
	Manifest     ExtensionManifestV1 `json:"manifest"`
}

type ExtensionCatalogEntry struct {
	Origin   string              `json:"origin"`
	Manifest ExtensionManifestV1 `json:"manifest"`
}

type ExtensionService struct {
	mu      sync.RWMutex
	catalog []CatalogExtension
	bundles map[string][]byte
}

func NewExtensionService() *ExtensionService {
	s := &ExtensionService{
		catalog: make([]CatalogExtension, 0),
		bundles: make(map[string][]byte),
	}
	s.Reload()
	return s
}

func (s *ExtensionService) List() ([]ExtensionCatalogEntry, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	entries := make([]ExtensionCatalogEntry, 0, len(s.catalog))
	for _, ext := range s.catalog {
		entries = append(entries, ExtensionCatalogEntry{
			Origin:   ext.Origin,
			Manifest: ext.Manifest,
		})
	}
	return entries, nil
}

func (s *ExtensionService) Reload() error {
	var discovered []CatalogExtension

	// Discover builtin extensions
	builtinPath := filepath.Join("dist", "extensions", "builtin")
	discovered = append(discovered, discoverExtensionsInDir(builtinPath, "builtin")...)

	firstPartyPath := filepath.Join("dist", "extensions", "first-party")
	discovered = append(discovered, discoverExtensionsInDir(firstPartyPath, "first-party")...)

	homeDir, err := os.UserHomeDir()
	if err == nil {
		thirdPartyPath := filepath.Join(homeDir, ".ardublocks", "extensions")
		discovered = append(discovered, discoverExtensionsInDir(thirdPartyPath, "third-party")...)
	}

	thirdPartyEnv := os.Getenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR")
	if thirdPartyEnv != "" {
		discovered = append(discovered, discoverExtensionsInDir(thirdPartyEnv, "third-party")...)
	}

	// Build & Validate all discovered extensions
	validCatalog := make([]CatalogExtension, 0)
	newBundles := make(map[string][]byte)
	for _, ext := range discovered {
		if _, exists := newBundles[ext.Manifest.ID]; exists {
			slog.Warn("Skipping extension due to ID conflict (preventing shadowing)", "id", ext.Manifest.ID, "origin", ext.Origin)
			continue
		}

		bundle, err := BuildAndValidateExtension(&ext)
		if err != nil {
			slog.Error("Failed to build/validate extension", "id", ext.Manifest.ID, "error", err)
			continue
		}
		newBundles[ext.Manifest.ID] = bundle
		validCatalog = append(validCatalog, ext)
	}

	s.mu.Lock()
	s.catalog = validCatalog
	s.bundles = newBundles
	s.mu.Unlock()

	return nil
}

func (s *ExtensionService) discoverExtensions(root string, origin string) {
	found := discoverExtensionsInDir(root, origin)
	s.mu.Lock()
	s.catalog = append(s.catalog, found...)
	s.mu.Unlock()
}

func discoverExtensionsInDir(root string, origin string) []CatalogExtension {
	var found []CatalogExtension
	entries, err := os.ReadDir(root)
	if err != nil {
		return found
	}

	for _, entry := range entries {
		if entry.IsDir() {
			manifestPath := filepath.Join(root, entry.Name(), "manifest.json")
			if _, err := os.Stat(manifestPath); err == nil {
				manifestBytes, err := os.ReadFile(manifestPath)
				if err != nil {
					slog.Warn("Failed to read extension manifest", "path", manifestPath, "error", err)
					continue
				}

				var manifest ExtensionManifestV1
				if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
					slog.Warn("Failed to parse extension manifest", "path", manifestPath, "error", err)
					continue
				}

				if manifest.ManifestVersion != 1 {
					slog.Warn("Unsupported manifest version", "path", manifestPath, "version", manifest.ManifestVersion)
					continue
				}

				if manifest.ID != entry.Name() {
					slog.Warn("Extension ID does not match directory name", "path", manifestPath, "id", manifest.ID, "dir", entry.Name())
					continue
				}

				slog.Info("Discovered extension", "id", manifest.ID, "origin", origin)

				found = append(found, CatalogExtension{
					Origin:       origin,
					RootPath:     filepath.Join(root, entry.Name()),
					ManifestPath: manifestPath,
					Manifest:     manifest,
				})
			}
		}
	}
	return found
}

func (s *ExtensionService) getExtension(id string) *CatalogExtension {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, ext := range s.catalog {
		if ext.Manifest.ID == id {
			extCopy := ext
			return &extCopy
		}
	}
	return nil
}

func (s *ExtensionService) GetBundle(id string) ([]byte, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	bundle, ok := s.bundles[id]
	return bundle, ok
}
