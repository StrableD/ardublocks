package backend

import (
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"time"

	"github.com/dop251/goja"
	"github.com/evanw/esbuild/pkg/api"
)

// resolveEntryPoint resolves the entry point file for an extension, supporting
// explicit file paths, directory paths (e.g. "./"), package.json main/module,
// and standard ECMAScript candidate filenames.
func resolveEntryPoint(rootPath, entry string) (string, error) {
	target := filepath.Join(rootPath, entry)
	fi, err := os.Stat(target)
	if err == nil && !fi.IsDir() {
		return target, nil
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
					if s, err := os.Stat(candPath); err == nil && !s.IsDir() {
						return candPath, nil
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

func BuildAndValidateExtension(ext *CatalogExtension) ([]byte, error) {
	entryPoint, err := resolveEntryPoint(ext.RootPath, ext.Manifest.Entry)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve entry point for %s: %w", ext.Manifest.ID, err)
	}
	
	// 1. Build CJS for backend validation
	cjsResult := api.Build(api.BuildOptions{
		EntryPoints: []string{entryPoint},
		Bundle:      true,
		Platform:    api.PlatformBrowser,
		Format:      api.FormatIIFE,
		GlobalName:  "extensionBundle",
		Write:       false,
		External:    []string{"@ardublocks/contracts/*", "@ardublocks/contracts"},
	})

	if len(cjsResult.Errors) > 0 {
		return nil, fmt.Errorf("failed to build CJS bundle: %v", cjsResult.Errors)
	}

	cjsBundle := cjsResult.OutputFiles[0].Contents

	// 2. Sandbox evaluation via goja
	vm := goja.New()

	// Enforce a strict 2-second timeout to prevent infinite loops in JS
	timer := time.AfterFunc(2*time.Second, func() {
		vm.Interrupt("extension execution timeout exceeded")
	})
	defer timer.Stop()

	// Provide a robust Javascript Proxy-based mock for require and the extension context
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
	`
	if _, err := vm.RunString(mockScript); err != nil {
		return nil, fmt.Errorf("failed to setup mock environment: %v", err)
	}
	
	_, err = vm.RunString(string(cjsBundle))
	if err != nil {
		slog.Error("Extension failed backend validation (runtime error)", "id", ext.Manifest.ID, "error", err)
		return nil, fmt.Errorf("extension validation failed: %v", err)
	}

	// Extract the exports from IIFE global
	moduleVal := vm.Get("extensionBundle")
	if moduleVal == nil || goja.IsUndefined(moduleVal) {
		return nil, errors.New("extensionBundle not found after evaluation")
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
			// Call activate(ctx)
			_, err := activateFn(goja.Undefined(), mockCtx)
			if err != nil {
				slog.Error("Extension activate() threw an error", "id", ext.Manifest.ID, "error", err)
				return nil, fmt.Errorf("extension activate() failed: %v", err)
			}
		}
	}
	
	contributesVal := extModule.Get("contributes")
	if contributesVal == nil || goja.IsUndefined(contributesVal) {
		return nil, errors.New("extension missing 'contributes' export")
	}

	// Validation passed! 
	slog.Info("Extension passed validation", "id", ext.Manifest.ID)

	// 3. Build ESM for the frontend Asset Server
	esmResult := api.Build(api.BuildOptions{
		EntryPoints: []string{entryPoint},
		Bundle:      true,
		Platform:    api.PlatformBrowser,
		Format:      api.FormatESModule,
		Write:       false,
		MinifyWhitespace:  true,
		MinifyIdentifiers: true,
		MinifySyntax:      true,
		External:          []string{"@ardublocks/contracts/*", "@ardublocks/contracts"},
	})

	if len(esmResult.Errors) > 0 {
		return nil, fmt.Errorf("failed to build ESM bundle: %v", esmResult.Errors)
	}
	
	// Add a hack to ensure default export is available natively if needed, but ESModule format usually handles it well.
	
	return esmResult.OutputFiles[0].Contents, nil
}
