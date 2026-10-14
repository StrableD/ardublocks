package main

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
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
	fmt.Println("Assets bundled successfully.")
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
