package backend

import (
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/dop251/goja"
	"github.com/evanw/esbuild/pkg/api"
)

// resolveEntryPoint resolves the entry point file for an extension, supporting
// explicit file paths, directory paths (e.g. "./"), package.json main/module,
// and standard ECMAScript candidate filenames.
func resolveEntryPoint(rootPath, entry string) (string, error) {
	if filepath.IsAbs(entry) {
		return "", fmt.Errorf("entry point %q must be a relative path, absolute paths are not allowed", entry)
	}

	cleanRoot := filepath.Clean(rootPath)
	target := filepath.Join(cleanRoot, entry)
	cleanTarget := filepath.Clean(target)
	if !strings.HasPrefix(cleanTarget, cleanRoot+string(os.PathSeparator)) && cleanTarget != cleanRoot {
		return "", fmt.Errorf("entry point %q resolves outside extension root %q", entry, rootPath)
	}

	fi, err := os.Stat(cleanTarget)
	if err == nil && !fi.IsDir() {
		return cleanTarget, nil
	}

	extProbes := []string{".ts", ".js", ".mjs", ".cjs", ".tsx", ".jsx"}
	for _, ext := range extProbes {
		candPath := cleanTarget + ext
		cleanCand := filepath.Clean(candPath)
		if !strings.HasPrefix(cleanCand, cleanRoot+string(os.PathSeparator)) {
			continue
		}
		if s, err := os.Stat(cleanCand); err == nil && !s.IsDir() {
			return cleanCand, nil
		}
	}

	dir := target
	if err != nil || !fi.IsDir() {
		dir = filepath.Dir(target)
	}

	// 1. Check package.json main/module if present
	pkgJsonPath := filepath.Join(dir, "package.json")
	if pkgBytes, err := os.ReadFile(pkgJsonPath); err == nil {
		var pkg struct {
			Module string `json:"module"`
			Main   string `json:"main"`
		}
		if err := json.Unmarshal(pkgBytes, &pkg); err == nil {
			for _, candidate := range []string{pkg.Module, pkg.Main} {
				if candidate != "" {
					candPath := filepath.Join(dir, candidate)
					cleanCand := filepath.Clean(candPath)
					if !strings.HasPrefix(cleanCand, cleanRoot+string(os.PathSeparator)) && cleanCand != cleanRoot {
						continue
					}
					if s, err := os.Stat(cleanCand); err == nil && !s.IsDir() {
						return cleanCand, nil
					}
					for _, ext := range extProbes {
						probePath := cleanCand + ext
						if s, err := os.Stat(probePath); err == nil && !s.IsDir() {
							return probePath, nil
						}
					}
				}
			}
		}
	}

	// 2. Standard ECMAScript candidate files in priority order
	candidates := []string{
		"index.ts", "index.js", "index.mjs", "index.cjs",
		"main.ts", "main.js", "main.mjs", "main.cjs",
	}
	for _, cand := range candidates {
		candPath := filepath.Join(dir, cand)
		if s, err := os.Stat(candPath); err == nil && !s.IsDir() {
			return candPath, nil
		}
	}

	// Also check in rootPath directly if dir != rootPath
	if dir != rootPath {
		for _, cand := range candidates {
			candPath := filepath.Join(rootPath, cand)
			if s, err := os.Stat(candPath); err == nil && !s.IsDir() {
				return candPath, nil
			}
		}
	}

	return "", fmt.Errorf("unable to resolve entry point in %s with entry %q", rootPath, entry)
}

// resolveNodePaths discovers directory paths containing node_modules (e.g. with @ardublocks packages)
// so that third-party extensions in isolated directories can resolve canonical @ardublocks/* packages.
func resolveNodePaths(rootPath string) []string {
	var paths []string
	seen := make(map[string]bool)

	addPath := func(dir string) {
		if dir == "" || seen[dir] {
			return
		}
		if fi, err := os.Stat(dir); err == nil && fi.IsDir() {
			seen[dir] = true
			paths = append(paths, dir)
		}
	}

	if env := os.Getenv("ARDUBLOCKS_NODE_PATH"); env != "" {
		addPath(env)
	}

	checkDirUpwards := func(start string) {
		for dir := start; dir != "" && dir != filepath.Dir(dir); dir = filepath.Dir(dir) {
			cand := filepath.Join(dir, "node_modules")
			if _, err := os.Stat(filepath.Join(cand, "@ardublocks")); err == nil {
				addPath(cand)
				break
			}
		}
	}

	if rootPath != "" {
		checkDirUpwards(rootPath)
	}

	if wd, err := os.Getwd(); err == nil {
		checkDirUpwards(wd)
	}

	if exe, err := os.Executable(); err == nil {
		checkDirUpwards(filepath.Dir(exe))
	}

	return paths
}

// buildCJSBundle builds an IIFE bundle suitable for sandboxed validation in Goja.
func buildCJSBundle(entryPoint string, nodePaths []string) ([]byte, error) {
	opts := api.BuildOptions{
		EntryPoints: []string{entryPoint},
		Bundle:      true,
		Platform:    api.PlatformBrowser,
		Format:      api.FormatIIFE,
		GlobalName:  "extensionBundle",
		NodePaths:   nodePaths,
		Alias:       getExtensionAliases(),
	}

	result := api.Build(opts)
	if len(result.Errors) > 0 {
		return nil, fmt.Errorf("failed to build CJS bundle: %v", result.Errors)
	}
	if len(result.OutputFiles) == 0 {
		return nil, errors.New("CJS build produced no output files")
	}

	return result.OutputFiles[0].Contents, nil
}

// validateExtensionInGoja evaluates the compiled extension bundle inside a sandboxed Goja runtime
// with a timeout and verifies that required exports (e.g. contributes, activate) are valid.
func validateExtensionInGoja(bundle []byte, ext *CatalogExtension) error {
	vm := goja.New()

	timer := time.AfterFunc(2*time.Second, func() {
		vm.Interrupt("extension execution timeout exceeded")
	})
	defer timer.Stop()

	mockScript := `
	var makeProxy = function(name) {
		return new Proxy(function(){}, {
			get: function(target, prop) {
				if (prop === 'Symbol.toPrimitive') return function() { return 0; };
				if (prop === 'DIGITAL') return 'DIGITAL';
				if (prop === 'ANALOG') return 'ANALOG';
				if (prop === 'PWM') return 'PWM';
				return makeProxy(name + '.' + String(prop));
			},
			apply: function() { return makeProxy(name + '()'); },
			construct: function() { return makeProxy('new ' + name); }
		});
	};
	var console = makeProxy('console');
	var require = function(mod) { return makeProxy('require(' + mod + ')'); };
	var mockCtx = makeProxy('ctx');
	var window = this;
	var self = this;
	var global = this;
	var globalThis = this;
	var Intl = new Proxy({
		Collator: function() {
			return {
				compare: function(a, b) {
					var sa = String(a), sb = String(b);
					return sa < sb ? -1 : (sa > sb ? 1 : 0);
				},
				resolvedOptions: function() { return { locale: 'en' }; }
			};
		},
		DateTimeFormat: function() {
			return {
				format: function() { return ''; },
				resolvedOptions: function() { return { locale: 'en' }; }
			};
		},
		NumberFormat: function() {
			return {
				format: function(n) { return String(n); },
				resolvedOptions: function() { return { locale: 'en' }; }
			};
		},
		PluralRules: function() {
			return {
				select: function() { return 'other'; },
				resolvedOptions: function() { return { locale: 'en' }; }
			};
		}
	}, {
		get: function(target, prop) {
			if (prop in target) return target[prop];
			return makeProxy('Intl.' + String(prop));
		}
	});
	`
	if _, err := vm.RunString(mockScript); err != nil {
		return fmt.Errorf("failed to setup mock environment: %w", err)
	}

	if _, err := vm.RunString(string(bundle)); err != nil {
		slog.Error("Extension failed backend validation (runtime error)", "id", ext.Manifest.ID, "error", err)
		return fmt.Errorf("extension validation failed: %w", err)
	}

	moduleVal := vm.Get("extensionBundle")
	if moduleVal == nil || goja.IsUndefined(moduleVal) {
		return errors.New("extensionBundle not found after evaluation")
	}

	exportsObj := moduleVal.ToObject(vm)
	var extModule *goja.Object

	if defaultExport := exportsObj.Get("default"); defaultExport != nil && !goja.IsUndefined(defaultExport) && !goja.IsNull(defaultExport) {
		extModule = defaultExport.ToObject(vm)
	} else {
		extModule = exportsObj
	}

	mockCtx := vm.Get("mockCtx")
	activateVal := extModule.Get("activate")
	if activateVal != nil && !goja.IsUndefined(activateVal) {
		activateFn, ok := goja.AssertFunction(activateVal)
		if ok {
			_, err := activateFn(goja.Undefined(), mockCtx)
			if err != nil {
				slog.Error("Extension activate() threw an error", "id", ext.Manifest.ID, "error", err)
				return fmt.Errorf("extension activate() failed: %w", err)
			}
		}
	}

	contributesVal := extModule.Get("contributes")
	if contributesVal == nil || goja.IsUndefined(contributesVal) {
		return errors.New("extension missing 'contributes' export")
	}

	slog.Info("Extension passed validation", "id", ext.Manifest.ID)
	return nil
}

func getExtensionAliases() map[string]string {
	aliases := make(map[string]string)
	candidates := []string{".", "..", "../..", "../../.."}
	if wd, err := os.Getwd(); err == nil {
		candidates = append(candidates, wd)
	}
	if exe, err := os.Executable(); err == nil {
		exeDir := filepath.Dir(exe)
		candidates = append(candidates, exeDir, filepath.Join(exeDir, ".."), filepath.Join(exeDir, "..", ".."))
	}
	for _, base := range candidates {
		sdk := filepath.Join(base, "packages", "extensions", "src", "sdk.ts")
		gen := filepath.Join(base, "packages", "extensions", "src", "generators", "builtin", "index.ts")
		if _, err := os.Stat(sdk); err == nil {
			aliases["@ardublocks/extensions/sdk"] = sdk
			aliases["@ardublocks/extensions/generators/builtin"] = gen
			break
		}
	}
	return aliases
}

// buildESMBundle builds a minified ES module bundle for consumption by the frontend Asset Server.
func buildESMBundle(entryPoint string, nodePaths []string) ([]byte, error) {
	opts := api.BuildOptions{
		EntryPoints:       []string{entryPoint},
		Bundle:            true,
		Platform:          api.PlatformBrowser,
		Format:            api.FormatESModule,
		Write:             false,
		MinifyWhitespace:  true,
		MinifyIdentifiers: true,
		MinifySyntax:      true,
		NodePaths:         nodePaths,
		Alias:             getExtensionAliases(),
	}

	result := api.Build(opts)
	if len(result.Errors) > 0 {
		return nil, fmt.Errorf("failed to build ESM bundle: %v", result.Errors)
	}
	if len(result.OutputFiles) == 0 {
		return nil, errors.New("ESM build produced no output files")
	}

	return result.OutputFiles[0].Contents, nil
}

// BuildAndValidateExtension resolves the extension entry point, builds a CJS bundle,
// validates it in a sandboxed Goja VM, and builds an ESM bundle for frontend delivery.
func BuildAndValidateExtension(ext *CatalogExtension) ([]byte, error) {
	// Only trust pre-bundled files without Goja validation for builtin/first-party extensions.
	if ext.Origin == "builtin" || ext.Origin == "first-party" {
		for _, cand := range []string{"bundle.js", "bundle.esm.js"} {
			bundlePath := filepath.Join(ext.RootPath, cand)
			if data, err := os.ReadFile(bundlePath); err == nil && len(data) > 0 {
				return data, nil
			}
		}
	}

	entryPoint, err := resolveEntryPoint(ext.RootPath, ext.Manifest.Entry)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve entry point for %s: %w", ext.Manifest.ID, err)
	}

	nodePaths := resolveNodePaths(ext.RootPath)

	cjsBundle, err := buildCJSBundle(entryPoint, nodePaths)
	if err != nil {
		return nil, err
	}

	if err := validateExtensionInGoja(cjsBundle, ext); err != nil {
		return nil, err
	}

	return buildESMBundle(entryPoint, nodePaths)
}
