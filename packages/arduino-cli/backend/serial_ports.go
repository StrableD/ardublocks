package backend

import (
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strings"

	"go.bug.st/serial"
)

// scanSystemSerialPorts detects serial ports available on the host OS.
func scanSystemSerialPorts() []BoardInfo {
	seen := make(map[string]bool)
	var portPaths []string

	// 1. Enumerate via cross-platform go.bug.st/serial
	if list, err := serial.GetPortsList(); err == nil {
		for _, p := range list {
			if !seen[p] {
				seen[p] = true
				portPaths = append(portPaths, p)
			}
		}
	}

	// 2. Supplemental globbing for Linux / Darwin to ensure no devices are missed
	switch runtime.GOOS {
	case "linux":
		for _, pattern := range []string{"/dev/ttyACM*", "/dev/ttyUSB*", "/dev/rfcomm*"} {
			if matches, err := filepath.Glob(pattern); err == nil {
				for _, m := range matches {
					if !seen[m] {
						seen[m] = true
						portPaths = append(portPaths, m)
					}
				}
			}
		}
	case "darwin":
		for _, pattern := range []string{"/dev/cu.usbmodem*", "/dev/cu.usbserial*"} {
			if matches, err := filepath.Glob(pattern); err == nil {
				for _, m := range matches {
					if !seen[m] {
						seen[m] = true
						portPaths = append(portPaths, m)
					}
				}
			}
		}
	}

	sort.Strings(portPaths)

	boards := make([]BoardInfo, 0)
	for _, p := range portPaths {
		portAddr := p
		proto := "serial"
		info := BoardInfo{
			Port:       &portAddr,
			Protocol:   &proto,
			Properties: make(map[string]string),
			Matching:   make([]MatchingBoard, 0),
		}

		if runtime.GOOS == "linux" {
			enrichLinuxSerialPortInfo(&info, p)
		}

		boards = append(boards, info)
	}

	return boards
}

// enrichLinuxSerialPortInfo reads sysfs to extract VID, PID, manufacturer, and product name.
func enrichLinuxSerialPortInfo(info *BoardInfo, devPath string) {
	base := filepath.Base(devPath)
	sysDevice := filepath.Join("/sys/class/tty", base, "device")

	readSys := func(relPath string) string {
		data, err := os.ReadFile(filepath.Join(sysDevice, relPath))
		if err == nil {
			return strings.TrimSpace(string(data))
		}
		return ""
	}

	candidates := []string{".", "..", "../.."}
	var vid, pid, mfr, product string
	for _, c := range candidates {
		if vid == "" {
			vid = readSys(filepath.Join(c, "idVendor"))
		}
		if pid == "" {
			pid = readSys(filepath.Join(c, "idProduct"))
		}
		if mfr == "" {
			mfr = readSys(filepath.Join(c, "manufacturer"))
		}
		if product == "" {
			product = readSys(filepath.Join(c, "product"))
		}
	}

	if vid != "" {
		info.Properties["vid"] = "0x" + strings.ToLower(vid)
	}
	if pid != "" {
		info.Properties["pid"] = "0x" + strings.ToLower(pid)
	}
	if vid != "" && pid != "" {
		hwID := fmt.Sprintf("USB:%s:%s", strings.ToUpper(vid), strings.ToUpper(pid))
		info.HardwareId = &hwID
	}
	if product != "" {
		info.Properties["product"] = product
		info.Matching = append(info.Matching, MatchingBoard{
			Name: product,
			Fqbn: "",
		})
	}
	if mfr != "" {
		info.Properties["manufacturer"] = mfr
	}
}
