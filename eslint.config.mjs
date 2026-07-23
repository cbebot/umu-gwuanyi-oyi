import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // Base JS recommended rules
  js.configs.recommended,
  // TS recommended rules (parser + plugin wired automatically for .ts/.tsx)
  ...tseslint.configs.recommended,
  // Project-wide design-system invariant: no hard-coded hex colour literals
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx', '**/*.mjs', '**/*.cjs'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^#(?:[0-9a-fA-F]{3}){1,2}$/]',
          message: 'No hard-coded hex colours — use design tokens.',
        },
      ],
    },
  },
  // Globally ignored paths
  {
    ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', '**/src/types/database.ts'],
  },
);
