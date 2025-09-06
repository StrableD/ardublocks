declare module 'scratch-blocks/shim/vertical' {
  export interface BlockDefinition {
    init(): void;
    appendDummyInput(): any;
    appendValueInput(name: string): any;
    appendStatementInput(name: string): any;
    setColour(color: string): void;
    setTooltip(tooltip: string): void;
    setHelpUrl(url: string): void;
    setDeletable(deletable: boolean): void;
    setStyle(style: string): void;
    setOutput(output: boolean, type?: string): void;
    setPreviousStatement(prev: boolean, type?: any): void;
    setNextStatement(next: boolean, type?: any): void;
    getFieldValue(name: string): any;
  }

  export interface FieldNumber {
    new(value: number, min?: number, max?: number, precision?: number): any;
  }

  export interface FieldDropdown {
    new(options: Array<[string, string]>): any;
  }

  export interface FieldImage {
    new(src: string, width: number, height: number, alt: string): any;
  }

  export interface Block {
    getFieldValue(name: string): any;
    getInput(name: string): any;
    getAllConnections?(): any[];
  }

  export interface CodeGenerator {
    workspaceToCode(workspace: any): string;
    valueToCode(block: Block, name: string, order: number): string;
    statementToCode(block: Block, name: string): string;
    prefixLines(text: string, prefix: string): string;
    injectId(template: string, block: Block): string;
    quote_(text: string): string;
    ORDER_ATOMIC: number;
    ORDER_FUNCTION_CALL: number;
    ORDER_ASSIGNMENT: number;
    ORDER_RELATIONAL: number;
    ORDER_ADDITION: number;
    ORDER_MULTIPLICATION: number;
    ORDER_UNARY_MINUS: number;
    INDENT: string;
    STATEMENT_SUFFIX: string;
    definitions_: Record<string, string>;
    forBlock: Record<string, (block: Block, generator: CodeGenerator) => string | [string, number]>;
  }

  export interface Generator {
    new(name: string): CodeGenerator;
  }

  export interface Theme {
    defineTheme(name: string, theme: any): any;
  }

  export interface Themes {
    Classic: any;
  }

  export interface Xml {
    textToDom(text: string): any;
    domToWorkspace(dom: any, workspace: any): void;
    workspaceToDom(workspace: any): any;
    domToText(dom: any): string;
  }

  export interface Workspace {
    addChangeListener(listener: () => void): void;
    clear(): void;
    getAllBlocks(ordered?: boolean): Block[];
    getMetrics(): any;
    zoom(x: number, y: number, scale: number): void;
    setScale(scale: number): void;
    scrollCenter(): void;
    dispose(): void;
    undo(redo: boolean): void;
    getVariablesOfType(type: string): any[];
    variableMap_?: Record<string, any>;
  }

  export function inject(container: Element, config: any): Workspace;
  export function svgResize(workspace: Workspace): void;

  export const FieldNumber: FieldNumber;
  export const FieldDropdown: FieldDropdown;
  export const FieldImage: FieldImage;
  export const Generator: Generator;
  export const Theme: Theme;
  export const Themes: Themes;
  export const Xml: Xml;
  export const Blocks: Record<string, BlockDefinition>;
}