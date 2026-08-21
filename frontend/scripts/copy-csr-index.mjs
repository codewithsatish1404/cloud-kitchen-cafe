import { copyFileSync, cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist/frontend');
const browser = resolve(out, 'browser');

if (!existsSync(browser)) {
  throw new Error(`Missing Angular browser output at ${browser}`);
}

const csr = resolve(browser, 'index.csr.html');
if (existsSync(csr)) {
  copyFileSync(csr, resolve(browser, 'index.html'));
}

for (const name of readdirSync(browser)) {
  const from = resolve(browser, name);
  const to = resolve(out, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

rmSync(browser, { recursive: true, force: true });
