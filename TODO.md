# TODO

## Immediate Tasks

-   [ ] Link (Desktop, Mobile, Web)

    -   [ ] using openblock-link repo
    -   [ ] add web support via webusb, webbluetooth and webserial
    -   [ ] use arduino-cli for compiling and uploading

-   [ ] l10n (localization)
    -   [x] clone repo from scratch-l10n
    -   [x] add new tags
    -   [x] update translations for new tags
    -   [x] commit and push changes
    -   [ ] look for transfix projects (look for open source, need to make repo public)

## Bugs

-   [ ] update blocks in ardublocks-blocks repo
    -   [ ] remove blocks only used in scratch
    -   [ ] look for block inputs (currently not correctly displayed and usable)

## New Features

-   [ ] Implement device Tab

    -   [ ] show device svg of currently selected device
    -   [ ] code to pin usage
    -   [ ] current pin usage shown on device (highlight pins, show pin name)
    -   [ ] new blocks for pin usage (define pin <pinName> <pinNumber>) and update current blocks for pin usage (read pin, write pin, set pin mode, ...)

-   [ ] implement mobile app
    -   [ ] use react native
    -   [ ] integrate arduino-cli for mobile (if possible)
    -   [ ] look for connection options (usb, bluetooth, wifi) for mobile devices
    -   [ ] !only support tablet devices (bigger screen)!
