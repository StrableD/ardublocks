# API Documentation

The Ardublocks API architecture provides a unified, transport-agnostic remote procedure call (RPC) layer implemented via the `features/link` module. It allows the frontend to communicate transparently with the backend regardless of whether the application runs inside **Electron** (desktop) or in a **standard web browser** (web).

## Architecture Overview

API contracts are statically defined in TypeScript by creating schema objects that satisfy the `ApiMap` type.

```ts
export type ApiMap = Readonly<{
    prefix: string;
    routes: Readonly<Record<string, ApiRoute<unknown, unknown>>>;
}>;
```

Each route defines its HTTP method (`GET` or `POST`), request payload type, and response type:

```ts
export type ApiRoute<Req, Res> = Readonly<{
    method: Method;
    req: Req;
    res: Res;
}>;
```

### Transport Routing Conventions

The `link` module translates these route definitions into transport-specific addressing schemes:

- **Web (HTTP/REST)**: `<base-url>/api/<prefix>/<route_key>`
  - Example: `http://localhost:8080/api/arduino/compileCode`
- **Desktop (Electron IPC)**: `api:<prefix>:<route_key>`
  - Example: `api:arduino:compileCode`

Real-time streaming (such as serial monitor data and logging) utilizes WebSocket connections in web mode and Electron IPC event channels in desktop mode.

## Client-Server Pattern

Every feature encapsulates its link endpoints by providing:
1. **API Definition** (`api.ts`): The declarative `ApiMap` specifying route paths, HTTP methods, and payload contracts.
2. **Server Handler** (`backend/`): Extends the base `Server` class, binding business logic to API route invocations.
3. **Client Wrapper** (`frontend/`): Extends the base `Client` class, exposing typed asynchronous methods that invoke routes over the active transport layer.

## Implemented APIs

The following APIs are currently implemented and exposed by the backend:

- **[Arduino API](./api-endpoints.md#arduino-api-routes)** (`ArduinoApi`, prefix: `arduino`): Manages the `arduino-cli` daemon lifecycle, sketch compilation, board uploading, platform/core management, library management, and serial communication.
- **[Device API](./api-endpoints.md#device-api-routes)** (`DeviceApi`, prefix: `device`): Manages device catalog discovery, board definitions, pin mapping, and FQBN queries.
- **[Extension API](./api-endpoints.md#extension-api-routes)** (`ExtensionApi`, prefix: `extension`): Manages extension discovery, manifest validation, JS bundling, and hot reloading.
- **[Logging API](./api-endpoints.md#logging-api-routes)** (`LoggingApi`, prefix: `logging`): Streams structured client-side logs to the backend Winston logging infrastructure.

For full endpoint signatures, request payloads, and response structures, see the [API Endpoints Reference](./api-endpoints.md).
