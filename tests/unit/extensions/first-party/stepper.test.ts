import { ExtensionTester, createExtensionTester } from '@tests/shared/extension-tester';
import stepperExtension from '@/extensions/first-party/stepper';
import { StepperNames } from '@/extensions/first-party/stepper/names';

describe('Stepper Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(stepperExtension, 'first-party.stepper');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all Stepper blocks in Blockly', () => {
            expect(tester.isBlockDefined(StepperNames.INIT)).toBe(true);
            expect(tester.isBlockDefined(StepperNames.SET_SPEED)).toBe(true);
            expect(tester.isBlockDefined(StepperNames.STEP)).toBe(true);
        });
    });

    describe('Code Generators', () => {
        it('generates Stepper initialization code and includes Stepper.h and global definition', () => {
            const block = tester.createBlockWithFields(StepperNames.INIT, {
                VAR: 'myStepper',
                STEPS: '200',
                PIN1: '8',
                PIN2: '9',
                PIN3: '10',
                PIN4: '11'
            });
            tester.generateBlockCode(block);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <Stepper.h>');
            expect(workspaceCode).toContain('Stepper myStepper(200, 8, 9, 10, 11);');
        });

        it('generates Stepper setSpeed code', () => {
            const block = tester.createBlockWithFields(StepperNames.SET_SPEED, { VAR: 'myStepper', SPEED: '60' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('myStepper.setSpeed(60);\n');
        });

        it('generates Stepper step code', () => {
            const block = tester.createBlockWithFields(StepperNames.STEP, { VAR: 'myStepper', STEPS: '100' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('myStepper.step(100);\n');
        });
    });

    describe('Workflow & Workspace Code Generation', () => {
        it('generates complete Stepper sketch', () => {
            const initBlock = tester.createBlockWithFields(StepperNames.INIT, {
                VAR: 'myStepper',
                STEPS: '200',
                PIN1: '8',
                PIN2: '9',
                PIN3: '10',
                PIN4: '11'
            });
            const speedBlock = tester.createBlockWithFields(StepperNames.SET_SPEED, { VAR: 'myStepper', SPEED: '60' });
            const stepBlock = tester.createBlockWithFields(StepperNames.STEP, { VAR: 'myStepper', STEPS: '100' });

            tester.connectNext(initBlock, speedBlock);
            tester.connectNext(speedBlock, stepBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <Stepper.h>');
            expect(workspaceCode).toContain('Stepper myStepper(200, 8, 9, 10, 11);');
            expect(workspaceCode).toContain('myStepper.setSpeed(60);');
            expect(workspaceCode).toContain('myStepper.step(100);');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');
        });
    });
});
