package backend

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

// helper to create an extension on disk with manifest and entry file
func createTestExtensionOnDisk(t *testing.T, root string, id string, manifest ExtensionManifestV1, entryContent string) string {
	t.Helper()
	extDir := filepath.Join(root, id)
	if err := os.MkdirAll(extDir, 0755); err != nil {
		t.Fatalf("failed to create extension directory: %v", err)
	}

	manifestBytes, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		t.Fatalf("failed to marshal manifest: %v", err)
	}

	if err := os.WriteFile(filepath.Join(extDir, "manifest.json"), manifestBytes, 0644); err != nil {
		t.Fatalf("failed to write manifest.json: %v", err)
	}

	if entryContent != "" && manifest.Entry != "" {
		if err := os.WriteFile(filepath.Join(extDir, manifest.Entry), []byte(entryContent), 0644); err != nil {
			t.Fatalf("failed to write entry file %s: %v", manifest.Entry, err)
		}
	}

	return extDir
}

// TestBuildAndValidateExtension_ValidTS tests compilation and sandboxed validation of a valid TypeScript extension.
func TestBuildAndValidateExtension_ValidTS(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "servo-ext",
		Name:            "Servo Controller",
		Version:         "1.0.0",
		Entry:           "index.ts",
		Contributions: ExtensionContribution{
			Blocks:     true,
			Toolbox:    true,
			Generators: []string{"arduino"},
		},
	}

	tsCode := `
export const contributes = {
	blocks: true,
	toolbox: true,
	generators: ["arduino"]
};

export function activate(context: any): void {
	if (!context.Blockly || !context.workspace || !context.services) {
		throw new Error("Context missing expected fields");
	}
	if (!context.services.arduino || !context.services.device) {
		throw new Error("Services missing arduino or device");
	}
}
`

	extDir := createTestExtensionOnDisk(t, tempDir, "servo-ext", manifest, tsCode)

	catExt := &CatalogExtension{
		Origin:       "builtin",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	bundle, err := BuildAndValidateExtension(catExt)
	if err != nil {
		t.Fatalf("Expected valid extension to compile and pass validation, got err: %v", err)
	}

	if len(bundle) == 0 {
		t.Fatalf("Expected non-empty ESM bundle bytes")
	}
}

// TestBuildAndValidateExtension_WithoutActivate tests extension that only exports contributes.
func TestBuildAndValidateExtension_WithoutActivate(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "static-ext",
		Name:            "Static Extension",
		Version:         "1.0.0",
		Entry:           "index.js",
		Contributions: ExtensionContribution{
			Blocks:  true,
			Toolbox: true,
		},
	}

	jsCode := `
module.exports = {
	contributes: {
		blocks: true,
		toolbox: true
	}
};
`

	extDir := createTestExtensionOnDisk(t, tempDir, "static-ext", manifest, jsCode)

	catExt := &CatalogExtension{
		Origin:       "first-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	bundle, err := BuildAndValidateExtension(catExt)
	if err != nil {
		t.Fatalf("Expected extension without activate() to succeed, got: %v", err)
	}

	if len(bundle) == 0 {
		t.Fatalf("Expected non-empty ESM bundle bytes")
	}
}

// TestBuildAndValidateExtension_SyntaxError tests that invalid TypeScript/JavaScript syntax fails.
func TestBuildAndValidateExtension_SyntaxError(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "syntax-error-ext",
		Name:            "Syntax Error Ext",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}

	badCode := `export const contributes = {{{ broken syntax ;;;`

	extDir := createTestExtensionOnDisk(t, tempDir, "syntax-error-ext", manifest, badCode)

	catExt := &CatalogExtension{
		Origin:       "third-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	_, err := BuildAndValidateExtension(catExt)
	if err == nil {
		t.Fatalf("Expected syntax error to fail compilation")
	}
}

// TestBuildAndValidateExtension_MissingEntryFile tests that a missing entry file returns an error.
func TestBuildAndValidateExtension_MissingEntryFile(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "missing-entry-ext",
		Name:            "Missing Entry Ext",
		Version:         "1.0.0",
		Entry:           "does_not_exist.ts",
	}

	extDir := createTestExtensionOnDisk(t, tempDir, "missing-entry-ext", manifest, "")

	catExt := &CatalogExtension{
		Origin:       "third-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	_, err := BuildAndValidateExtension(catExt)
	if err == nil {
		t.Fatalf("Expected error when entry file does not exist")
	}
}

// TestBuildAndValidateExtension_RuntimeErrorDuringEvaluation tests that top-level execution error fails validation.
func TestBuildAndValidateExtension_RuntimeErrorDuringEvaluation(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "runtime-error-ext",
		Name:            "Runtime Error Ext",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}

	code := `throw new Error("Immediate evaluation crash");`

	extDir := createTestExtensionOnDisk(t, tempDir, "runtime-error-ext", manifest, code)

	catExt := &CatalogExtension{
		Origin:       "third-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	_, err := BuildAndValidateExtension(catExt)
	if err == nil {
		t.Fatalf("Expected runtime exception during VM evaluation to fail validation")
	}
}

// TestBuildAndValidateExtension_ActivateThrowsError tests that exceptions inside activate() fail validation.
func TestBuildAndValidateExtension_ActivateThrowsError(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "activate-error-ext",
		Name:            "Activate Error Ext",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}

	code := `
export const contributes = { blocks: true };
export function activate(ctx: any) {
	throw new Error("Activate execution crashed");
}
`

	extDir := createTestExtensionOnDisk(t, tempDir, "activate-error-ext", manifest, code)

	catExt := &CatalogExtension{
		Origin:       "third-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	_, err := BuildAndValidateExtension(catExt)
	if err == nil {
		t.Fatalf("Expected activate() exception to fail validation")
	}
}

// TestBuildAndValidateExtension_MissingContributesExport tests that absence of contributes export fails validation.
func TestBuildAndValidateExtension_MissingContributesExport(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "no-contributes-ext",
		Name:            "No Contributes Ext",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}

	code := `
export function activate(ctx: any) {
	// activate without contributes
}
`

	extDir := createTestExtensionOnDisk(t, tempDir, "no-contributes-ext", manifest, code)

	catExt := &CatalogExtension{
		Origin:       "third-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	_, err := BuildAndValidateExtension(catExt)
	if err == nil {
		t.Fatalf("Expected missing 'contributes' export to fail validation")
	}
}

// TestBuildAndValidateExtension_InfiniteLoopTimeout verifies that malicious or poorly written extensions
// containing infinite loops do not hang the Go backend and are safely terminated by the timeout.
func TestBuildAndValidateExtension_InfiniteLoopTimeout(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "infinite-loop-ext",
		Name:            "Infinite Loop Ext",
		Version:         "1.0.0",
		Entry:           "index.ts",
	}

	code := `
export const contributes = { blocks: true };
while (true) {
	// Malicious infinite loop
}
`

	extDir := createTestExtensionOnDisk(t, tempDir, "infinite-loop-ext", manifest, code)

	catExt := &CatalogExtension{
		Origin:       "third-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	_, err := BuildAndValidateExtension(catExt)
	if err == nil {
		t.Fatalf("Expected infinite loop to be caught and terminated by sandbox timeout, but it succeeded")
	}
}
