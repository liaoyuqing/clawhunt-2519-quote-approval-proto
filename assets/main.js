/* main.js — 路由与交互绑定：审批列表 / 详情 / 版本对比 / 画板索引。
   Stage i 蓝图 / 工单 2519。 */
(function (global) {
  'use strict';

  var M = global.MOCK;
  var A = global.APP;
  var V = global.VIEWS;
  var V2 = global.VIEWS2;
  var esc = A.esc;

  function render() {
    var p = A.parseHash();
    var segs = p.segs;
    var q = p.query;
    var inner = '';

    if (segs[0] === 'boards') {
      inner = V2.renderBoards();
    } else if (segs[0] === 'sales' && segs[1] === 'approvals') {
      if (segs[3] === 'versions') {
        inner = V2.renderDiff();
      } else if (segs[2]) {
        inner = V.renderDetail(segs[2], q);
      } else {
        inner = A.renderList(q);
      }
    } else {
      inner = '<div class="card"><div class="card-bd"><div class="alert err"><div><b>页面不存在</b><br>未找到路径 /' + esc(segs.join('/')) + '。</div></div>' +
        '<button class="btn primary" data-act="goto-approvals">返回审批列表</button></div></div>';
    }

    document.getElementById('app').innerHTML = A.renderShell(inner);

    if (q.modal === 'reject') openRejectModal(segs[2], q.demo);
  }

  // —— 驳回弹窗（AC2：必须填写原因，未填写无法提交） ——
  function openRejectModal(quoteId, demo) {
    var q = M.quotes[quoteId] || M.quotes['QT-2026-00417'];
    var body = '';
    body += '<div class="alert warn"><div>驳回后报价单回到发起人「我发起的」，发起人可修改并重新提交（V1 → V2）。</div></div>';
    body += '<div class="field"><label><span class="req">*</span>驳回原因</label>' +
      '<textarea id="reject-reason" data-field="reject-reason" placeholder="请填写驳回原因"></textarea>' +
      '<div class="err-msg" id="reject-err" style="display:none">驳回原因必填，未填写无法提交</div></div>';
    body += '<div class="field"><label>快捷选择（原型示例文案）</label><div class="pick">';
    M.reasonPresets.forEach(function (r, i) {
      body += '<div class="row"><span>' + esc(r) + '</span><button class="btn" data-act="use-reason" data-idx="' + i + '">填入</button></div>';
    });
    body += '</div></div>';
    body += '<div class="field"><label>下一处理人</label><div class="pick">';
    body += '<div class="row disabled"><span>' + esc(q.starter) + '（发起人）</span><span class="sub">不可选：审批人不能是发起人本人</span></div>';
    body += '<div class="row"><span>招商专员 · A-108（同伴招商）</span><span class="sub">可接收</span></div>';
    body += '</div></div>';

    var mask = A.modal('驳回报价审批 · ' + q.id, body,
      '<button class="btn" data-act="close-modal">取消</button>' +
      '<button class="btn danger" id="reject-submit" data-act="reject-submit">提交驳回</button>');

    mask.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-act]');
      if (!t) return;
      var act = t.getAttribute('data-act');
      if (act === 'close-modal') { mask.remove(); return; }
      if (act === 'use-reason') {
        var ta = mask.querySelector('#reject-reason');
        ta.value = M.reasonPresets[parseInt(t.getAttribute('data-idx'), 10)] || '';
        ta.focus();
        return;
      }
      if (act === 'reject-submit') {
        var ta2 = mask.querySelector('#reject-reason');
        var err = mask.querySelector('#reject-err');
        if (!ta2.value.trim()) {
          err.style.display = 'block';
          ta2.style.borderColor = '#d54941';
          ta2.focus();
          return;
        }
        err.style.display = 'none';
        mask.remove();
        A.toast('驳回已提交，原因：' + ta2.value.trim().slice(0, 18) + '…（已通知发起人）');
      }
    });
    var ta0 = mask.querySelector('#reject-reason');
    if (demo === 'error') {
      var err0 = mask.querySelector('#reject-err');
      if (err0) err0.style.display = 'block';
      if (ta0) ta0.style.borderColor = '#d54941';
    }
    if (ta0) ta0.focus();
  }

  // —— 详情页操作 ——
  function pickApproverModal(q, title, okLabel, opts) {
    opts = opts || {};
    var body = '<div class="field"><label>' + esc(title) + '</label><div class="pick">';
    body += '<div class="row disabled"><span>' + esc(q.starter) + '（发起人）</span><span class="sub">不可选：审批人不能是发起人本人</span></div>';
    var people = opts.people || ['招商主管 · B-012', '运营总监 · C-004', '总经理 · D-001'];
    people.forEach(function (p) {
      body += '<div class="row"><span>' + esc(p) + '</span><span class="sub">可选择</span></div>';
    });
    body += '</div></div>';
    body += '<div class="field"><label>说明</label><textarea data-field="' + esc(opts.field || 'note') + '" placeholder="请填写说明（可选）"></textarea></div>';
    var mask = A.modal(title, body,
      '<button class="btn" data-act="close-modal">取消</button>' +
      '<button class="btn primary" data-act="confirm-pick">' + esc(okLabel) + '</button>');
    mask.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-act]');
      if (!t) return;
      var act = t.getAttribute('data-act');
      if (act === 'close-modal') { mask.remove(); return; }
      if (act === 'confirm-pick') { mask.remove(); A.toast(opts.toast || '操作已提交'); }
    });
  }

  function onAction(act, el, ev) {
    var p = A.parseHash();
    var segs = p.segs;
    var quoteId = segs[2] || 'QT-2026-00417';
    var q = M.quotes[quoteId] || M.quotes['QT-2026-00417'];

    switch (act) {
      case 'agree': {
        var ta = document.querySelector('[data-field="opinion"]');
        A.toast('已同意，报价单 ' + q.id + ' 状态更新为「已生效」，可导出 PDF');
        return;
      }
      case 'reject':
        openRejectModal(quoteId);
        return;
      case 'transfer':
        pickApproverModal(q, '转交给其他审批人', '确认转交', { toast: '已转交，等待新审批人处理', people: ['运营总监 · C-004', '总经理 · D-001'] });
        return;
      case 'countersign':
        pickApproverModal(q, '加签审批人', '确认加签', { toast: '已加签，新增审批人已收到待办', field: 'countersign-note', people: ['招商主管 · B-012', '运营总监 · C-004'] });
        return;
      case 'export-pdf':
        A.toast('已生成 PDF 报价单（原型演示，未真实导出文件）');
        return;
      case 'goto-diff':
        global.location.hash = '#/sales/approvals/' + quoteId + '/versions';
        return;
      case 'goto-detail':
        global.location.hash = '#/sales/approvals/' + quoteId;
        return;
      case 'submit-v2':
        A.toast('V2 已提交，重新进入审批流程（当前层级：招商主管）');
        return;
      case 'goto-approvals':
        global.location.hash = '#/sales/approvals?tab=pending&role=C-004';
        return;
      case 'goto-mine':
        global.location.hash = '#/sales/approvals?tab=mine&role=A-107';
        return;
      case 'retry-list':
        global.location.hash = '#/sales/approvals?tab=pending&role=C-004';
        A.toast('已重新加载');
        return;
      case 'conflict-refresh':
        global.location.hash = '#/sales/approvals?tab=pending&role=C-004';
        A.toast('列表已刷新，该审批已由他人处理');
        return;
      case 'conflict-back':
        global.location.hash = '#/sales/approvals?tab=pending&role=C-004';
        return;
      default:
        return;
    }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act], [data-detail], [data-tab], [data-role]');
    if (!t) return;
    if (t.hasAttribute('data-tab')) {
      var p = A.parseHash();
      var role = p.query.role || A.state.role;
      global.location.hash = '#/sales/approvals?tab=' + t.getAttribute('data-tab') + '&role=' + role;
      return;
    }
    if (t.hasAttribute('data-role')) {
      var p2 = A.parseHash();
      var tab = p2.query.tab || 'pending';
      global.location.hash = '#/sales/approvals?tab=' + tab + '&role=' + t.getAttribute('data-role');
      return;
    }
    if (t.hasAttribute('data-detail')) {
      var v = t.getAttribute('data-detail');
      if (v.charAt(0) === '#') { global.location.hash = v; }
      else { global.location.hash = '#/sales/approvals/' + v; }
      return;
    }
    if (t.hasAttribute('data-act')) {
      onAction(t.getAttribute('data-act'), t, ev);
    }
  });

  global.addEventListener('hashchange', render);
  render();

  // 暴露给自动化测试用的最小 API（原型自检脚本使用）。
  global.PROTO = {
    render: render,
    boards: V2.BOARDS,
    hash: function () { return global.location.hash; }
  };
})(window);