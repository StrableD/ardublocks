import { logger } from '@ardublocks/logging/frontend';
import * as Blockly from 'blockly';
import { CodeGenerator, type ForBlock } from '../types';

interface ArduinoVariableModel extends Blockly.VariableModel {
    arduinoType?: string;
}

const RESERVED_WORDS =
    // https://en.cppreference.com/w/cpp/keyword
    'alignas,alignof,and,and_eq,asm,atomic_cancel,atomic_commit,' +
    'atomic_noexcept,auto,bitand,bitor,bool,break,case,catch,char,char8_t,' +
    'char16_t,char32_t,class,compl,concept,const,consteval,constexpr,' +
    'constinit,const_cast,continue,co_await,co_return,co_yield,decltype,' +
    'default,delete,do,double,dynamic_cast,else,enum,explicit,export,extern,' +
    'false,float,for,friend,goto,if,inline,int,long,mutable,namespace,new,' +
    'noexcept,not,not_eq,nullptr,operator,or,or_eq,private,protected,public,' +
    'reflexpr,register,reinterpret_cast,requires,return,short,signed,sizeof,' +
    'static,static_assert,static_cast,struct,switch,synchronized,template,' +
    'this,thread_local,throw,true,try,typedef,typeid,typename,union,' +
    'unsigned,using,virtual,void,volatile,wchar_t,while,xor,xor_eq,' +
    // https://en.wikipedia.org/wiki/C_standard_library
    'assert,int8_t,uint8_t,int16_t,uint16_t,int32_t,uint32_t,abs,labs,llabs,' +
    'fabs,div,ldiv,lldiv,fmod,remainder,remquo,fma,fmax,fmin,fdim,nan,nanf,' +
    'nanl,exp,exp2,expm1,log,log2,log10,log1p,ilogb,logb,sqrt,cbrt,hypot,pow,' +
    'sin,cos,tan,asin,acos,atan,atan2,sinh,cosh,tanh,asinh,acosh,atanh,erf,' +
    'erfc,lgamma,tgamma,ceil,floor,trunc,round,lround,llround,nearbyint,' +
    'rint,lrint,llrint,frexp,ldxp,modf,scalbn,scalbln,nextafter,nexttoward' +
    'copysign,fpclassify,isfinite,isfinite,isinf,isnan,isnormal,signbit' +
    'size_t,fopen,freopen,fflush,fclose,setbuf,setvbuf,fwide,fread,fwrite' +
    'fgetc,fgetwa,getc,getwc,fgets,fgetws,fputc,fputwc,putc,putwc,fputs,' +
    'fputws,getchar,getwchar,gets,putchar,putwchar,puts,ungetc,ungetwc,' +
    'scanf,wscanf,fscanf,fwscanf,sscanf,swscanf,vscanf,vwscanf,vfscanf,' +
    'vfwsanf,printf,wprintf,fprintf,fwprintf,sprintf,swprintf,snprintf,' +
    'vprintf,vwprintf,vfprintf,vfwprintf,vsprintf,vwsprintf,vsnprintf,perror' +
    'ftell,ftello,fseek,fseeko,fgetpos,fsetpos,rewind,clearerr,feof,ferror' +
    'remove,rename,tmpfile,tmpnam,strcpy,strncpy,strcat,strncat,strxfrm,' +
    'strlen,strcmp,strncmp,strcoll,strchr,strrchr,strspn,strcspn,strpbrk,' +
    'strstr,strtok,strerror,memset,memcpy,memmove,memcmp,memchr,' +
    // http://arduino.cc/en/Reference/HomePage
    'setup,loop,define,include,HIGH,LOW,INPUT,OUTPUT,INPUT_PULLUP,interger,' +
    'constants,floating,point,boolean,byte,word,double,string,String,' +
    'array,pinMode,digitalWrite,digitalRead,analogReference,analogRead,' +
    'analogWrite,tone,noTone,shiftOut,shitIn,pulseIn,millis,micros,delay,' +
    'delayMicroseconds,min,max,constrain,map,randomSeed,random,lowByte,' +
    'highByte,bitRead,bitWrite,bitSet,bitClear,bit,attachInterrupt,' +
    'detachInterrupt,interrupts,noInterrupts,' +
    // Used by code generator
    'index';

/**
 * Operator precedence order for Arduino C/C++ code generation.
 * Controls parentheses emission to maintain correct operator evaluation order.
 */
export enum Order {
    ATOMIC = 0, // 0 "" ...
    UNARY_POSTFIX = 1, // expr++ expr-- () [] .
    UNARY_PREFIX = 2, // -expr !expr ~expr ++expr --expr
    MULTIPLICATIVE = 3, // * / % ~/
    ADDITIVE = 4, // + -
    SHIFT = 5, // << >>
    RELATIONAL = 6, // is is! >= > <= <
    EQUALITY = 7, // == != === !==
    BITWISE_AND = 8, // &
    BITWISE_XOR = 9, // ^
    BITWISE_OR = 10, // |
    LOGICAL_AND = 11, // &&
    LOGICAL_OR = 12, // ||
    CONDITIONAL = 13, // expr ? expr : expr
    ASSIGNMENT = 14, // = *= /= ~/= %= += -= <<= >>= &= ^= |=
    NONE = 99 // (...)
}

/**
 * Arduino C/C++ code generator for Blockly workspaces.
 * Generates full Arduino sketches containing `#include` directives, global definitions,
 * `setup()` and `loop()` functions, and custom helper routines.
 */
class ArduinoGenerator extends CodeGenerator {
    _includes: { [name: string]: string } = Object.create(null);
    _definitions: { [name: string]: string } = Object.create(null);
    _customFunctions: { [name: string]: string } = Object.create(null);

    // DISCUSSION: implement a ORDER_OVERRIDES list to minimize the clutter of parentheses in generated code. What Orders could be overridden without changing the meaning of the code? Does the Order enum need a rework?

    /**
     * Initializes the Arduino code generator and registers C/C++ reserved words.
     */
    constructor() {
        super('Arduino');
        this.addReservedWords(RESERVED_WORDS);
    }

    forBlock: ForBlock = Object.create(null);

    /**
     * Registers block code handlers into the language forBlock map.
     * Extensions call this during activation.
     *
     * @param handlers - Mapping of block types to generator handler functions.
     */
    registerBlockHandlers(handlers: ForBlock): void {
        Object.assign(this.forBlock, handlers);
    }

    /**
     * Clears all registered extension block handlers.
     */
    clearBlockHandlers(): void {
        this.forBlock = Object.create(null);
    }

    /**
     * Initializes code generator state before traversing the workspace.
     *
     * @param workspace - The workspace being compiled to code.
     */
    init(workspace: Blockly.Workspace) {
        if (!this.nameDB_) {
            this.nameDB_ = new Blockly.Names(this.RESERVED_WORDS_);
        } else {
            this.nameDB_.reset();
        }
        this.nameDB_.setVariableMap(workspace.getVariableMap());
        this.nameDB_.populateVariables(workspace);

        const defvars = [];

        // const devVariables = Blockly.Variables.allDeveloperVariables(workspace);
        // for (let i = 0; i < devVariables.length; i++) {
        //     defvars.push(`int ${this.nameDB_.getName(devVariables[i], Blockly.Names.NameType.DEVELOPER_VARIABLE)}`);
        // }

        const variables = Blockly.Variables.allUsedVarModels(workspace);

        // Find variables that are bound to local scopes (procedures or loops)
        const localVariables = new Set<string>();
        const allBlocks = workspace.getAllBlocks(false);
        for (const block of allBlocks) {
            if (block.type === 'procedures_defnoreturn' || block.type === 'procedures_defreturn') {
                for (const v of block.getVarModels()) {
                    localVariables.add(v.getId());
                }
            } else if (block.type === 'controls_for' || block.type === 'controls_forEach') {
                localVariables.add(block.getFieldValue('VAR'));
            }
        }

        for (let i = 0; i < variables.length; i++) {
            // Skip declaring local variables in the global scope
            if (localVariables.has(variables[i].getId())) {
                continue;
            }

            const varType = (variables[i] as ArduinoVariableModel).arduinoType || variables[i].getType() || 'int';
            const typeLower = variables[i].getType().toLowerCase();
            if (typeLower === 'array') {
                // TODO: support list variable (maybe own type of variable with own VariableModel subclass?) with types
                defvars.push(`${this.nameDB_.getName(variables[i].getId(), Blockly.Names.NameType.VARIABLE)}[]`);
            } else {
                defvars.push(`${varType} ${this.nameDB_.getName(variables[i].getId(), Blockly.Names.NameType.VARIABLE)}`);
            }
        }
        if (defvars.length > 0) {
            this._definitions.variables = `${defvars.join(';\n')};\n`;
        }
        this.isInitialized = true;
    }

    /**
     * Finalizes generated code by combining includes, variable/struct definitions, functions, and setup/loop logic.
     *
     * @param code - Generated body code.
     * @returns Complete Arduino sketch code.
     */
    finish(code: string) {
        if (code) {
            logger.warn('Code generation had code outside of a function!', { code });
        }
        const including = [];
        for (const name in this._includes) {
            including.push(this._includes[name]);
        }

        const definitions = [];
        // Combine our custom _definitions and Blockly's definitions_ (where provideFunction_ stores code)
        for (const name in this._definitions) {
            definitions.push(this._definitions[name]);
        }
        for (const name in this.definitions_) {
            definitions.push(this.definitions_[name]);
        }

        if (!this._customFunctions.setup) {
            this._customFunctions.setup = `void setup() {\n${this.prefixLines('//automatically generated empty setup because its needed\n', this.INDENT)}}\n`;
        }

        if (code) {
            logger.warn('Code generation had code outside of a function!', { code });
            // Inject orphaned code into setup
            const setupCode = this._customFunctions.setup;
            this._customFunctions.setup = setupCode.replace('}\n', `${this.prefixLines(code, this.INDENT)}}\n`);
        }

        if (!this._customFunctions.loop) {
            this._customFunctions.loop = `void loop() {\n${this.prefixLines('//automatically generated empty loop because its needed\n', this.INDENT)}}\n`;
        }

        const functions = [];
        for (const name in this._customFunctions) {
            if (name === 'setup') {
                functions.splice(0, 0, this._customFunctions[name]);
            } else if (name === 'loop') {
                functions.splice(1, 0, this._customFunctions[name]);
            } else {
                functions.push(this._customFunctions[name]);
            }
        }

        let finalCode = '// generated by Ardublocks\n\n';

        if (including.length) {
            finalCode += `${including.join('\n')}\n\n`;
        }

        if (definitions.length) {
            finalCode += `${definitions.join('\n')}\n\n`;
        }

        if (functions.length) {
            finalCode += `${functions.join('\n\n')}\n\n`;
        }

        this._includes = Object.create(null);
        this._definitions = Object.create(null);
        this._customFunctions = Object.create(null);
        if (this.nameDB_) {
            this.nameDB_.reset();
        }
        this.isInitialized = false;

        return finalCode;
    }

    /**
     * Escapes and wraps a string in C/C++ string literal quotes.
     *
     * @param string - The raw string to quote.
     * @returns Quoted and escaped C/C++ string literal.
     */
    quote(string: string) {
        string = string.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/"/g, '\\"');
        return `"${string}"`;
    }

    /**
     * Common task for converting a block into code and attaching comments.
     *
     * @param block - The block to scrape comments and generate code from.
     * @param code - The generated code string for the block.
     * @param thisOnly - True if only this block (and not chained blocks) should be converted.
     * @returns Code with comments attached.
     */
    scrub_(block: Blockly.Block, code: string, thisOnly?: boolean) {
        if (code === null) {
            return '';
        }

        let commentCode = '';
        if (!block.outputConnection?.targetConnection) {
            // Collect comment for this block.
            const comment = block.getCommentText();
            if (comment) {
                commentCode += `${this.prefixLines(comment, '// ')}\n`;
            }

            for (let x = 0; x < block.inputList.length; x++) {
                if (block.inputList[x].type === Blockly.inputs.inputTypes.VALUE) {
                    const childBlock = block.inputList[x].connection?.targetBlock();
                    if (childBlock) {
                        const comment = this.allNestedComments(childBlock);
                        if (comment) {
                            commentCode += this.prefixLines(comment, '// ');
                        }
                    }
                }
            }
        }

        const nextBlock = block.nextConnection?.targetBlock();
        if (nextBlock && !thisOnly) {
            return commentCode + code + this.blockToCode(nextBlock);
        }
        return commentCode + code;
    }
}

/** Default singleton instance of the {@link ArduinoGenerator}. */
export const arduinoGenerator = new ArduinoGenerator();
export type { ArduinoGenerator };
