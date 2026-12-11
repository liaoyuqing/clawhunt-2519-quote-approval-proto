/* capture-evidence.mjs — 逐张截取原型画板并做 DOM 断言，产出证据包。
   Stage i 蓝图 / 工单 2519。
   用法：node scripts/capture-evidence.mjs [--out <证据目录>]
   依赖：本机 Edge/Chrome 无头模式（--headless=new），无 npm 依赖。
   产出：evidence/screenshots/*.png、evidence/ac-states.log、evidence/dom-assert.log、
         evidence/screenshots/index.json（画板 → 截图 → 断言清单）。 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { BOARDS } from './boards.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const argOut = process.argv.indexOf('--out');
const OUT = argOut > -1 ? path.resolve(process.argv[argOut + 1]) : path.join(ROOT, 'evidence');
const SHOTS = path.join(OUT, 'screenshots');

function findBrowser() {
  const cands = [];
  const pf = process.env['ProgramFiles'] || 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  cands.push(path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
  cands.push(path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
  cands.push(path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  cands.push(path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  for (const b of cands) if (fs.existsSync(b)) return b;
  return null;
}

const browser = findBrowser();
if (!browser) {
  console.error('未找到 Edge/Chrome 可执行文件，无法截图');
  process.exit(2);
}

fs.mkdirSync(SHOTS, { recursive: true });

function fileUrl(hash) {
  return pathToFileURL(path.join(ROOT, 'index.html')).href + hash;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'proto-evidence-'));
const assertLog = [];
const runLog = [];
function log(line) { runLog.push(line); console.log(line); }
const stateLog = [];
let failed = 0;

for (const b of BOARDS) {
  const url = fileUrl(b.hash);
  const png = path.join(SHOTS, b.file);
  if (fs.existsSync(png)) fs.unlinkSync(png);
  spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=1600,1200',
    '--virtual-time-budget=6000', '--screenshot=' + png, url],
    { encoding: 'utf8', timeout: 120000 });

  const dom = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-sandbox',
    '--virtual-time-budget=6000', '--dump-dom', url],
    { encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  const domText = dom.stdout || '';

  const shotOk = fs.existsSync(png) && fs.statSync(png).size > 2000;
  const missing = b.assertions.filter((a) => !domText.includes(a));
  const pass = shotOk && missing.length === 0;
  if (!pass) failed++;
  const bytes = shotOk ? fs.statSync(png).size : 0;

  assertLog.push('[board] ' + b.id + ' shot=' + (shotOk ? 'OK' : 'FAIL') + ' shot_bytes=' + bytes +
    ' assertions=' + b.assertions.length + ' missing=' + (missing.length ? missing.join('|') : 'none') +
    ' result=' + (pass ? 'PASS' : 'FAIL'));
  log('[board] ' + b.id + ' ' + (pass ? 'PASS' : 'FAIL') + ' shot=' + bytes + 'B missing=' + (missing.join('|') || 'none'));

  const actual = pass ? '截图已生成且全部关键文案命中' : ('缺失: ' + (missing.join('|') || '截图生成失败'));
  stateLog.push('AC=' + b.ac + ' | BOARD=' + b.id + ' | STATE=' + b.title +
    ' | ENTRY=' + b.hash +
    ' | EXPECT=' + b.assertions.join(' + ') +
    ' | ACTUAL=' + actual +
    ' | EVIDENCE=evidence/screenshots/' + b.file);
}

fs.writeFileSync(path.join(OUT, 'dom-assert.log'), assertLog.join('\n') + '\n', 'utf8');
fs.writeFileSync(path.join(OUT, 'ac-states.log'), stateLog.join('\n') + '\n', 'utf8');
fs.writeFileSync(path.join(SHOTS, 'index.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  browser: path.basename(browser),
  boardCount: BOARDS.length,
  boards: BOARDS.map((b) => ({
    id: b.id, file: 'evidence/screenshots/' + b.file, title: b.title, ac: b.ac,
    entry: b.hash, assertions: b.assertions
  }))
}, null, 2) + '\n', 'utf8');

fs.rmSync(tmp, { recursive: true, force: true });
log('[summary] boards=' + BOARDS.length + ' failed=' + failed);
log('[summary] evidence=<repo>/evidence');
fs.writeFileSync(path.join(OUT, 'capture-run.log'), runLog.join('\n') + '\n', 'utf8');
process.exit(failed ? 1 : 0);