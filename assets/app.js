/* app.js — 报价审批可点击原型：核心工具、路由外壳、审批列表页。
   Stage i 蓝图 / 工单 2519。纯静态，无后端；数据来自 assets/mock-data.js 的接口桩。 */
(function (global) {
  'use strict';

  var M = global.MOCK;
  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  var qs = function (str) {
    var out = {};
    (str || '').replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      out[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
    });
    return out;
  };

  var money = M.fmtMoney;
  var pct = M.fmtPct;

  function parseHash() {
    var h = (global.location.hash || '#/').replace(/^#/, '');
    var qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h;
    var query = qi >= 0 ? h.slice(qi + 1) : '';
    var segs = path.split('/').filter(Boolean);
    return { segs: segs, query: qs(query) };
  }

  var state = {
    role: 'C-004',
    tab: 'pending',
    detailId: null,
    board: null
  };

  // —— 通用片段 ——
  function statusBadge(row) {
    var map = {
      '审批中': 'info', '待招商主管审批': 'warn', '待运营总监审批': 'warn', '待总经理审批': 'warn',
      '已同意': 'ok', '已驳回': 'err', '已转交': 'grey', '已生效': 'ok'
    };
    var cls = map[row.status] || 'grey';
    return '<span class="badge ' + cls + '">' + esc(row.status) + '</span>';
  };

  function overtimeBadge(row) {
    if (!row.overtime) return '';
    return ' <span class="badge err">超时 ' + (Math.floor(row.waitingHours / 24)) + ' 天未处理</span>';
  };

  function tierBadge(row) {
    return '<span class="badge ' + (row.tier === '总经理' ? 'err' : row.tier === '运营总监' ? 'warn' : 'info') + '">审批至 ' + esc(row.tier) + '</span>';
  };

  var NAV = [
    { group: '页面', items: [
      { hash: '#/sales/approvals?tab=pending&role=C-004', label: '审批列表 / 待我审批' },
      { hash: '#/sales/approvals?tab=mine&role=A-107', label: '审批列表 / 我发起的' },
      { hash: '#/sales/approvals?tab=done&role=C-004', label: '审批列表 / 已处理' },
      { hash: '#/sales/approvals/QT-2026-00423', label: '审批详情（示例）' },
      { hash: '#/sales/approvals/QT-2026-00417/versions', label: '版本对比 V1 / V2' }
    ] },
    { group: '画板总览', items: [
      { hash: '#/boards', label: '全部画板索引' }
    ] }
  ];

  function renderShell(inner) {
    var html = '';
    html += '<aside class="side">';
    html += '<div class="side-brand"><h1>会员空间平台 · 报价审批原型</h1><p>SL-APPROVAL 可点击原型（Stage i 蓝图）<br>工单 S1-PROTO-019 / pid 2519<br>数据全部虚构</p></div>';
    NAV.forEach(function (g) {
      html += '<div class="side-group"><h2>' + esc(g.group) + '</h2>';
      g.items.forEach(function (it) {
        html += '<a class="side-link' + (global.location.hash === it.hash ? ' active' : '') + '" href="' + it.hash + '">' + esc(it.label) + '</a>';
      });
      html += '</div>';
    });
    html += '</aside>';
    html += '<main class="main">' + inner + '</main>';
    return html;
  }

  var toastTimer = null;
  function toast(msg, kind) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    document.body.appendChild(el);
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.remove(); }, 3600);
  };

  function modal(title, bodyHtml, footerHtml) {
    var mask = document.createElement('div');
    mask.className = 'mask';
    mask.innerHTML = '<div class="modal" role="dialog" aria-label="' + esc(title) + '">' +
      '<div class="modal-hd">' + esc(title) + '</div>' +
      '<div class="modal-bd">' + bodyHtml + '</div>' +
      '<div class="modal-ft">' + (footerHtml || '') + '</div></div>';
    document.body.appendChild(mask);
    return mask;
  };

  // —— 审批列表页 ——
  var TABS = [
    { id: 'pending', label: '待我审批' },
    { id: 'mine', label: '我发起的' },
    { id: 'done', label: '已处理' }
  ];

  function listTable(rows, emptyHtml) {
    if (!rows.length) return emptyHtml;
    var h = '<table class="tbl"><thead><tr>' +
      '<th>报价单号</th><th>会员企业</th><th>空间</th><th class="num">整体折扣率</th>' +
      '<th class="num">成交总价</th><th>审批层级</th><th>提交时间</th><th>状态</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr' + (r.overtime ? ' class="changed-row"' : '') + '>';
      h += '<td><span class="rowlink" data-detail="' + esc(r.id) + '">' + esc(r.id) + '</span>' + (r.version ? ' <span class="sub">' + esc(r.version) + '</span>' : '') + '</td>';
      h += '<td>' + esc(r.company) + '<div class="sub">' + esc(r.spaceCode) + ' · ' + esc(r.term) + '</div></td>';
      h += '<td>' + esc(r.space) + '</td>';
      h += '<td class="num mono">' + pct(r.discountRate) + '</td>';
      h += '<td class="num mono">' + money(r.dealTotal) + '</td>';
      h += '<td>' + tierBadge(r) + '<div class="sub">' + esc(r.state || '') + '</div></td>';
      h += '<td class="mono">' + esc(r.submittedAt) + '<div class="sub">超时线 ' + esc(r.dueAt) + '</div></td>';
      h += '<td>' + statusBadge(r) + overtimeBadge(r) + '</td>';
      h += '</tr>';
    });
    h += '</tbody></table>';
    return h;
  };

  function emptyState(kind) {
    var titles = {
      empty: ['暂无待审批', '当前没有需要你处理的报价审批单。新提交的报价会按超出幅度自动路由到对应审批层级。'],
      loading: ['正在加载审批列表', '正在获取审批单数据，请稍候。'],
      error: ['审批列表加载失败', '无法获取审批列表数据，请检查网络后重试。']
    };
    var t = titles[kind];
    if (kind === 'loading') {
      var sk = '<div class="alert info"><div>正在获取审批单数据，请稍候…</div></div><div class="card"><div class="card-bd">';
      for (var i = 0; i < 5; i++) {
        sk += '<div class="sk-row"><div class="sk" style="width:120px"></div><div class="sk grow"></div><div class="sk" style="width:90px"></div><div class="sk" style="width:70px"></div></div>';
      }
      sk += '</div></div>';
      return sk;
    }
    if (kind === 'error') {
      return '<div class="card"><div class="card-bd"><div class="alert err"><div><b>加载失败</b><br>审批列表数据获取失败（错误码：APPROVAL_LIST_FETCH_FAILED）。请稍后重试，或联系平台管理员。</div></div>' +
        '<button class="btn primary" data-act="retry-list">重新加载</button></div></div>';
    }
    return '<div class="card"><div class="empty"><div class="art">无待办</div>' +
      '<h4>' + esc(t[0]) + '</h4><p>' + esc(t[1]) + '</p>' +
      '<button class="btn" data-act="goto-mine">查看我发起的</button>' +
      '</div></div>';
  };

  function renderList(query) {
    var role = query.role || state.role;
    var tab = query.tab || 'pending';
    state.role = role; state.tab = tab;
    var mode = query.mode || 'normal';
    var roleDef = null;
    M.roles.forEach(function (r) { if (r.id === role) roleDef = r; });
    var bucket = M.lists[role] || { pending: [], mine: [], done: [] };
    var rows = bucket[tab] || [];

    var h = '';
    h += '<div class="page-head"><h2>报价审批</h2><span class="path">路径：/sales/approvals（SL-APPROVAL）</span>';
    h += '<p class="desc">审批列表分「待我审批」「我发起的」「已处理」三个标签页。列表显示报价单号、会员企业、空间与租期、整体折扣率、成交总价、审批走到层级、提交时间与超时标记；点击报价单号进入审批详情。</p>';
    h += '<div class="tagrow"><span class="tag">当前登录：' + esc(roleDef ? roleDef.name : role) + '</span>';
    M.roles.forEach(function (r) {
      h += '<span class="tag" style="background:#f3f3f3;color:#4b5563;cursor:pointer" data-role="' + esc(r.id) + '">' + esc(r.name) + '</span>';
    });
    h += '</div></div>';

    h += '<div class="tabs">';
    TABS.forEach(function (t) {
      var cnt = (M.lists[role] && M.lists[role][t.id] || []).length;
      h += '<div class="tab' + (tab === t.id ? ' active' : '') + '" data-tab="' + t.id + '">' + esc(t.label) + '<span class="cnt">' + cnt + '</span></div>';
    });
    h += '</div>';

    if (mode === 'empty') {
      h += '<div class="card"><div class="card-hd"><h3>待我审批</h3><span class="hint">0 条</span></div><div class="card-bd">' + emptyState('empty') + '</div></div>';
      return h;
    }
    if (mode === 'loading') {
      h += '<div class="card"><div class="card-hd"><h3>' + esc((TABS.filter(function (t) { return t.id === tab; })[0] || {}).label) + '</h3><span class="hint">加载中</span></div><div class="card-bd">' + emptyState('loading') + '</div></div>';
      return h;
    }
    if (mode === 'error') {
      h += '<div class="card"><div class="card-hd"><h3>' + esc((TABS.filter(function (t) { return t.id === tab; })[0] || {}).label) + '</h3></div><div class="card-bd">' + emptyState('error') + '</div></div>';
      return h;
    }
    if (tab === 'pending' && !rows.length) {
      h += '<div class="card"><div class="card-hd"><h3>待我审批</h3><span class="hint">0 条</span></div><div class="card-bd">' + emptyState('empty') + '</div></div>';
      return h;
    }

    var tabLabel = (TABS.filter(function (t) { return t.id === tab; })[0] || {}).label;
    h += '<div class="card"><div class="card-hd"><h3>' + esc(tabLabel) + '</h3><span class="hint">' + rows.length + ' 条</span></div>';
    h += '<div class="card-bd">' + listTable(rows, '') + '</div></div>';
    return h;
  }

  global.APP = {
    esc: esc, qs: qs, parseHash: parseHash, state: state, toast: toast, modal: modal,
    renderShell: renderShell, renderList: renderList, money: money, pct: pct,
    statusBadge: statusBadge, overtimeBadge: overtimeBadge, tierBadge: tierBadge,
    TABS: TABS
  };
})(window);