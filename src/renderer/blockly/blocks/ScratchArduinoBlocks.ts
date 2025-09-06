import * as ScratchBlocks from 'scratch-blocks/shim/vertical'
import { i18n } from '../../../shared/i18n'

// Use ScratchBlocks instead of Blockly
const Blockly = ScratchBlocks

/**
 * Scratch-style Arduino blocks for ArduBlocks
 * Defines visual blocks for Arduino programming with Scratch-like appearance
 */

// Scratch-style colors for categories
export const SCRATCH_COLORS = {
  MOTION: '#4C97FF',      // Blue
  LOOKS: '#9966FF',       // Purple  
  SOUND: '#CF63CF',       // Pink
  EVENTS: '#FFBF00',      // Yellow
  CONTROL: '#FF8C1A',     // Orange
  SENSING: '#5CB1D6',     // Light Blue
  OPERATORS: '#59C059',   // Green
  VARIABLES: '#FF8C1A',   // Orange
  FUNCTIONS: '#FF6680',   // Pink
  ARDUINO: '#0FBD8C'      // Teal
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
 */
export function getScratchArduinoToolbox(): any {
  return {
    kind: "categoryToolbox",
    contents: [
      {
        kind: "category",
        name: i18n.t('blocks.categories.events'),
        categorystyle: 'events_category',
        contents: [
          { kind: "block", type: "arduino_setup" },
          { kind: "block", type: "arduino_loop" }
        ]
      },
      {
        kind: "category", 
        name: i18n.t('blocks.categories.arduino.pins'),
        categorystyle: 'arduino_category',
        contents: [
          { kind: "block", type: "arduino_pin_mode" },
          { kind: "block", type: "arduino_digital_write" },
          { kind: "block", type: "arduino_digital_read" },
          { kind: "block", type: "arduino_analog_write" },
          { kind: "block", type: "arduino_analog_read" }
        ]
      },
      {
        kind: "category",
        name: i18n.t('blocks.categories.arduino.sensors'),
        categorystyle: 'sensing_category',
        contents: [
          { kind: "block", type: "arduino_button" },
          { kind: "block", type: "arduino_potentiometer" },
          { kind: "block", type: "arduino_ultrasonic" }
        ]
      },
      {
        kind: "category",
        name: i18n.t('blocks.categories.arduino.actuators'),
        categorystyle: 'looks_category',
        contents: [
          { kind: "block", type: "arduino_led" },
          { kind: "block", type: "arduino_servo" },
          { kind: "block", type: "arduino_buzzer" }
        ]
      },
      {
        kind: "category",
        name: i18n.t('blocks.categories.arduino.communication'),
        categorystyle: 'arduino_category',
        contents: [
          { kind: "block", type: "arduino_serial_begin" },
          { kind: "block", type: "arduino_serial_print" },
          { kind: "block", type: "arduino_serial_println" }
        ]
      },
      {
        kind: "category",
        name: i18n.t('blocks.categories.control'),
        categorystyle: 'control_category',
        contents: [
          { kind: "block", type: "arduino_delay" },
          { kind: "block", type: "controls_if" },
          { kind: "block", type: "controls_repeat_ext" },
          { kind: "block", type: "controls_whileUntil" },
          { kind: "block", type: "controls_for" }
        ]
      },
      {
        kind: "category",
        name: i18n.t('blocks.categories.sensing'),
        categorystyle: 'sensing_category',
        contents: [
          { kind: "block", type: "logic_compare" },
          { kind: "block", type: "logic_operation" },
          { kind: "block", type: "logic_negate" },
          { kind: "block", type: "logic_boolean" }
        ]
      },
      {
        kind: "category",
        name: i18n.t('blocks.categories.operators'),
        categorystyle: 'operators_category',
        contents: [
          { kind: "block", type: "math_number" },
          { kind: "block", type: "math_arithmetic" },
          { kind: "block", type: "math_single" },
          { kind: "block", type: "math_trig" },
          { kind: "block", type: "math_constant" },
          { kind: "block", type: "math_random_int" },
          { kind: "block", type: "math_random_float" }
        ]
      },
      {
        kind: "category",
        name: i18n.t('blocks.categories.variables'),
        categorystyle: 'variables_category',
        custom: "VARIABLE"
      },
      {
        kind: "category", 
        name: i18n.t('blocks.categories.functions'),
        categorystyle: 'functions_category',
        custom: "PROCEDURE"
      }
    ]
  }
}
