import * as ScratchBlocks from 'scratch-blocks/shim/vertical'

/**
 * Arduino code generator for Scratch blocks
 * Converts visual blocks to Arduino C++ code
 */

// Use ScratchBlocks instead of Blockly
const Blockly = ScratchBlocks

// Create Arduino code generator
export const arduinoGenerator = new Blockly.Generator('Arduino')

// Define operator precedence
arduinoGenerator.ORDER_ATOMIC = 0           // 0 "" ...
arduinoGenerator.ORDER_NEW = 1.1            // new
arduinoGenerator.ORDER_MEMBER = 1.2         // . []
arduinoGenerator.ORDER_FUNCTION_CALL = 2    // ()
arduinoGenerator.ORDER_INCREMENT = 3        // ++
arduinoGenerator.ORDER_DECREMENT = 3        // --
arduinoGenerator.ORDER_BITWISE_NOT = 4.1    // ~
arduinoGenerator.ORDER_UNARY_PLUS = 4.2     // +
arduinoGenerator.ORDER_UNARY_MINUS = 4.3    // -
arduinoGenerator.ORDER_LOGICAL_NOT = 4.4    // !
arduinoGenerator.ORDER_TYPEOF = 4.5         // typeof
arduinoGenerator.ORDER_VOID = 4.6           // void
arduinoGenerator.ORDER_DELETE = 4.7         // delete
arduinoGenerator.ORDER_AWAIT = 4.8          // await
arduinoGenerator.ORDER_EXPONENTIATION = 5.0 // **
arduinoGenerator.ORDER_MULTIPLICATION = 5.1 // *
arduinoGenerator.ORDER_DIVISION = 5.2       // /
arduinoGenerator.ORDER_MODULUS = 5.3        // %
arduinoGenerator.ORDER_SUBTRACTION = 6.1    // -
arduinoGenerator.ORDER_ADDITION = 6.2       // +
arduinoGenerator.ORDER_BITWISE_SHIFT = 7    // << >> >>>
arduinoGenerator.ORDER_RELATIONAL = 8       // < <= > >=
arduinoGenerator.ORDER_IN = 8               // in
arduinoGenerator.ORDER_INSTANCEOF = 8       // instanceof
arduinoGenerator.ORDER_EQUALITY = 9         // == != === !==
arduinoGenerator.ORDER_BITWISE_AND = 10     // &
arduinoGenerator.ORDER_BITWISE_XOR = 11     // ^
arduinoGenerator.ORDER_BITWISE_OR = 12      // |
arduinoGenerator.ORDER_LOGICAL_AND = 13     // &&
arduinoGenerator.ORDER_LOGICAL_OR = 14      // ||
arduinoGenerator.ORDER_CONDITIONAL = 15     // ?:
arduinoGenerator.ORDER_ASSIGNMENT = 16      // = += -= **= *= /= %= <<= >>= ...
arduinoGenerator.ORDER_YIELD = 17           // yield
arduinoGenerator.ORDER_COMMA = 18           // ,
arduinoGenerator.ORDER_NONE = 99            // (...)

/**
 * Initialize the generator with required includes and setup
 */
arduinoGenerator.init = function(workspace: Blockly.Workspace) {
  // Create a dictionary of definitions to be printed before the code
  arduinoGenerator.definitions_ = Object.create(null)
  // Create a dictionary mapping desired function names in definitions_
  // to actual function names (to avoid collisions with user functions)
  arduinoGenerator.functionNames_ = Object.create(null)

  if (!arduinoGenerator.variableDB_) {
    arduinoGenerator.variableDB_ = new Blockly.Names(arduinoGenerator.RESERVED_WORDS_)
  } else {
    arduinoGenerator.variableDB_.reset()
  }

  // Add standard includes
  arduinoGenerator.definitions_['include_servo'] = '#include <Servo.h>'
  
  const defvars = []
  const variables = workspace.getVariablesOfType('')
  if (variables.length) {
    for (let i = 0; i < variables.length; i++) {
      defvars[i] = arduinoGenerator.variableDB_.getName(variables[i].getId(), Blockly.Variables.NAME_TYPE) + ';'
    }
    arduinoGenerator.definitions_['variables'] = 'int ' + defvars.join('\nint ')
  }
}

/**
 * Prepend the generated code with the variable definitions.
 */
arduinoGenerator.finish = function(code: string) {
  // Convert the definitions dictionary into a list
  const definitions = []
  for (const name in arduinoGenerator.definitions_) {
    definitions.push(arduinoGenerator.definitions_[name])
  }
  
  // Clean up temporary data
  delete arduinoGenerator.definitions_
  delete arduinoGenerator.functionNames_
  arduinoGenerator.variableDB_?.reset()
  
  return definitions.join('\n\n') + '\n\n' + code
}

/**
 * Naked values are top-level blocks with outputs that aren't plugged into anything
 */
arduinoGenerator.scrubNakedValue = function(line: string) {
  return line + ';\n'
}

/**
 * Encode a string as a properly escaped Arduino string, complete with quotes
 */
arduinoGenerator.quote_ = function(string: string) {
  string = string.replace(/\\/g, '\\\\')
                 .replace(/\n/g, '\\n')
                 .replace(/\r/g, '\\r')
                 .replace(/'/g, "\\'")
                 .replace(/"/g, '\\"')
  return '"' + string + '"'
}

// Reserved words
arduinoGenerator.RESERVED_WORDS_ = 
    'setup,loop,if,else,for,switch,case,while,do,break,continue,function,return,goto,try,catch,class,int,float,double,byte,word,long,short,char,void,unsigned,signed,bool,boolean,true,false,HIGH,LOW,INPUT,OUTPUT,INPUT_PULLUP,LED_BUILTIN,A0,A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,A12,A13,A14,A15'

// Block generators for Scratch-style Arduino blocks

// Setup block
arduinoGenerator.forBlock['arduino_setup'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const setupCode = generator.statementToCode(block, 'SETUP_CODE')
  
  const code = `void setup() {\n${setupCode}}\n`
  return code
}

// Loop block  
arduinoGenerator.forBlock['arduino_loop'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const loopCode = generator.statementToCode(block, 'LOOP_CODE')
  
  const code = `void loop() {\n${loopCode}}\n`
  return code
}

// Digital write
arduinoGenerator.forBlock['arduino_digital_write'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  const value = block.getFieldValue('VALUE')
  
  const code = `digitalWrite(${pin}, ${value});\n`
  return code
}

// Digital read
arduinoGenerator.forBlock['arduino_digital_read'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  
  const code = `digitalRead(${pin})`
  return [code, arduinoGenerator.ORDER_FUNCTION_CALL]
}

// Analog write (PWM)
arduinoGenerator.forBlock['arduino_analog_write'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  const value = generator.valueToCode(block, 'VALUE', arduinoGenerator.ORDER_ASSIGNMENT) || '0'
  
  const code = `analogWrite(${pin}, ${value});\n`
  return code
}

// Analog read
arduinoGenerator.forBlock['arduino_analog_read'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  
  const code = `analogRead(${pin})`
  return [code, arduinoGenerator.ORDER_FUNCTION_CALL]
}

// Delay
arduinoGenerator.forBlock['arduino_delay'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const time = generator.valueToCode(block, 'TIME', arduinoGenerator.ORDER_ASSIGNMENT) || '1000'
  
  const code = `delay(${time});\n`
  return code
}

// Serial begin
arduinoGenerator.forBlock['arduino_serial_begin'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const baud = block.getFieldValue('BAUD')
  
  const code = `Serial.begin(${baud});\n`
  return code
}

// Serial print
arduinoGenerator.forBlock['arduino_serial_print'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const text = generator.valueToCode(block, 'TEXT', arduinoGenerator.ORDER_ASSIGNMENT) || '""'
  
  const code = `Serial.print(${text});\n`
  return code
}

// Serial print line
arduinoGenerator.forBlock['arduino_serial_println'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const text = generator.valueToCode(block, 'TEXT', arduinoGenerator.ORDER_ASSIGNMENT) || '""'
  
  const code = `Serial.println(${text});\n`
  return code
}

// LED control
arduinoGenerator.forBlock['arduino_led'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  const state = block.getFieldValue('STATE')
  
  const code = `digitalWrite(${pin}, ${state});\n`
  return code
}

// Servo motor
arduinoGenerator.forBlock['arduino_servo'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  const angle = generator.valueToCode(block, 'ANGLE', arduinoGenerator.ORDER_ASSIGNMENT) || '90'
  
  // Add servo variable definition
  const servoVar = `servo_${pin}`
  arduinoGenerator.definitions_[`servo_${pin}`] = `Servo ${servoVar};`
  arduinoGenerator.definitions_[`servo_attach_${pin}`] = `  ${servoVar}.attach(${pin}); // in setup()`
  
  const code = `${servoVar}.write(${angle});\n`
  return code
}

// Ultrasonic sensor
arduinoGenerator.forBlock['arduino_ultrasonic'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const trigPin = block.getFieldValue('TRIG')
  const echoPin = block.getFieldValue('ECHO')
  
  // Add ultrasonic function definition
  const functionName = `getUltrasonicDistance_${trigPin}_${echoPin}`
  
  arduinoGenerator.definitions_[functionName] = `
long ${functionName}() {
  digitalWrite(${trigPin}, LOW);
  delayMicroseconds(2);
  digitalWrite(${trigPin}, HIGH);
  delayMicroseconds(10);
  digitalWrite(${trigPin}, LOW);
  
  long duration = pulseIn(${echoPin}, HIGH);
  long distance = duration * 0.034 / 2;
  
  return distance;
}`
  
  const code = `${functionName}()`
  return [code, arduinoGenerator.ORDER_FUNCTION_CALL]
}

// Button
arduinoGenerator.forBlock['arduino_button'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  
  const code = `digitalRead(${pin})`
  return [code, arduinoGenerator.ORDER_FUNCTION_CALL]
}

// Potentiometer
arduinoGenerator.forBlock['arduino_potentiometer'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  
  const code = `analogRead(${pin})`
  return [code, arduinoGenerator.ORDER_FUNCTION_CALL]
}

// Buzzer/Tone
arduinoGenerator.forBlock['arduino_buzzer'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  const frequency = generator.valueToCode(block, 'FREQUENCY', arduinoGenerator.ORDER_ASSIGNMENT) || '1000'
  const duration = generator.valueToCode(block, 'DURATION', arduinoGenerator.ORDER_ASSIGNMENT) || '500'
  
  const code = `tone(${pin}, ${frequency}, ${duration});\n`
  return code
}

// Pin mode
arduinoGenerator.forBlock['arduino_pin_mode'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const pin = block.getFieldValue('PIN')
  const mode = block.getFieldValue('MODE')
  
  const code = `pinMode(${pin}, ${mode});\n`
  return code
}

// Override standard Blockly blocks for Arduino compatibility

// Math number
arduinoGenerator.forBlock['math_number'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const code = parseFloat(block.getFieldValue('NUM'))
  const order = code >= 0 ? arduinoGenerator.ORDER_ATOMIC : arduinoGenerator.ORDER_UNARY_MINUS
  return [code, order]
}

// Text
arduinoGenerator.forBlock['text'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const code = arduinoGenerator.quote_(block.getFieldValue('TEXT'))
  return [code, arduinoGenerator.ORDER_ATOMIC]
}

// Logic boolean
arduinoGenerator.forBlock['logic_boolean'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const code = (block.getFieldValue('BOOL') === 'TRUE') ? 'true' : 'false'
  return [code, arduinoGenerator.ORDER_ATOMIC]
}

// Logic compare
arduinoGenerator.forBlock['logic_compare'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const OPERATORS: Record<string, string> = {
    'EQ': '==',
    'NEQ': '!=',
    'LT': '<',
    'LTE': '<=',
    'GT': '>',
    'GTE': '>='
  }
  const operator = OPERATORS[block.getFieldValue('OP')]
  const order = arduinoGenerator.ORDER_RELATIONAL
  const argument0 = generator.valueToCode(block, 'A', order) || '0'
  const argument1 = generator.valueToCode(block, 'B', order) || '0'
  const code = argument0 + ' ' + operator + ' ' + argument1
  return [code, order]
}

// Math arithmetic
arduinoGenerator.forBlock['math_arithmetic'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const OPERATORS: Record<string, [string, number]> = {
    'ADD': [' + ', arduinoGenerator.ORDER_ADDITION],
    'MINUS': [' - ', arduinoGenerator.ORDER_SUBTRACTION],
    'MULTIPLY': [' * ', arduinoGenerator.ORDER_MULTIPLICATION],
    'DIVIDE': [' / ', arduinoGenerator.ORDER_DIVISION],
    'POWER': [' pow(', arduinoGenerator.ORDER_FUNCTION_CALL]
  }
  const tuple = OPERATORS[block.getFieldValue('OP')]
  const operator = tuple[0]
  const order = tuple[1]
  const argument0 = generator.valueToCode(block, 'A', order) || '0'
  const argument1 = generator.valueToCode(block, 'B', order) || '0'
  let code: string
  if (operator === ' pow(') {
    code = 'pow(' + argument0 + ', ' + argument1 + ')'
  } else {
    code = argument0 + operator + argument1
  }
  return [code, order]
}

// Variables get
arduinoGenerator.forBlock['variables_get'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const code = arduinoGenerator.variableDB_.getName(block.getFieldValue('VAR'), Blockly.Variables.NAME_TYPE)
  return [code, arduinoGenerator.ORDER_ATOMIC]
}

// Variables set
arduinoGenerator.forBlock['variables_set'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const argument0 = generator.valueToCode(block, 'VALUE', arduinoGenerator.ORDER_ASSIGNMENT) || '0'
  const varName = arduinoGenerator.variableDB_.getName(block.getFieldValue('VAR'), Blockly.Variables.NAME_TYPE)
  return varName + ' = ' + argument0 + ';\n'
}

// If statement
arduinoGenerator.forBlock['controls_if'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  let n = 0
  let code = ''
  
  if (generator.STATEMENT_PREFIX) {
    code += generator.injectId(generator.STATEMENT_PREFIX, block)
  }
  
  do {
    const conditionCode = generator.valueToCode(block, 'IF' + n, arduinoGenerator.ORDER_NONE) || 'false'
    const branchCode = generator.statementToCode(block, 'DO' + n)
    
    if (generator.STATEMENT_SUFFIX) {
      branchCode = generator.prefixLines(generator.injectId(generator.STATEMENT_SUFFIX, block), generator.INDENT) + branchCode
    }
    
    code += (n > 0 ? 'else ' : '') + 'if (' + conditionCode + ') {\n' + branchCode + '}'
    n++
  } while (block.getInput('IF' + n))
  
  if (block.getInput('ELSE')) {
    let branchCode = generator.statementToCode(block, 'ELSE')
    if (generator.STATEMENT_SUFFIX) {
      branchCode = generator.prefixLines(generator.injectId(generator.STATEMENT_SUFFIX, block), generator.INDENT) + branchCode
    }
    code += ' else {\n' + branchCode + '}'
  }
  
  return code + '\n'
}

// For loop
arduinoGenerator.forBlock['controls_for'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const variable0 = arduinoGenerator.variableDB_.getName(block.getFieldValue('VAR'), Blockly.Variables.NAME_TYPE)
  const argument0 = generator.valueToCode(block, 'FROM', arduinoGenerator.ORDER_ASSIGNMENT) || '0'
  const argument1 = generator.valueToCode(block, 'TO', arduinoGenerator.ORDER_ASSIGNMENT) || '0'
  const increment = generator.valueToCode(block, 'BY', arduinoGenerator.ORDER_ASSIGNMENT) || '1'
  let branch = generator.statementToCode(block, 'DO')
  
  if (generator.STATEMENT_SUFFIX) {
    branch = generator.prefixLines(generator.injectId(generator.STATEMENT_SUFFIX, block), generator.INDENT) + branch
  }
  
  let code = ''
  let up = parseFloat(argument0) <= parseFloat(argument1)
  
  if (up) {
    code = `for (int ${variable0} = ${argument0}; ${variable0} <= ${argument1}; ${variable0} += ${increment}) {\n${branch}}\n`
  } else {
    code = `for (int ${variable0} = ${argument0}; ${variable0} >= ${argument1}; ${variable0} -= ${increment}) {\n${branch}}\n`
  }
  
  return code
}

// While loop
arduinoGenerator.forBlock['controls_whileUntil'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const until = block.getFieldValue('MODE') === 'UNTIL'
  let argument0 = generator.valueToCode(block, 'BOOL', arduinoGenerator.ORDER_NONE) || 'false'
  
  if (until) {
    argument0 = '!(' + argument0 + ')'
  }
  
  let branch = generator.statementToCode(block, 'DO')
  
  if (generator.STATEMENT_SUFFIX) {
    branch = generator.prefixLines(generator.injectId(generator.STATEMENT_SUFFIX, block), generator.INDENT) + branch
  }
  
  return `while (${argument0}) {\n${branch}}\n`
}

// Repeat loop
arduinoGenerator.forBlock['controls_repeat_ext'] = function(block: Blockly.Block, generator: Blockly.CodeGenerator) {
  const repeats = generator.valueToCode(block, 'TIMES', arduinoGenerator.ORDER_ASSIGNMENT) || '0'
  let branch = generator.statementToCode(block, 'DO')
  
  if (generator.STATEMENT_SUFFIX) {
    branch = generator.prefixLines(generator.injectId(generator.STATEMENT_SUFFIX, block), generator.INDENT) + branch
  }
  
  const loopVar = arduinoGenerator.variableDB_.getDistinctName('count', Blockly.Variables.NAME_TYPE)
  
  return `for (int ${loopVar} = 0; ${loopVar} < ${repeats}; ${loopVar}++) {\n${branch}}\n`
}

export { arduinoGenerator }
