package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestParseVersion(t *testing.T) {
	tests := []struct {
		input    string
		wantFull string
		wantBase string
		wantQuad string
		wantErr  bool
	}{
		{"1.0.0-alpha", "1.0.0-alpha", "1.0.0", "1.0.0.0", false},
		{"v1.2.3-rc.1", "1.2.3-rc.1", "1.2.3", "1.2.3.0", false},
		{"2.0.0", "2.0.0", "2.0.0", "2.0.0.0", false},
		{"invalid", "", "", "", true},
		{"1.0", "", "", "", true},
	}

	for _, tc := range tests {
		got, err := parseVersion(tc.input)
		if (err != nil) != tc.wantErr {
			t.Fatalf("parseVersion(%q) err = %v, wantErr = %v", tc.input, err, tc.wantErr)
		}
		if tc.wantErr {
			continue
		}
		if got.full != tc.wantFull || got.base != tc.wantBase || got.quad != tc.wantQuad {
			t.Fatalf("parseVersion(%q) = %+v, want full=%q base=%q quad=%q", tc.input, got, tc.wantFull, tc.wantBase, tc.wantQuad)
		}
	}
}

func copyManifestFixtures(t *testing.T, srcRoot, dstRoot string) {
	t.Helper()
	seen := make(map[string]bool)
	for _, f := range manifestFields() {
		if seen[f.path] {
			continue
		}
		seen[f.path] = true
		data, err := os.ReadFile(filepath.Join(srcRoot, f.path))
		if err != nil {
			t.Fatalf("read fixture %s: %v", f.path, err)
		}
		dst := filepath.Join(dstRoot, f.path)
		if err := os.MkdirAll(filepath.Dir(dst), 0755); err != nil {
			t.Fatalf("mkdir %s: %v", dst, err)
		}
		if err := os.WriteFile(dst, data, 0644); err != nil {
			t.Fatalf("write fixture %s: %v", dst, err)
		}
	}
}

func TestVerifyRepoManifests(t *testing.T) {
	repoRoot := filepath.Join("..", "..")
	if err := verifyVersions(repoRoot, ""); err != nil {
		t.Fatalf("repo manifests failed verifyVersions: %v", err)
	}
	v, err := readConfigVersion(repoRoot)
	if err != nil {
		t.Fatalf("readConfigVersion: %v", err)
	}
	if err := verifyVersions(repoRoot, "v"+v.full); err != nil {
		t.Fatalf("verifyVersions with matching tag failed: %v", err)
	}
	if err := verifyVersions(repoRoot, "v9.9.9"); err == nil {
		t.Fatalf("expected error for mismatched tag")
	}
}

func TestSetAndVerifyVersionsPreservesManifestEntries(t *testing.T) {
	repoRoot := filepath.Join("..", "..")
	tmp := t.TempDir()
	copyManifestFixtures(t, repoRoot, tmp)

	if err := setVersions(tmp, "2.3.4-beta.1"); err != nil {
		t.Fatalf("setVersions failed: %v", err)
	}
	if err := verifyVersions(tmp, "v2.3.4-beta.1"); err != nil {
		t.Fatalf("verifyVersions after set failed: %v", err)
	}

	manifest, err := os.ReadFile(filepath.Join(tmp, "apps/ardublocks/build/windows/wails.exe.manifest"))
	if err != nil {
		t.Fatalf("read manifest: %v", err)
	}
	if !strings.Contains(string(manifest), `version="6.0.0.0"`) {
		t.Fatalf("Common-Controls dependency version was overwritten in wails.exe.manifest")
	}
}
