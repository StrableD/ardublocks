package backend

import (
	"errors"
	"fmt"
	"log/slog"
	"path/filepath"
	"time"

	"github.com/dop251/goja"
	"github.com/evanw/esbuild/pkg/api"
)

func BuildAndValidateExtension(ext *CatalogExtension) ([]byte, error) {
	entryPoint := filepath.Join(ext.RootPath, ext.Manifest.Entry)
	
	// 1. Build CJS for backend validation
	cjsResult := api.Build(api.BuildOptions{
		EntryPoints: []string{entryPoint},
		Bundle:      true,
		Platform:    api.PlatformBrowser,
		Format:      api.FormatCommonJS,
		Write:       false,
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

	// Provide a dummy module.exports for the CommonJS bundle to assign to
	vm.Set("module", map[string]interface{}{
		"exports": map[string]interface{}{},
	})
	vm.Set("exports", map[string]interface{}{})
	
	// Create a mocked ExtensionContext
	ctxObj := map[string]interface{}{
		"Blockly": map[string]interface{}{},
		"workspace": map[string]interface{}{},
		"services": map[string]interface{}{
			"arduino": map[string]interface{}{},
			"device": map[string]interface{}{},
		},
	}
	
	_, err := vm.RunString(string(cjsBundle))
	if err != nil {
		slog.Error("Extension failed backend validation (runtime error)", "id", ext.Manifest.ID, "error", err)
		return nil, fmt.Errorf("extension validation failed: %v", err)
	}

	// Extract the exports
	moduleVal := vm.Get("module")
	if moduleVal == nil {
		return nil, errors.New("module not found after evaluation")
	}

	moduleObj := moduleVal.ToObject(vm)
	exportsVal := moduleObj.Get("exports")

	// Usually in CJS transpiled from TS, the default export is inside `exports.default` or directly in `exports`
	exportsObj := exportsVal.ToObject(vm)
	var extModule *goja.Object
	
	if defaultExport := exportsObj.Get("default"); defaultExport != nil && !goja.IsUndefined(defaultExport) {
		extModule = defaultExport.ToObject(vm)
	} else {
		extModule = exportsObj
	}
	
	activateVal := extModule.Get("activate")
	if activateVal != nil && !goja.IsUndefined(activateVal) {
		activateFn, ok := goja.AssertFunction(activateVal)
		if ok {
			// Call activate(ctx)
			_, err := activateFn(goja.Undefined(), vm.ToValue(ctxObj))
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
		MinifyWhitespace: true,
		MinifyIdentifiers: true,
		MinifySyntax: true,
	})

	if len(esmResult.Errors) > 0 {
		return nil, fmt.Errorf("failed to build ESM bundle: %v", esmResult.Errors)
	}
	
	// Add a hack to ensure default export is available natively if needed, but ESModule format usually handles it well.
	
	return esmResult.OutputFiles[0].Contents, nil
}
