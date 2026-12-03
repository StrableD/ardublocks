package core

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type ProjectService struct{}

func NewProjectService() *ProjectService {
	return &ProjectService{}
}

func (s *ProjectService) ServiceName() string {
	return "ProjectService"
}

type ProjectSaveResult struct {
	Success   bool   `json:"success"`
	Cancelled bool   `json:"cancelled"`
	Path      string `json:"path,omitempty"`
	Message   string `json:"message,omitempty"`
}

type ProjectLoadResult struct {
	Success   bool   `json:"success"`
	Cancelled bool   `json:"cancelled"`
	Path      string `json:"path,omitempty"`
	Content   string `json:"content,omitempty"`
	Message   string `json:"message,omitempty"`
}

// ArdublocksProject represents the minimal required structure for a valid .ab project
type ArdublocksProject struct {
	Workspace any    `json:"workspace"`
	Fqbn      string `json:"fqbn,omitempty"`
	Language  string `json:"language,omitempty"`
}

// GetDocumentsDir returns the user's standard Documents directory or home directory.
func GetDocumentsDir() string {
	home, err := os.UserHomeDir()
	if err != nil {
		return ""
	}
	docs := filepath.Join(home, "Documents")
	if fi, err := os.Stat(docs); err == nil && fi.IsDir() {
		return docs
	}
	return home
}

// EnsureProjectExtension ensures that the file path ends with .ab (case-insensitive check).
func EnsureProjectExtension(path string) string {
	if !strings.HasSuffix(strings.ToLower(path), ".ab") {
		return path + ".ab"
	}
	return path
}

// HasValidProjectExtension checks if the path has a .ab extension.
func HasValidProjectExtension(path string) bool {
	return strings.HasSuffix(strings.ToLower(path), ".ab")
}

// ValidateProjectContent parses and validates the json content of an Ardublocks project file.
func ValidateProjectContent(content []byte) (*ArdublocksProject, error) {
	if len(content) == 0 {
		return nil, errors.New("project file is empty")
	}
	var proj ArdublocksProject
	if err := json.Unmarshal(content, &proj); err != nil {
		return nil, fmt.Errorf("corrupted project JSON: %w", err)
	}
	if proj.Workspace == nil {
		return nil, errors.New("invalid project file: missing workspace definition")
	}
	return &proj, nil
}

// validateProjectPath ensures direct path operations are blocked in server mode
// and confined to ARDUBLOCKS_PROJECTS_DIR when configured.
func validateProjectPath(p string) (string, error) {
	if isServer {
		return "", errors.New("direct filesystem path access is disabled in server mode")
	}
	if p == "" {
		return "", errors.New("project path cannot be empty")
	}
	clean := filepath.Clean(p)
	if baseDir := strings.TrimSpace(os.Getenv("ARDUBLOCKS_PROJECTS_DIR")); baseDir != "" {
		absBase, err := filepath.Abs(baseDir)
		if err != nil {
			return "", fmt.Errorf("invalid projects base dir: %w", err)
		}
		if resolvedBase, err := filepath.EvalSymlinks(absBase); err == nil {
			absBase = resolvedBase
		}
		absTarget, err := filepath.Abs(clean)
		if err != nil {
			return "", fmt.Errorf("invalid project path: %w", err)
		}
		parentDir := filepath.Dir(absTarget)
		if resolvedParent, err := filepath.EvalSymlinks(parentDir); err == nil {
			absTarget = filepath.Join(resolvedParent, filepath.Base(absTarget))
		}
		rel, err := filepath.Rel(absBase, absTarget)
		if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
			return "", fmt.Errorf("project path %q escapes allowed directory", p)
		}
	}
	return clean, nil
}

// SaveProjectToPath validates and writes the project file to the specified target path.
func (s *ProjectService) SaveProjectToPath(targetPath string, content string) (*ProjectSaveResult, error) {
	cleanPath, err := validateProjectPath(targetPath)
	if err != nil {
		return nil, err
	}
	if _, err := ValidateProjectContent([]byte(content)); err != nil {
		return nil, fmt.Errorf("invalid project content: %w", err)
	}

	targetPath = EnsureProjectExtension(cleanPath)

	if err := os.MkdirAll(filepath.Dir(targetPath), 0755); err != nil {
		return nil, fmt.Errorf("failed to create directory: %w", err)
	}

	if err := os.WriteFile(targetPath, []byte(content), 0644); err != nil {
		return nil, fmt.Errorf("failed to write file: %w", err)
	}

	return &ProjectSaveResult{
		Success: true,
		Path:    targetPath,
		Message: "Project saved successfully",
	}, nil
}

// LoadProjectFromPath validates extension, reads file, parses and returns the project data.
func (s *ProjectService) LoadProjectFromPath(chosen string) (*ProjectLoadResult, error) {
	cleanPath, err := validateProjectPath(chosen)
	if err != nil {
		return nil, err
	}
	if !HasValidProjectExtension(cleanPath) {
		return nil, errors.New("invalid file type: only .ab files are supported")
	}

	data, err := os.ReadFile(cleanPath)
	if err != nil {
		return nil, fmt.Errorf("failed to read file: %w", err)
	}

	if _, err := ValidateProjectContent(data); err != nil {
		return nil, err
	}

	return &ProjectLoadResult{
		Success: true,
		Path:    cleanPath,
		Content: string(data),
		Message: "Project loaded successfully",
	}, nil
}

// SaveProject prompts the user with a native SaveFileDialog, validates and enforces .ab,
// confirms overwrite if necessary, and writes the project file.
func (s *ProjectService) SaveProject(content string) (*ProjectSaveResult, error) {
	app := application.Get()
	if app == nil || app.Dialog == nil || isServer {
		return nil, errors.New("native dialogs not available")
	}

	// Basic validation of content before saving
	if _, err := ValidateProjectContent([]byte(content)); err != nil {
		return nil, fmt.Errorf("invalid project content: %w", err)
	}

	docsDir := GetDocumentsDir()
	dlg := app.Dialog.SaveFile()
	dlg.SetOptions(&application.SaveFileDialogOptions{
		Title: "Save Ardublocks Project",
	})
	dlg.SetMessage("Save Ardublocks Project")
	dlg.SetFilename("project.ab")
	if docsDir != "" {
		dlg.SetDirectory(docsDir)
	}
	// Strictly only .ab files
	dlg.AddFilter("Ardublocks Project (*.ab)", "*.ab")

	chosen, err := dlg.PromptForSingleSelection()
	if err != nil {
		return nil, err
	}
	if chosen == "" {
		// User cancelled dialog
		return &ProjectSaveResult{Cancelled: true}, nil
	}

	targetPath := EnsureProjectExtension(chosen)

	// Overwrite confirmation: if the target file already exists, prompt user
	if fi, err := os.Stat(targetPath); err == nil && !fi.IsDir() {
		confirmed := false
		q := app.Dialog.Question()
		q.SetTitle("Confirm Overwrite")
		q.SetMessage(fmt.Sprintf("A file named '%s' already exists. Do you want to replace it?", filepath.Base(targetPath)))
		replaceBtn := q.AddButton("Replace").OnClick(func() {
			confirmed = true
		})
		q.AddButton("Cancel").SetAsCancel().OnClick(func() {
			confirmed = false
		})
		q.SetDefaultButton(replaceBtn)
		q.Show()

		if !confirmed {
			return &ProjectSaveResult{Cancelled: true}, nil
		}
	}

	return s.SaveProjectToPath(targetPath, content)
}

// LoadProject prompts the user with a native OpenFileDialog, validates the .ab extension,
// reads and validates the project JSON, and returns the project data.
func (s *ProjectService) LoadProject() (*ProjectLoadResult, error) {
	app := application.Get()
	if app == nil || app.Dialog == nil || isServer {
		return nil, errors.New("native dialogs not available")
	}

	docsDir := GetDocumentsDir()
	dlg := app.Dialog.OpenFile()
	dlg.SetTitle("Open Ardublocks Project")
	if docsDir != "" {
		dlg.SetDirectory(docsDir)
	}
	// Strictly only .ab files
	dlg.AddFilter("Ardublocks Project (*.ab)", "*.ab")

	chosen, err := dlg.PromptForSingleSelection()
	if err != nil {
		return nil, err
	}
	if chosen == "" {
		// User cancelled dialog
		return &ProjectLoadResult{Cancelled: true}, nil
	}

	return s.LoadProjectFromPath(chosen)
}

// GetDocumentsDirectory returns the user documents directory path.
func (s *ProjectService) GetDocumentsDirectory() (string, error) {
	return GetDocumentsDir(), nil
}

// WriteProjectFile writes validated project content to disk ensuring .ab extension.
func (s *ProjectService) WriteProjectFile(targetPath string, content string) error {
	_, err := s.SaveProjectToPath(targetPath, content)
	return err
}

// ReadProjectFile reads and validates project content from disk.
func (s *ProjectService) ReadProjectFile(path string) (string, error) {
	res, err := s.LoadProjectFromPath(path)
	if err != nil {
		return "", err
	}
	return res.Content, nil
}
