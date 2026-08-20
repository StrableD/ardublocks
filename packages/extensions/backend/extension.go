package backend

import (
	"encoding/json"
	"log/slog"
	"os"
	"path/filepath"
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
	entries := make([]ExtensionCatalogEntry, 0)
	for _, ext := range s.catalog {
		entries = append(entries, ExtensionCatalogEntry{
			Origin:   ext.Origin,
			Manifest: ext.Manifest,
		})
	}
	return entries, nil
}

func (s *ExtensionService) Reload() error {
	s.catalog = make([]CatalogExtension, 0)
	s.bundles = make(map[string][]byte)

	// Discover builtin extensions
	builtinPath := filepath.Join("dist", "extensions", "builtin")
	s.discoverExtensions(builtinPath, "builtin")

	firstPartyPath := filepath.Join("dist", "extensions", "first-party")
	s.discoverExtensions(firstPartyPath, "first-party")

	homeDir, err := os.UserHomeDir()
	if err == nil {
		thirdPartyPath := filepath.Join(homeDir, ".ardublocks", "extensions")
		s.discoverExtensions(thirdPartyPath, "third-party")
	}

	thirdPartyEnv := os.Getenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR")
	if thirdPartyEnv != "" {
		s.discoverExtensions(thirdPartyEnv, "third-party")
	}

	// Build & Validate all discovered extensions
	validCatalog := make([]CatalogExtension, 0)
	for _, ext := range s.catalog {
		bundle, err := BuildAndValidateExtension(&ext)
		if err != nil {
			slog.Error("Failed to build/validate extension", "id", ext.Manifest.ID, "error", err)
			continue
		}
		s.bundles[ext.Manifest.ID] = bundle
		validCatalog = append(validCatalog, ext)
	}
	s.catalog = validCatalog

	return nil
}

func (s *ExtensionService) discoverExtensions(root string, origin string) {
	entries, err := os.ReadDir(root)
	if err != nil {
		return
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

				s.catalog = append(s.catalog, CatalogExtension{
					Origin:       origin,
					RootPath:     filepath.Join(root, entry.Name()),
					ManifestPath: manifestPath,
					Manifest:     manifest,
				})
			}
		}
	}
}

func (s *ExtensionService) getExtension(id string) *CatalogExtension {
	for _, ext := range s.catalog {
		if ext.Manifest.ID == id {
			return &ext
		}
	}
	return nil
}

func (s *ExtensionService) GetBundle(id string) ([]byte, bool) {
	bundle, ok := s.bundles[id]
	return bundle, ok
}
