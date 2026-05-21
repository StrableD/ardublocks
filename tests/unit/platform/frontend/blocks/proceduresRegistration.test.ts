import * as Blockly from 'blockly/core';

import '@/extensions/builtin/procedures/index';

describe('procedure block registration', () => {
    it('registers procedure mutators before toolbox blocks are created', () => {
        expect(Blockly.Extensions.isRegistered('procedureDef_mutator')).toBe(true);
        expect(Blockly.Extensions.isRegistered('procedureCaller_mutator')).toBe(true);
    });
});