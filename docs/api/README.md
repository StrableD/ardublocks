# API Documentation

The API endpoints are defined by creating an object that satisfies the `ApiMap` type.
The `prefix` property denotes the subroute under which the api is accessible.
The routes are defined as a `Record` where the keys are equivalent to the endpoint itself and the values are describing the method, the request and response type.
The method currently only uses the standard HTTP methods (GET and POST) for the web communication but can be adapted for other types of communication.

The routes for the web (HTTP) are therefore constructed as follows: `<base-url>/api/<prefix>/<route_key>`.
For the desktop (IPC) the routes look similar: `api:<prefix>:<route_key>`.

The complete server-client structure is implemented in the `features/link` package and each feature implements their individual api, client and server where the client extends the `Client` and the server the `Server` class.
The initialisation, creation and transport is handled by the `link` package.

The current implemented apis are listsed in the [endpoint document](./backend-endpoints.md).
