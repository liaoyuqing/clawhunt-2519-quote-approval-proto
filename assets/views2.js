/* views2.js — 版本对比页（V1 / V2 变化字段高亮）、画板索引页、空态与异常状态画板。
   Stage i 蓝图 / 工单 2519。 */
(function (global) {
  'use strict';

  var M = global.MOCK;
  var A = global.APP;
  var esc = A.esc;
  var money = A.money;
  var pct = A.pct;

  // —— 版本对比 ——
  function changedField(key) {
    var d = M.diff;
    if (key === 'catalogTotal') return d.v1.catalogTotal !== d.v2.catalogTotal;
    if (key === 'dealTotal') return d.v1.dealTotal !== d.v2.dealTotal;
    if (key === 'discountRate') return d.v1.discountRate !== d.v2.discountRate;
    if (key === 'excess') return d.v1.excess !== d.v2.excess;
    return false;
  }

  function lineChanged(no) {
    var d = M.diff;
    var a = d.v1.lines.filter(function (l) { return l.no === no; })[0];
    var b = d.v2.lines.filter(function (l) { return l.no === no; })[0];
    if (!a || !b) return false;
    return a.applied !== b.applied || a.deal !== b.deal || a.name !== b.name || a.catalog !== b.catalog;
  }

  function diffCell(cls, inner, changed, tagText, side) {
    if (!changed) return '<td class="' + cls + '">' + inner + '</td>';
    var isOld = side === 'old';
    return '<td class="' + cls + ' changed' + (isOld ? ' old' : '') + '">' + inner +
      '<span class="chg-tag' + (isOld ? ' old' : '') + '">' + esc(tagText) + '</span></td>';
  }

  function renderDiff() {
    var d = M.diff;
    var h = '';
    h += '<div class="page-head"><h2>版本对比 · ' + esc(d.quoteId) + '</h2>';
    h += '<span class="path">路径：/sales/approvals/' + esc(d.quoteId) + '/versions</span>';
    h += '<p class="desc">' + esc(d.company) + ' 的报价单在 V1 被 ' + esc('招商主管 · B-012') + ' 驳回后由发起人修改重提为 V2。下表左右并列 V1 与 V2，<b>发生变化的字段以高亮底色 + 变更标记标出</b>（V1 侧为红色旧值，V2 侧为橙色新值）。</p>';
    h += '<div class="tagrow"><span class="tag ac">AC 3 · 版本对比变化字段高亮</span><span class="tag">V1 已驳回 → V2 审批中</span></div></div>';

    h += '<div class="alert info"><div><b>驳回原因（V1）</b><br>' + esc(d.rejectReason) + '</div></div>';

    h += '<div class="split">';
    h += '<div class="card"><div class="card-hd"><h3>V1</h3><span class="badge err">已驳回</span></div><div class="card-bd">';
    h += '<dl class="kv"><dt>版本</dt><dd>' + esc(d.v1.version) + '</dd>';
    h += '<dt>提交时间</dt><dd class="mono">' + esc(d.v1.submittedAt) + '</dd>';
    h += '<dt>提交人</dt><dd>' + esc(d.v1.by) + '</dd>';
    h += '<dt>目录总价</dt><dd class="mono">' + money(d.v1.catalogTotal) + '</dd>';
    h += '<dt>成交总价</dt><dd class="mono">' + money(d.v1.dealTotal) + '</dd>';
    h += '<dt>整体折扣率</dt><dd class="mono">' + pct(d.v1.discountRate) + '</dd>';
    h += '<dt>超出幅度</dt><dd class="mono">' + pct(d.v1.excess) + '</dd>';
    h += '<dt>审批层级</dt><dd>' + esc(d.v1.tier) + '</dd></dl></div></div>';

    h += '<div class="card"><div class="card-hd"><h3>V2</h3><span class="badge info">审批中</span></div><div class="card-bd">';
    h += '<dl class="kv"><dt>版本</dt><dd>' + esc(d.v2.version) + '</dd>';
    h += '<dt>提交时间</dt><dd class="mono">' + esc(d.v2.submittedAt) + '</dd>';
    h += '<dt>提交人</dt><dd>' + esc(d.v2.by) + '</dd>';
    h += '<dt>目录总价</dt><dd class="mono">' + money(d.v2.catalogTotal) + '</dd>';
    h += '<dt>成交总价</dt><dd class="mono">' + money(d.v2.dealTotal) + '</dd>';
    h += '<dt>整体折扣率</dt><dd class="mono">' + pct(d.v2.discountRate) + '</dd>';
    h += '<dt>超出幅度</dt><dd class="mono">' + pct(d.v2.excess) + '</dd>';
    h += '<dt>审批层级</dt><dd>' + esc(d.v2.tier) + '</dd></dl></div></div>';
    h += '</div>';

    h += '<div class="card"><div class="card-hd"><h3>逐字段对比（V1 · V2）</h3>' +
      '<span class="hint">左 V1 · 右 V2 · 变化字段高亮</span></div><div class="card-bd">';
    h += '<table class="tbl diff"><thead><tr><th style="width:180px">对比项</th>' +
      '<th class="num">V1（已驳回）</th><th class="num">V2（审批中）</th><th style="width:120px">是否变化</th></tr></thead><tbody>';
    function rowPair(label, a, b, fmt, changed) {
      h += '<tr' + (changed ? ' class="changed-row"' : '') + '><td>' + esc(label) + '</td>';
      h += diffCell('num mono', fmt(a), changed, '旧值', 'old');
      h += diffCell('num mono', fmt(b), changed, '新值', 'new');
      h += '<td>' + (changed ? '<span class="badge warn">已变化</span>' : '<span class="badge grey">未变化</span>') + '</td></tr>';
    }
    d.v1.lines.forEach(function (a, idx) {
      var b = d.v2.lines[idx];
      var ch = lineChanged(a.no);
      h += '<tr' + (ch ? ' class="changed-row"' : '') + '><td colspan="4" style="background:#fafafa;font-weight:600">第 ' + a.no + ' 行 · ' + esc(a.name) + '</td></tr>';
      rowPair('申请折扣', a.applied, b.applied, pct, a.applied !== b.applied);
      rowPair('成交价', a.deal, b.deal, money, a.deal !== b.deal);
      rowPair('目录价', a.catalog, b.catalog, money, a.catalog !== b.catalog);
      rowPair('权限上限', a.limit, b.limit, pct, a.limit !== b.limit);
    });
    h += '</tbody></table>';
    h += '<table class="tbl diff" style="margin-top:16px"><thead><tr><th style="width:180px">汇总字段</th>' +
      '<th class="num">V1</th><th class="num">V2</th><th style="width:120px">是否变化</th></tr></thead><tbody>';
    var sumRows = [
      { k: '目录总价', a: d.v1.catalogTotal, b: d.v2.catalogTotal, f: money },
      { k: '成交总价', a: d.v1.dealTotal, b: d.v2.dealTotal, f: money },
      { k: '整体折扣率', a: d.v1.discountRate, b: d.v2.discountRate, f: pct },
      { k: '超出幅度（百分点）', a: d.v1.excess, b: d.v2.excess, f: pct },
      { k: '审批层级', a: d.v1.tier, b: d.v2.tier, f: function (x) { return String(x); } }
    ];
    sumRows.forEach(function (r) {
      var ch = r.a !== r.b;
      h += '<tr' + (ch ? ' class="changed-row"' : '') + '><td>' + esc(r.k) + '</td>';
      h += diffCell('num mono', r.f(r.a), ch, '旧值', 'old');
      h += diffCell('num mono', r.f(r.b), ch, '新值', 'new');
      h += '<td>' + (ch ? '<span class="badge warn">已变化</span>' : '<span class="badge grey">未变化</span>') + '</td></tr>';
    });
    h += '</tbody></table>';
    h += '<div class="rule-note">高亮规则：同一字段在 V1 与 V2 取值不同即判定为「变化字段」，在两侧单元格加高亮底色并标注「旧值 / 新值」，整行加浅橙底。审批层级在 V1 与 V2 均为招商主管（超出幅度 2.33 与 3.00 个百分点都落在 0-5 档），因此层级字段判定为「未变化」，不高亮。</div>';
    h += '</div></div>';
    h += '<div class="card"><div class="card-hd"><h3>变更说明</h3></div><div class="card-bd">';
    h += '<div class="field"><label>发起人填写的修改说明</label>' +
      '<textarea data-field="change-note" placeholder="请说明本次修改内容">会议室服务包维持原折扣；联合工位租赁成交价下调 ¥2,000.00，并补充了 2026 年 1 月起的租约折让说明。</textarea></div>';
    h += '<div class="btn-row"><button class="btn primary" data-act="submit-v2">提交 V2</button>' +
      '<button class="btn" data-act="goto-detail">返回审批详情</button></div>';
    h += '<div class="rule-note">驳回后由发起人修改重提时，V1 保持只读留存，V2 作为新版本进入审批流程，审批人可在详情页查看两版差异。</div>';
    h += '</div></div>';
    return h;
  }

  // —— 画板索引 ——
  var BOARDS = [
    { id: 'list-pending', ac: 'AC5 / 列表', title: '审批列表 · 待我审批（运营总监视角，3 条待办）', hash: '#/sales/approvals?tab=pending&role=C-004', file: 'board-01-list-pending.png' },
    { id: 'list-mine', ac: 'AC5 / 列表', title: '审批列表 · 我发起的（招商专员视角，3 条）', hash: '#/sales/approvals?tab=mine&role=A-107', file: 'board-02-list-mine.png' },
    { id: 'list-done', ac: 'AC5 / 列表', title: '审批列表 · 已处理（运营总监视角，2 条）', hash: '#/sales/approvals?tab=done&role=C-004', file: 'board-03-list-done.png' },
    { id: 'detail-supervisor', ac: 'AC1', title: '审批详情 · 超出 0-5 个百分点 → 招商主管', hash: '#/sales/approvals/QT-2026-00417', file: 'board-04-detail-supervisor.png' },
    { id: 'detail-director', ac: 'AC1', title: '审批详情 · 超出 5-10 个百分点 → 运营总监', hash: '#/sales/approvals/QT-2026-00423', file: 'board-05-detail-director.png' },
    { id: 'detail-gm', ac: 'AC1', title: '审批详情 · 超出 10 个百分点以上 → 总经理', hash: '#/sales/approvals/QT-2026-00438', file: 'board-06-detail-gm.png' },
    { id: 'reject-reason', ac: 'AC2', title: '驳回弹窗 · 未填原因不可提交（附录屏）', hash: '#/sales/approvals/QT-2026-00417?modal=reject&demo=error', file: 'board-07-reject-reason-required.png' },
    { id: 'version-diff', ac: 'AC3', title: '版本对比 · V1 与 V2 变化字段高亮', hash: '#/sales/approvals/QT-2026-00417/versions', file: 'board-08-version-diff.png' },
    { id: 'overtime', ac: 'AC4', title: '超时标记 · 超过 48 小时未处理并提示已通知上级', hash: '#/sales/approvals/QT-2026-00402', file: 'board-09-overtime.png' },
    { id: 'empty', ac: 'AC5', title: '无待审批空态（招商主管视角）', hash: '#/sales/approvals?tab=pending&role=B-012&mode=empty', file: 'board-10-empty-pending.png' },
    { id: 'conflict', ac: 'AC5', title: '审批已被他人处理的冲突提示', hash: '#/sales/approvals/QT-2026-00436?mode=conflict', file: 'board-11-conflict.png' },
    { id: 'submit-fail', ac: 'AC5', title: '提交失败提示', hash: '#/sales/approvals/QT-2026-00436?mode=submit-fail', file: 'board-12-submit-failed.png' },
    { id: 'loading', ac: '范围要求', title: '加载骨架屏', hash: '#/sales/approvals?tab=pending&role=C-004&mode=loading', file: 'board-13-loading.png' },
    { id: 'error', ac: '范围要求', title: '报错状态', hash: '#/sales/approvals?tab=pending&role=C-004&mode=error', file: 'board-14-error.png' },
    { id: 'effective', ac: '规则', title: '审批通过 → 报价单「已生效」并可导出 PDF', hash: '#/sales/approvals/QT-2026-00391', file: 'board-15-effective-pdf.png' }
  ];

  function renderBoards() {
    var h = '<div class="page-head"><h2>画板索引</h2>';
    h += '<p class="desc">本原型共 ' + BOARDS.length + ' 张画板，覆盖验收标准 5 条以及范围要求中点名的加载 / 报错状态。每张画板对应仓库 <code>evidence/screenshots/</code> 下的同名 PNG，以及 <code>evidence/ac-states.log</code> 中的一行同值记录。</p></div>';
    h += '<div class="card"><div class="card-bd"><table class="board-list"><thead><tr>' +
      '<th style="width:130px">对应 AC</th><th>画板</th><th style="width:300px">入口</th><th style="width:280px">截图文件</th></tr></thead><tbody>';
    BOARDS.forEach(function (b) {
      h += '<tr><td><span class="badge ' + (b.ac.indexOf('AC') === 0 ? 'warn' : 'grey') + '">' + esc(b.ac) + '</span></td>' +
        '<td><span class="rowlink" data-detail="' + esc(b.hash) + '">' + esc(b.title) + '</span></td>' +
        '<td><code>' + esc(b.hash) + '</code></td>' +
        '<td><code>evidence/screenshots/' + esc(b.file) + '</code></td></tr>';
    });
    h += '</tbody></table></div></div>';
    return h;
  }

  global.VIEWS2 = { renderDiff: renderDiff, renderBoards: renderBoards, BOARDS: BOARDS, changedField: changedField, lineChanged: lineChanged };
})(window);