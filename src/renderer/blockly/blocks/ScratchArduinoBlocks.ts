import * as ScratchBlocks from 'scratch-blocks/shim/vertical'
import { i18n } from '../../../shared/i18n'

// Use ScratchBlocks instead of Blockly
const Blockly = ScratchBlocks

/**
 * Scratch-style Arduino blocks for ArduBlocks
 * Defines visual blocks for Arduino programming with Scratch-like appearance
 */

// Official Scratch Foundation colors (from scratch-gui)
export const SCRATCH_COLORS = {
  MOTION: '#4C97FF',      // Blue - primary: '#4C97FF', secondary: '#4280D7', tertiary: '#3373CC'
  LOOKS: '#9966FF',       // Purple - primary: '#9966FF', secondary: '#855CD6', tertiary: '#774DCB'
  SOUND: '#CF63CF',       // Pink - primary: '#CF63CF', secondary: '#C94FC9', tertiary: '#BD42BD'
  EVENTS: '#FFBF00',      // Yellow - primary: '#FFBF00', secondary: '#E6AC00', tertiary: '#CC9900'
  CONTROL: '#FFAB19',     // Orange - primary: '#FFAB19', secondary: '#EC9C13', tertiary: '#CF8B17'
  SENSING: '#5CB1D6',     // Light Blue - primary: '#5CB1D6', secondary: '#47A8D1', tertiary: '#2E8EB8'
  OPERATORS: '#59C059',   // Green - primary: '#59C059', secondary: '#46B946', tertiary: '#389438'
  VARIABLES: '#FF8C1A',   // Orange - primary: '#FF8C1A', secondary: '#FF8000', tertiary: '#DB6E00'
  FUNCTIONS: '#FF6680',   // Pink - primary: '#FF6680', secondary: '#FF4D6A', tertiary: '#FF3355'
  ARDUINO: '#0FBD8C',     // Teal - primary: '#0FBD8C', secondary: '#0DA57A', tertiary: '#0B8E69'
  PEN: '#0FBD8C'          // Pen extension color - same as Arduino for consistency
}

// Arduino-specific blocks with Scratch styling
export const scratchArduinoBlocks: Record<string, any> = {
  // Setup Block (hat block style)
  arduino_setup: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(new Blockly.FieldImage("data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEwIDJMMTggNlYxNEwxMCAxOEwyIDEyVjZMMTAgMloiIGZpbGw9IndoaXRlIi8+CjwvcmVjdD4KPC9zdmc+", 20, 20, "*"))
        .appendField(i18n.t('blocks.arduino.control.setup'))
      this.appendStatementInput("SETUP_CODE")
        .setCheck(null)
      this.setColour(SCRATCH_COLORS.EVENTS)
      this.setTooltip(i18n.t('blocks.arduino.control.setup'))
      this.setHelpUrl("")
      this.setDeletable(false)
      this.setStyle('hat_blocks')
    }
  },

  // Loop Block (hat block style)
  arduino_loop: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(new Blockly.FieldImage("data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTAiIGN5PSIxMCIgcj0iOCIgZmlsbD0id2hpdGUiLz4KPC9zdmc+", 20, 20, "*"))
        .appendField(i18n.t('blocks.arduino.control.loop'))
      this.appendStatementInput("LOOP_CODE")
        .setCheck(null)
      this.setColour(SCRATCH_COLORS.CONTROL)
      this.setTooltip(i18n.t('blocks.arduino.control.loop'))
      this.setHelpUrl("")
      this.setDeletable(false)
      this.setStyle('hat_blocks')
    }
  },

  // Digital Write (stack block)
  arduino_digital_write: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.pins.digitalWrite'))
        .appendField(new Blockly.FieldNumber(13, 0, 53, 1), "PIN")
        .appendField(new Blockly.FieldDropdown([["HIGH", "HIGH"], ["LOW", "LOW"]]), "VALUE")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.ARDUINO)
      this.setTooltip(i18n.t('blocks.arduino.pins.digitalWrite'))
      this.setHelpUrl("")
    }
  },

  // Digital Read (reporter block)
  arduino_digital_read: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.pins.digitalRead'))
        .appendField(new Blockly.FieldNumber(2, 0, 53, 1), "PIN")
      this.setOutput(true, "Boolean")
      this.setColour(SCRATCH_COLORS.SENSING)
      this.setTooltip(i18n.t('blocks.arduino.pins.digitalRead'))
      this.setHelpUrl("")
      this.setStyle('sensing_blocks')
    }
  },

  // Analog Write (PWM)
  arduino_analog_write: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.pins.analogWrite'))
        .appendField(new Blockly.FieldNumber(9, 0, 53, 1), "PIN")
      this.appendValueInput("VALUE")
        .setCheck("Number")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.ARDUINO)
      this.setTooltip(i18n.t('blocks.arduino.pins.analogWrite'))
      this.setHelpUrl("")
    }
  },

  // Analog Read
  arduino_analog_read: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.pins.analogRead'))
        .appendField(new Blockly.FieldDropdown([
          ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], 
          ["A3", "A3"], ["A4", "A4"], ["A5", "A5"]
        ]), "PIN")
      this.setOutput(true, "Number")
      this.setColour(SCRATCH_COLORS.SENSING)
      this.setTooltip(i18n.t('blocks.arduino.pins.analogRead'))
      this.setHelpUrl("")
      this.setStyle('sensing_blocks')
    }
  },

  // Delay (stack block with rounded edges)
  arduino_delay: {
    init: function(this: any) {
      this.appendValueInput("TIME")
        .setCheck("Number")
        .appendField(i18n.t('blocks.arduino.control.delay'))
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.CONTROL)
      this.setTooltip(i18n.t('blocks.arduino.control.delay'))
      this.setHelpUrl("")
    }
  },

  // Serial Begin
  arduino_serial_begin: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.communication.serialBegin'))
        .appendField(new Blockly.FieldDropdown([
          ["9600", "9600"], ["115200", "115200"], 
          ["57600", "57600"], ["38400", "38400"]
        ]), "BAUD")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.ARDUINO)
      this.setTooltip(i18n.t('blocks.arduino.communication.serialBegin'))
      this.setHelpUrl("")
    }
  },

  // Serial Print
  arduino_serial_print: {
    init: function(this: any) {
      this.appendValueInput("TEXT")
        .setCheck(null)
        .appendField(i18n.t('blocks.arduino.communication.serialPrint'))
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.ARDUINO)
      this.setTooltip(i18n.t('blocks.arduino.communication.serialPrint'))
      this.setHelpUrl("")
    }
  },

  // Serial Print Line
  arduino_serial_println: {
    init: function(this: any) {
      this.appendValueInput("TEXT")
        .setCheck(null)
        .appendField(i18n.t('blocks.arduino.communication.serialPrintln'))
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.ARDUINO)
      this.setTooltip(i18n.t('blocks.arduino.communication.serialPrintln'))
      this.setHelpUrl("")
    }
  },

  // LED Control
  arduino_led: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.actuators.led'))
        .appendField(new Blockly.FieldNumber(13, 0, 53, 1), "PIN")
        .appendField(new Blockly.FieldDropdown([["HIGH", "HIGH"], ["LOW", "LOW"]]), "STATE")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.LOOKS)
      this.setTooltip(i18n.t('blocks.arduino.actuators.led'))
      this.setHelpUrl("")
    }
  },

  // Servo Motor
  arduino_servo: {
    init: function(this: any) {
      this.appendValueInput("ANGLE")
        .setCheck("Number")
        .appendField(i18n.t('blocks.arduino.actuators.servo'))
        .appendField(new Blockly.FieldNumber(9, 0, 53, 1), "PIN")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.MOTION)
      this.setTooltip(i18n.t('blocks.arduino.actuators.servo'))
      this.setHelpUrl("")
    }
  },

  // Ultrasonic Sensor
  arduino_ultrasonic: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.sensors.ultrasonic'))
        .appendField(new Blockly.FieldNumber(7, 0, 53, 1), "TRIG")
        .appendField(new Blockly.FieldNumber(8, 0, 53, 1), "ECHO")
      this.setOutput(true, "Number")
      this.setColour(SCRATCH_COLORS.SENSING)
      this.setTooltip(i18n.t('blocks.arduino.sensors.ultrasonic'))
      this.setHelpUrl("")
      this.setStyle('sensing_blocks')
    }
  },

  // Button
  arduino_button: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.sensors.button'))
        .appendField(new Blockly.FieldNumber(2, 0, 53, 1), "PIN")
      this.setOutput(true, "Boolean")
      this.setColour(SCRATCH_COLORS.SENSING)
      this.setTooltip(i18n.t('blocks.arduino.sensors.button'))
      this.setHelpUrl("")
      this.setStyle('sensing_blocks')
    }
  },

  // Potentiometer
  arduino_potentiometer: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.sensors.potentiometer'))
        .appendField(new Blockly.FieldDropdown([
          ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], 
          ["A3", "A3"], ["A4", "A4"], ["A5", "A5"]
        ]), "PIN")
      this.setOutput(true, "Number")
      this.setColour(SCRATCH_COLORS.SENSING)
      this.setTooltip(i18n.t('blocks.arduino.sensors.potentiometer'))
      this.setHelpUrl("")
      this.setStyle('sensing_blocks')
    }
  },

  // Buzzer/Tone
  arduino_buzzer: {
    init: function(this: any) {
      this.appendValueInput("FREQUENCY")
        .setCheck("Number")
        .appendField(i18n.t('blocks.arduino.actuators.buzzer'))
        .appendField(new Blockly.FieldNumber(8, 0, 53, 1), "PIN")
      this.appendValueInput("DURATION")
        .setCheck("Number")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.SOUND)
      this.setTooltip(i18n.t('blocks.arduino.actuators.buzzer'))
      this.setHelpUrl("")
    }
  },

  // Pin Mode
  arduino_pin_mode: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField(i18n.t('blocks.arduino.pins.pinMode'))
        .appendField(new Blockly.FieldNumber(2, 0, 53, 1), "PIN")
        .appendField(new Blockly.FieldDropdown([
          ["INPUT", "INPUT"], 
          ["OUTPUT", "OUTPUT"], 
          ["INPUT_PULLUP", "INPUT_PULLUP"]
        ]), "MODE")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.ARDUINO)
      this.setTooltip(i18n.t('blocks.arduino.pins.pinMode'))
      this.setHelpUrl("")
    }
  },

  // PIN Variable Assignment Block
  arduino_pin_variable: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField("set PIN variable")
        .appendField(new Blockly.FieldTextInput("myPin"), "VAR_NAME")
        .appendField("to pin")
        .appendField(new Blockly.FieldNumber(13, 0, 53, 1), "PIN_NUMBER")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.VARIABLES)
      this.setTooltip("Assign a variable name to a specific Arduino pin for easy reference")
      this.setHelpUrl("")
    }
  },

  // Get PIN Variable Block
  arduino_get_pin_variable: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField("PIN")
        .appendField(new Blockly.FieldTextInput("myPin"), "VAR_NAME")
      this.setOutput(true, "Number")
      this.setColour(SCRATCH_COLORS.VARIABLES)
      this.setTooltip("Get the pin number assigned to a variable")
      this.setHelpUrl("")
    }
  },

  // Digital Write with PIN Variable
  arduino_digital_write_var: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField("turn")
        .appendField(new Blockly.FieldDropdown([["ON", "HIGH"], ["OFF", "LOW"]]), "VALUE")
        .appendField("PIN")
        .appendField(new Blockly.FieldTextInput("myPin"), "VAR_NAME")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.ARDUINO)
      this.setTooltip("Control a pin using a variable name")
      this.setHelpUrl("")
    }
  },

  // Digital Read with PIN Variable
  arduino_digital_read_var: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField("read PIN")
        .appendField(new Blockly.FieldTextInput("myPin"), "VAR_NAME")
      this.setOutput(true, "Boolean")
      this.setColour(SCRATCH_COLORS.SENSING)
      this.setTooltip("Read the state of a pin using a variable name")
      this.setHelpUrl("")
    }
  },

  // LED Control with PIN Variable
  arduino_led_var: {
    init: function(this: any) {
      this.appendDummyInput()
        .appendField("turn LED")
        .appendField(new Blockly.FieldDropdown([["ON", "HIGH"], ["OFF", "LOW"]]), "STATE")
        .appendField("at PIN")
        .appendField(new Blockly.FieldTextInput("ledPin"), "VAR_NAME")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.LOOKS)
      this.setTooltip("Control an LED using a PIN variable")
      this.setHelpUrl("")
    }
  },

  // Servo Control with PIN Variable
  arduino_servo_var: {
    init: function(this: any) {
      this.appendValueInput("ANGLE")
        .setCheck("Number")
        .appendField("set servo at PIN")
        .appendField(new Blockly.FieldTextInput("servoPin"), "VAR_NAME")
        .appendField("to angle")
      this.setPreviousStatement(true, null)
      this.setNextStatement(true, null)
      this.setColour(SCRATCH_COLORS.MOTION)
      this.setTooltip("Control a servo using a PIN variable")
      this.setHelpUrl("")
    }
  }
}

/**
 * Registers all Scratch-style Arduino blocks with Blockly
 */
export function registerScratchArduinoBlocks(): void {
  // Define Scratch-style block styles
  const scratchTheme = Blockly.Theme.defineTheme('scratch', {
    'base': Blockly.Themes.Classic,
    'blockStyles': {
      'hat_blocks': {
        'colourPrimary': SCRATCH_COLORS.EVENTS,
        'colourSecondary': '#FFBF00',
        'colourTertiary': '#E6AC00',
        'hat': 'cap'
      },
      'sensing_blocks': {
        'colourPrimary': SCRATCH_COLORS.SENSING,
        'colourSecondary': '#4C9BDB',
        'colourTertiary': '#3E7DB8'
      }
    },
    'categoryStyles': {
      'arduino_category': {
        'colour': SCRATCH_COLORS.ARDUINO
      },
      'motion_category': {
        'colour': SCRATCH_COLORS.MOTION
      },
      'looks_category': {
        'colour': SCRATCH_COLORS.LOOKS
      },
      'sound_category': {
        'colour': SCRATCH_COLORS.SOUND
      },
      'events_category': {
        'colour': SCRATCH_COLORS.EVENTS
      },
      'control_category': {
        'colour': SCRATCH_COLORS.CONTROL
      },
      'sensing_category': {
        'colour': SCRATCH_COLORS.SENSING
      },
      'operators_category': {
        'colour': SCRATCH_COLORS.OPERATORS
      },
      'variables_category': {
        'colour': SCRATCH_COLORS.VARIABLES
      },
      'functions_category': {
        'colour': SCRATCH_COLORS.FUNCTIONS
      }
    }
  })

  // Register blocks
  for (const [blockName, blockDef] of Object.entries(scratchArduinoBlocks)) {
    Blockly.Blocks[blockName] = blockDef
  }
  
  console.log('Scratch-style Arduino blocks registered:', Object.keys(scratchArduinoBlocks).length)
}

/**
 * Defines Scratch-style toolbox categories for Arduino blocks
 * Based on official Scratch Foundation toolbox structure
 */
export function getScratchArduinoToolbox(): any {
  return {
    kind: "categoryToolbox",
    contents: [
      // Arduino category - Main Arduino functionality
      {
        kind: "category",
        name: i18n.t('blocks.categories.arduino.main') || "Arduino",
        categorystyle: 'arduino_category',
        contents: [
          { kind: "block", type: "arduino_setup" },
          { kind: "block", type: "arduino_loop" },
          { kind: "sep", gap: "36" },
          { kind: "block", type: "arduino_pin_mode" },
          { kind: "block", type: "arduino_digital_write" },
          { kind: "block", type: "arduino_digital_read" },
          { kind: "block", type: "arduino_analog_write" },
          { kind: "block", type: "arduino_analog_read" }
        ]
      },
      // Control category - following Scratch standard
      {
        kind: "category",
        name: i18n.t('blocks.categories.control') || "Control",
        categorystyle: 'control_category',
        contents: [
          { kind: "block", type: "arduino_delay" },
          { kind: "sep", gap: "36" },
          { kind: "block", type: "controls_if" },
          { kind: "block", type: "controls_if", 
            extraState: { hasElse: 'true' }
          },
          { kind: "block", type: "controls_repeat_ext",
            inputs: {
              TIMES: {
                shadow: {
                  type: "math_number",
                  fields: { NUM: 10 }
                }
              }
            }
          },
          { kind: "block", type: "controls_whileUntil" },
          { kind: "block", type: "controls_for" }
        ]
      },
      // Motion category - for servos and motors
      {
        kind: "category",
        name: i18n.t('blocks.categories.motion') || "Motion",
        categorystyle: 'motion_category',
        contents: [
          { kind: "block", type: "arduino_servo" },
          { kind: "block", type: "arduino_servo_var" }
        ]
      },
      // Looks category - for LEDs and displays
      {
        kind: "category",
        name: i18n.t('blocks.categories.looks') || "Looks",
        categorystyle: 'looks_category',
        contents: [
          { kind: "block", type: "arduino_led" },
          { kind: "block", type: "arduino_led_var" }
        ]
      },
      // Sound category - for buzzers and audio
      {
        kind: "category",
        name: i18n.t('blocks.categories.sound') || "Sound",
        categorystyle: 'sound_category',
        contents: [
          { kind: "block", type: "arduino_buzzer" }
        ]
      },
      // Sensing category - for sensors
      {
        kind: "category",
        name: i18n.t('blocks.categories.sensing') || "Sensing",
        categorystyle: 'sensing_category',
        contents: [
          { kind: "block", type: "arduino_button" },
          { kind: "block", type: "arduino_potentiometer" },
          { kind: "block", type: "arduino_ultrasonic" },
          { kind: "block", type: "arduino_digital_read_var" },
          { kind: "sep", gap: "36" },
          { kind: "block", type: "logic_compare" },
          { kind: "block", type: "logic_operation" },
          { kind: "block", type: "logic_negate" },
          { kind: "block", type: "logic_boolean" }
        ]
      },
      // Operators category - math and logic
      {
        kind: "category",
        name: i18n.t('blocks.categories.operators') || "Operators",
        categorystyle: 'operators_category',
        contents: [
          { kind: "block", type: "math_number" },
          { kind: "block", type: "math_arithmetic" },
          { kind: "sep", gap: "36" },
          { kind: "block", type: "math_single" },
          { kind: "block", type: "math_trig" },
          { kind: "block", type: "math_constant" },
          { kind: "sep", gap: "36" },
          { kind: "block", type: "math_random_int" },
          { kind: "block", type: "math_random_float" }
        ]
      },
      // Variables category - including PIN variables
      {
        kind: "category",
        name: i18n.t('blocks.categories.variables') || "Variables",
        categorystyle: 'variables_category',
        custom: "VARIABLE",
        contents: [
          { kind: "block", type: "arduino_pin_variable" },
          { kind: "block", type: "arduino_get_pin_variable" },
          { kind: "block", type: "arduino_digital_write_var" }
        ]
      },
      // My Blocks category - for custom functions
      {
        kind: "category", 
        name: i18n.t('blocks.categories.functions') || "My Blocks",
        categorystyle: 'functions_category',
        custom: "PROCEDURE"
      },
      // Communication category - for serial communication
      {
        kind: "category",
        name: i18n.t('blocks.categories.arduino.communication') || "Communication",
        categorystyle: 'arduino_category',
        contents: [
          { kind: "block", type: "arduino_serial_begin" },
          { kind: "block", type: "arduino_serial_print" },
          { kind: "block", type: "arduino_serial_println" }
        ]
      }
    ]
  }
}
