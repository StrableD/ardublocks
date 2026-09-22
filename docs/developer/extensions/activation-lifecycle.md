# Extension Activation Lifecycle

This document defines the formal lifecycle states, allowed state transitions, execution hooks, and error-handling strategies for Ardublocks extensions. It serves as an architectural contract between the extension runtime orchestrator (`src/features/extensions/backend/orchestrator.ts`) and extension implementations.

---

## 1. State Definitions

| State | Description |
| :--- | :--- |
| `NOT_LOADED` | The extension is discovered in the filesystem catalog, but its bundle has not yet been parsed or evaluated. |
| `LOADING` | The extension manifest is being validated and the entry bundle is being compiled/bundled into memory. |
| `LOADED` | The extension bundle is evaluated and its block definitions, toolbox items, and generators are registered, but its active runtime hook is not executing. |
| `ACTIVATING` | The extension's optional `activate(ctx)` lifecycle hook is executing. |
| `ACTIVATED` | The extension is fully active, with its UI and runtime subscriptions actively operating. |
| `DEACTIVATING` | The extension's optional `deactivate(ctx)` lifecycle hook is executing. |
| `UNLOADING` | The extension contributions (blocks, categories, generators) are being unregistered and memory is cleaned up. |
| `ERROR` | An unhandled exception or validation failure occurred during any lifecycle phase. |

---

## 2. State Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> NOT_LOADED
    NOT_LOADED --> LOADING: Load Request
    LOADING --> LOADED: Validation & Bundle Success
    LOADING --> ERROR: Manifest or Syntax Failure
    
    LOADED --> ACTIVATING: Activation Triggered
    LOADED --> UNLOADING: Extension Uninstalled
    
    ACTIVATING --> ACTIVATED: activate() Completed
    ACTIVATING --> ERROR: activate() Throws
    
    ACTIVATED --> DEACTIVATING: Deactivation Triggered
    
    DEACTIVATING --> LOADED: deactivate() Completed
    DEACTIVATING --> ERROR: deactivate() Throws
    
    UNLOADING --> NOT_LOADED: Cleanup Completed
    UNLOADING --> ERROR: Cleanup Throws
    
    ERROR --> [*]
```

### Transition Invariants

1. **Deterministic State Machine**: Any transition not explicitly specified in the state diagram is invalid.
2. **Invalid Transition Exception**: Attempting an unauthorized state jump causes the runtime to emit an `EXT_INVALID_ACTIVATION_TRANSITION` error.
3. **Fail-Safe Isolation**: Any runtime exception thrown during `activate()`, `deactivate()`, `load()`, or `unload()` immediately transitions the extension to `ERROR` without crashing or blocking the main editor workspace.

---

## 3. Recovery Strategy

When an extension transitions to `ERROR`:
- It is disabled for the remainder of the session to prevent cascading failures.
- Detailed diagnostic stack traces are written to the backend logger (`logs/error.log`).
- Developers can invoke the `POST /api/extension/reload` endpoint (or restart the application) after correcting the underlying issue to reset the extension to `NOT_LOADED` and re-attempt discovery.

