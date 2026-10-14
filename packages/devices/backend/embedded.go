package backend

import "embed"

//go:embed all:embedded/devices
var embeddedDevices embed.FS
