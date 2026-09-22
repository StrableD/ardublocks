
# ArduBlocks

## Project Title

ArduBlocks is a visual programming environment for Arduino, primarily designed for beginners and educators.

## Description

You have always looked for an easy way to start programming with the Arduino platform, but found the traditional text-based coding intimidating. ArduBlocks aims to bridge this gap by providing a user-friendly, block-based programming interface that allows users to create Arduino programs without writing code. The primary target group are programming beginners, educators and anyone interested in learning Arduino programming in a more visual and intuitive way.

Unfortunately the market for free visual programming environments for Arduino is quite limited. Because I was not satisfied with the existing solutions, I decided to create ArduBlocks as an open-source project. The goal is to provide a modern, feature-rich and user-friendly visual programming environment for Arduino that can be used by anyone, regardless of their programming experience.

## Features

- Visual programming interface with drag-and-drop blocks
- Support for a wide range of Arduino boards and devices
- Multiple platforms (desktop, web, mobile) for maximum accessibility
- Real-time code generation and preview
- Serial monitor for debugging and monitoring
- Library and core/board manager for easy access to additional functionality
- Localization support for multiple languages
- Installer for easy setup on desktop platforms

## Installation

### Desktop

#### Windows

Download the latest installer from the releases page and run it. Follow the on-screen instructions to complete the installation.

#### macOS

Download the latest DMG file from the releases page, open it, and drag the ArduBlocks app to your Applications folder.

### Linux

**Deb/RPM**: Download the latest DEB or RPM package from the releases page and install it using your package manager.

**AppImage**: Download the latest AppImage from the releases page, make it executable, and run it.

> **Note on Serial Port Access (Linux Desktop)**
> To upload code to your Arduino, your user account must be in the `dialout` group. If he is not in the group for some reason, run the following command in your terminal and restart your computer (or log out and back in) to apply the permissions:
>
> ```bash
> sudo usermod -aG dialout $USER
> ```

**Source**: Clone the repository, navigate to the project directory, and follow the build instructions in the documentation.

### Web

For the web version of ArduBlocks, you need to setup the server version. Download the latest release from the releases page. Follow the instructions in the documentation to set up and run the server.

Once the server is running, you can access the web version of ArduBlocks by navigating to [`http://your-domain:3000`](http://your-domain:3000) or [`http://localhost:3000`](http://localhost:3000) in your web browser.

### Mobile

The mobile version of ArduBlocks is currently in development. Stay tuned for updates on its release and installation instructions.

## Usage

This part is currently under construction. For now, just play around wih the app and explore its features. More detailed usage instructions and tutorials will be added in the future.

## Project Structure

This project is organized into several directories and files, each serving a specific purpose:

- [`src/`](/src/): Contains the source code for the application, including the frontend and backend components.
- [`tests/`](/tests/): Contains test cases and testing utilities for the project.
- [`docs/`](/docs/): Contains documentation files, including user guides.
- `*.json` and `*.config.js`: Configuration files for the project.
- [`README.md`](README.md): The main readme file that provides an overview of the project, installation instructions, and usage information.
- [`CONTRIBUTING.md`](CONTRIBUTING.md): Guidelines for contributing to the project.
- [`LICENSE`](LICENSE): The license file that specifies the terms under which the project is distributed.

The [`src/`](/src/) directory is further organized into subdirectories:

- [`frontend/`](/src/frontend/): Contains the code for the user interface and client-side logic.
- [`backend/`](/src/backend/): Contains the code for the server-side logic and API endpoints.
- [`shared/`](/src/shared/): Contains code that is shared between the frontend and backend, such as utility functions and data models.
- [`media/`](/src/media/): Contains media assets such as images, icons, and SVGs used in the application.

The backend and frontend have their own `STRUCTURE.md` files that provide more detailed information about their specific structure and organization.

## Contributing

Contributions are very welcome! Please read the [`CONTRIBUTING.md`](CONTRIBUTING.md) file for guidelines on how to contribute to this project, including how to report issues, submit pull requests, and adhere to the project's coding standards.

## License

This project is licensed under the Apache License 2.0. See the [`LICENSE`](LICENSE) file for more details.

## Contact/Support

If there is a problem please first consult the [FAQ](/docs/FAQ.md) and the [Troubleshooting Guide](/docs/TROUBLESHOOTING.md). If you still need help, please reach out through the contact channels mentioned below.
When the documentation didn't help, feel free to ask for help using one of the following channels:

- GitHub Issues: [Bug](https://github.com/Strable01/ardublocks/issues/new?template=bug_report.md), [Feature Request](https://github.com/Strable01/ardublocks/issues/new?template=feature_request.md), [Question](https://github.com/Strable01/ardublocks/issues/new?template=question.md), or [Other](https://github.com/Strable01/ardublocks/issues/new?template=other.md)
- GitHub Discussions: [General Discussion](https://github.com/Strable01/ardublocks/discussions)
