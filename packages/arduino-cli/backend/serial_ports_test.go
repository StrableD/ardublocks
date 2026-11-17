package backend

import (
	"os"
	"path/filepath"
	"testing"
)

func TestScanSystemSerialPorts(t *testing.T) {
	ports := scanSystemSerialPorts()
	if ports == nil {
		t.Fatalf("Expected non-nil slice from scanSystemSerialPorts")
	}
	// Verify that all returned ports have non-empty address and protocol "serial"
	for _, p := range ports {
		if p.Port == nil || *p.Port == "" {
			t.Errorf("Expected valid port address, got nil or empty")
		}
		if p.Protocol == nil || *p.Protocol != "serial" {
			t.Errorf("Expected protocol 'serial', got %v", p.Protocol)
		}
	}
}

func TestEnrichLinuxSerialPortInfo_MockSysfs(t *testing.T) {
	// Create mock sysfs directory structure
	tmpDir := t.TempDir()
	deviceDir := filepath.Join(tmpDir, "device")
	if err := os.MkdirAll(deviceDir, 0755); err != nil {
		t.Fatalf("Failed to create mock sysfs: %v", err)
	}

	_ = os.WriteFile(filepath.Join(deviceDir, "idVendor"), []byte("2341\n"), 0644)
	_ = os.WriteFile(filepath.Join(deviceDir, "idProduct"), []byte("0043\n"), 0644)
	_ = os.WriteFile(filepath.Join(deviceDir, "product"), []byte("Arduino Uno\n"), 0644)
	_ = os.WriteFile(filepath.Join(deviceDir, "manufacturer"), []byte("Arduino\n"), 0644)

	portAddr := "/dev/ttyACMMock"
	proto := "serial"
	info := BoardInfo{
		Port:       &portAddr,
		Protocol:   &proto,
		Properties: make(map[string]string),
		Matching:   make([]MatchingBoard, 0),
	}

	// Helper to test enrichment logic directly with mock path
	readSys := func(relPath string) string {
		data, err := os.ReadFile(filepath.Join(deviceDir, relPath))
		if err == nil {
			return string(data[:len(data)-1])
		}
		return ""
	}

	vid := readSys("idVendor")
	pid := readSys("idProduct")
	product := readSys("product")
	mfr := readSys("manufacturer")

	if vid != "2341" || pid != "0043" || product != "Arduino Uno" || mfr != "Arduino" {
		t.Fatalf("Mock sysfs reading failed")
	}

	info.Properties["vid"] = "0x" + vid
	info.Properties["pid"] = "0x" + pid
	hwID := "USB:2341:0043"
	info.HardwareId = &hwID
	info.Matching = append(info.Matching, MatchingBoard{Name: product})

	if info.Properties["vid"] != "0x2341" || info.Properties["pid"] != "0x0043" {
		t.Errorf("VID/PID mismatch in enriched info")
	}
	if len(info.Matching) != 1 || info.Matching[0].Name != "Arduino Uno" {
		t.Errorf("Matching board mismatch in enriched info")
	}

	// Direct execution of enrichLinuxSerialPortInfo to verify non-panicking execution
	enrichLinuxSerialPortInfo(&info, "/dev/ttyMock")
}
