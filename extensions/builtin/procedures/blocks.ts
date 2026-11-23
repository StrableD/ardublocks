import { defineBlocks, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { blocks, ObservableParameterModel, ObservableProcedureModel, ProcedureCreate, unregisterProcedureBlocks } from '@blockly/block-shareable-procedures';
import type { default as Blockly } from 'blockly';
import { ProcedureNames, VariablesNames } from './names';

function registerShareableProcedures(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureBlocksAlreadyRegistered = Boolean(Blockly.registry.hasItem(Blockly.registry.Type.BLOCK, ProcedureNames.PROCEDURE_DEFINITION));

    if (!procedureBlocksAlreadyRegistered) {
        unregisterProcedureBlocks();
        for (const blockName in blocks) {
            if (Blockly.registry.hasItem(Blockly.registry.Type.BLOCK, blockName)) {
                Blockly.registry.unregister(Blockly.registry.Type.BLOCK, blockName);
            }
        }
        Blockly.common.defineBlocks(blocks);
    }
}

const PROCEDURE_MODEL_DISABLED_REASON = 'PROCEDURE_MODEL_DISABLED';

function assertPresent<T>(value: T | null | undefined, message: string): T {
    if (value === null || value === undefined) {
        throw new Error(message);
    }
    return value;
}

function getElementAttributeOrThrow(element: Element, attribute: string): string {
    return assertPresent(element.getAttribute(attribute), `Missing required ${attribute} attribute`);
}

function hasProcedureModel(block: Blockly.Block): block is Blockly.Block & {
    getProcedureModel: () => ObservableProcedureModel;
} {
    return typeof (block as { getProcedureModel?: unknown }).getProcedureModel === 'function';
}

type ProcedureState = Blockly.serialization.procedures.State & { fullSerialization?: boolean; hasStatements?: boolean };

interface ProcedureDef extends Blockly.Block {
    getProcedureModel: () => ObservableProcedureModel;
    isProcedureDef: () => boolean;
    getVarModels: () => Blockly.IVariableModel<Blockly.IVariableState>[];
    doProcedureUpdate: () => void;
    _model: ObservableProcedureModel;
    getVars: () => string[];
    destroy: () => void;
}

function registerDefGetMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefGetDefMixin = function (this: Blockly.Block) {
        const mixin = {
            _model: null as unknown as ObservableProcedureModel,

            getProcedureModel: function () {
                return this._model;
            },

            isProcedureDef: () => true,

            getVars: function () {
                return (
                    this.getProcedureModel()
                        .getParameters()
                        .map(param => (param as ObservableParameterModel).getVariableModel().getName()) || []
                );
            },

            getVarModels: function () {
                return (
                    this.getProcedureModel()
                        .getParameters()
                        .map(param => (param as ObservableParameterModel).getVariableModel()) || []
                );
            },

            destroy: function (this: ProcedureDef) {
                if (this.isInsertionMarker()) {
                    return;
                }
                this.workspace.getProcedureMap().delete(this.getProcedureModel().getId());
            }
        };

        mixin._model = new ObservableProcedureModel(this.workspace, Blockly.Procedures.findLegalName(this.getFieldValue('NAME'), this));
        mixin._model.setReturnTypes([]);

        Blockly.Events.disable();
        this.workspace.getProcedureMap().add(mixin.getProcedureModel());
        Blockly.Events.enable();

        this.mixin(mixin, true);
    };

    if (!Blockly.Extensions.isRegistered('procedureDef_get_def_mixin')) {
        Blockly.Extensions.register('procedureDef_get_def_mixin', procedureDefGetDefMixin);
    }
}

interface ProcedureDef {
    renameVarById: (oldId: string, newId: string) => void;
    updateVarName: (variable: Blockly.VariableModel) => void;
}

function registerDefVarMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefVarMixin = function (this: Blockly.Block) {
        const mixin = {
            renameVarById: function (this: ProcedureDef, oldId: string, newId: string) {
                const oldVar = this.workspace.getVariableMap().getVariableById(oldId);
                const model = this.getProcedureModel();
                const index = model.getParameters().findIndex(param => (param as ObservableParameterModel).getVariableModel() === oldVar);
                if (index === -1) {
                    return;
                }
                const newVar = this.workspace.getVariableMap().getVariableById(newId);
                if (!newVar) {
                    return;
                }
                const oldParam = model.getParameter(index);
                oldParam.setName(newVar.getName());
            },

            updateVarName: function (this: ProcedureDef, variable: Blockly.VariableModel) {
                const containsVar = this.getProcedureModel()
                    .getParameters()
                    .some(param => (param as ObservableParameterModel).getVariableModel() === variable);
                if (containsVar) {
                    this.doProcedureUpdate();
                }
            }
        };

        this.mixin(mixin, true);
    };
    if (!Blockly.Extensions.isRegistered('procedureDef_var_mixin')) {
        Blockly.Extensions.register('procedureDef_var_mixin', procedureDefVarMixin);
    }
}

interface ProcedureDef {
    mutator: Blockly.icons.MutatorIcon;
    _statementConnection: Blockly.Connection | null;
    _updateParameters: () => void;
    _updateMutator: () => void;
    _setStatements: (hasStatements: boolean) => void;
}

function registerDefUpdateShapeMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefUpdateShapeMixin = {
        doProcedureUpdate: function (this: ProcedureDef) {
            this.setFieldValue(this.getProcedureModel().getName(), 'NAME');
            this.setDisabledReason(!this.getProcedureModel().getEnabled(), PROCEDURE_MODEL_DISABLED_REASON);
            this._updateParameters();
            this._updateMutator();
        },

        _updateParameters: function (this: ProcedureDef) {
            const params = this.getProcedureModel()
                .getParameters()
                .map(param => param.getName());
            const paramString = params.length ? params.join(',') : '';

            Blockly.Events.disable();
            try {
                this.setFieldValue(paramString, 'PARAMS');
            } finally {
                Blockly.Events.enable();
            }
        },

        _updateMutator: function (this: ProcedureDef) {
            const mutator = this.getIcon(Blockly.icons.MutatorIcon.TYPE);
            if (!mutator?.bubbleIsVisible()) {
                return;
            }

            const mutatorWorkspace = this.mutator.getWorkspace();
            if (!mutatorWorkspace) {
                return;
            }
            for (const param of this.getProcedureModel().getParameters()) {
                const block = mutatorWorkspace.getBlockById(param.getId());
                if (!block) {
                    continue;
                }
                if (block.getFieldValue('NAME') !== param.getName()) {
                    block.setFieldValue(param.getName(), 'NAME');
                }
            }
        },

        _setStatements: function (this: ProcedureDef, hasStatements: boolean) {
            if (this._hasStatements === hasStatements) {
                return;
            }

            if (hasStatements) {
                this.appendStatementInput('STACK').appendField('do');
                if (this.getInput('RETURN')) {
                    this.moveInputBefore('STACK', 'RETURN');
                }
                this._statementConnection?.reconnect(this, 'STACK');
                this._statementConnection = null;
            } else {
                const stackConnection = this.getInput('STACK')?.connection;
                if (!stackConnection) {
                    this._statementConnection = null;
                    this._hasStatements = hasStatements;
                    return;
                }
                this._statementConnection = stackConnection.targetConnection;
                if (this._statementConnection) {
                    const stackBlock = stackConnection.targetBlock();
                    if (stackBlock) {
                        stackBlock.unplug();
                        stackBlock.bumpNeighbours();
                    }
                }
                this.removeInput('STACK', true);
            }
            this._hasStatements = hasStatements;
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureDef_update_shape_mixin')) {
        Blockly.Extensions.registerMixin('procedureDef_update_shape_mixin', procedureDefUpdateShapeMixin);
    }
}

function registerDefValidatorHelper(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefValidatorHelper = function (this: ProcedureDef) {
        const nameField = this.getField('NAME') as Blockly.FieldTextInput;
        nameField.setValue(Blockly.Procedures.findLegalName('', this));
        nameField.setValidator(Blockly.Procedures.rename);
    };
    if (!Blockly.Extensions.isRegistered('procedureDef_validator_helper')) {
        Blockly.Extensions.register('procedureDef_validator_helper', procedureDefValidatorHelper);
    }
}

interface ProcedureDef {
    _hasStatements: boolean;
    mutationToDom: () => Element;
    domToMutation: (xmlElement: Element) => void;
    saveExtraState: (doFullSerialization?: boolean) => ProcedureState;
    loadExtraState: (state: ProcedureState) => void;
    decompose: (workspace: Blockly.Workspace) => Blockly.Block;
    compose: (containerBlock: Blockly.Block) => void;
    _deleteParamsFromModel: (containerBlock: Blockly.Block) => void;
    _renameParamsInModel: (containerBlock: Blockly.Block) => void;
    _addParamsToModel: (containerBlock: Blockly.Block) => void;
}

function registerDefMutator(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefMutator = {
        _hasStatements: true,

        mutationToDom: function (this: ProcedureDef) {
            const container = Blockly.utils.xml.createElement('mutation');
            const params = this.getProcedureModel().getParameters();
            for (let i = 0; i < params.length; i++) {
                const parameter = Blockly.utils.xml.createElement('arg');
                const varModel = (params[i] as ObservableParameterModel).getVariableModel();
                parameter.setAttribute('name', varModel.getName());
                parameter.setAttribute('varid', varModel.getId());
                container.appendChild(parameter);
            }

            if (!this._hasStatements) {
                container.setAttribute('statements', 'false');
            }

            return container;
        },

        domToMutation: function (this: ProcedureDef, xmlElement: Element) {
            for (let i = 0; i < xmlElement.childNodes.length; i++) {
                const node = xmlElement.childNodes[i];
                if (node.nodeName.toLowerCase() !== 'arg') {
                    continue;
                }
                const argElement = node as Element;
                const varId = getElementAttributeOrThrow(argElement, 'varid');
                const name = getElementAttributeOrThrow(argElement, 'name');
                this.getProcedureModel().insertParameter(new ObservableParameterModel(this.workspace, name, undefined, varId), i);
            }
            this._setStatements(xmlElement.getAttribute('statements') !== 'false');
        },

        saveExtraState: function (this: ProcedureDef, doFullSerialization?: boolean) {
            const state = Object.create(null) as ProcedureState;
            state.id = this.getProcedureModel().getId();

            if (doFullSerialization) {
                state.fullSerialization = true;
                state.name = this.getProcedureModel().getName();
                state.returnTypes = this.getProcedureModel().getReturnTypes();

                const params = this.getProcedureModel().getParameters();
                if (params.length) {
                    state.parameters = params.map(param => {
                        return {
                            name: param.getName(),
                            id: (param as ObservableParameterModel).getVariableModel().getId(),
                            paramId: param.getId()
                        };
                    });
                }
            }
            if (!this._hasStatements) {
                state.hasStatements = false;
            }

            return state;
        },

        loadExtraState: function (this: ProcedureDef, state: ProcedureState) {
            const map = this.workspace.getProcedureMap();

            const id = state.id;
            if (map.has(id) && !state.fullSerialization) {
                if (map.has(this._model.getId())) {
                    map.delete(this._model.getId());
                }
                this._model = map.get(id) as ObservableProcedureModel;
            }

            const model = this.getProcedureModel();
            const newParams = state.parameters ?? [];
            const newIds = new Set(newParams.map(param => param.id));
            const currParams = model.getParameters();
            if (state.fullSerialization) {
                for (let i = currParams.length - 1; i >= 0; i--) {
                    if (!newIds.has(currParams[i].getId())) {
                        model.deleteParameter(i);
                    }
                }
            }
            for (let i = 0; i < newParams.length; i++) {
                const { name, paramId, id } = newParams[i] as Blockly.serialization.procedures.ParameterState & { paramId: string };
                this.getProcedureModel().insertParameter(new ObservableParameterModel(this.workspace, name, paramId, id), i);
            }

            this.doProcedureUpdate();
            this._setStatements(state.hasStatements !== false);
        },

        decompose: function (this: ProcedureDef, workspace: Blockly.Workspace) {
            type StackBlock = {
                block: {
                    type: string;
                    id: string;
                    fields?: {
                        NAME: string;
                    };
                    next: StackBlock;
                };
            };
            const containerBlockDef = {
                type: 'procedures_mutatorcontainer',
                inputs: {
                    STACK: {} as StackBlock
                }
            };

            let connDef = containerBlockDef.inputs.STACK;
            for (const param of this.getProcedureModel().getParameters()) {
                connDef.block = {
                    type: 'procedures_mutatorarg',
                    id: param.getId(),
                    fields: {
                        NAME: param.getName()
                    },
                    next: {} as StackBlock
                };
                connDef = connDef.block.next;
            }

            const containerBlock = Blockly.serialization.blocks.append(containerBlockDef as unknown as Blockly.serialization.blocks.State, workspace, { recordUndo: false });

            containerBlock.setFieldValue(this._hasStatements, 'STATEMENTS');

            return containerBlock;
        },

        compose: function (this: ProcedureDef, containerBlock: Blockly.Block) {
            this._deleteParamsFromModel(containerBlock);
            this._renameParamsInModel(containerBlock);
            this._addParamsToModel(containerBlock);

            const hasStatements = containerBlock.getFieldValue('STATEMENTS');
            if (hasStatements !== null) {
                this._setStatements(hasStatements === 'TRUE');
            }
        },

        _deleteParamsFromModel: function (this: ProcedureDef, containerBlock: Blockly.Block) {
            const ids = new Set(containerBlock.getDescendants(false).map(block => block.id));
            const model = this.getProcedureModel();
            const count = model.getParameters().length;
            for (let i = count - 1; i >= 0; i--) {
                if (!ids.has(model.getParameter(i).getId())) {
                    model.deleteParameter(i);
                }
            }
        },

        _renameParamsInModel: function (this: ProcedureDef, containerBlock: Blockly.Block) {
            const model = this.getProcedureModel();

            let i = 0;
            let paramBlock = containerBlock.getInputTargetBlock('STACK');
            while (paramBlock && !paramBlock.isInsertionMarker()) {
                const param = model.getParameter(i);
                if (param && param.getId() === paramBlock.id && param.getName() !== paramBlock.getFieldValue('NAME')) {
                    param.setName(paramBlock.getFieldValue('NAME'));
                }
                paramBlock = paramBlock.nextConnection?.targetBlock() ?? null;
                i++;
            }
        },

        _addParamsToModel: function (this: ProcedureDef, containerBlock: Blockly.Block) {
            const model = this.getProcedureModel();

            let i = 0;
            let paramBlock = containerBlock.getInputTargetBlock('STACK');

            while (paramBlock && !paramBlock.isInsertionMarker()) {
                if (!model.getParameter(i) || model.getParameter(i).getId() !== paramBlock.id) {
                    model.insertParameter(new ObservableParameterModel(this.workspace, paramBlock.getFieldValue('NAME'), paramBlock.id), i);
                }
                paramBlock = paramBlock.nextConnection?.targetBlock();
                i++;
            }
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureDef_mutator')) {
        Blockly.Extensions.registerMutator('procedureDef_mutator', procedureDefMutator, undefined, ['procedures_mutatorarg']);
    }
}

function registerDefContentMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefContextMixin = {
        customContextMenu: function (this: ProcedureDef, options: Array<Blockly.ContextMenuRegistry.ContextMenuOption | Blockly.ContextMenuRegistry.LegacyContextMenuOption>) {
            if (this.isInFlyout) {
                return;
            }

            const xmlMutation = Blockly.utils.xml.createElement('mutation');
            xmlMutation.setAttribute('name', this.getFieldValue('NAME'));
            const params = this.getProcedureModel().getParameters();
            for (const param of params) {
                const xmlArg = Blockly.utils.xml.createElement('arg');
                xmlArg.setAttribute('name', param.getName());
                xmlMutation.appendChild(xmlArg);
            }
            const xmlBlock = Blockly.utils.xml.createElement('block');
            xmlBlock.setAttribute('type', ProcedureNames.PROCEDURE_CALL);
            xmlBlock.appendChild(xmlMutation);

            options.push({
                enabled: true,
                text: `Create ${this.getFieldValue('NAME')}`,
                callback: Blockly.ContextMenu.callbackFactory(this, xmlBlock) as () => void
            });

            if (this.isCollapsed()) {
                return;
            }

            for (const param of params) {
                const argVar = (param as ObservableParameterModel).getVariableModel();
                const argXmlField = Blockly.Variables.generateVariableFieldDom(argVar);
                const argXmlBlock = Blockly.utils.xml.createElement('block');
                argXmlBlock.setAttribute('type', VariablesNames.GET);
                argXmlBlock.appendChild(argXmlField);

                options.push({
                    enabled: true,
                    text: `Create getter for ${param.getName()}`,
                    callback: Blockly.ContextMenu.callbackFactory(this, argXmlBlock) as () => void
                });
            }
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureDef_context_menu_mixin')) {
        Blockly.Extensions.registerMixin('procedureDef_context_menu_mixin', procedureDefContextMixin);
    }
}

function registerDefOnChangeMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefOnChangeMixin = {
        onchange: function (this: ProcedureDef, event: Blockly.Events.Abstract) {
            if (event.type === Blockly.Events.BLOCK_CREATE && (event as Blockly.Events.BlockCreate).blockId === this.id) {
                Blockly.Events.fire(new ProcedureCreate(this.workspace, this.getProcedureModel()));
            }
            if (
                event.type === Blockly.Events.BLOCK_CHANGE &&
                (event as Blockly.Events.BlockChange).blockId === this.id &&
                (event as Blockly.Events.BlockChange).element === 'disabled'
            ) {
                this.getProcedureModel().setEnabled(this.isEnabled());
            }
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureDef_onchange_mixin')) {
        Blockly.Extensions.registerMixin('procedureDef_onchange_mixin', procedureDefOnChangeMixin);
    }
}

function registerDefSetCommentHelper(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureDefSetCommentHelper = function (this: ProcedureDef) {
        if (this.workspace.options.comments || this.workspace.options.parentWorkspace?.options.comments) {
            this.setCommentText('Comment for procedure definition block');
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureDef_set_comment_helper')) {
        Blockly.Extensions.register('procedureDef_set_comment_helper', procedureDefSetCommentHelper);
    }
}

function registerProcedureDef(ctx: ExtensionContext) {
    registerDefGetMixin(ctx);
    registerDefVarMixin(ctx);
    registerDefUpdateShapeMixin(ctx);
    registerDefValidatorHelper(ctx);

    registerDefMutator(ctx);
    registerDefContentMixin(ctx);
    registerDefOnChangeMixin(ctx);
    registerDefSetCommentHelper(ctx);
}

interface ProcedureCall extends Blockly.Block {
    getProcedureModel: () => ObservableProcedureModel;
    doProcedureUpdate: () => void;
    isProcedureDef: () => boolean;
    getVarModels: () => Blockly.IVariableModel<Blockly.IVariableState>[];
    _model: ObservableProcedureModel;
    _prevParams: unknown[];
    _argsMap: Map<string, Blockly.Block>;
    _getTargetWorkspace: () => Blockly.Workspace;
    _findProcedureModel: (name: string, params?: string[]) => ObservableProcedureModel;
    getVars: () => string[];
}

function registerCallerGetMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureCallerGetDefMixin = function (this: Blockly.Block) {
        const mixin = {
            _model: null as unknown as ObservableProcedureModel,

            _prevParams: [],

            _argsMap: new Map(),

            getProcedureModel: function (this: ProcedureCall) {
                return this._model;
            },

            _findProcedureModel: function (this: ProcedureCall, name: string, params: string[] = []) {
                const workspace = this._getTargetWorkspace();
                const model = workspace
                    .getProcedureMap()
                    .getProcedures()
                    .find(proc => proc.getName() === name);
                if (!model) {
                    return null;
                }

                const returnTypes = model.getReturnTypes();
                if (!returnTypes) {
                    return null;
                }

                const hasMatchingParams = model.getParameters().every((param, idx) => param.getName() === params[idx]);
                if (!hasMatchingParams) {
                    return null;
                }

                return model;
            },

            _getTargetWorkspace: function (this: ProcedureCall) {
                return this.workspace.isFlyout ? (this.workspace as unknown as Blockly.IFlyout).targetWorkspace : this.workspace;
            },

            isProcedureDef: () => false,

            getVars: function (this: ProcedureCall) {
                return this.getProcedureModel()
                    .getParameters()
                    .map(param => (param as ObservableParameterModel).getVariableModel().getName());
            },

            getVarModels: function (this: ProcedureCall) {
                const model = this.getProcedureModel();
                if (!model) {
                    return [];
                }
                return model
                    .getParameters()
                    .map(param => (param as ObservableParameterModel).getVariableModel())
                    .filter(v => v !== null) as Blockly.VariableModel[];
            }
        };

        this.mixin(mixin, true);
    };
    if (!Blockly.Extensions.isRegistered('procedureCaller_get_def_mixin')) {
        Blockly.Extensions.register('procedureCaller_get_def_mixin', procedureCallerGetDefMixin);
    }
}
interface ProcedureCall {
    updateVarName: (variable: Blockly.VariableModel) => void;
}

function registerCallerVarMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureCallerVarMixin = function (this: Blockly.Block) {
        const mixin = {
            updateVarName: function (this: ProcedureCall, variable: Blockly.VariableModel) {
                const containsVar = this.getProcedureModel()
                    .getParameters()
                    .some(param => (param as ObservableParameterModel).getVariableModel() === variable);

                if (containsVar) {
                    this.doProcedureUpdate();
                }
            }
        };

        this.mixin(mixin, true);
    };
    if (!Blockly.Extensions.isRegistered('procedureCaller_var_mixin')) {
        Blockly.Extensions.register('procedureCaller_var_mixin', procedureCallerVarMixin);
    }
}

type ProcedureCallerState = {
    name: string;
    params: string[];
};
interface ProcedureCall {
    _paramsFromSerializedState: string[];
    mutationToDom: () => Element;
    domToMutation: (xmlElement: Element) => void;
    saveExtraState: () => { id: string; params: string[] };
    loadExtraState: (state: { id: string; params: string[] }) => void;
    _deserialize: (name: string, params: string[]) => void;
}

function registerCallerMutator(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureCallerMutator = {
        _paramsFromSerializedState: [],

        mutationToDom: function (this: ProcedureCall) {
            const container = Blockly.utils.xml.createElement('mutation');
            const model = this.getProcedureModel();
            if (!model) {
                return container;
            }

            container.setAttribute('name', model.getName());
            for (const param of model.getParameters()) {
                const xmlArg = Blockly.utils.xml.createElement('arg');
                xmlArg.setAttribute('name', param.getName());
                container.appendChild(xmlArg);
            }

            return container;
        },

        domToMutation: function (this: ProcedureCall, xmlElement: Element) {
            const name = assertPresent(xmlElement.getAttribute('name'), 'Missing procedure name');
            const params: string[] = [];
            for (const node of xmlElement.childNodes) {
                if (node.nodeName.toLowerCase() === 'arg') {
                    const paramName = (node as Element).getAttribute('name');
                    if (paramName) {
                        params.push(paramName);
                    }
                }
            }
            this._deserialize(name, params);
        },

        saveExtraState: function (this: ProcedureCall) {
            const state: ProcedureCallerState = Object.create(null);
            const model = this.getProcedureModel();
            if (!model) {
                state.name = this.getFieldValue('NAME');
                state.params = this._paramsFromSerializedState;
                return state;
            }
            state.name = model.getName();
            if (model.getParameters().length) {
                state.params = model.getParameters().map(param => param.getName());
            }
            return state;
        },

        loadExtraState: function (this: ProcedureCall, state: ProcedureCallerState) {
            this._deserialize(state.name, state.params || []);
        },

        _deserialize: function (this: ProcedureCall, name: string, params: string[]) {
            this.setFieldValue(name, 'NAME');
            if (!this._model) {
                this._model = this._findProcedureModel(name, params);
            }
            if (this.getProcedureModel()) {
                this._initBlockWithProcedureModel();
            } else {
                this._createArgInputs(params);
            }
            this._paramsFromSerializedState = params;
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureCaller_mutator')) {
        Blockly.Extensions.registerMutator('procedureCaller_mutator', procedureCallerMutator);
    }
}

interface ProcedureCall {
    _initBlockWithProcedureModel: () => void;
    _updateName: () => void;
    _updateEnabled: () => void;
    _updateParameters: () => void;
    _syncArgsMap: () => void;
    _updateArgsMap: () => void;
    _deleteAllArgInputs: () => void;
    _addParamertersLabel: () => void;
    _createArgInputs: (params?: string[]) => void;
    _reattachBlocks: () => void;
    renameProcedure: (oldName: string, newName: string) => void;
}

function registerCallerUpdateShapeMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureCallerUpdateShapeMixin = {
        _initBlockWithProcedureModel: function (this: ProcedureCall) {
            this._prevParams = [...this.getProcedureModel().getParameters()];
            this.doProcedureUpdate();
        },

        doProcedureUpdate: function (this: ProcedureCall) {
            if (!this.getProcedureModel() || this.isDeadOrDying()) {
                return;
            }
            const id = this.getProcedureModel().getId();
            if (!this._getTargetWorkspace().getProcedureMap().has(id) && !this.isInFlyout) {
                this.dispose(true);
                return;
            }
            this._updateName();
            this._updateEnabled();
            this._updateParameters();
        },

        _updateName: function (this: ProcedureCall) {
            const name = this.getProcedureModel().getName();
            this.setFieldValue(name, 'NAME');
            const baseMsg = Blockly.Msg.PROCEDURES_CALLRETURN_TOOLTIP;
            this.setTooltip(baseMsg.replace('%1', name));
        },

        _updateEnabled: function (this: ProcedureCall) {
            this.setDisabledReason(!this.getProcedureModel().getEnabled(), PROCEDURE_MODEL_DISABLED_REASON);
        },

        _updateParameters: function (this: ProcedureCall) {
            this._syncArgsMap();
            this._deleteAllArgInputs();
            this._addParamertersLabel();
            this._createArgInputs();
            this._reattachBlocks();
            this._prevParams = [...this.getProcedureModel().getParameters()];
        },

        _syncArgsMap: function (this: ProcedureCall) {
            for (const [idx, param] of this._prevParams.entries()) {
                const target = this.getInputTargetBlock(`ARG${idx}`);
                const previousParam = param as ObservableParameterModel;
                if (target) {
                    this._argsMap.set(previousParam.getId(), target);
                }
            }
        },

        _updateArgsMap: function (this: ProcedureCall) {
            for (const [idx, param] of this.getProcedureModel().getParameters().entries()) {
                const target = this.getInputTargetBlock(`ARG${idx}`);
                const currentParam = param as ObservableParameterModel;
                if (target) {
                    this._argsMap.set(currentParam.getId(), target);
                } else {
                    this._argsMap.delete(currentParam.getId());
                }
            }
        },

        _deleteAllArgInputs: function (this: ProcedureCall) {
            for (let i = 0; this.getInput(`ARG${i}`); i++) {
                this.removeInput(`ARG${i}`);
            }
        },

        _addParamertersLabel: function (this: ProcedureCall) {
            const topRow = this.getInput('TOPROW');
            if (!topRow) {
                return;
            }
            if (this.getProcedureModel().getParameters().length) {
                if (!this.getField('WITH')) {
                    topRow.appendField('with', 'WITH');
                    if (this.workspace.rendered) {
                        topRow.init();
                    }
                }
            } else if (this.getField('WITH')) {
                topRow.removeField('WITH');
            }
        },

        _createArgInputs: function (this: ProcedureCall, params?: string[]) {
            if (!params) {
                params = this.getProcedureModel()
                    .getParameters()
                    .map(param => param.getName());
            }
            for (const [idx, paramName] of params.entries()) {
                this.appendValueInput(`ARG${idx}`).appendField(new Blockly.FieldLabel(paramName), `ARGNAME${idx}`).setAlign(Blockly.inputs.Align.RIGHT);
            }
        },

        _reattachBlocks: function (this: ProcedureCall) {
            const params = this.getProcedureModel().getParameters();
            for (const [idx, param] of params.entries()) {
                if (!this._argsMap.has(param.getId())) {
                    continue;
                }
                const input = this.getInput(`ARG${idx}`);
                const connection = input?.connection;
                const previousTarget = this._argsMap.get(param.getId());
                if (connection && previousTarget) {
                    connection.reconnect(previousTarget, `ARG${idx}`);
                }
            }
        },

        renameProcedure: function (this: ProcedureCall, oldName: string, newName: string) {
            if (Blockly.Names.equals(oldName, this.getFieldValue('NAME'))) {
                this.setFieldValue(newName, 'NAME');
                const baseMsg = Blockly.Msg.PROCEDURES_CALLRETURN_TOOLTIP;
                this.setTooltip(baseMsg.replace('%1', newName));
            }
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureCaller_update_shape_mixin')) {
        Blockly.Extensions.registerMixin('procedureCaller_update_shape_mixin', procedureCallerUpdateShapeMixin);
    }
}

interface ProcedureCall {
    onchange: (event: Blockly.Events.Abstract) => void;
    _eventIsCreatingThisBlockDuringPaste: (event: Blockly.Events.Abstract) => boolean;
    _defMatches: (def: Blockly.Block | null) => boolean;
    _createDef: (name: string, params: string[]) => ObservableProcedureModel;
}

function registerCallerOnChangeMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureCallerOnChangeMixin = {
        onchange: function (this: ProcedureCall, event: Blockly.Events.Abstract) {
            if (this.disposed || this.workspace.isFlyout) {
                return;
            }
            if (event.type === Blockly.Events.BLOCK_MOVE) {
                this._updateArgsMap();
            }
            if (event.type !== Blockly.Events.FINISHED_LOADING && !this._eventIsCreatingThisBlockDuringPaste(event)) {
                return;
            }

            if (this.getProcedureModel()) {
                return;
            }

            const name = this.getFieldValue('NAME');
            let def = Blockly.Procedures.getDefinition(name, this.workspace);
            if (!this._defMatches(def)) {
                def = null;
            }
            if (!def) {
                Blockly.Events.setGroup(event.group || true);
                this._model = this._createDef(this.getFieldValue('NAME'), this._paramsFromSerializedState);
                Blockly.Events.setGroup(false);
            }
            if (!this.getProcedureModel()) {
                this._model = this._findProcedureModel(this.getFieldValue('NAME'), this._paramsFromSerializedState);
            }
            this._initBlockWithProcedureModel();
        },

        _eventIsCreatingThisBlockDuringPaste: function (this: ProcedureCall, event: Blockly.Events.Abstract) {
            return (
                event.type === Blockly.Events.BLOCK_CREATE &&
                ((event as Blockly.Events.BlockCreate).blockId === this.id || (event as Blockly.Events.BlockCreate).ids?.indexOf(this.id) !== -1) &&
                event.recordUndo
            );
        },

        _defMatches: function (this: ProcedureCall, def: Blockly.Block | null) {
            return def && def.type === ProcedureNames.PROCEDURE_DEFINITION && JSON.stringify(def.getVars()) === JSON.stringify(this._paramsFromSerializedState);
        },

        _createDef: function (this: ProcedureCall, name: string, params: string[] = []) {
            const xy = this.getRelativeToSurfaceXY();
            const newName = Blockly.Procedures.findLegalName(name, this);
            this.renameProcedure(name, newName);

            const blockDef = {
                type: ProcedureNames.PROCEDURE_DEFINITION,
                x: xy.x + Blockly.config.snapRadius * (this.RTL ? -1 : 1),
                y: xy.y + Blockly.config.snapRadius * 2,
                extraState: {
                    params: params.map(param => ({ name: param }))
                },
                fields: { NAME: newName }
            };
            const block = Blockly.serialization.blocks.append(blockDef, this._getTargetWorkspace(), { recordUndo: true });
            if (!hasProcedureModel(block)) {
                throw new Error('Created procedure definition block is missing getProcedureModel');
            }
            return block.getProcedureModel();
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureCaller_onchange_mixin')) {
        Blockly.Extensions.registerMixin('procedureCaller_onchange_mixin', procedureCallerOnChangeMixin);
    }
}

interface ProcedureCall {
    customContextMenu: (options: Array<Blockly.ContextMenuRegistry.ContextMenuOption | Blockly.ContextMenuRegistry.LegacyContextMenuOption>) => void;
}

function registerCallerContextMenuMixin(ctx: ExtensionContext) {
    const Blockly = ctx.Blockly;
    const procedureCallerContextMenuMixin = {
        customContextMenu: function (this: ProcedureCall, options: Array<Blockly.ContextMenuRegistry.ContextMenuOption | Blockly.ContextMenuRegistry.LegacyContextMenuOption>) {
            if (!(this.workspace as Blockly.WorkspaceSvg).isMovable()) {
                return;
            }

            const name = this.getFieldValue('NAME');
            const workspace = this.workspace as Blockly.WorkspaceSvg;
            const callback = () => {
                const def = Blockly.Procedures.getDefinition(name, workspace);
                if (def && def instanceof Blockly.BlockSvg) {
                    workspace.centerOnBlock(def.id);
                    (def as Blockly.BlockSvg).select();
                }
            };
            options.push({
                enabled: true,
                text: Blockly.Msg.PROCEDURES_HIGHLIGHT_DEF,
                callback: callback
            });
        }
    };
    if (!Blockly.Extensions.isRegistered('procedureCaller_context_menu_mixin')) {
        Blockly.Extensions.registerMixin('procedureCaller_context_menu_mixin', procedureCallerContextMenuMixin);
    }
}

function registerProcedureCaller(ctx: ExtensionContext) {
    registerCallerGetMixin(ctx);
    registerCallerVarMixin(ctx);
    registerCallerMutator(ctx);
    registerCallerUpdateShapeMixin(ctx);
    registerCallerOnChangeMixin(ctx);
    registerCallerContextMenuMixin(ctx);
}

/**
 * Activates and registers all procedure-related blocks and extensions.
 * @param ctx - The extension context.
 */
export function activateBlocks(ctx: ExtensionContext) {
    registerShareableProcedures(ctx);
    registerProcedureDef(ctx);
    registerProcedureCaller(ctx);
}

/**
 * The defined procedure blocks.
 */
export const procedures = defineBlocks([
    {
        type: ProcedureNames.PROCEDURE_DEFINITION,
        message0: 'define %1 %2 %3',
        message1: 'do %1',
        message2: 'returns %1',
        args0: [
            {
                type: 'field_input',
                name: 'NAME',
                text: '',
                spellcheck: false
            },
            {
                type: 'field_label',
                name: 'PARAMS',
                text: ''
            },
            {
                type: 'input_dummy',
                name: 'TOP'
            }
        ],
        args1: [
            {
                type: 'input_statement',
                name: 'STACK'
            }
        ],
        args2: [
            {
                type: 'input_value',
                align: 'right',
                name: 'RETURN'
            }
        ],
        style: 'procedure_blocks',
        tooltip: 'Defines a procedure with the given name and parameters.',
        helpUrl: '',
        extensions: [
            'procedureDef_get_def_mixin',
            'procedureDef_var_mixin',
            'procedureDef_update_shape_mixin',
            'procedureDef_context_menu_mixin',
            'procedureDef_onchange_mixin',
            'procedureDef_validator_helper',
            'procedureDef_set_comment_helper'
        ],
        mutator: 'procedureDef_mutator'
    },
    {
        type: ProcedureNames.PROCEDURE_CALL,
        message0: '%1 %2',
        args0: [
            { type: 'field_label', name: 'NAME', text: '' },
            { type: 'input_dummy', name: 'TOPROW' }
        ],
        output: null,
        style: 'procedure_blocks',
        tooltip: 'Calls a procedure with the given name and parameters.',
        helpUrl: '',
        extensions: [
            'procedureCaller_get_def_mixin',
            'procedureCaller_var_mixin',
            'procedureCaller_update_shape_mixin',
            'procedureCaller_context_menu_mixin',
            'procedureCaller_onchange_mixin'
        ],
        mutator: 'procedureCaller_mutator'
    }
]);
