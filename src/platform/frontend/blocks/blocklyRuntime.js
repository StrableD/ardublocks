// DISCUSSION: this option keeps Blockly as one browser-loaded global so the host app and
// extensions share the same registry, mutators, and block definitions.
// If we later move to the other option, this shim can become the boundary where the host
// explicitly passes a Blockly API surface to extensions instead of exposing the global.
const Blockly = globalThis.Blockly;

if (!Blockly) {
    throw new Error('Blockly global was not initialized before loading the shared runtime shim.');
}

module.exports = Blockly;