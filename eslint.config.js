import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import pluginReact from "eslint-plugin-react";
import prettierConfig from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist/**/*", "node_modules/**/*", "**/*.min.js"],),
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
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
  tseslint.configs.recommended,
  pluginReact.configs.flat.recommended,
  prettierConfig
]);