import js from '@eslint/js';
import typescript from '@typescript-eslint/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';
import astro from 'eslint-plugin-astro';
import prettier from 'eslint-config-prettier';

export default [
  js.configs.recommended,
  {
    files: ['**/*.{js,ts}'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': typescript,
    },
    rules: {
      ...typescript.configs.recommended.rules,
      // TypeScript reports undefined names itself (npm run typecheck).
      'no-undef': 'off',
    },
  },
  ...astro.configs['flat/recommended'],
  prettier,
  {
    ignores: [
      'dist/',
      'node_modules/',
      '.astro/',
      'public/',
      'playwright-report/',
      'test-results/',
      '**/*.astro',
    ],
  },
];
