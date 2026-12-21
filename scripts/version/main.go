package main

import (
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

var semverRe = regexp.MustCompile(`^(\d+\.\d+\.\d+)(?:-([0-9A-Za-z.-]+))?$`)

type versionParts struct {
	full string
	base string
	quad string
}

type manifestField struct {
	path     string
	label    string
	pattern  *regexp.Regexp
	expected func(versionParts) string
}

func manifestFields() []manifestField {
	return []manifestField{
		{
			path:     "apps/ardublocks/build/config.yml",
			label:    "config.yml info.version",
			pattern:  regexp.MustCompile(`(?m)(^\s+version:\s*")([^"]+)(")`),
			expected: func(v versionParts) string { return v.full },
		},
		{
			path:     "apps/ardublocks/build/windows/info.json",
			label:    "windows/info.json file_version",
			pattern:  regexp.MustCompile(`("file_version":\s*")([^"]+)(")`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/windows/info.json",
			label:    "windows/info.json product_version",
			pattern:  regexp.MustCompile(`("product_version":\s*")([^"]+)(")`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/windows/info.json",
			label:    "windows/info.json ProductVersion",
			pattern:  regexp.MustCompile(`("ProductVersion":\s*")([^"]+)(")`),
			expected: func(v versionParts) string { return v.full },
		},
		{
			path:     "apps/ardublocks/build/windows/nsis/project.nsi",
			label:    "nsis/project.nsi INFO_PRODUCTVERSION",
			pattern:  regexp.MustCompile(`(!define\s+INFO_PRODUCTVERSION\s+")([^"]+)(")`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/windows/wails.exe.manifest",
			label:    "windows/wails.exe.manifest assemblyIdentity.version",
			pattern:  regexp.MustCompile(`(<assemblyIdentity\s+[^>]*\bversion=")([^"]+)(")`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/windows/msix/template.xml",
			label:    "msix/template.xml Version",
			pattern:  regexp.MustCompile(`(?m)(^\s*Version=")([^"]+)(")`),
			expected: func(v versionParts) string { return v.quad },
		},
		{
			path:     "apps/ardublocks/build/windows/msix/app_manifest.xml",
			label:    "msix/app_manifest.xml Version",
			pattern:  regexp.MustCompile(`(?m)(^\s*Version=")([^"]+)(")`),
			expected: func(v versionParts) string { return v.quad },
		},
		{
			path:     "apps/ardublocks/build/linux/nfpm/ardublocks.yaml",
			label:    "linux/nfpm/ardublocks.yaml version",
			pattern:  regexp.MustCompile(`(?m)(^version:\s*")([^"]+)(")`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/darwin/Info.plist",
			label:    "darwin/Info.plist CFBundleVersion",
			pattern:  regexp.MustCompile(`(<key>CFBundleVersion</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/darwin/Info.plist",
			label:    "darwin/Info.plist CFBundleShortVersionString",
			pattern:  regexp.MustCompile(`(<key>CFBundleShortVersionString</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/darwin/Info.dev.plist",
			label:    "darwin/Info.dev.plist CFBundleVersion",
			pattern:  regexp.MustCompile(`(<key>CFBundleVersion</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/darwin/Info.dev.plist",
			label:    "darwin/Info.dev.plist CFBundleShortVersionString",
			pattern:  regexp.MustCompile(`(<key>CFBundleShortVersionString</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/ios/Info.plist",
			label:    "ios/Info.plist CFBundleShortVersionString",
			pattern:  regexp.MustCompile(`(<key>CFBundleShortVersionString</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/ios/Info.plist",
			label:    "ios/Info.plist CFBundleVersion",
			pattern:  regexp.MustCompile(`(<key>CFBundleVersion</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base },
		},
		{
			path:     "apps/ardublocks/build/ios/Info.dev.plist",
			label:    "ios/Info.dev.plist CFBundleShortVersionString",
			pattern:  regexp.MustCompile(`(<key>CFBundleShortVersionString</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base + "-dev" },
		},
		{
			path:     "apps/ardublocks/build/ios/Info.dev.plist",
			label:    "ios/Info.dev.plist CFBundleVersion",
			pattern:  regexp.MustCompile(`(<key>CFBundleVersion</key>\s*<string>)([^<]+)(</string>)`),
			expected: func(v versionParts) string { return v.base },
		},
	}
}

func parseVersion(raw string) (versionParts, error) {
	trimmed := strings.TrimPrefix(strings.TrimSpace(raw), "v")
	m := semverRe.FindStringSubmatch(trimmed)
	if m == nil {
		return versionParts{}, fmt.Errorf("invalid version %q: expected X.Y.Z or X.Y.Z-prerelease", raw)
	}
	return versionParts{
		full: trimmed,
		base: m[1],
		quad: m[1] + ".0",
	}, nil
}

func readConfigVersion(root string) (versionParts, error) {
	data, err := os.ReadFile(filepath.Join(root, "apps/ardublocks/build/config.yml"))
	if err != nil {
		return versionParts{}, err
	}
	re := regexp.MustCompile(`(?m)^\s+version:\s*"([^"]+)"`)
	m := re.FindSubmatch(data)
	if m == nil {
		return versionParts{}, fmt.Errorf("could not find info.version in apps/ardublocks/build/config.yml")
	}
	return parseVersion(string(m[1]))
}

func extractFirst(content string, re *regexp.Regexp) (string, error) {
	m := re.FindStringSubmatch(content)
	if len(m) < 4 {
		return "", fmt.Errorf("pattern %q not found", re.String())
	}
	return m[2], nil
}

func replaceFirst(content string, re *regexp.Regexp, value string) (string, error) {
	loc := re.FindStringSubmatchIndex(content)
	if len(loc) < 8 {
		return "", fmt.Errorf("pattern %q not found", re.String())
	}
	return content[:loc[4]] + value + content[loc[5]:], nil
}

func verifyVersions(root, tag string) error {
	v, err := readConfigVersion(root)
	if err != nil {
		return err
	}
	if tag != "" && tag != "v"+v.full {
		return fmt.Errorf("git tag %q does not match config.yml info.version %q (expected %q)", tag, v.full, "v"+v.full)
	}

	var errs []string
	cache := make(map[string]string)
	for _, field := range manifestFields() {
		content, ok := cache[field.path]
		if !ok {
			raw, readErr := os.ReadFile(filepath.Join(root, field.path))
			if readErr != nil {
				errs = append(errs, fmt.Sprintf("%s: %v", field.label, readErr))
				continue
			}
			content = string(raw)
			cache[field.path] = content
		}

		got, matchErr := extractFirst(content, field.pattern)
		if matchErr != nil {
			errs = append(errs, fmt.Sprintf("%s: %v", field.label, matchErr))
			continue
		}
		want := field.expected(v)
		if got != want {
			errs = append(errs, fmt.Sprintf("%s: got %q, want %q", field.label, got, want))
		}
	}

	if len(errs) > 0 {
		return fmt.Errorf("version mismatch:\n  - %s", strings.Join(errs, "\n  - "))
	}
	return nil
}

func setVersions(root, rawVersion string) error {
	v, err := parseVersion(rawVersion)
	if err != nil {
		return err
	}

	contents := make(map[string]string)
	modes := make(map[string]os.FileMode)
	order := make([]string, 0)

	for _, field := range manifestFields() {
		content, ok := contents[field.path]
		if !ok {
			fullPath := filepath.Join(root, field.path)
			info, statErr := os.Stat(fullPath)
			if statErr != nil {
				return statErr
			}
			raw, readErr := os.ReadFile(fullPath)
			if readErr != nil {
				return readErr
			}
			content = string(raw)
			modes[field.path] = info.Mode()
			order = append(order, field.path)
		}

		updated, repErr := replaceFirst(content, field.pattern, field.expected(v))
		if repErr != nil {
			return fmt.Errorf("%s: %w", field.label, repErr)
		}
		contents[field.path] = updated
	}

	for _, relPath := range order {
		if err := os.WriteFile(filepath.Join(root, relPath), []byte(contents[relPath]), modes[relPath]); err != nil {
			return err
		}
	}
	return nil
}

func run(args []string) error {
	if len(args) == 0 {
		return fmt.Errorf("usage: version <verify [--tag vX.Y.Z] | sync | set <X.Y.Z[-prerelease]>>")
	}

	switch args[0] {
	case "verify":
		fs := flag.NewFlagSet("verify", flag.ContinueOnError)
		tag := fs.String("tag", "", "expected git tag (e.g. v1.0.0-alpha)")
		if err := fs.Parse(args[1:]); err != nil {
			return err
		}
		if err := verifyVersions(".", *tag); err != nil {
			return err
		}
		v, _ := readConfigVersion(".")
		fmt.Printf("Version %s verified across all build manifests.\n", v.full)
		return nil
	case "sync":
		v, err := readConfigVersion(".")
		if err != nil {
			return err
		}
		if err := setVersions(".", v.full); err != nil {
			return err
		}
		fmt.Printf("Synced version %s from config.yml across all build manifests.\n", v.full)
		return nil
	case "set":
		if len(args) != 2 {
			return fmt.Errorf("usage: version set <X.Y.Z[-prerelease]>")
		}
		if err := setVersions(".", args[1]); err != nil {
			return err
		}
		v, _ := parseVersion(args[1])
		fmt.Printf("Updated version to %s across all build manifests.\n", v.full)
		return nil
	default:
		return fmt.Errorf("unknown subcommand %q (expected verify, sync, or set)", args[0])
	}
}

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
