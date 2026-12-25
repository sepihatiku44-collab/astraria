// Writes a small copy (.br) of every text file of the page, which the game server sends to browsers:
// node scripts/compress-page.mjs, after "npm run build"
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

const root = 'apps/web/dist';
let [before, after] = [0, 0];
for (const name of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
  if (!/\.(html|js|css|svg)$/.test(name)) continue;
  const data = readFileSync(join(root, name));
  const small = brotliCompressSync(data);
  writeFileSync(join(root, `${name}.br`), small);
  before += data.length;
  after += small.length;
}
const kilobytes = (bytes) => `${Math.round(bytes / 1024)} KB`;
console.log(`Text of the page: ${kilobytes(before)}, compressed ${kilobytes(after)}`);
