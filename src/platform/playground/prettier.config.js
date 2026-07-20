import { default as defaultPrettier } from '../../../.prettierrc.json' with { type: 'json' };

/** @type {import("prettier").Config} */
const config = {
    ...defaultPrettier,
    plugins: ['prettier-plugin-svelte'],
    overrides: [{ files: '*.svelte', options: { parser: 'svelte' } }]
};

export default config;
