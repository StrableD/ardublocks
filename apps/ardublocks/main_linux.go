//go:build linux

package main

/*
#include <stdlib.h>
*/
import "C"
import (
	"log/slog"
	"os"
	"os/exec"
	"unsafe"
)

func init() {
	ensureWebKitSandboxCompatibility()
}

// ensureWebKitSandboxCompatibility tests if the Bubblewrap (bwrap) sandbox can
// create unprivileged user namespaces. In environments like Ubuntu 24.04+ (with
// apparmor_restrict_unprivileged_userns = 1), live CDs, containers, and VMs,
// bwrap fails with "Permission denied", causing WebKitGTK to abort with SIGTRAP.
// Disabling the sandbox via WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS allows the
// WebKit WebProcess to run properly.
func ensureWebKitSandboxCompatibility() {
	if os.Getenv("WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS") != "" {
		return
	}

	cmd := exec.Command("bwrap", "--ro-bind", "/", "/", "--dev", "/dev", "true")
	if err := cmd.Run(); err != nil {
		slog.Warn("WebKit Bubblewrap sandbox unavailable; disabling WebKit sandbox (lesser isolation for untrusted content)", "error", err)
		setEnv("WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS", "1")
	}
}

func setEnv(key, val string) {
	_ = os.Setenv(key, val)
	cKey := C.CString(key)
	cVal := C.CString(val)
	defer C.free(unsafe.Pointer(cKey))
	defer C.free(unsafe.Pointer(cVal))
	C.setenv(cKey, cVal, 1)
}
