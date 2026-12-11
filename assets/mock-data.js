/* mock-data.js — 报价审批可点击原型的全部虚构测试数据与接口桩（Stage i 蓝图 / 工单 2519）。
   数据规则：企业、空间、账号、金额、时间全部虚构，不含任何真实企业或个人信息。
   金额一律以「分」存整数，展示层再除以 100 并格式化。
   派生值（成交价、超出幅度、审批层级）统一由 assets/rules.js 计算，避免两处口径不一致。 */
(function (global) {
  'use strict';

  var R = global.RULES;

  var NOW = '2026-12-11 10:10';

  var THRESHOLD = {
    note: '分级阈值为虚构示例值：超出幅度 0-5 个百分点到招商主管，5-10 个百分点到运营总监，10 个百分点以上到总经理。',
    bands: R.BANDS.map(function (b) {
      return { max: b.max, level: b.level, label: b.max === Infinity ? '10 个百分点以上' : '0-' + b.max + ' 个百分点' };
    })
  };

  function fmtMoney(cents) {
    var v = (cents / 100).toFixed(2);
    var parts = v.split('.');
    return '¥' + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + parts[1];
  }

  function fmtPct(p) {
    return (Math.round(p * 100) / 100).toFixed(2) + '%';
  }

  var STARTER_CAP = R.STARTER_CAP;

  function buildQuote(cfg) {
    var d = R.deriveQuote(cfg);
    return {
      id: cfg.id, company: cfg.company, companyCode: cfg.companyCode,
      space: cfg.space, spaceCode: cfg.spaceCode,
      term: cfg.term, months: cfg.months,
      lines: d.lines,
      catalogTotal: d.catalogTotal, dealTotal: d.dealTotal,
      discountRate: d.discountRate, starterCap: d.starterCap, excess: d.excess,
      tier: d.tier, tierByOverall: d.tierByOverall,
      starter: cfg.starter, starterRole: cfg.starterRole,
      approver: cfg.approver,
      submittedAt: cfg.submittedAt, dueAt: cfg.dueAt,
      waitingHours: cfg.waitingHours, overtime: !!cfg.overtime,
      status: cfg.status, version: cfg.version, versionNote: cfg.versionNote || '',
      history: cfg.history || [],
      tenant: '会员空间平台（示例租户）'
    };
  }

  var quotes = {};

  quotes['QT-2026-00417'] = buildQuote({
    id: 'QT-2026-00417',
    company: '潮汐智造（虚构）',
    companyCode: 'MEM-0073',
    space: 'A 座 3 层 302 联合办公舱',
    spaceCode: 'SP-A302',
    term: '2026-01-01 ~ 2028-12-31',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '招商主管 · B-012',
    submittedAt: '2026-12-09 09:24',
    dueAt: '2026-12-11 09:24',
    waitingHours: 48.8,
    status: '审批中',
    version: 'V2',
    versionNote: 'V1 被招商主管驳回后修改重提：联合工位租赁成交价下调 ¥2,000.00。',
    lines: [
      { no: 1, name: '联合工位租赁（120 ㎡ × 36 个月）', catalog: 10000000, applied: 6.0, limit: 1.0 },
      { no: 2, name: '会议室服务包（80 小时/年 × 3 年）', catalog: 12000000, applied: 5.0, limit: 1.0 },
      { no: 3, name: '企业服务年费（3 年）', catalog: 8000000, applied: 0.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-09 09:24', who: '招商专员 · A-107', act: '提交报价申请（V1）' },
      { at: '2026-12-09 15:02', who: '招商主管 · B-012', act: '驳回：会议室服务包折扣超出授权上限且未附说明' },
      { at: '2026-12-09 16:48', who: '招商专员 · A-107', act: '修改后重新提交（V2）' }
    ]
  });

  quotes['QT-2026-00423'] = buildQuote({
    id: 'QT-2026-00423',
    company: '木棉文创（虚构）',
    companyCode: 'MEM-0081',
    space: 'B 座 12 层 1201 独立套间',
    spaceCode: 'SP-B1201',
    term: '2026-04-01 ~ 2029-03-31',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '运营总监 · C-004',
    submittedAt: '2026-12-11 08:05',
    dueAt: '2026-12-13 08:05',
    waitingHours: 2.1,
    status: '审批中',
    version: 'V1',
    lines: [
      { no: 1, name: '空间租赁与配套服务打包（3 年）', catalog: 20000000, applied: 9.0, limit: 1.0 },
      { no: 2, name: '会议室服务包（120 小时/年 × 3 年）', catalog: 15000000, applied: 8.0, limit: 1.0 },
      { no: 3, name: '企业服务年费（3 年）', catalog: 10000000, applied: 6.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-11 08:05', who: '招商专员 · A-107', act: '提交报价申请（V1）' }
    ]
  });

  quotes['QT-2026-00436'] = buildQuote({
    id: 'QT-2026-00436',
    company: '沧浪教育（虚构）',
    companyCode: 'MEM-0088',
    space: 'E 座 2 层 209 路演厅',
    spaceCode: 'SP-E209',
    term: '2026-02-01 ~ 2029-01-31',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '运营总监 · C-004',
    submittedAt: '2026-12-10 16:40',
    dueAt: '2026-12-12 16:40',
    waitingHours: 17.5,
    status: '审批中',
    version: 'V1',
    lines: [
      { no: 1, name: '路演厅租赁（120 场/年 × 3 年）', catalog: 12000000, applied: 7.0, limit: 1.0 },
      { no: 2, name: '活动支持与设备服务（3 年）', catalog: 12000000, applied: 8.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-10 16:40', who: '招商专员 · A-107', act: '提交报价申请（V1）' }
    ]
  });

  quotes['QT-2026-00438'] = buildQuote({
    id: 'QT-2026-00438',
    company: '青屿生物（虚构）',
    companyCode: 'MEM-0096',
    space: 'C 座 2 层 205 共享实验室',
    spaceCode: 'SP-C205',
    term: '2026-01-01 ~ 2030-12-31',
    months: 60,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '总经理 · D-001',
    submittedAt: '2026-12-10 11:30',
    dueAt: '2026-12-12 11:30',
    waitingHours: 22.7,
    status: '审批中',
    version: 'V1',
    lines: [
      { no: 1, name: '独立实验室 5 年使用权与基础服务', catalog: 30000000, applied: 21.0, limit: 1.0 },
      { no: 2, name: '设备共享与维护服务（5 年）', catalog: 20000000, applied: 13.5, limit: 1.0 },
      { no: 3, name: '企业服务年费（5 年）', catalog: 10000000, applied: 0.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-10 11:30', who: '招商专员 · A-107', act: '提交报价申请（V1）' }
    ]
  });

  quotes['QT-2026-00402'] = buildQuote({
    id: 'QT-2026-00402',
    company: '竹里文旅（虚构）',
    companyCode: 'MEM-0064',
    space: 'D 座 5 层 508 共享会议区',
    spaceCode: 'SP-D508',
    term: '2026-03-01 ~ 2029-02-28',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '运营总监 · C-004',
    submittedAt: '2026-12-06 08:10',
    dueAt: '2026-12-08 08:10',
    waitingHours: 121.0,
    overtime: true,
    status: '审批中',
    version: 'V1',
    lines: [
      { no: 1, name: '共享会议区打包年费（3 年）', catalog: 20000000, applied: 10.0, limit: 1.0 },
      { no: 2, name: '会务支持服务（3 年）', catalog: 5000000, applied: 10.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-06 08:10', who: '招商专员 · A-107', act: '提交报价申请（V1）' },
      { at: '2026-12-09 08:10', who: '系统', act: '超过 48 小时未处理，已通知上级（运营总监 · C-004 的上级：总经理 · D-001）' }
    ]
  });

  quotes['QT-2026-00391'] = buildQuote({
    id: 'QT-2026-00391',
    company: '白屿家居（虚构）',
    companyCode: 'MEM-0055',
    space: 'A 座 4 层 401 独立办公室',
    spaceCode: 'SP-A401',
    term: '2025-11-01 ~ 2028-10-31',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '运营总监 · C-004',
    submittedAt: '2026-12-10 14:50',
    dueAt: '2026-12-12 14:50',
    waitingHours: 19.3,
    status: '已同意',
    version: 'V1',
    lines: [
      { no: 1, name: '独立办公室 3 年使用权', catalog: 20000000, applied: 8.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-10 14:50', who: '招商专员 · A-107', act: '提交报价申请（V1）' },
      { at: '2026-12-10 15:22', who: '运营总监 · C-004', act: '同意，报价单状态更新为「已生效」' }
    ]
  });

  quotes['QT-2026-00377'] = buildQuote({
    id: 'QT-2026-00377',
    company: '河图设计（虚构）',
    companyCode: 'MEM-0049',
    space: 'B 座 6 层 602 工作室',
    spaceCode: 'SP-B602',
    term: '2026-01-01 ~ 2028-12-31',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '运营总监 · C-004',
    submittedAt: '2026-12-09 10:41',
    dueAt: '2026-12-11 10:41',
    waitingHours: 23.5,
    status: '已驳回',
    version: 'V1',
    lines: [
      { no: 1, name: '工作室租赁（3 年）', catalog: 15000000, applied: 7.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-09 10:41', who: '招商专员 · A-107', act: '提交报价申请（V1）' },
      { at: '2026-12-09 11:07', who: '运营总监 · C-004', act: '驳回：折扣超出授权上限且缺少资源折让说明' }
    ]
  });

  quotes['QT-2026-00355'] = buildQuote({
    id: 'QT-2026-00355',
    company: '拾光文化（虚构）',
    companyCode: 'MEM-0031',
    space: 'D 座 9 层 901 共享办公区',
    spaceCode: 'SP-D901',
    term: '2025-10-01 ~ 2028-09-30',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '招商主管 · B-012',
    submittedAt: '2026-12-08 16:20',
    dueAt: '2026-12-10 16:20',
    waitingHours: 27.8,
    status: '已转交',
    version: 'V1',
    lines: [
      { no: 1, name: '共享办公区席位包（3 年）', catalog: 12000000, applied: 4.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-08 16:20', who: '招商专员 · A-107', act: '提交报价申请（V1）' },
      { at: '2026-12-08 17:40', who: '招商主管 · B-012', act: '转交至 运营总监 · C-004' }
    ]
  });

  quotes['QT-2026-00360'] = buildQuote({
    id: 'QT-2026-00360',
    company: '澜光传媒（虚构）',
    companyCode: 'MEM-0036',
    space: 'A 座 7 层 702 独立办公室',
    spaceCode: 'SP-A702',
    term: '2025-12-01 ~ 2028-11-30',
    months: 36,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '招商主管 · B-012',
    submittedAt: '2026-12-07 09:50',
    dueAt: '2026-12-09 09:50',
    waitingHours: 24.3,
    status: '已同意',
    version: 'V1',
    lines: [
      { no: 1, name: '独立办公室 3 年使用权', catalog: 10000000, applied: 3.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-07 09:50', who: '招商专员 · A-107', act: '提交报价申请（V1）' },
      { at: '2026-12-07 10:12', who: '招商主管 · B-012', act: '同意，报价单状态更新为「已生效」' }
    ]
  });

  quotes['QT-2026-00388'] = buildQuote({
    id: 'QT-2026-00388',
    company: '星野文旅（虚构）',
    companyCode: 'MEM-0044',
    space: 'E 座 11 层 1101 独立套间',
    spaceCode: 'SP-E1101',
    term: '2026-05-01 ~ 2031-04-30',
    months: 60,
    starter: '招商专员 · A-107',
    starterRole: '招商专员',
    approver: '总经理 · D-001',
    submittedAt: '2026-12-09 08:40',
    dueAt: '2026-12-11 08:40',
    waitingHours: 25.5,
    status: '已同意',
    version: 'V1',
    lines: [
      { no: 1, name: '独立套间 5 年使用权', catalog: 25000000, applied: 12.0, limit: 1.0 }
    ],
    history: [
      { at: '2026-12-09 08:40', who: '招商专员 · A-107', act: '提交报价申请（V1）' },
      { at: '2026-12-09 09:15', who: '总经理 · D-001', act: '同意，报价单状态更新为「已生效」' }
    ]
  });

  var roles = [
    { id: 'A-107', name: '招商专员 · A-107', role: '招商专员' },
    { id: 'B-012', name: '招商主管 · B-012', role: '招商主管' },
    { id: 'C-004', name: '运营总监 · C-004', role: '运营总监' },
    { id: 'D-001', name: '总经理 · D-001', role: '总经理' }
  ];

  function listRow(q, extra) {
    var o = {
      id: q.id, company: q.company, space: q.space, spaceCode: q.spaceCode, term: q.term, months: q.months,
      discountRate: q.discountRate, dealTotal: q.dealTotal, tier: q.tier,
      submittedAt: q.submittedAt, dueAt: q.dueAt, waitingHours: q.waitingHours,
      overtime: q.overtime, status: q.status, version: q.version, starter: q.starter
    };
    if (extra) { Object.keys(extra).forEach(function (k) { o[k] = extra[k]; }); }
    return o;
  }

  var lists = {
    'A-107': {
      pending: [],
      mine: [
        listRow(quotes['QT-2026-00417'], { state: 'V1 已驳回，可修改后提交 V2' }),
        listRow(quotes['QT-2026-00423'], { state: '审批中 · 运营总监' }),
        listRow(quotes['QT-2026-00438'], { state: '审批中 · 总经理' })
      ],
      done: [
        listRow(quotes['QT-2026-00360'], { state: '已同意 · 报价单已生效' }),
        listRow(quotes['QT-2026-00355'], { state: '审批中 · 已转交运营总监' })
      ]
    },
    'B-012': {
      pending: [ listRow(quotes['QT-2026-00417'], { state: '待招商主管审批' }) ],
      mine: [],
      done: [
        listRow(quotes['QT-2026-00377'], { state: '已驳回' }),
        listRow(quotes['QT-2026-00391'], { state: '已同意 · 报价单已生效' })
      ]
    },
    'C-004': {
      pending: [
        listRow(quotes['QT-2026-00423'], { state: '待运营总监审批' }),
        listRow(quotes['QT-2026-00402'], { state: '待运营总监审批（已超时）' }),
        listRow(quotes['QT-2026-00436'], { state: '待运营总监审批' })
      ],
      mine: [],
      done: [
        listRow(quotes['QT-2026-00391'], { state: '已同意 · 报价单已生效' }),
        listRow(quotes['QT-2026-00355'], { state: '已转交' })
      ]
    },
    'D-001': {
      pending: [ listRow(quotes['QT-2026-00438'], { state: '待总经理审批' }) ],
      mine: [],
      done: [ listRow(quotes['QT-2026-00388'], { state: '已同意 · 报价单已生效' }) ]
    }
  };

  // 版本对比用数据：QT-2026-00417 的 V1（被驳回）与 V2（重提）。
  var diff = {
    quoteId: 'QT-2026-00417',
    company: quotes['QT-2026-00417'].company,
    space: quotes['QT-2026-00417'].space,
    v1: {
      version: 'V1', submittedAt: '2026-12-09 09:24', by: '招商专员 · A-107',
      catalogTotal: 30000000, dealTotal: 29000000, discountRate: 3.33, excess: 2.33,
      tier: '招商主管', status: '已驳回',
      lines: [
        { no: 1, name: '联合工位租赁（120 ㎡ × 36 个月）', catalog: 10000000, applied: 4.0, limit: 1.0, deal: 9600000 },
        { no: 2, name: '会议室服务包（80 小时/年 × 3 年）', catalog: 12000000, applied: 5.0, limit: 1.0, deal: 11400000 },
        { no: 3, name: '企业服务年费（3 年）', catalog: 8000000, applied: 0.0, limit: 1.0, deal: 8000000 }
      ]
    },
    v2: {
      version: 'V2', submittedAt: '2026-12-09 16:48', by: '招商专员 · A-107',
      catalogTotal: 30000000, dealTotal: 28800000, discountRate: 4.0, excess: 3.0,
      tier: '招商主管', status: '审批中',
      lines: [
        { no: 1, name: '联合工位租赁（120 ㎡ × 36 个月）', catalog: 10000000, applied: 6.0, limit: 1.0, deal: 9400000 },
        { no: 2, name: '会议室服务包（80 小时/年 × 3 年）', catalog: 12000000, applied: 5.0, limit: 1.0, deal: 11400000 },
        { no: 3, name: '企业服务年费（3 年）', catalog: 8000000, applied: 0.0, limit: 1.0, deal: 8000000 }
      ]
    },
    rejectReason: '会议室服务包折扣超出授权上限且未附资源折让说明，请调整或补充说明后重提。'
  };

  var reasonPresets = [
    '会议室服务包折扣超出授权上限且未附资源折让说明，请调整或补充说明后重提。',
    '成交总价低于该空间同期最低成交价，需补充说明资源折让依据。'
  ];

  global.MOCK = {
    NOW: NOW, THRESHOLD: THRESHOLD, STARTER_CAP: STARTER_CAP,
    quotes: quotes, lists: lists, roles: roles, diff: diff, reasonPresets: reasonPresets,
    fmtMoney: fmtMoney, fmtPct: fmtPct,
    levelByExcess: R.levelByExcess
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = global.MOCK;
})(typeof window !== 'undefined' ? window : globalThis);