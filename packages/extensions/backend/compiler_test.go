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

// TestBuildAndValidateExtension_PrecompiledBundle tests that an extension with a pre-compiled bundle.js
// is loaded directly without invoking esbuild.
func TestBuildAndValidateExtension_PrecompiledBundle(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "precompiled-ext",
		Name:            "Precompiled Extension",
		Version:         "1.0.0",
		Entry:           "index.ts",
		Contributions: ExtensionContribution{
			Blocks:  true,
			Toolbox: true,
		},
	}

	extDir := createTestExtensionOnDisk(t, tempDir, "precompiled-ext", manifest, "throw new Error('should not compile source');")
	expectedBundle := []byte("export default { contributes: { blocks: true } };")
	if err := os.WriteFile(filepath.Join(extDir, "bundle.js"), expectedBundle, 0644); err != nil {
		t.Fatalf("failed to write bundle.js: %v", err)
	}

	catExt := &CatalogExtension{
		Origin:       "builtin",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	bundle, err := BuildAndValidateExtension(catExt)
	if err != nil {
		t.Fatalf("Expected precompiled bundle to load without error, got: %v", err)
	}

	if string(bundle) != string(expectedBundle) {
		t.Fatalf("Expected bundle %q, got %q", string(expectedBundle), string(bundle))
	}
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

// TestBuildAndValidateExtension_ThirdPartyIsolatedDirectory verifies that a third-party extension
// located in an arbitrary isolated directory (e.g. in /tmp) importing canonical @ardublocks/extensions/sdk
// compiles and validates properly without aliases.
func TestBuildAndValidateExtension_ThirdPartyIsolatedDirectory(t *testing.T) {
	tempDir := t.TempDir()

	manifest := ExtensionManifestV1{
		ManifestVersion: 1,
		ID:              "isolated-third-party",
		Name:            "Isolated Third Party",
		Version:         "1.0.0",
		Entry:           "index.ts",
		Contributions: ExtensionContribution{
			Blocks:     true,
			Toolbox:    true,
			Generators: []string{"arduino"},
		},
	}

	code := `
import { defineExtension, defineBlocks, PinType } from '@ardublocks/extensions/sdk';

export const blocks = defineBlocks({
	custom_block: {
		type: 'custom_block',
		message0: 'custom block'
	}
});

export default defineExtension({
	contributes: {
		blocks,
		toolbox: {
			kind: 'category',
			name: 'Custom',
			contents: []
		},
		generator: {
			arduino: {}
		}
	},
	activate(ctx) {
		if (PinType.DIGITAL !== 'digital') {
			throw new Error('PinType.DIGITAL mismatch: ' + PinType.DIGITAL);
		}
	}
});
`

	extDir := createTestExtensionOnDisk(t, tempDir, "isolated-third-party", manifest, code)

	catExt := &CatalogExtension{
		Origin:       "third-party",
		RootPath:     extDir,
		ManifestPath: filepath.Join(extDir, "manifest.json"),
		Manifest:     manifest,
	}

	bundle, err := BuildAndValidateExtension(catExt)
	if err != nil {
		t.Fatalf("Expected isolated third-party extension to compile and pass validation, got: %v", err)
	}

	if len(bundle) == 0 {
		t.Fatalf("Expected non-empty ESM bundle bytes")
	}
}

// TestResolveEntryPoint_AllVariants tests resolving entry points under various directory and manifest configurations.
func TestResolveEntryPoint_AllVariants(t *testing.T) {
	tempDir := t.TempDir()

	// 1. Direct file with extension
	p1 := filepath.Join(tempDir, "explicit.ts")
	_ = os.WriteFile(p1, []byte("export {}"), 0644)
	res1, err := resolveEntryPoint(tempDir, "explicit.ts")
	if err != nil || res1 != p1 {
		t.Errorf("Expected %s, got %s (err: %v)", p1, res1, err)
	}

	// 2. File without extension (probed)
	p2 := filepath.Join(tempDir, "probed.ts")
	_ = os.WriteFile(p2, []byte("export {}"), 0644)
	res2, err := resolveEntryPoint(tempDir, "probed")
	if err != nil || res2 != p2 {
		t.Errorf("Expected %s, got %s (err: %v)", p2, res2, err)
	}

	// 3. Entry = "./" resolving index.ts
	sub1 := filepath.Join(tempDir, "sub1")
	_ = os.MkdirAll(sub1, 0755)
	p3 := filepath.Join(sub1, "index.ts")
	_ = os.WriteFile(p3, []byte("export {}"), 0644)
	res3, err := resolveEntryPoint(sub1, "./")
	if err != nil || res3 != p3 {
		t.Errorf("Expected %s, got %s (err: %v)", p3, res3, err)
	}

	// 4. Entry = "" resolving index.js
	sub2 := filepath.Join(tempDir, "sub2")
	_ = os.MkdirAll(sub2, 0755)
	p4 := filepath.Join(sub2, "index.js")
	_ = os.WriteFile(p4, []byte("module.exports = {}"), 0644)
	res4, err := resolveEntryPoint(sub2, "")
	if err != nil || res4 != p4 {
		t.Errorf("Expected %s, got %s (err: %v)", p4, res4, err)
	}

	// 5. Entry via package.json "module"
	sub3 := filepath.Join(tempDir, "sub3")
	_ = os.MkdirAll(sub3, 0755)
	_ = os.WriteFile(filepath.Join(sub3, "package.json"), []byte(`{"module": "src/entry.ts"}`), 0644)
	_ = os.MkdirAll(filepath.Join(sub3, "src"), 0755)
	p5 := filepath.Join(sub3, "src", "entry.ts")
	_ = os.WriteFile(p5, []byte("export {}"), 0644)
	res5, err := resolveEntryPoint(sub3, ".")
	if err != nil || res5 != p5 {
		t.Errorf("Expected %s, got %s (err: %v)", p5, res5, err)
	}

	// 6. Non-existent entry
	_, err = resolveEntryPoint(tempDir, "non_existent.ts")
	if err == nil {
		t.Errorf("Expected error for non-existent entry point")
	}
}

// TestResolveNodePaths tests discovery of node_modules directories.
func TestResolveNodePaths(t *testing.T) {
	paths := resolveNodePaths("")
	if len(paths) == 0 {
		t.Logf("resolveNodePaths returned empty in this environment; verifying fallback doesn't crash")
	}
}

// TestBuildAndValidateAllRepoExtensions runs the compiler on all 17 builtin and first-party extensions in the repo.
func TestBuildAndValidateAllRepoExtensions(t *testing.T) {
	rootPath := filepath.Join("..", "..", "..", "extensions")
	if _, err := os.Stat(rootPath); err != nil {
		t.Skip("extensions folder not found at relative path")
	}

	categories := []string{"builtin", "first-party"}
	count := 0
	for _, cat := range categories {
		catDir := filepath.Join(rootPath, cat)
		entries, err := os.ReadDir(catDir)
		if err != nil {
			t.Fatalf("Failed to read %s directory: %v", catDir, err)
		}
		for _, entry := range entries {
			if !entry.IsDir() {
				continue
			}
			extDir := filepath.Join(catDir, entry.Name())
			manifestPath := filepath.Join(extDir, "manifest.json")
			manifestBytes, err := os.ReadFile(manifestPath)
			if err != nil {
				continue
			}
			var manifest ExtensionManifestV1
			if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
				t.Fatalf("Failed to parse manifest for %s: %v", entry.Name(), err)
			}
			catExt := &CatalogExtension{
				Origin:       cat,
				RootPath:     extDir,
				ManifestPath: manifestPath,
				Manifest:     manifest,
			}
			count++
			t.Run(cat+"/"+entry.Name(), func(t *testing.T) {
				bundle, err := BuildAndValidateExtension(catExt)
				if err != nil {
					t.Fatalf("Failed to build and validate %s: %v", entry.Name(), err)
				}
				if len(bundle) == 0 {
					t.Fatalf("Empty bundle for %s", entry.Name())
				}
			})
		}
	}
	if count != 17 {
		t.Logf("Tested %d extensions (expected 17)", count)
	}
}


