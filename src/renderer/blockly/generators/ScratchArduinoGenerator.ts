import * as ScratchBlocks from 'scratch-blocks/shim/vertical'

/**
 * Arduino code generator for Scratch blocks
 * Converts visual blocks to Arduino C++ code
 */

// Use ScratchBlocks instead of Blockly
const Blockly = ScratchBlocks

// Create Arduino code generator
export const arduinoGenerator = new Blockly.Generator('Arduino')

// Define operator precedence - simplified
const gen = arduinoGenerator as any
gen.ORDER_ATOMIC = 0
gen.ORDER_FUNCTION_CALL = 2
gen.ORDER_ASSIGNMENT = 16
gen.ORDER_RELATIONAL = 8
gen.ORDER_ADDITION = 6
gen.ORDER_MULTIPLICATION = 5
gen.ORDER_UNARY_MINUS = 4

/**
 * Initialize the generator with required includes and setup
 */
gen.init = function(workspace: any) {
  // Initialize variable database
  if (!gen.variableDB_) {
    gen.variableDB_ = new Blockly.Names(gen.RESERVED_WORDS_)
  } else {
    gen.variableDB_.reset()
  }

  // Initialize definitions
  gen.definitions_ = Object.create(null)

  // Add standard Arduino libraries and setup
  gen.definitions_['include_arduino'] = '#include <Arduino.h>'
}

// Define reserved words for Arduino
gen.RESERVED_WORDS_ = 
    'setup,loop,if,else,for,switch,case,while,do,break,continue,function,return,goto,try,catch,class,int,float,double,byte,word,long,short,char,void,unsigned,signed,bool,boolean,true,false,HIGH,LOW,INPUT,OUTPUT,INPUT_PULLUP,LED_BUILTIN,A0,A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,A12,A13,A14,A15'

// Block generators for Scratch blocks

// Setup block
gen.forBlock['arduino_setup'] = function(block: any, generator: any) {
  const setupCode = generator.statementToCode(block, 'SETUP_CODE')
  return `void setup() {\n${setupCode}}\n`
}

// Loop block  
gen.forBlock['arduino_loop'] = function(block: any, generator: any) {
  const loopCode = generator.statementToCode(block, 'LOOP_CODE')
  return `void loop() {\n${loopCode}}\n`
}

// Digital write
gen.forBlock['arduino_digital_write'] = function(block: any, generator: any) {
  const pin = block.getFieldValue('PIN')
  const value = block.getFieldValue('VALUE')
  return `digitalWrite(${pin}, ${value});\n`
}

// Digital read
gen.forBlock['arduino_digital_read'] = function(block: any, generator: any) {
  const pin = block.getFieldValue('PIN')
  return [`digitalRead(${pin})`, gen.ORDER_FUNCTION_CALL]
}

// Analog write (PWM)
gen.forBlock['arduino_analog_write'] = function(block: any, generator: any) {
  const pin = block.getFieldValue('PIN')
  const value = generator.valueToCode(block, 'VALUE', gen.ORDER_ASSIGNMENT) || '0'
  return `analogWrite(${pin}, ${value});\n`
}

// Analog read
gen.forBlock['arduino_analog_read'] = function(block: any, generator: any) {
  const pin = block.getFieldValue('PIN')
  return [`analogRead(${pin})`, gen.ORDER_FUNCTION_CALL]
}

// Delay
gen.forBlock['arduino_delay'] = function(block: any, generator: any) {
  const time = generator.valueToCode(block, 'TIME', gen.ORDER_ASSIGNMENT) || '1000'
  return `delay(${time});\n`
}

// Serial begin
gen.forBlock['arduino_serial_begin'] = function(block: any, generator: any) {
  const baud = block.getFieldValue('BAUD')
  return `Serial.begin(${baud});\n`
}

// Serial print
gen.forBlock['arduino_serial_print'] = function(block: any, generator: any) {
  const text = generator.valueToCode(block, 'TEXT', gen.ORDER_ASSIGNMENT) || '""'
  return `Serial.print(${text});\n`
}

// Serial print line
gen.forBlock['arduino_serial_println'] = function(block: any, generator: any) {
  const text = generator.valueToCode(block, 'TEXT', gen.ORDER_ASSIGNMENT) || '""'
  return `Serial.println(${text});\n`
}

// Pin Mode
gen.forBlock['arduino_pin_mode'] = function(block: any, generator: any) {
  const pin = block.getFieldValue('PIN')
  const mode = block.getFieldValue('MODE')
  return `pinMode(${pin}, ${mode});\n`
}

// PIN Variable Assignment
gen.forBlock['arduino_pin_variable'] = function(block: any, generator: any) {
  const varName = block.getFieldValue('VAR_NAME')
  const pinNumber = block.getFieldValue('PIN_NUMBER')
  
  // Add constant definition at the top
  gen.definitions_[`pin_${varName}`] = `const int ${varName} = ${pinNumber};`
  
  return ''  // No code in setup/loop, just definition
}

// Get PIN Variable
gen.forBlock['arduino_get_pin_variable'] = function(block: any, generator: any) {
  const varName = block.getFieldValue('VAR_NAME')
  return [varName, gen.ORDER_ATOMIC]
}

// Digital Write with Variable
gen.forBlock['arduino_digital_write_var'] = function(block: any, generator: any) {
  const varName = block.getFieldValue('VAR_NAME')
  const value = block.getFieldValue('VALUE')
  return `digitalWrite(${varName}, ${value});\n`
}

// Digital Read with Variable
gen.forBlock['arduino_digital_read_var'] = function(block: any, generator: any) {
  const varName = block.getFieldValue('VAR_NAME')
  return [`digitalRead(${varName})`, gen.ORDER_FUNCTION_CALL]
}

// LED Control with Variable
gen.forBlock['arduino_led_var'] = function(block: any, generator: any) {
  const varName = block.getFieldValue('VAR_NAME')
  const state = block.getFieldValue('STATE')
  return `digitalWrite(${varName}, ${state});\n`
}

// Servo Control with Variable
gen.forBlock['arduino_servo_var'] = function(block: any, generator: any) {
  const varName = block.getFieldValue('VAR_NAME')
  const angle = generator.valueToCode(block, 'ANGLE', gen.ORDER_ASSIGNMENT) || '0'
  
  // Add servo library if not already included
  gen.definitions_['include_servo'] = '#include <Servo.h>'
  gen.definitions_[`servo_${varName}`] = `Servo servo_${varName};`
  
  return `servo_${varName}.write(${angle});\n`
}

// Math number
gen.forBlock['math_number'] = function(block: any, generator: any) {
  const code = parseFloat(block.getFieldValue('NUM'))
  const order = code >= 0 ? gen.ORDER_ATOMIC : gen.ORDER_UNARY_MINUS
  return [code, order]
}

// Text
gen.forBlock['text'] = function(block: any, generator: any) {
  const code = `"${block.getFieldValue('TEXT')}"`
  return [code, gen.ORDER_ATOMIC]
}

// Logic boolean
gen.forBlock['logic_boolean'] = function(block: any, generator: any) {
  const code = (block.getFieldValue('BOOL') === 'TRUE') ? 'true' : 'false'
  return [code, gen.ORDER_ATOMIC]
}

/**
 * Finish code generation
 */
gen.finish = function(code: string) {
  // Combine definitions and code
  const definitions = []
  for (const name in gen.definitions_) {
    definitions.push(gen.definitions_[name])
  }
  
  // Clean up
  delete gen.definitions_
  delete gen.variableDB_
  
  return definitions.join('\n\n') + '\n\n' + code
}