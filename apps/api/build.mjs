// Puts the game service and the rules it needs into one file, which Supabase runs as an Edge Function.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/main.ts'],
  outfile: '../../supabase/functions/game/index.js',
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  target: 'es2022',
  minify: true,
  legalComments: 'none',
  banner: { js: '// Made by "npm run build -w @astraria/api". Change apps/api/src instead.' },
});
console.log('Built supabase/functions/game/index.js');
