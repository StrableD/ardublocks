# Extension Activation Lifecycle

This document defines the activation lifecycle of Ardublock extensions, including the allowed state transitions, error handling, and recovery strategies. It serves as an architectural contract for how extensions should manage their activation and deactivation processes.

## State Definitions

| State        | Description                                                                      |
| ------------ | -------------------------------------------------------------------------------- |
| NOT_LOADED   | The extension is known but has not been loaded.                                  |
| LOADING      | The extension's metadata and manifest are currently being loaded.                |
| LOADED       | The extension is loaded and ready to be activated, but is not currently running. |
| ACTIVATING   | The extension's startup hook is currently running.                               |
| ACTIVATED    | The extension is fully active and running.                                       |
| DEACTIVATING | The extension's shutdown hook is currently running.                              |
| UNLOADING    | The extension is being unloaded and cleaned up.                                  |
| ERROR        | The extension has encountered an error during activation or deactivation.        |

## Transition Diagram

The following diagram illustrates the allowed state transitions for an Ardublock extension:

```mermaid
stateDiagram
      [*] --> NOT_LOADED
      NOT_LOADED --> LOADING
      LOADING --> LOADED : success
      LOADING --> ERROR : failure
      LOADED --> ACTIVATING
      LOADED --> UNLOADING
      ACTIVATING --> ACTIVATED : success
      ACTIVATING --> ERROR : failure
      ACTIVATED --> DEACTIVATING
      DEACTIVATING --> LOADED : success
      DEACTIVATING --> ERROR : failure
      UNLOADING --> NOT_LOADED : success
      UNLOADING --> ERROR : failure
      ERROR --> [*]
```

Any other transitions not shown in the diagram are considered invalid and must be prevented by the extension framework.
If an extension attempts an invalid transition, it must throw an `EXT_INVALID_ACTIVATION_TRANSITION` error.
The only transition not yet explicitly defined is from `ERROR` to `NOT_LOADED`, which will be part of the recovery strategy.

Furthermore, any runtime exception thrown during the execution of activate, deactivate, load, or unload hooks must transition the extension to the `ERROR` state.

## Recovery Strategy

When a transition to the `ERROR` state occurs, the extension could either not be loaded properly or could have encountered an error during activation or deactivation. In either case, the extension will be marked as `ERROR` and will not be able to load or activate during the same session. 
To recover from the `ERROR` state, the error must be resolved (e.g., by fixing the underlying issue in the extension code). Once the issue is resolved, the extension can be loaded in the next session, which will transition it back to `NOT_LOADED` and allow the normal activation lifecycle to proceed.

That is the current plan for recovery, but it may be updated in the future to allow for more dynamic recovery without requiring a full reload of the extension.
