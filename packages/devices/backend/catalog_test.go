package backend

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sync"
	"testing"
)

// helper to create a valid definition.json file in the given root path matching the FQBN directory hierarchy.
func createDeviceDefinition(t *testing.T, root string, dev Device) {
	t.Helper()
	var segs []string
	cur := ""
	for i := 0; i < len(dev.Fqbn); i++ {
		if dev.Fqbn[i] == ':' {
			segs = append(segs, cur)
			cur = ""
		} else {
			cur += string(dev.Fqbn[i])
		}
	}
	if cur != "" {
		segs = append(segs, cur)
	}

	dirPath := filepath.Join(append([]string{root}, segs...)...)
	if err := os.MkdirAll(dirPath, 0755); err != nil {
		t.Fatalf("failed to create device directory '%s': %v", dirPath, err)
	}

	data, err := json.MarshalIndent(dev, "", "  ")
	if err != nil {
		t.Fatalf("failed to marshal device '%s': %v", dev.Fqbn, err)
	}

	filePath := filepath.Join(dirPath, "definition.json")
	if err := os.WriteFile(filePath, data, 0644); err != nil {
		t.Fatalf("failed to write definition.json at '%s': %v", filePath, err)
	}
}

// TestNewDeviceCatalogService_Initialization tests the constructor and environment variable handling.
func TestNewDeviceCatalogService_Initialization(t *testing.T) {
	tempEnvDir := t.TempDir()
	t.Setenv("ARDUBLOCKS_THIRD_PARTY_DEVICES_DIR", tempEnvDir)

	service := NewDeviceCatalogService()
	if service == nil {
		t.Fatalf("Expected NewDeviceCatalogService to return non-nil instance")
	}
	if service.deviceCache == nil {
		t.Fatalf("Expected deviceCache to be initialized")
	}

	// Verify that default roots include builtin, first-party, and the env directory
	foundBuiltin := false
	foundFirstParty := false
	foundEnv := false

	for _, root := range service.roots {
		if root == "dist/devices/builtin" {
			foundBuiltin = true
		}
		if root == "dist/devices/first-party" {
			foundFirstParty = true
		}
		if root == tempEnvDir {
			foundEnv = true
		}
	}

	if !foundBuiltin {
		t.Errorf("Expected 'dist/devices/builtin' in service roots")
	}
	if !foundFirstParty {
		t.Errorf("Expected 'dist/devices/first-party' in service roots")
	}
	if !foundEnv {
		t.Errorf("Expected env var path '%s' in service roots", tempEnvDir)
	}
}

// TestDeviceCatalogService_Success tests comprehensive catalog discovery and full device property parsing.
func TestDeviceCatalogService_Success(t *testing.T) {
	tempDir := t.TempDir()

	labelD13 := "LED_BUILTIN"
	labelA0 := "ANALOG_PIN_0"

	unoDevice := Device{
		Fqbn:        "arduino:avr:uno",
		Name:        "Arduino Uno",
		Description: "ATmega328P based microcontroller board",
		Pins: []DevicePin{
			{
				PinId: 13,
				Type:  []PinType{PinTypeDigital, PinTypeSpecial},
				Label: &labelD13,
			},
			{
				PinId: "A0",
				Type:  []PinType{PinTypeAnalog, PinTypeDigital},
				Label: &labelA0,
			},
			{
				PinId: 3,
				Type:  []PinType{PinTypeDigital, PinTypePwm},
			},
		},
		Capabilities: []string{"serial", "i2c", "spi", "pwm"},
		Manufacturer: "Arduino",
		Vendors: []VendorInfo{
			{VendorId: "0x2341", ProductId: "0x0043"},
			{VendorId: "0x2341", ProductId: "0x0001"},
		},
	}

	espDevice := Device{
		Fqbn:        "esp8266:esp8266:nodemcuv2",
		Name:        "NodeMCU 1.0 (ESP-12E Module)",
		Description: "ESP8266 Wi-Fi Development Board",
		Pins: []DevicePin{
			{
				PinId: "D1",
				Type:  []PinType{PinTypeDigital, PinTypePwm},
			},
		},
		Capabilities: []string{"wifi", "serial", "i2c"},
		Manufacturer: "ESP8266",
		Vendors: []VendorInfo{
			{VendorId: "0x10c4", ProductId: "0xea60"},
		},
	}

	createDeviceDefinition(t, tempDir, unoDevice)
	createDeviceDefinition(t, tempDir, espDevice)

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir}
	service.skipEmbedded = true

	devices := service.ListAll()
	if len(devices) != 2 {
		t.Fatalf("Expected 2 devices in catalog, got %d", len(devices))
	}

	// Test GetDeviceByFqbn for Arduino Uno
	devUno := service.GetDeviceByFqbn("arduino:avr:uno")
	if devUno == nil {
		t.Fatalf("Expected to find device 'arduino:avr:uno'")
	}
	if devUno.Name != "Arduino Uno" {
		t.Errorf("Expected name 'Arduino Uno', got '%s'", devUno.Name)
	}
	if len(devUno.Pins) != 3 {
		t.Errorf("Expected 3 pins, got %d", len(devUno.Pins))
	}
	if len(devUno.Capabilities) != 4 {
		t.Errorf("Expected 4 capabilities, got %d", len(devUno.Capabilities))
	}
	if len(devUno.Vendors) != 2 {
		t.Errorf("Expected 2 vendor entries, got %d", len(devUno.Vendors))
	}

	// Test GetDeviceByFqbn for NodeMCU
	devEsp := service.GetDeviceByFqbn("esp8266:esp8266:nodemcuv2")
	if devEsp == nil {
		t.Fatalf("Expected to find device 'esp8266:esp8266:nodemcuv2'")
	}
	if devEsp.Manufacturer != "ESP8266" {
		t.Errorf("Expected manufacturer 'ESP8266', got '%s'", devEsp.Manufacturer)
	}

	// Test GetDeviceByFqbn for nonexistent FQBN
	notFound := service.GetDeviceByFqbn("arduino:avr:mega")
	if notFound != nil {
		t.Errorf("Expected nil for non-existent FQBN, got %+v", notFound)
	}

	// Test GetDeviceByFqbn for empty string
	emptyFqbn := service.GetDeviceByFqbn("")
	if emptyFqbn != nil {
		t.Errorf("Expected nil for empty FQBN, got %+v", emptyFqbn)
	}
}

// TestDeviceCatalogService_MalformedJson verifies that malformed JSON is skipped without aborting other devices.
func TestDeviceCatalogService_MalformedJson(t *testing.T) {
	tempDir := t.TempDir()

	validDevice := Device{
		Fqbn:         "arduino:avr:uno",
		Name:         "Valid Uno",
		Pins:         []DevicePin{},
		Vendors:      []VendorInfo{},
		Capabilities: []string{},
	}
	createDeviceDefinition(t, tempDir, validDevice)

	// Create malformed definition.json
	malformedDir := filepath.Join(tempDir, "broken", "arch", "board")
	if err := os.MkdirAll(malformedDir, 0755); err != nil {
		t.Fatalf("failed to create malformed dir: %v", err)
	}
	if err := os.WriteFile(filepath.Join(malformedDir, "definition.json"), []byte(`{ "fqbn": "broken:arch:board", invalid json`), 0644); err != nil {
		t.Fatalf("failed to write malformed json: %v", err)
	}

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir}
	service.skipEmbedded = true

	devices := service.ListAll()
	if len(devices) != 1 {
		t.Fatalf("Expected exactly 1 valid device, got %d", len(devices))
	}
	if devices[0].Fqbn != "arduino:avr:uno" {
		t.Errorf("Expected device 'arduino:avr:uno', got '%s'", devices[0].Fqbn)
	}
}

// TestDeviceCatalogService_FqbnMismatch verifies that directory path / FQBN mismatches are rejected.
func TestDeviceCatalogService_FqbnMismatch(t *testing.T) {
	tempDir := t.TempDir()

	// Place FQBN "arduino:avr:uno" inside path "arduino/avr/nano"
	mismatchedDir := filepath.Join(tempDir, "arduino", "avr", "nano")
	if err := os.MkdirAll(mismatchedDir, 0755); err != nil {
		t.Fatalf("failed to create mismatched dir: %v", err)
	}

	mockDevice := Device{
		Fqbn: "arduino:avr:uno", // Does not match "arduino/avr/nano"
		Name: "Mismatched Board",
	}
	data, _ := json.Marshal(mockDevice)
	if err := os.WriteFile(filepath.Join(mismatchedDir, "definition.json"), data, 0644); err != nil {
		t.Fatalf("failed to write definition.json: %v", err)
	}

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir}
	service.skipEmbedded = true

	devices := service.ListAll()
	if len(devices) != 0 {
		t.Fatalf("Expected 0 devices due to FQBN mismatch, got %d", len(devices))
	}
	if dev := service.GetDeviceByFqbn("arduino:avr:uno"); dev != nil {
		t.Errorf("Expected nil for mismatched FQBN lookup, got %+v", dev)
	}
}

// TestDeviceCatalogService_MissingAndEmptyDirectories tests behavior with empty folders and non-existent roots.
func TestDeviceCatalogService_MissingAndEmptyDirectories(t *testing.T) {
	tempDir := t.TempDir()

	emptyDir := filepath.Join(tempDir, "empty_dir")
	if err := os.MkdirAll(emptyDir, 0755); err != nil {
		t.Fatalf("failed to create empty dir: %v", err)
	}

	nonExistentDir := filepath.Join(tempDir, "does_not_exist")

	// Directory with unrelated files (README.md, image.png)
	otherFilesDir := filepath.Join(tempDir, "other", "files", "board")
	if err := os.MkdirAll(otherFilesDir, 0755); err != nil {
		t.Fatalf("failed to create other files dir: %v", err)
	}
	if err := os.WriteFile(filepath.Join(otherFilesDir, "README.md"), []byte("# Notes"), 0644); err != nil {
		t.Fatalf("failed to write README.md: %v", err)
	}

	service := NewDeviceCatalogService()
	service.roots = []string{emptyDir, nonExistentDir, otherFilesDir}
	service.skipEmbedded = true

	devices := service.ListAll()
	if len(devices) != 0 {
		t.Fatalf("Expected 0 devices for empty/non-existent roots, got %d", len(devices))
	}
	if devices == nil {
		t.Fatalf("Expected non-nil slice from ListAll()")
	}
}

// TestDeviceCatalogService_MultipleRoots_AggregationAndOverride tests aggregation across multiple roots
// and overriding when the same FQBN exists in a subsequent root.
func TestDeviceCatalogService_MultipleRoots_AggregationAndOverride(t *testing.T) {
	root1 := t.TempDir()
	root2 := t.TempDir()

	dev1 := Device{
		Fqbn:        "arduino:avr:uno",
		Name:        "Original Builtin Uno",
		Description: "Builtin Uno description",
	}
	dev2 := Device{
		Fqbn:        "arduino:avr:nano",
		Name:        "Original Builtin Nano",
		Description: "Builtin Nano description",
	}
	dev1Override := Device{
		Fqbn:        "arduino:avr:uno",
		Name:        "Custom Third-Party Uno",
		Description: "Overridden Uno description",
	}

	createDeviceDefinition(t, root1, dev1)
	createDeviceDefinition(t, root1, dev2)
	createDeviceDefinition(t, root2, dev1Override)

	service := NewDeviceCatalogService()
	service.roots = []string{root1, root2}
	service.skipEmbedded = true

	devices := service.ListAll()
	if len(devices) != 2 {
		t.Fatalf("Expected 2 distinct devices (uno and nano), got %d", len(devices))
	}

	uno := service.GetDeviceByFqbn("arduino:avr:uno")
	if uno == nil {
		t.Fatalf("Expected to find 'arduino:avr:uno'")
	}
	if uno.Name != "Custom Third-Party Uno" {
		t.Errorf("Expected overridden name 'Custom Third-Party Uno', got '%s'", uno.Name)
	}

	nano := service.GetDeviceByFqbn("arduino:avr:nano")
	if nano == nil {
		t.Fatalf("Expected to find 'arduino:avr:nano'")
	}
	if nano.Name != "Original Builtin Nano" {
		t.Errorf("Expected 'Original Builtin Nano', got '%s'", nano.Name)
	}
}

// TestDeviceCatalogService_Idempotency verifies that repeated calls to ListAll/GetDeviceByFqbn do not re-scan or duplicate.
func TestDeviceCatalogService_Idempotency(t *testing.T) {
	tempDir := t.TempDir()

	dev := Device{
		Fqbn: "arduino:avr:mega",
		Name: "Arduino Mega 2560",
	}
	createDeviceDefinition(t, tempDir, dev)

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir}
	service.skipEmbedded = true

	res1 := service.ListAll()
	if len(res1) != 1 {
		t.Fatalf("Expected 1 device on first call, got %d", len(res1))
	}

	res2 := service.ListAll()
	if len(res2) != 1 {
		t.Fatalf("Expected 1 device on second call, got %d", len(res2))
	}

	d1 := service.GetDeviceByFqbn("arduino:avr:mega")
	d2 := service.GetDeviceByFqbn("arduino:avr:mega")
	if d1 == nil || d2 == nil || d1.Name != d2.Name {
		t.Errorf("Expected consistent GetDeviceByFqbn results across multiple calls")
	}
}

// TestDeviceCatalogService_ConcurrentReads verifies thread-safety for concurrent lookups and listing.
func TestDeviceCatalogService_ConcurrentReads(t *testing.T) {
	tempDir := t.TempDir()

	boards := []string{"arduino:avr:uno", "arduino:avr:nano", "arduino:avr:mega", "arduino:samd:mkr1000"}
	for _, fqbn := range boards {
		createDeviceDefinition(t, tempDir, Device{
			Fqbn: fqbn,
			Name: "Board " + fqbn,
		})
	}

	service := NewDeviceCatalogService()
	service.roots = []string{tempDir}
	service.skipEmbedded = true

	// Pre-load catalog so cache is populated
	initialDevs := service.ListAll()
	if len(initialDevs) != len(boards) {
		t.Fatalf("Expected %d devices initially, got %d", len(boards), len(initialDevs))
	}

	var wg sync.WaitGroup
	workers := 20
	iterations := 50

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(workerID int) {
			defer wg.Done()
			for j := 0; j < iterations; j++ {
				// Alternately call ListAll and GetDeviceByFqbn
				if j%2 == 0 {
					devs := service.ListAll()
					if len(devs) != len(boards) {
						t.Errorf("Worker %d: expected %d devices, got %d", workerID, len(boards), len(devs))
					}
				} else {
					targetFqbn := boards[j%len(boards)]
					dev := service.GetDeviceByFqbn(targetFqbn)
					if dev == nil || dev.Fqbn != targetFqbn {
						t.Errorf("Worker %d: expected device for '%s', got %+v", workerID, targetFqbn, dev)
					}
				}
			}
		}(i)
	}

	wg.Wait()
}

// TestDeviceCatalogService_EmbeddedDevices verifies loading from embedded filesystem fallback.
func TestDeviceCatalogService_EmbeddedDevices(t *testing.T) {
	service := NewDeviceCatalogService()
	service.roots = []string{}   // No filesystem roots
	service.skipEmbedded = false // Walk embedded devices

	devs := service.ListAll()
	if devs == nil {
		t.Fatalf("Expected non-nil slice from ListAll with embedded devices")
	}
}

// TestDeviceCatalogService_EnvRoots verifies directory resolution with all environment variables.
func TestDeviceCatalogService_EnvRoots(t *testing.T) {
	tmpDir := t.TempDir()
	d1 := filepath.Join(tmpDir, "devs")
	d2 := filepath.Join(tmpDir, "appdir")
	d3 := filepath.Join(tmpDir, "owd")
	_ = os.MkdirAll(filepath.Join(d1, "builtin"), 0755)
	_ = os.MkdirAll(filepath.Join(d1, "first-party"), 0755)
	_ = os.MkdirAll(filepath.Join(d2, "devices", "builtin"), 0755)
	_ = os.MkdirAll(filepath.Join(d3, "devices", "builtin"), 0755)

	t.Setenv("ARDUBLOCKS_DEVICES_DIR", d1)
	t.Setenv("APPDIR", d2)
	t.Setenv("OWD", d3)

	roots := resolveDeviceRoots()
	if len(roots) == 0 {
		t.Fatalf("Expected non-empty roots with env vars set")
	}
}

// TestDeviceCatalogService_MalformedAndMismatchDefinitions tests handling of invalid JSON and FQBN path mismatches.
func TestDeviceCatalogService_MalformedAndMismatchDefinitions(t *testing.T) {
	tmpDir := t.TempDir()

	// 1. Malformed JSON definition
	badJsonDir := filepath.Join(tmpDir, "arduino", "avr", "badjson")
	_ = os.MkdirAll(badJsonDir, 0755)
	_ = os.WriteFile(filepath.Join(badJsonDir, "definition.json"), []byte("{ invalid json content"), 0644)

	// 2. FQBN path mismatch: path says vendor/arch/boardB but fqbn is vendor:arch:boardA
	mismatchDir := filepath.Join(tmpDir, "arduino", "avr", "boardB")
	_ = os.MkdirAll(mismatchDir, 0755)
	mismatchJson := `{"fqbn": "arduino:avr:boardA", "name": "Mismatched Board"}`
	_ = os.WriteFile(filepath.Join(mismatchDir, "definition.json"), []byte(mismatchJson), 0644)

	// 3. Valid board to ensure service still loads valid items
	validDir := filepath.Join(tmpDir, "arduino", "avr", "valid")
	_ = os.MkdirAll(validDir, 0755)
	validJson := `{"fqbn": "arduino:avr:valid", "name": "Valid Board"}`
	_ = os.WriteFile(filepath.Join(validDir, "definition.json"), []byte(validJson), 0644)

	service := NewDeviceCatalogService()
	service.roots = []string{tmpDir}
	service.skipEmbedded = true

	devs := service.ListAll()
	if len(devs) != 1 {
		t.Fatalf("Expected exactly 1 valid device loaded, got %d", len(devs))
	}
	if devs[0].Fqbn != "arduino:avr:valid" {
		t.Errorf("Expected 'arduino:avr:valid', got '%s'", devs[0].Fqbn)
	}

	// Verify mismatched and malformed are not retrievable
	if d := service.GetDeviceByFqbn("arduino:avr:boardA"); d != nil {
		t.Errorf("Expected nil for mismatched FQBN, got %+v", d)
	}
	if d := service.GetDeviceByFqbn("arduino:avr:badjson"); d != nil {
		t.Errorf("Expected nil for bad JSON FQBN, got %+v", d)
	}
}

func BenchmarkDeviceCatalog_ListAll(b *testing.B) {
	service := NewDeviceCatalogService()
	service.deviceCache = make(map[string]Device)
	for i := 0; i < 20; i++ {
		fqbn := "vendor:arch:board" + string(rune('a'+i))
		service.deviceCache[fqbn] = Device{
			Fqbn:         fqbn,
			Name:         "Board " + string(rune('a'+i)),
			Manufacturer: "Arduino",
			Description:  "Test board description with several words",
			Capabilities: []string{"digital", "analog", "pwm", "serial"},
			Pins: []DevicePin{
				{PinId: 1, Type: []PinType{PinTypeDigital}},
				{PinId: 2, Type: []PinType{PinTypeAnalog}},
			},
		}
	}
	service.cachedList = make([]Device, 0, len(service.deviceCache))
	for _, dev := range service.deviceCache {
		service.cachedList = append(service.cachedList, dev)
	}
	b.ResetTimer()
	b.ReportAllocs()
	for i := 0; i < b.N; i++ {
		_ = service.ListAll()
	}
}
