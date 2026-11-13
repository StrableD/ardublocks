package main

import (
	"log"

	core "ardublocks/packages/core/backend"
)

func main() {
	app := core.CreateApp()

	err := app.Run()
	if err != nil {
		log.Fatal(err)
	}
}

