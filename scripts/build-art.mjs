// Builds the sprite atlases: npm run art -- <folder of claude-pxl>. See assets-source/README.md
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildTileset } from './build-tileset.mjs';

const tool = process.argv[2];
if (!tool) {
  console.error('Usage: npm run art -- <folder of claude-pxl>');
  process.exit(1);
}
const out = mkdtempSync(join(tmpdir(), 'astraria-art-'));
try {
  for (const atlas of ['sunleaf-meadow', 'actors']) {
    const source = `assets-source/${atlas}.px.js`;
    const cli = join(resolve(tool), 'bin/pxl.js');
    execFileSync('node', [cli, 'build', source, '--out', out, '--no-preview'], {
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    for (const file of [`${atlas}.png`, `${atlas}.json`]) {
      copyFileSync(join(out, file), join('apps/web/src/assets', file));
    }
    if (atlas === 'sunleaf-meadow') buildTileset(atlas, join(out, 'sprites'));
    console.log(`Built ${atlas}`);
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
