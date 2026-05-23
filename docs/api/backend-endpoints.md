# Backend API Endpoints

## Existing Operations

- `POST /api/init`
- `GET /api/ready`
- `GET /api/version`
- `GET /api/boards`
- `POST /api/install-platform`
- `GET /api/installed-devices`
- `POST /api/compile`
- `POST /api/upload`
- `POST /api/serial/open`
- `POST /api/serial/close`
- `POST /api/serial/send`
- `GET /api/serial/status`
- `POST /api/serial/baudrate`
- `GET /api/devices`
- `GET /api/device/:fqbn`
- `GET /api/extensions`

All responses use the shared `ApiResponse` envelope.
