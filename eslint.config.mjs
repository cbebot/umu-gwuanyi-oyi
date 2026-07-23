import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import js from '@eslint/js';

export default [
  // Globally ignored paths (equivalent to ignorePatterns in legacy config)
  {
    ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', '**/src/types/database.ts'],
  },
  // Apply JS recommended rules as base
  js.configs.recommended,
  // TypeScript files
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
      },
      globals: {
        // node: true equivalent
        require: 'readonly',
        module: 'readonly',
        exports: 'writable',
        __dirname: 'readonly',
        __filename: 'readonly',
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        global: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      // @typescript-eslint/recommended rules
      ...tsPlugin.configs.recommended.rules,
      // Forward-looking: forbid hard-coded hex colours in source (Phase 2 uses tokens).
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/^#(?:[0-9a-fA-F]{3}){1,2}$/]",
          message: 'No hard-coded hex colours — use design tokens.',
        },
      ],
    },
  },
];
