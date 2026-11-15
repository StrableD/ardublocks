import { ExtensionTester, createExtensionTester } from '@tests/shared/extension-tester';
import servoExtension from '@/extensions/first-party/servo';
import { ServoNames } from '@/extensions/first-party/servo/names';
import { Order } from '@ardublocks/extensions/generators/builtin';

describe('Servo Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(servoExtension, 'first-party.servo');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all Servo blocks in Blockly', () => {
            expect(tester.isBlockDefined(ServoNames.ATTACH)).toBe(true);
            expect(tester.isBlockDefined(ServoNames.WRITE)).toBe(true);
            expect(tester.isBlockDefined(ServoNames.READ)).toBe(true);
            expect(tester.isBlockDefined(ServoNames.DETACH)).toBe(true);
            expect(tester.isBlockDefined(ServoNames.WRITE_MICROSECONDS)).toBe(true);
        });
    });

    describe('Code Generators', () => {
        it('generates Servo attach code and includes Servo.h and global definition', () => {
            const block = tester.createBlockWithFields(ServoNames.ATTACH, { VAR: 'myServo', PIN: '1' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('myServo.attach(1);\n');

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <Servo.h>');
            expect(workspaceCode).toContain('Servo myServo;');
            expect(workspaceCode).toContain('myServo.attach(1);');
        });

        it('generates Servo write angle code', () => {
            const block = tester.createBlockWithFields(ServoNames.WRITE, { VAR: 'myServo', ANGLE: '90' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('myServo.write(90);\n');
        });

        it('generates Servo read angle code', () => {
            const block = tester.createBlockWithFields(ServoNames.READ, { VAR: 'myServo' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['myServo.read()', Order.UNARY_POSTFIX]);
        });

        it('generates Servo detach code', () => {
            const block = tester.createBlockWithFields(ServoNames.DETACH, { VAR: 'myServo' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('myServo.detach();\n');
        });

        it('generates Servo writeMicroseconds code', () => {
            const block = tester.createBlockWithFields(ServoNames.WRITE_MICROSECONDS, { VAR: 'myServo', MICROSECONDS: '1500' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('myServo.writeMicroseconds(1500);\n');
        });
    });

    describe('Workflow & Workspace Code Generation', () => {
        it('generates complete Servo sketch', () => {
            const attachBlock = tester.createBlockWithFields(ServoNames.ATTACH, { VAR: 'myServo', PIN: '1' });
            const writeBlock = tester.createBlockWithFields(ServoNames.WRITE, { VAR: 'myServo', ANGLE: '180' });
            tester.connectNext(attachBlock, writeBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <Servo.h>');
            expect(workspaceCode).toContain('Servo myServo;');
            expect(workspaceCode).toContain('myServo.attach(1);');
            expect(workspaceCode).toContain('myServo.write(180);');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');
        });
    });

    describe('Localization', () => {
        it('applies English and German localized messages from contributes.messages to Blockly.Msg', () => {
            tester.register.setLocale('en');
            expect(Blockly.Msg['SERVO_WRITE_MSG']).toBe('Servo %1 write angle %2');
            expect(Blockly.Msg['SERVO_ATTACH_TOOLTIP']).toBe('Attaches a Servo motor instance to a specific pin.');

            tester.register.setLocale('de');
            expect(Blockly.Msg['SERVO_WRITE_MSG']).toBe('Servo %1 setze Winkel %2');
            expect(Blockly.Msg['SERVO_ATTACH_TOOLTIP']).toBe('Verbindet eine Servomotor-Instanz mit einem bestimmten Pin.');
        });

        it('localizes attach block labels in Blockly.Msg', () => {
            tester.register.setLocale('en');
            expect(Blockly.Msg['SERVO_ATTACH_TITLE']).toBe('Attach Servo');
            expect(Blockly.Msg['SERVO_ATTACH_TO_PIN']).toBe('to pin');

            tester.register.setLocale('de');
            expect(Blockly.Msg['SERVO_ATTACH_TITLE']).toBe('Verbinde Servo');
            expect(Blockly.Msg['SERVO_ATTACH_TO_PIN']).toBe('an Pin');
        });

        it('localizes toolbox category label in Blockly.Msg', () => {
            tester.register.setLocale('en');
            expect(Blockly.Msg['SERVO_CATEGORY']).toBe('Servo');

            tester.register.setLocale('de');
            expect(Blockly.Msg['SERVO_CATEGORY']).toBe('Servo');
        });
    });
});
