import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import tsdoc from "eslint-plugin-tsdoc";
import prettierConfig from "eslint-config-prettier";
import { defineConfig } from "eslint/config";

// Compose flat config using typescript-eslint helper to avoid undefined/array issues
export default defineConfig(
    {
        ignores: ["dist/**/*", "node_modules/**/*", "**/*.min.js", "**/proto_gen/", "**/*.{cts,cjs}"],
    },
    js.configs.recommended,
    ...tseslint.configs.strict,
    // Prettier config disables formatting rules; normalize to array
    ...(Array.isArray(prettierConfig) ? prettierConfig : [prettierConfig]),
    {
        files: ["**/*.{js,mjs,ts,mts,jsx,tsx}"],
        plugins: {
            tsdoc,
        },
        languageOptions: {
            globals: { ...globals.browser, ...globals.node },
        },
        rules: {
            curly: ["error", "multi-line"],
            "no-use-before-define": ["error"],
            strict: ["off"],
            "no-cond-assign": ["off"],
            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    args: "after-used",
                    varsIgnorePattern: "^_",
                    argsIgnorePattern: "^_",
                },
            ],
            "no-console": ["warn"],
            "no-constant-condition": ["warn"],
            'tsdoc/syntax': "error"
        },
    }
);