/* boards.mjs — 原型画板清单（入口 hash / 截图文件名 / 必须命中的关键文案）。
   Stage i 蓝图 / 工单 2519。
   capture-evidence.mjs 按本清单逐张截图并做 DOM 断言。 */

export const BOARDS = [
  {
    id: '01-list-pending', file: 'board-01-list-pending.png',
    title: '审批列表 · 待我审批（运营总监视角）', ac: 'AC5/列表',
    hash: '#/sales/approvals?tab=pending&role=C-004',
    assertions: ['待我审批', '我发起的', '已处理', 'QT-2026-00423', 'QT-2026-00402', '整体折扣率', '成交总价', '审批至 运营总监']
  },
  {
    id: '02-list-mine', file: 'board-02-list-mine.png',
    title: '审批列表 · 我发起的（招商专员视角）', ac: 'AC5/列表',
    hash: '#/sales/approvals?tab=mine&role=A-107',
    assertions: ['我发起的', 'QT-2026-00417', 'V1 已驳回，可修改后提交 V2', '审批至 总经理']
  },
  {
    id: '03-list-done', file: 'board-03-list-done.png',
    title: '审批列表 · 已处理（运营总监视角）', ac: 'AC5/列表',
    hash: '#/sales/approvals?tab=done&role=C-004',
    assertions: ['已处理', 'QT-2026-00391', '已同意', '报价单已生效']
  },
  {
    id: '04-detail-supervisor', file: 'board-04-detail-supervisor.png',
    title: '审批详情 · 超出 0-5 个百分点 → 招商主管', ac: 'AC1',
    hash: '#/sales/approvals/QT-2026-00417',
    assertions: ['审批流程条', '发起人', '招商主管', '运营总监', '总经理', 'FLOWCHECK nodes=4 visible=4 readable=4', '本次审批不经过本层级', '报价摘要', '超权限明细', '目录总价', '成交总价', '整体折扣率', '审批至 招商主管', '同意', '驳回', '转交', '加签']
  },
  {
    id: '05-detail-director', file: 'board-05-detail-director.png',
    title: '审批详情 · 超出 5-10 个百分点 → 运营总监', ac: 'AC1',
    hash: '#/sales/approvals/QT-2026-00423',
    assertions: ['审批流程条', '发起人', '招商主管', '运营总监', '总经理', 'FLOWCHECK nodes=4 visible=4 readable=4', '本次审批不经过本层级', '超权限明细', '审批至 运营总监', '所需审批层级']
  },
  {
    id: '06-detail-gm', file: 'board-06-detail-gm.png',
    title: '审批详情 · 超出 10 个百分点以上 → 总经理', ac: 'AC1',
    hash: '#/sales/approvals/QT-2026-00438',
    assertions: ['审批流程条', '发起人', '招商主管', '运营总监', '总经理', 'FLOWCHECK nodes=4 visible=4 readable=4', '本次审批不经过本层级', '审批至 总经理']
  },
  {
    id: '07-reject-reason-required', file: 'board-07-reject-reason-required.png',
    title: '驳回弹窗 · 未填写原因不可提交（附录屏）', ac: 'AC2',
    hash: '#/sales/approvals/QT-2026-00417?modal=reject&demo=error',
    assertions: ['驳回报价审批', '驳回原因', '驳回原因必填，未填写无法提交', '提交驳回', '不可选：审批人不能是发起人本人']
  },
  {
    id: '08-version-diff', file: 'board-08-version-diff.png',
    title: '版本对比 · V1 与 V2 变化字段高亮', ac: 'AC3',
    hash: '#/sales/approvals/QT-2026-00417/versions',
    assertions: ['版本对比', 'V1', 'V2', '已变化', '未变化', '旧值', '新值', '驳回原因']
  },
  {
    id: '09-overtime', file: 'board-09-overtime.png',
    title: '超时标记 · 超过 48 小时未处理并提示已通知上级', ac: 'AC4',
    hash: '#/sales/approvals/QT-2026-00402',
    assertions: ['超时提醒', '超过 48 小时未处理', '已通知上级', '超时线']
  },
  {
    id: '10-empty-pending', file: 'board-10-empty-pending.png',
    title: '无待审批空态', ac: 'AC5',
    hash: '#/sales/approvals?tab=pending&role=B-012&mode=empty',
    assertions: ['暂无待审批', '当前没有需要你处理的报价审批单', '查看我发起的']
  },
  {
    id: '11-conflict', file: 'board-11-conflict.png',
    title: '审批已被他人处理的冲突提示', ac: 'AC5',
    hash: '#/sales/approvals/QT-2026-00436?mode=conflict',
    assertions: ['审批冲突', '已被他人处理', 'APPROVAL_ALREADY_HANDLED', '刷新列表']
  },
  {
    id: '12-submit-failed', file: 'board-12-submit-failed.png',
    title: '提交失败提示', ac: 'AC5',
    hash: '#/sales/approvals/QT-2026-00436?mode=submit-fail',
    assertions: ['提交失败', 'APPROVAL_SUBMIT_FAILED', '审批意见']
  },
  {
    id: '13-loading', file: 'board-13-loading.png',
    title: '加载骨架屏', ac: '范围要求',
    hash: '#/sales/approvals?tab=pending&role=C-004&mode=loading',
    assertions: ['加载中', '正在获取审批单数据']
  },
  {
    id: '14-error', file: 'board-14-error.png',
    title: '报错状态', ac: '范围要求',
    hash: '#/sales/approvals?tab=pending&role=C-004&mode=error',
    assertions: ['加载失败', 'APPROVAL_LIST_FETCH_FAILED', '重新加载']
  },
  {
    id: '15-effective-pdf', file: 'board-15-effective-pdf.png',
    title: '审批通过 · 报价单「已生效」并可导出 PDF', ac: '规则',
    hash: '#/sales/approvals/QT-2026-00391',
    assertions: ['已同意', '导出 PDF', '审批记录', '报价单状态更新为「已生效」']
  }
];

export default BOARDS;