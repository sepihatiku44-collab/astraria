import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Keeps the layers of docs/architecture.md apart. */
const forbid = (files, patterns, message) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: [{ regex: `^(${patterns.join('|')})(/|$)`, message }] },
    ],
  },
});

export default tseslint.config(
  {
    ignores: [
      '**/dist',
      '**/dist-accounts',
      'legacy-roblox',
      'playwright-report',
      'test-results',
      '**/*.px.js',
      'supabase/functions',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { files: ['**/*.mjs'], languageOptions: { globals: globals.node } },
  { files: ['apps/web/src/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  forbid(
    ['packages/**/*.ts'],
    ['react', 'react-dom', 'phaser', '@colyseus', 'colyseus', 'node:', '@supabase'],
    'Shared packages must run in the browser and on the server.',
  ),
  forbid(
    ['apps/web/src/ui/**/*.{ts,tsx}'],
    ['phaser'],
    'UI talks to the game only through GameHandle.',
  ),
  forbid(
    ['apps/web/src/game/**/*.ts'],
    ['react', 'react-dom', '@colyseus', 'colyseus', '@supabase'],
    'The game does not know about React or the network.',
  ),
  forbid(
    ['apps/server/src/**/*.ts'],
    ['react', 'react-dom', 'phaser'],
    'The server has no browser code.',
  ),
);
