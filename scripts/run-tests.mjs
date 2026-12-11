/* run-tests.mjs — 跑 node:test 并把真实输出以 UTF-8 写入 evidence/test-run.log。
   用法：node scripts/run-tests.mjs
   退出码与 node --test 一致（全通过 0，有失败非 0）。 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'evidence', 'test-run.log');

const res = spawnSync(process.execPath, ['--test', 'test/'], {
  cwd: ROOT, encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024
});

const out = (res.stdout || '') + (res.stderr || '');
process.stdout.write(out);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out, 'utf8');
console.log('[summary] log=' + path.relative(ROOT, OUT).replace(/\\/g, '/') + ' bytes=' + Buffer.byteLength(out, 'utf8') + ' exit=' + res.status);
process.exit(res.status === null ? 1 : res.status);
