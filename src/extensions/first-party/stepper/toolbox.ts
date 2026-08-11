import { StepperNames } from './names';

export const stepperToolbox = {
    kind: 'category',
    name: 'Stepper',
    categorystyle: 'arduino_category',
    contents: Object.values(StepperNames).map(name => ({
        kind: 'block',
        type: name
    }))
};
