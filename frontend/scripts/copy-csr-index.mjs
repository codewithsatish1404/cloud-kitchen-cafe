import { copyFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browser = resolve(root, 'dist/frontend/browser');

copyFileSync(resolve(browser, 'index.csr.html'), resolve(browser, 'index.html'));
