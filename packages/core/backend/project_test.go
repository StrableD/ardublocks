package core

import (
	"os"
	"path/filepath"
	"testing"
)

func TestProjectService_ExtensionHandling(t *testing.T) {
	tests := []struct {
		input    string
		expected string
		isValid  bool
	}{
		{"myproject", "myproject.ab", false},
		{"myproject.ab", "myproject.ab", true},
		{"myproject.AB", "myproject.AB", true},
		{"nested/path/to/sketch", "nested/path/to/sketch.ab", false},
		{"nested/path/to/sketch.ab", "nested/path/to/sketch.ab", true},
		{"project.json", "project.json.ab", false},
	}

	for _, tt := range tests {
		ensured := EnsureProjectExtension(tt.input)
		if ensured != tt.expected {
			t.Errorf("EnsureProjectExtension(%q) = %q, want %q", tt.input, ensured, tt.expected)
		}
		valid := HasValidProjectExtension(tt.input)
		if valid != tt.isValid {
			t.Errorf("HasValidProjectExtension(%q) = %v, want %v", tt.input, valid, tt.isValid)
		}
	}
}

func TestProjectService_ValidateContent(t *testing.T) {
	// Valid content with workspace
	validJSON := []byte(`{
		"workspace": {
			"blocks": { "languageVersion": 0 }
		},
		"fqbn": "arduino:avr:uno",
		"language": "arduino"
	}`)
	proj, err := ValidateProjectContent(validJSON)
	if err != nil {
		t.Fatalf("ValidateProjectContent failed on valid JSON: %v", err)
	}
	if proj.Fqbn != "arduino:avr:uno" {
		t.Errorf("Expected fqbn 'arduino:avr:uno', got '%s'", proj.Fqbn)
	}

	// Empty content
	if _, err := ValidateProjectContent([]byte{}); err == nil {
		t.Error("Expected error for empty content, got nil")
	}

	// Malformed JSON
	if _, err := ValidateProjectContent([]byte("{ malformed json }")); err == nil {
		t.Error("Expected error for malformed JSON, got nil")
	}

	// Missing workspace
	missingWorkspace := []byte(`{"fqbn": "arduino:avr:uno", "language": "arduino"}`)
	if _, err := ValidateProjectContent(missingWorkspace); err == nil {
		t.Error("Expected error for missing workspace, got nil")
	}
}

func TestProjectService_DocumentsDir(t *testing.T) {
	dir := GetDocumentsDir()
	if dir == "" {
		t.Error("GetDocumentsDir returned empty string")
	}
}

func TestProjectService_WriteAndReadProjectFile(t *testing.T) {
	service := NewProjectService()
	tmpDir := t.TempDir()
	targetPath := filepath.Join(tmpDir, "test_project") // without .ab

	validContent := `{"workspace":{"blocks":{}},"fqbn":"arduino:avr:nano","language":"arduino"}`

	// Write
	err := service.WriteProjectFile(targetPath, validContent)
	if err != nil {
		t.Fatalf("WriteProjectFile failed: %v", err)
	}

	// Check file created with .ab extension
	expectedPath := targetPath + ".ab"
	if _, err := os.Stat(expectedPath); os.IsNotExist(err) {
		t.Fatalf("Expected file to exist at %s", expectedPath)
	}

	// Read
	readContent, err := service.ReadProjectFile(expectedPath)
	if err != nil {
		t.Fatalf("ReadProjectFile failed: %v", err)
	}
	if readContent != validContent {
		t.Errorf("Read content mismatch: got %s, want %s", readContent, validContent)
	}

	// Read non-.ab file should error
	nonAbPath := filepath.Join(tmpDir, "other.json")
	_ = os.WriteFile(nonAbPath, []byte(validContent), 0644)
	if _, err := service.ReadProjectFile(nonAbPath); err == nil {
		t.Error("Expected error when reading non-.ab file, got nil")
	}

	// Write invalid content should error
	if err := service.WriteProjectFile(targetPath, "invalid json"); err == nil {
		t.Error("Expected error when writing invalid json, got nil")
	}

	// Read corrupted .ab file should error
	corruptPath := filepath.Join(tmpDir, "corrupt.ab")
	_ = os.WriteFile(corruptPath, []byte("{ corrupt json }"), 0644)
	if _, err := service.ReadProjectFile(corruptPath); err == nil {
		t.Error("Expected error when reading corrupt .ab file, got nil")
	}
}

func TestProjectService_ServiceMethods(t *testing.T) {
	service := NewProjectService()

	if name := service.ServiceName(); name != "ProjectService" {
		t.Errorf("Expected 'ProjectService', got '%s'", name)
	}

	docs, err := service.GetDocumentsDirectory()
	if err != nil || docs == "" {
		t.Errorf("GetDocumentsDirectory failed or returned empty: %v", err)
	}

	// SaveProject when dialog returns cancelled / empty selection
	saveRes, err := service.SaveProject(`{"workspace":{}}`)
	if err != nil {
		t.Fatalf("Unexpected error from SaveProject: %v", err)
	}
	if !saveRes.Cancelled {
		t.Errorf("Expected saveRes.Cancelled to be true when dialog is unstarted")
	}

	// SaveProject with invalid content
	_, err = service.SaveProject(`invalid content`)
	if err == nil {
		t.Errorf("Expected error from SaveProject with invalid JSON")
	}

	// LoadProject when dialog returns cancelled / empty selection
	loadRes, err := service.LoadProject()
	if err != nil {
		t.Fatalf("Unexpected error from LoadProject: %v", err)
	}
	if !loadRes.Cancelled {
		t.Errorf("Expected loadRes.Cancelled to be true when dialog is unstarted")
	}
}

func TestProjectService_PathConfinement(t *testing.T) {
	baseDir := t.TempDir()
	outsideDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_PROJECTS_DIR", baseDir)

	service := NewProjectService()

	// Path inside baseDir succeeds
	inside := filepath.Join(baseDir, "valid.ab")
	if err := service.WriteProjectFile(inside, `{"workspace":{}}`); err != nil {
		t.Fatalf("Expected inside path to succeed, got: %v", err)
	}

	// Traversal escaping baseDir fails
	escapePath := filepath.Join(baseDir, "..", filepath.Base(outsideDir), "evil.ab")
	if err := service.WriteProjectFile(escapePath, `{"workspace":{}}`); err == nil {
		t.Errorf("Expected traversal path to be rejected")
	}
	if _, err := service.ReadProjectFile(escapePath); err == nil {
		t.Errorf("Expected traversal read to be rejected")
	}
}
