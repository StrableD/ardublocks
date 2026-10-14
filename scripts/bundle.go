package main

import (
	"fmt"
	"io"
	"os"
	"path/filepath"

	"github.com/evanw/esbuild/pkg/api"
)

func main() {
	if err := copyDir("devices", "apps/ardublocks/dist/devices"); err != nil {
		panic(err)
	}
	if err := copyDir("extensions", "apps/ardublocks/dist/extensions"); err != nil {
		panic(err)
	}
	if err := copyDir("devices", "packages/devices/backend/embedded/devices"); err != nil {
		panic(err)
	}
	if err := copyDir("extensions", "packages/extensions/backend/embedded/extensions"); err != nil {
		panic(err)
	}

	targets := []string{
		"apps/ardublocks/dist/extensions",
		"packages/extensions/backend/embedded/extensions",
	}

	for _, target := range targets {
		if err := bundleAllExtensions(target); err != nil {
			panic(fmt.Errorf("failed to bundle extensions for %s: %w", target, err))
		}
	}

	fmt.Println("Assets bundled successfully.")
}

func bundleAllExtensions(targetBase string) error {
	categories := []string{"builtin", "first-party"}
	sdkPath, err := filepath.Abs("packages/extensions/src/sdk.ts")
	if err != nil {
		return err
	}
	genPath, err := filepath.Abs("packages/extensions/src/generators/builtin/index.ts")
	if err != nil {
		return err
	}
	nodeModulesPath, err := filepath.Abs("node_modules")
	if err != nil {
		return err
	}

	for _, cat := range categories {
		srcCatDir := filepath.Join("extensions", cat)
		entries, err := os.ReadDir(srcCatDir)
		if err != nil {
			if os.IsNotExist(err) {
				continue
			}
			return err
		}

		for _, entry := range entries {
			if !entry.IsDir() {
				continue
			}
			extName := entry.Name()
			srcExtDir := filepath.Join(srcCatDir, extName)
			entryPoint := filepath.Join(srcExtDir, "index.ts")
			if _, err := os.Stat(entryPoint); err != nil {
				entryPoint = filepath.Join(srcExtDir, "index.js")
				if _, err := os.Stat(entryPoint); err != nil {
					continue
				}
			}

			dstExtDir := filepath.Join(targetBase, cat, extName)
			if err := os.MkdirAll(dstExtDir, 0755); err != nil {
				return err
			}

			outFile := filepath.Join(dstExtDir, "bundle.js")
			opts := api.BuildOptions{
				EntryPoints:       []string{entryPoint},
				Bundle:            true,
				Platform:          api.PlatformBrowser,
				Format:            api.FormatESModule,
				Write:             true,
				Outfile:           outFile,
				MinifyWhitespace:  true,
				MinifyIdentifiers: true,
				MinifySyntax:      true,
				NodePaths:         []string{nodeModulesPath},
				Alias: map[string]string{
					"@ardublocks/extensions/sdk":                sdkPath,
					"@ardublocks/extensions/generators/builtin": genPath,
				},
			}

			res := api.Build(opts)
			if len(res.Errors) > 0 {
				return fmt.Errorf("failed to bundle extension %s/%s: %v", cat, extName, res.Errors)
			}
		}
	}
	return nil
}

func copyDir(src, dst string) error {
	return filepath.Walk(src, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if info.IsDir() {
			return os.MkdirAll(target, os.ModePerm)
		}
		return copyFile(path, target)
	})
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()
	_, err = io.Copy(out, in)
	return err
}
