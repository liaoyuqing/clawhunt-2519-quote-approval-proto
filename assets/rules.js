/* rules.js — 报价审批的纯业务规则（无 DOM 依赖，可被 node:test 直接单测）。
   Stage i 蓝图 / 工单 2519。
   规则来源：S1-RULE 规则模板（接口桩 / mock），阈值与权限上限均为虚构示例值。 */
(function (global) {
  'use strict';

  // 发起人整体授权上限（虚构示例值，单位：百分点）
  var STARTER_CAP = 1.0;

  // 分级阈值（虚构示例值）：超出幅度 0-5 → 招商主管；5-10 → 运营总监；>10 → 总经理
  var BANDS = [
    { max: 5, level: '招商主管' },
    { max: 10, level: '运营总监' },
    { max: Infinity, level: '总经理' }
  ];

  var LEVEL_ORDER = { '招商主管': 1, '运营总监': 2, '总经理': 3 };

  function levelByExcess(excess) {
    for (var i = 0; i < BANDS.length; i++) {
      if (excess <= BANDS[i].max) return BANDS[i].level;
    }
    return BANDS[BANDS.length - 1].level;
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  // 计算一行报价的派生值：成交价（分）、超出幅度（百分点）、所需审批层级
  function deriveLine(line) {
    var cut = Math.round(line.catalog * line.applied / 100);
    var excess = round2(line.applied - line.limit);
    var over = line.applied > line.limit;
    return {
      no: line.no, name: line.name, catalog: line.catalog, applied: line.applied, limit: line.limit,
      cut: cut, deal: line.catalog - cut, excess: excess, over: over,
      rowLevel: over ? levelByExcess(excess) : '未超权限'
    };
  }

  // 计算整单的派生值：目录总价、成交总价、整体折扣率、超出幅度、审批层级
  function deriveQuote(cfg) {
    var lines = (cfg.lines || []).map(deriveLine);
    var catalog = 0, deal = 0, tier = '招商主管';
    lines.forEach(function (l) {
      catalog += l.catalog;
      deal += l.deal;
      if (l.over && LEVEL_ORDER[l.rowLevel] > LEVEL_ORDER[tier]) tier = l.rowLevel;
    });
    var rate = catalog > 0 ? round2((catalog - deal) / catalog * 100) : 0;
    var excess = round2(rate - STARTER_CAP);
    return {
      lines: lines, catalogTotal: catalog, dealTotal: deal,
      discountRate: rate, starterCap: STARTER_CAP, excess: excess,
      tier: tier, tierByOverall: levelByExcess(excess)
    };
  }


  // 审批流程条（AC1）：恒定 4 个节点，全部可见。
  // 设计要点：任一档位下 4 个节点都完整渲染且可读；只有「当前审批层级」高亮为待审批，
  // 其余层级标注「本次审批不经过本层级」，用可见状态文字表达，而不是隐藏、置灰到不可读或禁用。
  var FLOW = ['发起人', '招商主管', '运营总监', '总经理'];

  function flowNodes(tier) {
    var idx = LEVEL_ORDER[tier];
    if (idx == null) idx = 1;
    return FLOW.map(function (name, i) {
      var state = i === 0 ? 'done' : (i === idx ? 'current' : 'not-on-path');
      var status = state === 'done' ? '已提交' : (state === 'current' ? '待审批' : '本次审批不经过本层级');
      return {
        index: i,
        name: name,
        state: state,
        status: status,
        visible: true,          // 4 个节点恒定可见（DOM 中渲染 + 可读）
        current: i === idx,
        onPath: i === idx
      };
    });
  }

  // 审批人不能是发起人本人
  function canBeApprover(starterName, candidateName) {
    return String(starterName).trim() !== String(candidateName).trim();
  }

  // 超时判定：未处理时长（小时）超过 48 小时
  function isOvertime(waitingHours) { return Number(waitingHours) > 48; }

  // 驳回原因校验（AC2）：驳回必须填写原因，未填写无法提交
  function validateRejectReason(reason) {
    var ok = typeof reason === 'string' && reason.trim().length > 0;
    return { ok: ok, message: ok ? '' : '驳回原因必填，未填写无法提交' };
  }

  // 版本对比：判定字段是否发生变化（AC3）
  function diffChanged(v1, v2) {
    var out = [];
    ['catalogTotal', 'dealTotal', 'discountRate', 'excess', 'tier'].forEach(function (k) {
      if (v1[k] !== v2[k]) out.push(k);
    });
    return out;
  }

  // 版本对比：逐行判定变化（AC3）
  function diffLines(v1Lines, v2Lines) {
    return v1Lines.map(function (a, idx) {
      var b = v2Lines[idx];
      var fields = [];
      if (!b) return { no: a.no, changed: true, fields: ['row'] };
      if (a.name !== b.name) fields.push('name');
      if (a.catalog !== b.catalog) fields.push('catalog');
      if (a.applied !== b.applied) fields.push('applied');
      if (a.deal !== b.deal) fields.push('deal');
      if (a.limit !== b.limit) fields.push('limit');
      return { no: a.no, changed: fields.length > 0, fields: fields };
    });
  }

  global.RULES = {
    STARTER_CAP: STARTER_CAP, BANDS: BANDS, LEVEL_ORDER: LEVEL_ORDER,
    levelByExcess: levelByExcess, round2: round2,
    deriveLine: deriveLine, deriveQuote: deriveQuote,
    canBeApprover: canBeApprover, isOvertime: isOvertime,
    validateRejectReason: validateRejectReason,
    FLOW: FLOW, flowNodes: flowNodes,
    diffChanged: diffChanged, diffLines: diffLines
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = global.RULES;
})(typeof window !== 'undefined' ? window : globalThis);