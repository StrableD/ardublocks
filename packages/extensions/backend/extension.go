package backend

import (
	"archive/zip"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
)

var validExtensionIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]+$`)

func isValidExtensionID(id string) bool {
	return validExtensionIDPattern.MatchString(id) && id != "." && id != ".."
}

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
	ManifestVersion int                                     `json:"manifestVersion"`
	ID              string                                  `json:"id"`
	Name            string                                  `json:"name"`
	Version         string                                  `json:"version"`
	License         string                                  `json:"license"`
	Description     string                                  `json:"description,omitempty"`
	Authors         []ExtensionAuthor                       `json:"authors,omitempty"`
	Repository      string                                  `json:"repository,omitempty"`
	Libraries       map[string][]ExtensionLibraryDependency `json:"libraries,omitempty"`
	Entry           string                                  `json:"entry"`
	Contributions   ExtensionContribution                   `json:"contributions"`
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

func resolveExtensionDir(subDir string) string {
	candidates := []string{
		filepath.Join("dist", "extensions", subDir),
		filepath.Join("apps", "ardublocks", "dist", "extensions", subDir),
		filepath.Join("extensions", subDir),
	}

	if env := os.Getenv("ARDUBLOCKS_EXTENSIONS_DIR"); env != "" {
		candidates = append([]string{filepath.Join(env, subDir), env}, candidates...)
	}

	if exe, err := os.Executable(); err == nil {
		exeDir := filepath.Dir(exe)
		candidates = append(candidates,
			filepath.Join(exeDir, "dist", "extensions", subDir),
			filepath.Join(exeDir, "..", "dist", "extensions", subDir),
			filepath.Join(exeDir, "..", "share", "ardublocks", "extensions", subDir),
			filepath.Join(exeDir, "..", "..", "extensions", subDir),
		)
	}

	if appDir := os.Getenv("APPDIR"); appDir != "" {
		candidates = append(candidates,
			filepath.Join(appDir, "dist", "extensions", subDir),
			filepath.Join(appDir, "usr", "share", "ardublocks", "extensions", subDir),
			filepath.Join(appDir, "extensions", subDir),
		)
	}

	if owd := os.Getenv("OWD"); owd != "" {
		candidates = append(candidates,
			filepath.Join(owd, "apps", "ardublocks", "dist", "extensions", subDir),
			filepath.Join(owd, "extensions", subDir),
		)
	}

	candidates = append(candidates,
		filepath.Join("/usr", "share", "ardublocks", "extensions", subDir),
		filepath.Join("/usr", "local", "share", "ardublocks", "extensions", subDir),
	)

	for _, cand := range candidates {
		if fi, err := os.Stat(cand); err == nil && fi.IsDir() {
			return cand
		}
	}

	return filepath.Join("dist", "extensions", subDir)
}

func extractEmbeddedExtensions(targetDir string) error {
	return fs.WalkDir(embeddedExtensions, ".", func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		rel := path
		const prefix = "embedded/extensions"
		if strings.HasPrefix(rel, prefix) {
			rel = strings.TrimPrefix(rel, prefix)
			rel = strings.TrimPrefix(rel, string(filepath.Separator))
			rel = strings.TrimPrefix(rel, "/")
		}
		if rel == "" || rel == "." {
			return nil
		}
		targetPath := filepath.Join(targetDir, rel)
		if d.IsDir() {
			return os.MkdirAll(targetPath, 0755)
		}
		data, err := embeddedExtensions.ReadFile(path)
		if err != nil {
			return err
		}
		if err := os.MkdirAll(filepath.Dir(targetPath), 0755); err != nil {
			return err
		}
		return os.WriteFile(targetPath, data, 0644)
	})
}

func (s *ExtensionService) Reload() error {
	var discovered []CatalogExtension

	// Discover builtin extensions
	builtinPath := resolveExtensionDir("builtin")
	discovered = append(discovered, discoverExtensionsInDir(builtinPath, "builtin")...)

	firstPartyPath := resolveExtensionDir("first-party")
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

	// If no extensions discovered from disk, unpack and load embedded extensions
	if len(discovered) == 0 {
		cacheDir := filepath.Join(os.TempDir(), "ardublocks-embedded-extensions")
		if err := extractEmbeddedExtensions(cacheDir); err == nil {
			discovered = append(discovered, discoverExtensionsInDir(filepath.Join(cacheDir, "builtin"), "builtin")...)
			discovered = append(discovered, discoverExtensionsInDir(filepath.Join(cacheDir, "first-party"), "first-party")...)
			slog.Info("Loaded embedded extensions into cache", "cacheDir", cacheDir, "count", len(discovered))
		} else {
			slog.Warn("Failed to extract embedded extensions", "error", err)
		}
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

	slog.Info("Extensions reloaded", "count", len(validCatalog), "builtinDir", builtinPath, "firstPartyDir", firstPartyPath)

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

func (s *ExtensionService) GetBundle(id string) (string, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	bundle, ok := s.bundles[id]
	return string(bundle), ok
}

func getThirdPartyExtensionsDir() (string, error) {
	if env := os.Getenv("ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR"); env != "" {
		return env, nil
	}
	homeDir, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(homeDir, ".ardublocks", "extensions"), nil
}

func validateGitSource(source string) error {
	trimmed := strings.TrimSpace(source)
	if trimmed == "" || strings.HasPrefix(trimmed, "-") {
		return fmt.Errorf("invalid git source %q", source)
	}
	u, err := url.Parse(trimmed)
	if err != nil || u.Scheme != "https" || u.Host == "" {
		return fmt.Errorf("git extension source must be an https:// URL, got %q", source)
	}
	return nil
}

func (s *ExtensionService) Install(source string, installType string) error {
	destDir, err := getThirdPartyExtensionsDir()
	if err != nil {
		return fmt.Errorf("failed to get extensions directory: %w", err)
	}
	if err := os.MkdirAll(destDir, 0755); err != nil {
		return fmt.Errorf("failed to create extensions directory: %w", err)
	}

	tempDir, err := os.MkdirTemp("", "ardublocks-ext-*")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tempDir)

	var extractedDir string
	switch strings.ToLower(installType) {
	case "git":
		if err := validateGitSource(source); err != nil {
			return err
		}
		cmd := exec.Command("git", "clone", "--depth", "1", "--", source, tempDir)
		if output, err := cmd.CombinedOutput(); err != nil {
			return fmt.Errorf("git clone failed: %s (%w)", string(output), err)
		}
		extractedDir = tempDir
	case "zip":
		if err := unzip(source, tempDir); err != nil {
			return fmt.Errorf("unzip failed: %w", err)
		}
		extractedDir = tempDir
	case "local", "":
		extractedDir = source
	default:
		return fmt.Errorf("unsupported install type: %s", installType)
	}

	// Find manifest.json to get the extension ID
	manifestPath := filepath.Join(extractedDir, "manifest.json")
	if _, err := os.Stat(manifestPath); err != nil {
		// If inside a single subfolder (common in zip downloads like repo-main/)
		entries, _ := os.ReadDir(extractedDir)
		if len(entries) == 1 && entries[0].IsDir() {
			subPath := filepath.Join(extractedDir, entries[0].Name(), "manifest.json")
			if _, err := os.Stat(subPath); err == nil {
				extractedDir = filepath.Join(extractedDir, entries[0].Name())
				manifestPath = subPath
			}
		}
	}

	manifestBytes, err := os.ReadFile(manifestPath)
	if err != nil {
		return fmt.Errorf("manifest.json not found in extension source: %w", err)
	}

	var manifest ExtensionManifestV1
	if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
		return fmt.Errorf("invalid manifest.json: %w", err)
	}

	if manifest.ID == "" {
		return fmt.Errorf("extension manifest missing 'id'")
	}

	if !isValidExtensionID(manifest.ID) {
		return fmt.Errorf("invalid extension id: %q (must contain only alphanumeric characters, dashes, and underscores)", manifest.ID)
	}

	targetDir := filepath.Join(destDir, manifest.ID)
	if filepath.Dir(filepath.Clean(targetDir)) != filepath.Clean(destDir) {
		return fmt.Errorf("invalid extension id: traversal detected in %q", manifest.ID)
	}
	// Remove existing if reinstalling
	_ = os.RemoveAll(targetDir)

	if err := copyDir(extractedDir, targetDir); err != nil {
		return fmt.Errorf("failed to copy extension: %w", err)
	}

	slog.Info("Successfully installed extension", "id", manifest.ID, "target", targetDir)
	return s.Reload()
}

func (s *ExtensionService) Uninstall(id string) error {
	if !isValidExtensionID(id) {
		return fmt.Errorf("invalid extension id: %q (must contain only alphanumeric characters, dashes, and underscores)", id)
	}

	destDir, err := getThirdPartyExtensionsDir()
	if err != nil {
		return fmt.Errorf("failed to get extensions directory: %w", err)
	}

	targetDir := filepath.Join(destDir, id)
	if filepath.Dir(filepath.Clean(targetDir)) != filepath.Clean(destDir) {
		return fmt.Errorf("invalid extension id: traversal detected in %q", id)
	}
	if _, err := os.Stat(targetDir); os.IsNotExist(err) {
		return fmt.Errorf("extension %q is not installed in %s", id, destDir)
	}

	if err := os.RemoveAll(targetDir); err != nil {
		return fmt.Errorf("failed to remove extension directory: %w", err)
	}

	slog.Info("Successfully uninstalled extension", "id", id)
	return s.Reload()
}

func copyDir(src, dst string) error {
	return filepath.Walk(src, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if info.Mode()&os.ModeSymlink != 0 {
			return fmt.Errorf("symlinks are not allowed in extensions: %s", path)
		}
		relPath, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		targetPath := filepath.Join(dst, relPath)
		if info.IsDir() {
			return os.MkdirAll(targetPath, info.Mode())
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		return os.WriteFile(targetPath, data, info.Mode())
	})
}

// maxZipEntrySize defines the maximum allowed decompressed file size per entry (50 MB) to guard against zip bombs.
const maxZipEntrySize = 50 * 1024 * 1024

func unzip(src, dst string) error {
	r, err := zip.OpenReader(src)
	if err != nil {
		return err
	}
	defer r.Close()

	for _, f := range r.File {
		if f.Mode()&os.ModeSymlink != 0 {
			return fmt.Errorf("symlinks are not allowed in extension zip: %s", f.Name)
		}
		fpath := filepath.Join(dst, f.Name)
		if !strings.HasPrefix(filepath.Clean(fpath), filepath.Clean(dst)+string(os.PathSeparator)) && filepath.Clean(fpath) != filepath.Clean(dst) {
			return fmt.Errorf("illegal file path in zip: %s", fpath)
		}
		if f.FileInfo().IsDir() {
			if err := os.MkdirAll(fpath, os.ModePerm); err != nil {
				return err
			}
			continue
		}
		if err := os.MkdirAll(filepath.Dir(fpath), os.ModePerm); err != nil {
			return err
		}
		outFile, err := os.OpenFile(fpath, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, f.Mode())
		if err != nil {
			return err
		}
		rc, err := f.Open()
		if err != nil {
			outFile.Close()
			return err
		}
		limitedRc := io.LimitReader(rc, maxZipEntrySize+1)
		n, err := io.Copy(outFile, limitedRc)
		outFile.Close()
		rc.Close()
		if err != nil {
			return err
		}
		if n > maxZipEntrySize {
			return fmt.Errorf("file in zip exceeds maximum allowed size (%d bytes): %s", maxZipEntrySize, fpath)
		}
	}
	return nil
}
