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
}
