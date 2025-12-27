import js from "@eslint/js";
import globals from "globals";
import tseslint, { parser, plugin } from "typescript-eslint";
import pluginReact from "eslint-plugin-react";
import prettierConfig from "eslint-config-prettier";

export default [
    {
        ignores: ["dist/**/*", "node_modules/**/*", "**/*.min.js"],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            }
        },
        rules: {
            curly: ["error", "multi-line"],
            "no-use-before-define": ["error"],
            strict: ["off"],
            "no-cond-assign": ["off"],

            "@typescript-eslint/no-unused-vars": ["error", {
                args: "after-used",
                varsIgnorePattern: "^_",
                argsIgnorePattern: "^_",
            }],

            "no-console": ["warn"],
            "no-constant-condition": ["warn"],
        },
    },
    pluginReact.configs.flat.recommended,
    pluginReact.configs.flat["jsxRuntime"],
    prettierConfig
];