import { ExtensionError, ExtensionErrorCode } from './errors';
import { Extension } from './types';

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

interface ActivationTransition {
    from: ActivationState;
    to: ActivationState;
}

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

type ErrorActivationResult = {
    success: false;
    finalState: ActivationState;
    error: ExtensionError;
};

type SuccessActivationResult = {
    success: true;
    finalState: ActivationState;
};

export type ActivationResult = SuccessActivationResult | ErrorActivationResult;

export function isValidTransition(from: ActivationState, to: ActivationState): boolean {
    return validTransitions.some(transition => transition.from === from && transition.to === to);
}

// TODO: Implement actual loading/unloading logic, such as managing resources, event listeners, etc. This is a simplified version that simulates the activation process with state transitions and error handling.
export class ExtensionActivator {
    private state: ActivationState = ActivationState.NOT_LOADED;
    private extension: Extension;

    constructor(extension: Extension) {
        this.extension = extension;
    }

    getState(): ActivationState {
        return this.state;
    }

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