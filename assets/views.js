/* views.js — 审批详情页、版本对比页、各状态画板与交互绑定。
   Stage i 蓝图 / 工单 2519。纯静态原型，交互用原生 DOM 事件。 */
(function (global) {
  'use strict';

  var M = global.MOCK;
  var A = global.APP;
  var esc = A.esc;
  var money = A.money;
  var pct = A.pct;

  var FLOW = ['发起人', '招商主管', '运营总监', '总经理'];

  function flowFor(tier) {
    // 流程条固定 4 个节点；按审批层级决定走到哪一级，其后节点标记为未涉及。
    var idx = { '招商主管': 1, '运营总监': 2, '总经理': 3 }[tier];
    if (idx == null) idx = 1;
    var nodes = [];
    for (var i = 0; i < FLOW.length; i++) {
      var cls = 'flow-node';
      var st = '';
      if (i === 0) { cls += ' done'; st = '已提交'; }
      else if (i === idx) { cls += ' current'; st = '待审批'; }
      else if (i < idx) { cls += ' skip'; st = '未涉及'; }
      else { cls += ' skip'; st = '未涉及'; }
      nodes.push({ name: FLOW[i], cls: cls, st: st });
    }
    return nodes;
  }

  function renderFlow(q) {
    var h = '<div class="flow">';
    flowFor(q.tier).forEach(function (n) {
      h += '<div class="' + n.cls + '"><div class="flow-line"></div><div class="dot">' + (n.cls.indexOf('skip') >= 0 ? '—' : (n.cls.indexOf('done') >= 0 ? '✓' : (n.name === '发起人' ? '发' : n.name.charAt(0)))) + '</div>' +
        '<div class="nm">' + esc(n.name) + '</div><div class="st">' + esc(n.st) + '</div></div>';
    });
    h += '</div>';
    h += '<div class="rule-note">分级规则（虚构示例阈值）：' + esc(M.THRESHOLD.note) + '</div>';
    return h;
  }

  function summaryCard(q) {
    var h = '<div class="card"><div class="card-hd"><h3>报价摘要</h3><span class="hint">报价单 ' + esc(q.id) + ' · ' + esc(q.version) + '</span></div><div class="card-bd">';
    h += '<dl class="kv">';
    h += '<dt>会员企业</dt><dd>' + esc(q.company) + ' <span class="sub">(' + esc(q.companyCode) + ')</span></dd>';
    h += '<dt>空间</dt><dd>' + esc(q.space) + ' <span class="sub">(' + esc(q.spaceCode) + ')</span></dd>';
    h += '<dt>租期</dt><dd>' + esc(q.term) + ' <span class="sub">共 ' + q.months + ' 个月</span></dd>';
    h += '<dt>目录总价</dt><dd class="mono">' + money(q.catalogTotal) + '</dd>';
    h += '<dt>成交总价</dt><dd class="mono"><b>' + money(q.dealTotal) + '</b></dd>';
    h += '<dt>整体折扣率</dt><dd class="mono">' + pct(q.discountRate) + '</dd>';
    h += '<dt>发起人</dt><dd>' + esc(q.starter) + ' <span class="sub">' + esc(q.starterRole) + '，授权上限 ' + pct(q.starterCap) + '</span></dd>';
    h += '</dl></div></div>';
    return h;
  }

  function overLimitCard(q) {
    var h = '<div class="card"><div class="card-hd"><h3>超权限明细</h3><span class="hint">超出 ' + pct(q.excess) + ' 个百分点 → 审批至 ' + esc(q.tier) + '</span></div>';
    h += '<div class="card-bd"><table class="tbl"><thead><tr><th>行</th><th>费用项</th>' +
      '<th class="num">目录价</th><th class="num">申请折扣</th><th class="num">权限上限</th>' +
      '<th class="num">超出幅度</th><th>所需审批层级</th></tr></thead><tbody>';
    q.lines.forEach(function (l) {
      h += '<tr' + (l.over ? ' class="changed-row"' : '') + '>';
      h += '<td>' + l.no + '</td><td>' + esc(l.name) + '</td>';
      h += '<td class="num mono">' + money(l.catalog) + '</td>';
      h += '<td class="num mono">' + pct(l.applied) + '</td>';
      h += '<td class="num mono">' + pct(l.limit) + '</td>';
      h += '<td class="num mono">' + (l.over ? '<b style="color:#d54941">超出 ' + pct(l.excess) + '</b>' : '—') + '</td>';
      h += '<td>' + (l.over ? '<span class="badge ' + (l.rowLevel === '总经理' ? 'err' : l.rowLevel === '运营总监' ? 'warn' : 'info') + '">' + esc(l.rowLevel) + '</span>' : '<span class="badge grey">未超权限</span>') + '</td>';
      h += '</tr>';
    });
    h += '</tbody></table>';
    h += '<div class="rule-note">整体折扣率 ' + pct(q.discountRate) + ' 减去发起人授权上限 ' + pct(q.starterCap) + ' = 超出 <b>' + pct(q.excess) + '</b> 个百分点，命中「' + esc(q.tier) + '」审批层级。规则来源：S1-RULE 规则模板（接口桩，静态值）。</div>';
    h += '</div></div>';
    return h;
  }

  function opinionCard(q, opts) {
    opts = opts || {};
    var disabled = opts.disabled ? ' disabled' : '';
    var h = '<div class="card"><div class="card-hd"><h3>审批意见</h3>' +
      '<span class="hint">驳回时必须填写原因，未填写无法提交</span></div><div class="card-bd">';
    h += '<div class="field"><label for="opinion"><span class="req">*</span>审批意见</label>' +
      '<textarea id="opinion" data-field="opinion"' + disabled + ' placeholder="请填写审批意见（驳回必填）"></textarea>' +
      '<div class="help">驳回原因必填；同意时可选。提交前会做非空校验，未填写的驳回无法提交。</div>' +
      '<div class="err-msg" id="opinion-err" style="display:none">请填写驳回原因后再提交</div></div>';
    h += '<div class="btn-row">';
    h += '<button class="btn primary" data-act="agree">同意</button>';
    h += '<button class="btn danger" data-act="reject">驳回</button>';
    h += '<button class="btn" data-act="transfer">转交</button>';
    h += '<button class="btn" data-act="countersign">加签</button>';
    h += '<button class="btn" data-act="export-pdf"' + (opts.noPdf ? ' disabled' : '') + '>导出 PDF</button>';
    h += '</div>';
    h += '<div class="rule-note">规则：审批人不能是发起人本人（当前发起人 ' + esc(q.starter) + '，不可选为审批人）；审批通过后报价单状态变为「已生效」并可导出 PDF。</div>';
    h += '</div></div>';
    return h;
  }

  function historyCard(q) {
    var h = '<div class="card"><div class="card-hd"><h3>审批记录</h3></div><div class="card-bd"><table class="tbl"><tbody>';
    q.history.forEach(function (it) {
      h += '<tr><td class="mono" style="width:150px">' + esc(it.at) + '</td><td style="width:180px">' + esc(it.who) + '</td><td>' + esc(it.act) + '</td></tr>';
    });
    h += '</tbody></table></div></div>';
    return h;
  }

  function overtimeBanner(q) {
    if (!q.overtime) return '';
    return '<div class="alert err" id="overtime-alert"><div><b>超时提醒</b><br>本单已超过 48 小时未处理（已等待 ' + Math.floor(q.waitingHours) + ' 小时），系统已通知上级。超时线 ' + esc(q.dueAt) + '。</div></div>';
  }

  // 审批详情页
  function renderDetail(id, query) {
    var q = M.quotes[id];
    if (!q) {
      return '<div class="card"><div class="card-bd"><div class="alert err"><div><b>报价单不存在</b><br>未找到编号 ' + esc(id) + ' 的报价单，可能已被删除或链接有误。</div></div></div></div>';
    }
    var mode = query.mode || 'normal';
    var h = '';
    h += '<div class="page-head"><h2>审批详情</h2><span class="path">路径：/sales/approvals/' + esc(q.id) + '</span>';
    h += '<p class="desc">报价单 ' + esc(q.id) + '（' + esc(q.version) + '）由 ' + esc(q.starter) + ' 于 ' + esc(q.submittedAt) + ' 提交，整体折扣率 ' + pct(q.discountRate) + '，超出发起人授权上限 ' + pct(q.excess) + ' 个百分点，审批层级为「' + esc(q.tier) + '」。</p>';
    h += '<div class="tagrow"><span class="tag">画板：' + esc(boardLabel(id, q)) + '</span><span class="tag ac">AC ' + esc(acOf(id)) + '</span>' +
      '<span class="tag">当前状态：' + esc(q.status) + '</span></div></div>';

    if (mode === 'conflict') {
      h += '<div class="alert err" id="conflict-alert"><div><b>审批冲突</b><br>该审批已被他人处理（运营总监 · C-004 已于 ' + esc(q.submittedAt) + ' 提交审批意见）。请刷新列表查看最新状态，当前页面操作已禁用。</div></div>';
      h += '<div class="card"><div class="card-bd"><div class="btn-row">' +
        '<button class="btn primary" data-act="conflict-refresh">刷新列表</button>' +
        '<button class="btn" data-act="conflict-back">返回列表</button>' +
        '<span class="sub">错误码：APPROVAL_ALREADY_HANDLED（HTTP 409）</span>' +
        '</div></div></div>';
      h += summaryCard(q) + renderFlow(q) + overLimitCard(q);
      return h;
    }

    if (mode === 'submit-fail') {
      h += '<div class="alert err" id="submit-fail-alert"><div><b>提交失败</b><br>审批意见提交失败，请稍后重试。（错误码：APPROVAL_SUBMIT_FAILED，HTTP 503）</div></div>';
    }

    h += overtimeBanner(q);
    h += summaryCard(q);
    h += '<div class="card"><div class="card-hd"><h3>审批流程条</h3><span class="hint">4 个节点 · 当前层级 ' + esc(q.tier) + '</span></div><div class="card-bd">' + renderFlow(q) + '</div></div>';
    h += overLimitCard(q);
    h += opinionCard(q, { disabled: mode === 'submit-fail' });
    h += historyCard(q);
    if (q.version === 'V2' || id === 'QT-2026-00417') {
      h += '<div class="card"><div class="card-hd"><h3>版本对比</h3><span class="hint">V1 与 V2 变化字段高亮</span></div><div class="card-bd">' +
        '<p class="desc" style="margin:0 0 12px">' + esc(q.versionNote) + '</p>' +
        '<button class="btn primary" data-act="goto-diff">打开 V1 / V2 版本对比</button></div></div>';
    }
    h += '<div class="footnote">本原型数据全部虚构，仅用于 Stage i 蓝图评审；审批规则接口来自 S1-RULE（接口桩 / mock）。</div>';
    return h;
  }

  function boardLabel(id, q) {
    if (id === 'QT-2026-00417') return 'AC2 驳回必填原因 / AC3 版本对比';
    if (id === 'QT-2026-00423') return 'AC1 阈值 5-10 → 运营总监';
    if (id === 'QT-2026-00438') return 'AC1 阈值 >10 → 总经理';
    if (id === 'QT-2026-00402') return 'AC4 超时标记';
    if (id === 'QT-2026-00391') return '终态 已生效（可导出 PDF）';
    return '审批详情通用画板';
  }

  function acOf(id) {
    if (id === 'QT-2026-00417') return '2 / 3';
    if (id === 'QT-2026-00423') return '1';
    if (id === 'QT-2026-00438') return '1';
    if (id === 'QT-2026-00402') return '4';
    if (id === 'QT-2026-00391') return '规则（已生效）';
    return '—';
  }

  global.VIEWS = {
    renderFlow: renderFlow, flowFor: flowFor, renderDetail: renderDetail,
    summaryCard: summaryCard, overLimitCard: overLimitCard, opinionCard: opinionCard,
    historyCard: historyCard, overtimeBanner: overtimeBanner, FLOW: FLOW
  };
})(window);