import { ExtensionError, ExtensionErrorCode } from './errors';
import { Extension } from './types';

/**
 * The current state in the activation process.
 * This is used to track the progress of loading, activating, deactivating, and unloading an extension.
 * This also is used to decide whether the extension is in a state from where a certain operation can be performed (see {@link validTransitions}).
 */
export enum ActivationState {
    LOADING,
    LOADED,
    ACTIVATING,
    ACTIVATED,
    DEACTIVATING,
    UNLOADING,
    NOT_LOADED,
    ERROR
}

/**
 * Defines a transition between two activation states.
 * This is used to check if a requested transition is valid based on the current state of the extension.
 */
interface ActivationTransition {
    from: ActivationState;
    to: ActivationState;
}

/**
 * All valid transitions between activation states.
 * This is based on the specification and defines the allowed state changes during the activation process of an extension.
 * If a requested transition is not in this list, it is considered invalid and should result in an error.
 */
export const validTransitions: Readonly<ActivationTransition>[] = [
    { from: ActivationState.NOT_LOADED, to: ActivationState.LOADING },
    { from: ActivationState.LOADING, to: ActivationState.LOADED },
    { from: ActivationState.LOADED, to: ActivationState.ACTIVATING },
    { from: ActivationState.ACTIVATING, to: ActivationState.ACTIVATED },
    { from: ActivationState.ACTIVATED, to: ActivationState.DEACTIVATING },
    { from: ActivationState.DEACTIVATING, to: ActivationState.LOADED },
    { from: ActivationState.LOADED, to: ActivationState.UNLOADING },
    { from: ActivationState.UNLOADING, to: ActivationState.NOT_LOADED },
    { from: ActivationState.LOADING, to: ActivationState.ERROR },
    { from: ActivationState.ACTIVATING, to: ActivationState.ERROR },
    { from: ActivationState.DEACTIVATING, to: ActivationState.ERROR },
    { from: ActivationState.UNLOADING, to: ActivationState.ERROR }
];

/**
 * Defines the structure of an error result during the activation process.
 */
type ErrorActivationResult = {
    success: false;
    finalState: ActivationState;
    error: ExtensionError;
};

/**
 * Defines the structure of a successful result during the activation process.
 */
type SuccessActivationResult = {
    success: true;
    finalState: ActivationState;
};

/**
 * The result of an activation operation, which can either be a success or an error.
 */
export type ActivationResult = SuccessActivationResult | ErrorActivationResult;

/**
 * A helper function to check if the transition between two activation states is valid.
 * @param from The activation state from where the transition should happen
 * @param to The activation state the transition is trying to end in
 * @returns Whether the transition would be able to succeed with the given activation states
 */
export function isValidTransition(from: ActivationState, to: ActivationState): boolean {
    return validTransitions.some(transition => transition.from === from && transition.to === to);
}

// TODO: Implement actual loading/unloading logic, such as managing resources, event listeners, etc. This is a simplified version that simulates the activation process with state transitions and error handling.
/**
 * The ExtensionActivator class is responsible for managing the activation process of an extension, including loading, activating, deactivating, and unloading the extension.
 * It maintains the current activation state of the extension and ensures that all state transitions are valid according to the defined valid transitions.
 */
export class ExtensionActivator {
    /** The state the activator is currently in for the extension */
    private state: ActivationState = ActivationState.NOT_LOADED;
    /** The extension to manage */
    private extension: Extension;

    constructor(extension: Extension) {
        this.extension = extension;
    }

    /**
     * Gets the current activation state of the extension.
     * @returns The current activation state of the extension
     */
    getState(): ActivationState {
        return this.state;
    }

    /**
     * Loads the extension, transitioning through the LOADING and LOADED states.
     * If any step in the loading process fails, it transitions to the ERROR state and returns an error result.
     * @returns Resolves to an ActivationResult indicating the success or failure of the loading process.
     */
    async load(): Promise<ActivationResult> {
        try {
            if (!isValidTransition(this.state, ActivationState.LOADING)) {
                throw new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot transition from ${ActivationState[this.state]} to LOADING`);
            }
            this.state = ActivationState.LOADING;

            // Simulate loading the extension (e.g., reading manifest, validating, etc.)
            await new Promise(resolve => setTimeout(resolve, 100)); // Simulated async loading

            if (!isValidTransition(this.state, ActivationState.LOADED)) {
                throw new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot transition from ${ActivationState[this.state]} to LOADED`);
            }
            this.state = ActivationState.LOADED;

            return { success: true, finalState: this.state };
        } catch (error) {
            this.state = ActivationState.ERROR;
            if (error instanceof ExtensionError) {
                return { success: false, finalState: this.state, error };
            }
            throw error; // Re-throw unexpected errors
        }
    }

    /**
     * Activates the extension, transitioning through the ACTIVATING and ACTIVATED states.
     * If any step in the activation process fails, it transitions to the ERROR state and returns an error result.
     * @returns Resolves to an ActivationResult indicating the success or failure of the activation process.
     */
    async activate(): Promise<ActivationResult> {
        if (this.state !== ActivationState.LOADED) {
            const error = new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot activate from state ${ActivationState[this.state]}`);
            this.state = ActivationState.ERROR;
            return { success: false, finalState: this.state, error };
        }
        try {
            this.state = ActivationState.ACTIVATING;
            await this.extension.activate();
            if (!isValidTransition(this.state, ActivationState.ACTIVATED)) {
                throw new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot transition from ${ActivationState[this.state]} to ACTIVATED`);
            }
            this.state = ActivationState.ACTIVATED;
            return { success: true, finalState: this.state };
        } catch (error) {
            this.state = ActivationState.ERROR;
            if (error instanceof ExtensionError) {
                return { success: false, finalState: this.state, error };
            }
            throw error; // Re-throw unexpected errors
        }
    }

    /**
     * Deactivates the extension, transitioning through the DEACTIVATING and LOADED states.
     * If any step in the deactivation process fails, it transitions to the ERROR state and returns an error result.
     * @returns Resolves to an ActivationResult indicating the success or failure of the deactivation process.
     */
    async deactivate(): Promise<ActivationResult> {
        if (this.state !== ActivationState.ACTIVATED) {
            const error = new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot deactivate from state ${ActivationState[this.state]}`);
            this.state = ActivationState.ERROR;
            return { success: false, finalState: this.state, error };
        }
        try {
            this.state = ActivationState.DEACTIVATING;
            await this.extension.deactivate();
            if (!isValidTransition(this.state, ActivationState.LOADED)) {
                throw new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot transition from ${ActivationState[this.state]} to LOADED`);
            }
            this.state = ActivationState.LOADED;
            return { success: true, finalState: this.state };
        } catch (error) {
            this.state = ActivationState.ERROR;
            if (error instanceof ExtensionError) {
                return { success: false, finalState: this.state, error };
            }
            throw error; // Re-throw unexpected errors
        }
    }

    /**
     * Unloads the extension, transitioning through the UNLOADING and NOT_LOADED states.
     * If any step in the unloading process fails, it transitions to the ERROR state and returns an error result.
     * @returns Resolves to an ActivationResult indicating the success or failure of the unloading process.
     */
    async unload(): Promise<ActivationResult> {
        if (this.state !== ActivationState.LOADED) {
            const error = new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot unload from state ${ActivationState[this.state]}`);
            this.state = ActivationState.ERROR;
            return { success: false, finalState: this.state, error };
        }
        try {
            this.state = ActivationState.UNLOADING;
            // Simulate unloading the extension (e.g., cleaning up resources, etc.)
            await new Promise(resolve => setTimeout(resolve, 100)); // Simulated async unloading
            if (!isValidTransition(this.state, ActivationState.NOT_LOADED)) {
                throw new ExtensionError(ExtensionErrorCode.InvalidActivationTransition, `Cannot transition from ${ActivationState[this.state]} to NOT_LOADED`);
            }
            this.state = ActivationState.NOT_LOADED;
            return { success: true, finalState: this.state };
        } catch (error) {
            this.state = ActivationState.ERROR;
            if (error instanceof ExtensionError) {
                return { success: false, finalState: this.state, error };
            }
            throw error; // Re-throw unexpected errors
        }
    }
}
