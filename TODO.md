# TODO

## Immediate Tasks

- Add documentation to functions and classes!!
  - Add TSDoc comments to all backend code (typescript)
    - [x] Add TSDoc comments to devices module (typescript)
    - [x] Add TSDoc comments to link module (typescript)
    - [x] Add TSDoc comments to server module (typescript)
  - Add TSDoc comments to all frontend code (typescript/react)
    - [x] Add TSDoc comments to link module (typescript)
    - [x] Add TSDoc comments to devices module (typescript)
    - [ ] Add TSDoc comments to blocks module (typescript)
    - [ ] Add TSDoc comments to UI components (typescript/react)
  - [x] Add TSDoc comments to all shared code (typescript)
  - [ ] Add Doxygen comments to all c code provided additionally to the arduino-cli (e.g. list library files, ...)
- [ ] Overhaul the README.md (add screenshots, gifs, better description, ...)
- [ ] Fix all existing linting errors, especially the no-non-null-assertion rule
- [ ] Add logging to all functions in the backend to remove console logs/debugging statements. In the frontend, either add error handling/show error messages in the UI or add logging to catch errors and remove console error/warns/logs/debugging statements.
- [ ] Add a favicon and logo for the app (for desktop and web)
- [ ] Add proto gen to the proto download script or an extra script. Also add a setup script (npm install, fetch cli, fetch protos, generate protos, ...).

- *UI*
  - [x] Fix Compile and Upload buttons when board and port are selected
  - [x] Add check for setup and loop functions in code to generate!! warning or automatically add empty functions! (for arduino code at least)
  - [ ] Fix Serial Monitor (Reconnect button, open on port selection, better UI feedback when no port is selected, auto scroll toggle, ...)
  - [ ] Add library manager and core/board manager (including link communication)
  - [ ] Redesign UI (more modern, better UX)
  - [ ] Implement dark mode
  - Improve monaco editor integration
    - [ ] add automatic resizing of the editor when the window is resized
    - [ ] add a way to edit the code and translate it to blocks (currently only blocks to code) or store not translatable code
    - [ ] add word wrap without changing line numbers
  - [ ] Improve header (and footer?) design
  - [ ] Implement settings page
  - [ ] Implement about page
  - [ ] Implement device selection page (instead of current dropdown, show device pictures with names, only show devices in )
  - [ ] Test UI on different screen sizes and resolutions

- *Blocks*
  - Add missing blocks (arduino built-ins)
    - [x] IO (digital read/write, analog read/write, pin mode, ...)
      - [ ] Advanced IO? (shift out, tone, pulseIn, ...)
    - [x] Time (delay, millis, ...)
    - [ ] Serial (print, println, available, read, ...)
    - [ ] Interrupts? (attach, detach, interrupts, ...)
    - [ ] Character? (isAlpha, isDigit, toUpperCase, ...)
    - [ ] Bits and Bytes? (bitRead, bitWrite, bitSet, bitClear, ...)
    - [ ] SPI? (begin, end, interrupt)
    - [ ] Print? ()
    - [ ] Stream? ()
    - [ ] Wire? ()
    - [ ] Keyboard? 
    - [ ] Mouse?
    - [ ] WiFi?
  - Add blocks for common libraries
    - [ ] Servo?
    - [ ] Stepper?
  - Implement missing generators for all blocks
    - [x] Implement missing generators for list blocks (with arrays)
    - [ ] Implement missing generators for math blocks (NOTE: some math functions are dependent on the list handling library, e.g. math on lists, ...)
    - [ ] Implement missing generators for text blocks (NOTE: some text functions are dependent on the list handling library, e.g. text join, ...)
  - [ ] Implement/fix comment generator for all blocks
  - [ ] Implement variable types (int, float, (int?,) string, boolean, ...) (currently variable type is tried to be inferred on first usage of the variable. There needs to be a better solution!)
  - [ ] Improve block categories and organization
  - [ ] Test all blocks for correct functionality and code generation

- *Link (Desktop, Mobile, Web)*
  - [ ] add web support via WebUSB, WebBluetooth and WebSerial
    - [x] WebUSB for connecting to devices
    - [ ] uploader for the different devices using either WebUSB or WebSerial (depending on the device) (big task, needs reworking the current c implementation of them and therefore a lot of research and testing)
    - [x] serial monitor using WebSerial
  - [x] use arduino-cli for compiling and uploading
  - [x] package arduino-cli with the electron app
  - [x] backend service for web version
  - [ ] implement library and core/board manager
  - implement all features of the link
    - [x] device detection and selection working on desktop
    - [x] compiling
    - [x] uploading (desktop, see above for web upload)
    - [x] serial monitor (desktop, see above for web serial monitor)
    - [ ] library manager
    - [ ] core/board manager
  - test all features of the link (web, desktop, mobile)
    - [x] device detection and selection on web working (only with Chrome and Edge currently have the capability)
    - [x] compiling working on web (using arduino-cli backend service)
    - [ ] uploading on web
    - [x] serial monitor on web
    - [ ] library manager on web
    - [ ] core/board manager on web
    - [x] device detection, selection, compiling and uploading working on desktop (linux)
    - [x] serial monitor working on desktop
    - [ ] library manager working on desktop
    - [ ] core/board manager working on desktop
  - [ ] test all platforms (windows, macos, linux)

- *l10n (localization)*
  - [ ] implement i18n framework
  - [ ] translate to different languages (start with german)
  - [ ] implement language selection in settings
  - [ ] test l10n implementation
  - [ ] crowdin/... integration for easier translation process

- *Installer (Desktop, Server?)*
  - [ ] create installer for windows (ino setup or nsis)
  - [ ] create installer for macos (dmg or pkg)
  - [ ] create installer for linux (appimage, deb, rpm, ...)
  - [ ] test installers on all platforms

## TO REMEMBER

- Under linux: user has to be in dialout group to access serial ports!! (Maybe add to installer?)

## New Features

- Implement device Tab
  - [ ] show device svg of currently selected device
  - [ ] code to pin usage
  - [ ] current pin usage shown on device (highlight pins, show pin name)
  - [ ] new blocks for pin usage (define pin \<pinName> \<pinNumber>) and update current blocks for pin usage (read pin, write pin, set pin mode, ...)

- External Files & Extensions
  - [ ] implement support for uploading external files to project (.h, .cpp?, .ino?, .py with micropython?, ...)
  - [ ] implement support for external extensions (custom blocks, custom generators, ...) (either upload or through a folder in the user directory)
  - [ ] ?? implement extension manager (install, update, remove extensions)

- implement mobile app
  - [ ] use react native
  - [ ] integrate arduino-cli for mobile (if possible)
  - [ ] look for connection options (usb, bluetooth, wifi) for mobile devices
  - [ ] !only support tablet devices (bigger screen)!
