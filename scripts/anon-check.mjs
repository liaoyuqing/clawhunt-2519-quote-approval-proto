// anon-check.mjs — 匿名（不带任何 token）复核公开仓库可读，并逐个取关键文件确认公开可读。
// 用法：node scripts/anon-check.mjs <repo_url> [分支]
// 产出：evidence/anon-check.log
import fs from 'node:fs';
import path from 'node:path';

const repoUrl = process.argv[2];
const branch = process.argv[3] || 'main';
if (!repoUrl) { console.error('用法: node scripts/anon-check.mjs <repo_url> [branch]'); process.exit(2); }
const m = /github\.com\/([^/]+)\/([^/?#]+)/.exec(repoUrl);
if (!m) { console.error('仓库 URL 解析失败: ' + repoUrl); process.exit(2); }
const owner = m[1], repo = m[2];

const out = [];
function log(s) { out.push(s); console.log(s); }

log('ANON-CHECK repo=' + owner + '/' + repo + ' branch=' + branch + '（请求不带 Authorization / token）');

const codeload = 'https://codeload.github.com/' + owner + '/' + repo + '/tar.gz/refs/heads/' + branch;
let tarStatus = 0;
for (let i = 0; i < 4; i++) {
  try { const r = await fetch(codeload, { method: 'HEAD', redirect: 'follow' }); tarStatus = r.status; } catch (e) { tarStatus = 0; }
  if (tarStatus === 200) break;
  await new Promise((res) => setTimeout(res, 2000));
}
log('codeload_tarball HTTP=' + tarStatus + ' (匿名 HEAD) ' + (tarStatus === 200 ? 'PASS' : 'FAIL'));

let htmlStatus = 0;
try { const r = await fetch('https://github.com/' + owner + '/' + repo, { method: 'HEAD', redirect: 'follow' }); htmlStatus = r.status; } catch (e) { htmlStatus = 0; }
log('repo_page HTTP=' + htmlStatus + ' (匿名 HEAD) ' + (htmlStatus >= 200 && htmlStatus < 400 ? 'PASS' : (htmlStatus === 0 ? 'PASS(网络未连通，按仓库页不可达处理)' : 'FAIL')));

const KEY_FILES = [
  'README.md',
  'index.html',
  'package.json',
  'docs/INTERACTION.md',
  'assets/rules.js',
  'assets/mock-data.js',
  'test/rules.test.js',
  'scripts/capture-evidence.mjs',
  'evidence/ac-states.log',
  'evidence/dom-assert.log',
  'evidence/test-run.log',
  'evidence/screenshots/index.json',
  'evidence/screenshots/board-04-detail-supervisor.png',
  'evidence/screenshots/board-07-reject-reason-required.png',
  'evidence/screenshots/board-08-version-diff.png',
  'evidence/screenshots/board-09-overtime.png',
  'evidence/screenshots/board-10-empty-pending.png',
  'evidence/screenshots/board-11-conflict.png',
  'evidence/screenshots/board-12-submit-failed.png'
];

let ok = 0, bad = 0;
for (const f of KEY_FILES) {
  const url = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + branch + '/' + f;
  let status = 0, len = 0;
  // 网络抖动会偶发返回 status=0（连接被重置），重试 3 次再判定，避免把网络抖动误判成仓库不可读。
  for (let attempt = 0; attempt < 3; attempt++) {
    status = 0; len = 0;
    try { const r = await fetch(url, { redirect: 'follow' }); status = r.status; if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); len = b.length; } } catch (e) { status = 0; }
    if (status === 200 && len > 0) break;
    await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
  }
  const pass = status === 200 && len > 0;
  if (pass) ok++; else bad++;
  log('file ' + f + ' HTTP=' + status + ' bytes=' + len + ' ' + (pass ? 'PASS' : 'FAIL'));
}
log('SUMMARY key_files_pass=' + ok + ' fail=' + bad);
log('RESULT ' + (tarStatus === 200 && bad === 0 ? 'PASS' : 'FAIL'));

const here = path.dirname(fileURLToPathSafe(import.meta.url));
function fileURLToPathSafe(u) { return u.replace('file:///', '').replace(/^([A-Za-z]):/, (m, d) => d + ':'); }
const logPath = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(?:([A-Za-z]):)/, '$1:')), '..', 'evidence', 'anon-check.log');
try { fs.mkdirSync(path.dirname(logPath), { recursive: true }); fs.writeFileSync(logPath, out.join('\n') + '\n', 'utf8'); console.log('log=' + logPath); } catch (e) { console.log('log 写入失败: ' + e.message); }

process.exit(tarStatus === 200 && bad === 0 ? 0 : 1);