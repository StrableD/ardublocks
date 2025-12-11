import * as Blockly from 'blockly/core'
// cspell:ignore defvars
// cspell:disable
export const RESERVED_WORDS =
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
    'index'
// cspell:enable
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

class ArduinoGenerator extends Blockly.CodeGenerator {
    includes_: { [name: string]: string }
    definitions_: { [name: string]: string }
    customFunctions_: { [name: string]: string }
    customFunctionNames_: { [name: string]: string }

    constructor() {
        super('Arduino')
        this.includes_ = Object.create(null)
        this.definitions_ = Object.create(null)
        this.customFunctions_ = Object.create(null)
        this.customFunctionNames_ = Object.create(null)
    }

    init = function (workspace: Blockly.Workspace) {
        if (!arduinoGenerator.nameDB_) {
            arduinoGenerator.nameDB_ = new Blockly.Names(RESERVED_WORDS)
        } else {
            arduinoGenerator.nameDB_.reset()
        }
        arduinoGenerator.nameDB_.setVariableMap(workspace.getVariableMap())

        const defvars = []
        const variables = workspace.getVariableMap().getAllVariables()
        for (let x = 0; x < variables.length; x++) {
            if (variables[x].getType() == 'list') {
                arduinoGenerator.includes_['simpleList'] = '#include <SimpleList.h>'
                defvars[x] = `SimpleList ${arduinoGenerator.nameDB_.getName(
                    variables[x].getId(),
                    'VARIABLE'
                )};\n`
            } else {
                defvars[x] = `${variables[x].getType()} ${arduinoGenerator.nameDB_.getName(
                    variables[x].getId(),
                    'VARIABLE'
                )}`
            }
        }
        if (variables.length > 0) {
            arduinoGenerator.definitions_['variables'] = defvars.join('\n')
        }
    }

    finish = function (code: string) {
        const including = []
        for (const name in arduinoGenerator.includes_) {
            including.push(arduinoGenerator.includes_[name])
        }

        const definitions = []
        for (const name in arduinoGenerator.definitions_) {
            definitions.push(arduinoGenerator.definitions_[name])
        }

        const functions = []
        for (const name in arduinoGenerator.customFunctions_) {
            functions.push(arduinoGenerator.customFunctions_[name])
        }

        var finalCode = '// generated by Ardublocks\n\n'

        if (including.length) {
            finalCode += including.join('\n') + '\n\n'
        }

        if (definitions.length) {
            finalCode += definitions.join('\n') + '\n\n'
        }

        if (functions.length) {
            finalCode += functions.join('\n\n') + '\n\n'
        }

        finalCode += code

        arduinoGenerator.includes_ = Object.create(null)
        arduinoGenerator.definitions_ = Object.create(null)
        arduinoGenerator.customFunctions_ = Object.create(null)
        arduinoGenerator.customFunctionNames_ = Object.create(null)
        if (arduinoGenerator.nameDB_) {
            arduinoGenerator.nameDB_.reset()
        }

        return finalCode
    }

    quote_ = function (string: string) {
        string = string.replace(/\\/g, '\\\\').replace(/\n/g, '\\n');

        let singleQuote = "'";
        let doubleQuote = '"';
        if (string.includes(singleQuote)) {
            if (!string.includes(doubleQuote)) {
                return doubleQuote + string + doubleQuote;
            } else {
                string = string.replace(/'/g, "\\'");
            }
        }
        return singleQuote + string + singleQuote;
    }

    scrub_ = function (block: Blockly.Block, code: string, thisOnly?: boolean) {
        if (code === null) {
            return ''
        }

        var commentCode = ''
        if (!block.outputConnection || !block.outputConnection.targetConnection) {
            // Collect comment for this block.
            const comment = block.getCommentText()
            if (comment) {
                commentCode += arduinoGenerator.prefixLines(comment, '// ') + '\n'
            }

            for (let x = 0; x < block.inputList.length; x++) {
                if (block.inputList[x].type === Blockly.inputs.inputTypes.VALUE) {
                    var childBlock = block.inputList[x].connection?.targetBlock()
                    if (childBlock) {
                        const comment = arduinoGenerator.allNestedComments(childBlock)
                        if (comment) {
                            commentCode += arduinoGenerator.prefixLines(comment, '// ')
                        }
                    }
                }
            }
        }

        let nextBlock = block.nextConnection && block.nextConnection.targetBlock()
        if (nextBlock && !thisOnly) {
            return commentCode + code + arduinoGenerator.blockToCode(nextBlock)
        }
        return commentCode + code
    }
}

export const arduinoGenerator = new ArduinoGenerator()
export type { ArduinoGenerator };