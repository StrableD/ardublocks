package main

import (
	"log"
	"time"

	"github.com/wailsapp/wails/v3/pkg/application"
	"ardublocks/packages/ui"
	logging "ardublocks/packages/logging/backend"
	devices "ardublocks/packages/devices/backend"
	arduino "ardublocks/packages/arduino-cli/backend"
	extensions "ardublocks/packages/extensions/backend"
)

func init() {
	application.RegisterEvent[string]("time")
}

func main() {
	app := application.New(application.Options{
		Name:        "ardublocks2",
		Description: "Ardublocks Desktop App",
		Services: []application.Service{
			application.NewService(logging.NewLoggingService()),
			application.NewService(devices.NewDeviceCatalogService()),
			application.NewService(arduino.NewArduinoService()),
			application.NewService(extensions.NewExtensionService()),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(ui.Assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "Ardublocks",
		Width:  1000,
		Height: 618,
		BackgroundColour: application.NewRGB(6, 7, 15),
		URL:              "/",
	})

	go func() {
		for {
			now := time.Now().Format(time.RFC1123)
			app.Event.Emit("time", now)
			time.Sleep(time.Second)
		}
	}()

	err := app.Run()
	if err != nil {
		log.Fatal(err)
	}
}
