// Fails when a file that git tracks, or would add, looks like it holds a secret: npm run check:secrets
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';

const PATTERNS = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Supabase secret key', /\bsb_secret_[\w-]{16,}/],
  ['JSON web token', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/],
  ['GitHub token', /\b(?:gh[oprsu]_\w{30,}|github_pat_\w{30,})/],
  ['AWS access key', /\bAKIA[A-Z0-9]{16}\b/],
  ['Google API key', /\bAIza[\w-]{35}/],
  ['Slack token', /\bxox[abprs]-[\w-]{10,}/],
  ['API secret key', /\bsk[-_][\w-]{24,}/],
  // [YOUR-PASSWORD] is the gap that Supabase shows
  ['database password', /\bpostgres(?:ql)?:\/\/[^\s:/@]+:(?!\[YOUR-PASSWORD\]@)[^\s@]+@/],
  // Vite puts every VITE_ variable in the public browser bundle
  ['secret with a VITE_ prefix', /\bVITE_\w*(?:SECRET|SERVICE_ROLE|PASSWORD|PRIVATE)\w*/],
];

/** Names what looks wrong in a file. Never returns the secret itself, so logs stay clean. */
export function findSecrets(path, text) {
  const name = basename(path);
  const found = [];
  if (/^\.env(\..+)?$/.test(name) && name !== '.env.example') found.push('environment file');
  text.split('\n').forEach((line, index) => {
    for (const [label, pattern] of PATTERNS) {
      if (pattern.test(line)) found.push(`${label} on line ${index + 1}`);
    }
  });
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const list = execFileSync('git', ['ls-files', '-coz', '--exclude-standard'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const files = list.split('\0').filter((path) => path && existsSync(path));
  let problems = 0;
  for (const path of files) {
    for (const problem of findSecrets(path, readFileSync(path, 'latin1'))) {
      console.error(`${path}: ${problem}`);
      problems++;
    }
  }
  console.log(`Checked ${files.length} files, found ${problems} possible secrets.`);
  if (problems > 0) process.exit(1);
}
