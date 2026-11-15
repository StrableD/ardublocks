import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { servo as blocks, activate as blockActivate } from './blocks';
import { servoToolbox as toolbox } from './toolbox';
import { servo as generator } from './generator';

const activate = (ctx: ExtensionContext) => {
    blockActivate(ctx);
};

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        },
        messages: {
            en: {
                SERVO_CATEGORY: 'Servo',
                SERVO_ATTACH_TITLE: 'Attach Servo',
                SERVO_ATTACH_TO_PIN: 'to pin',
                SERVO_ATTACH_TOOLTIP: 'Attaches a Servo motor instance to a specific pin.',
                SERVO_WRITE_MSG: 'Servo %1 write angle %2',
                SERVO_WRITE_TOOLTIP: 'Writes a value in degrees (0 to 180) to the servo motor.',
                SERVO_READ_MSG: 'Servo %1 read angle',
                SERVO_READ_TOOLTIP: 'Reads the current angle of the servo (0 to 180 degrees).',
                SERVO_DETACH_MSG: 'Detach Servo %1',
                SERVO_DETACH_TOOLTIP: 'Detaches the servo motor variable from its pin.',
                SERVO_WRITE_US_MSG: 'Servo %1 write microseconds %2',
                SERVO_WRITE_US_TOOLTIP: 'Writes pulse width in microseconds directly to the servo.'
            },
            de: {
                SERVO_CATEGORY: 'Servo',
                SERVO_ATTACH_TITLE: 'Verbinde Servo',
                SERVO_ATTACH_TO_PIN: 'an Pin',
                SERVO_ATTACH_TOOLTIP: 'Verbindet eine Servomotor-Instanz mit einem bestimmten Pin.',
                SERVO_WRITE_MSG: 'Servo %1 setze Winkel %2',
                SERVO_WRITE_TOOLTIP: 'Schreibt einen Wert in Grad (0 bis 180) an den Servomotor.',
                SERVO_READ_MSG: 'Servo %1 lese Winkel',
                SERVO_READ_TOOLTIP: 'Liest den aktuellen Winkel des Servos (0 bis 180 Grad).',
                SERVO_DETACH_MSG: 'Servo %1 trennen',
                SERVO_DETACH_TOOLTIP: 'Trennt die Servomotor-Variable von ihrem Pin.',
                SERVO_WRITE_US_MSG: 'Servo %1 setze Mikrosekunden %2',
                SERVO_WRITE_US_TOOLTIP: 'Schreibt die Impulsdauer in Mikrosekunden direkt an den Servomotor.'
            }
        }
    },
    activate
});
