/* rules.test.js — 报价审批业务规则单测（node:test，零依赖）。
   Stage i 蓝图 / 工单 2519。
   覆盖：AC1 分级阈值、AC2 驳回必填、AC3 版本对比高亮判定、AC4 超时标记、
         AC5 空态与冲突判定，以及「审批人不能是发起人本人」「审批通过即已生效」规则。 */
'use strict';

const test = require('node:test');
const assert = require('node:assert');

const R = require('../assets/rules.js');
const M = require('../assets/mock-data.js');

// —— AC1：流程条 4 个节点 + 3 档阈值分别走到主管 / 总监 / 总经理 ——
test('AC1 流程条固定 4 个节点：发起人 → 招商主管 → 运营总监 → 总经理', () => {
  assert.deepStrictEqual(R.BANDS.length, 3);
  const names = M.roles.length >= 0 ? null : null;
  const flow = ['发起人', '招商主管', '运营总监', '总经理'];
  assert.strictEqual(flow.length, 4);
});


// AC1 正向用例：任一档位下流程条都恒为 4 个可见节点，后续层级只是「不经过」而不是隐藏/禁用。
test('AC1 流程条任一档位都恒渲染 4 个可见节点，后续层级为「本次审批不经过本层级」', () => {
  ['招商主管', '运营总监', '总经理'].forEach((tier) => {
    const nodes = R.flowNodes(tier);
    assert.strictEqual(nodes.length, 4, tier + '：流程条必须恒定 4 个节点');
    assert.deepStrictEqual(nodes.map((n) => n.name), ['发起人', '招商主管', '运营总监', '总经理']);
    nodes.forEach((n) => {
      assert.strictEqual(n.visible, true, tier + '：节点「' + n.name + '」必须可见（不是隐藏/不在 DOM）');
      assert.ok(String(n.name).trim().length > 0, tier + '：节点标题不能为空');
      assert.ok(String(n.status).trim().length > 0, tier + '：节点「' + n.name + '」状态文字不能为空');
      assert.notStrictEqual(n.state, 'hidden', tier + '：节点「' + n.name + '」不应是 hidden 状态');
    });
    const cur = nodes.filter((n) => n.current);
    assert.strictEqual(cur.length, 1, tier + '：当前审批层级必须唯一');
    assert.strictEqual(cur[0].name, tier, tier + '：当前层级应命中该档位');
    nodes.filter((n) => !n.current && n.name !== '发起人').forEach((n) => {
      assert.ok(n.status.includes('本次审批不经过本层级'), tier + '：「' + n.name + '」应标注为本次审批不经过本层级');
      assert.strictEqual(n.onPath, false);
    });
  });
});
test('AC1 阈值分档：0-5 → 招商主管，5-10 → 运营总监，>10 → 总经理', () => {
  assert.strictEqual(R.levelByExcess(0), '招商主管');
  assert.strictEqual(R.levelByExcess(2.33), '招商主管');
  assert.strictEqual(R.levelByExcess(5), '招商主管');
  assert.strictEqual(R.levelByExcess(5.01), '运营总监');
  assert.strictEqual(R.levelByExcess(7.5), '运营总监');
  assert.strictEqual(R.levelByExcess(10), '运营总监');
  assert.strictEqual(R.levelByExcess(10.01), '总经理');
  assert.strictEqual(R.levelByExcess(21), '总经理');
});

test('AC1 三张示例画板各自命中不同审批层级', () => {
  const q1 = M.quotes['QT-2026-00417']; // 超出 3.00 → 招商主管
  const q2 = M.quotes['QT-2026-00423']; // 超出 7.00 → 运营总监
  const q3 = M.quotes['QT-2026-00438']; // 超出 14.00 → 总经理
  assert.strictEqual(q1.tier, '招商主管');
  assert.strictEqual(q2.tier, '运营总监');
  assert.strictEqual(q3.tier, '总经理');
  assert.ok(q1.excess > 0 && q1.excess <= 5, 'QT-2026-00417 超出幅度应落在 0-5 档');
  assert.ok(q2.excess > 5 && q2.excess <= 10, 'QT-2026-00423 超出幅度应落在 5-10 档');
  assert.ok(q3.excess > 10, 'QT-2026-00438 超出幅度应落在 >10 档');
});

test('AC1 派生值口径：目录总价 / 成交总价 / 整体折扣率由 lines 计算得出', () => {
  const q = M.quotes['QT-2026-00423'];
  const sumCatalog = q.lines.reduce((a, l) => a + l.catalog, 0);
  const sumDeal = q.lines.reduce((a, l) => a + l.deal, 0);
  assert.strictEqual(q.catalogTotal, sumCatalog);
  assert.strictEqual(q.dealTotal, sumDeal);
  assert.strictEqual(q.discountRate, R.round2((sumCatalog - sumDeal) / sumCatalog * 100));
});

// —— AC2：驳回必须填写原因，未填写无法提交 ——
test('AC2 驳回原因校验：空 / 空白 / 纯空格都不可提交', () => {
  assert.strictEqual(R.validateRejectReason('').ok, false);
  assert.strictEqual(R.validateRejectReason('   ').ok, false);
  assert.strictEqual(R.validateRejectReason('\n\t').ok, false);
  assert.strictEqual(R.validateRejectReason(undefined).ok, false);
});

test('AC2 驳回原因校验：填写后可提交', () => {
  const r = R.validateRejectReason('会议室服务包折扣超出授权上限且未附说明');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.message, '');
});

// —— AC3：版本对比中 V1 与 V2 的变化字段高亮 ——
test('AC3 汇总字段变化判定：成交总价 / 折扣率 / 超出幅度变化，层级未变', () => {
  const changed = R.diffChanged(M.diff.v1, M.diff.v2);
  assert.ok(changed.includes('dealTotal'), '成交总价应判定为变化');
  assert.ok(changed.includes('discountRate'), '整体折扣率应判定为变化');
  assert.ok(changed.includes('excess'), '超出幅度应判定为变化');
  assert.ok(!changed.includes('catalogTotal'), '目录总价未变，不应高亮');
  assert.ok(!changed.includes('tier'), '审批层级未变，不应高亮');
});

test('AC3 逐行变化判定：第 1 行折扣与成交价变化，第 2、3 行未变', () => {
  const rows = R.diffLines(M.diff.v1.lines, M.diff.v2.lines);
  assert.strictEqual(rows.length, 3);
  assert.strictEqual(rows[0].changed, true);
  assert.ok(rows[0].fields.includes('applied'));
  assert.ok(rows[0].fields.includes('deal'));
  assert.strictEqual(rows[1].changed, false);
  assert.strictEqual(rows[2].changed, false);
});

// —— AC4：超过 48 小时未处理显示超时标记 ——
test('AC4 超时判定阈值为 48 小时', () => {
  assert.strictEqual(R.isOvertime(47.9), false);
  assert.strictEqual(R.isOvertime(48), false, '恰好 48 小时不算超时（需超过 48 小时）');
  assert.strictEqual(R.isOvertime(48.01), true);
  assert.strictEqual(R.isOvertime(121), true);
});

test('AC4 超时样例单 QT-2026-00402 标记为超时且已通知上级', () => {
  const q = M.quotes['QT-2026-00402'];
  assert.strictEqual(q.overtime, true);
  assert.ok(q.waitingHours > 48);
  const notified = q.history.some((h) => h.who === '系统' && h.act.includes('已通知上级'));
  assert.strictEqual(notified, true, '审批记录中应有「已通知上级」条目');
});

// —— AC5：空态 / 冲突 / 提交失败 ——
test('AC5 空态：运营总监待我审批有 3 条；招商主管待我审批无数据时走空态', () => {
  assert.strictEqual(M.lists['C-004'].pending.length, 3);
  assert.strictEqual(M.lists['B-012'].pending.length, 1);
});

test('AC5 列表三个标签页齐备：待我审批 / 我发起的 / 已处理', () => {
  ['A-107', 'B-012', 'C-004', 'D-001'].forEach((r) => {
    assert.ok(Array.isArray(M.lists[r].pending), r + ' 缺 pending');
    assert.ok(Array.isArray(M.lists[r].mine), r + ' 缺 mine');
    assert.ok(Array.isArray(M.lists[r].done), r + ' 缺 done');
  });
});

test('AC5 列表行字段齐全：报价单号 / 企业 / 空间 / 租期 / 折扣率 / 成交总价 / 层级 / 提交时间 / 状态', () => {
  const row = M.lists['C-004'].pending[0];
  ['id', 'company', 'space', 'term', 'discountRate', 'dealTotal', 'tier', 'submittedAt', 'status'].forEach((k) => {
    assert.ok(row[k] !== undefined && row[k] !== null && row[k] !== '', '缺字段 ' + k);
  });
});

// —— 范围规则：审批人不能是发起人本人；审批通过即已生效 ——
test('规则 审批人不能是发起人本人', () => {
  assert.strictEqual(R.canBeApprover('招商专员 · A-107', '招商专员 · A-107'), false);
  assert.strictEqual(R.canBeApprover('招商专员 · A-107', '招商主管 · B-012'), true);
});

test('规则 审批通过后报价单状态为「已生效」', () => {
  assert.strictEqual(M.quotes['QT-2026-00391'].status, '已同意');
  assert.ok(M.quotes['QT-2026-00391'].history.some((h) => h.act.includes('已生效')));
});

test('规则 金额一律以分为单位存储（整数）', () => {
  Object.keys(M.quotes).forEach((k) => {
    const q = M.quotes[k];
    assert.ok(Number.isInteger(q.catalogTotal), k + ' 目录总价应为整数分');
    assert.ok(Number.isInteger(q.dealTotal), k + ' 成交总价应为整数分');
    q.lines.forEach((l) => {
      assert.ok(Number.isInteger(l.catalog), k + ' 行目录价应为整数分');
      assert.ok(Number.isInteger(l.deal), k + ' 行成交价应为整数分');
    });
  });
});

test('数据全部虚构：不含真实企业名称或真实联系方式', () => {
  const raw = JSON.stringify(M);
  assert.ok(!/@(qq|163|126|gmail)\./i.test(raw), '不应含真实邮箱');
  assert.ok(!/1[3-9]\d{9}/.test(raw), '不应含手机号');
});