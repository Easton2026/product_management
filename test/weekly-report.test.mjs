import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const window = { React: {}, KorinI18n: { isZh: () => true } }
for (const name of ['weekly-release-brief', 'weekly-report']) {
  runInNewContext(readFileSync(new URL('../web/src/components/' + name + '.js', import.meta.url), 'utf8'), { window })
}
const { overview, agenda, buildTaskGroups } = window.KorinReport
const { groupReleases } = window.KorinWeeklyBrief
const next = { weekStart: '2026-12-28', weekEnd: '2027-01-03' }

test('headline counts distinct specs and coordination notes across releases', () => {
  const first = { itemId: 1, versionNo: 'V1', title: '接口', status: '验收中', blockers: ['等待确认'] }
  const groups = groupReleases({ launchedOrReady: [first], inProgress: [first, { ...first, itemId: 2, versionNo: 'V2' }] })
  const summary = overview(groups, { otherAffairs: [] }, '等待确认', 'at_risk')
  assert.equal(summary.title, '2 条需求验收中，1 项需协调')
  assert.equal(summary.issues.get('等待确认').length, 2)
  assert.equal(summary.versions, 2)
})

test('a mixed release never inherits a single spec status and missing history has no fictitious progress', () => {
  const groups = groupReleases({inProgress: [{ itemId: 1, status: '测试中' }, { itemId: 2, status: '已上线' }]})
  assert.equal(overview(groups, {otherAffairs: []}).title, '本周跟进 2 条需求')
  assert.equal(overview([], {otherAffairs: []}).info.length, 0)
  assert.equal(overview([], {otherAffairs: [], completedAffairs:[{}]}, '', 'blocked').title, '本周完成 1 项任务，进度受阻')
})

test('agenda sorts all releases and tasks by date ascending, still groups tasks by parent (including via subtasks), and keeps subtasks by deadline desc', () => {
  const specs = [
    { itemId: 1, versionNo: 'V1', launchDate: '2027-01-03', acceptanceDate: '2026-12-30' },
    { itemId: 2, versionNo: 'V1', launchDate: '2027-01-03', acceptanceDate: '2026-12-27' },
    { itemId: 3, title: '独立需求', acceptanceDate: '2026-12-31' },
    { itemId: 4, versionNo: 'V2', dispatchDate: '2026-12-29' },
    { itemId: 'ver_empty', versionOnly: true, versionNo: 'V3', dispatchDate: '2026-12-30' }
  ]
  const tasks = [
    { id: 't1', title: '常规独立任务', deadline: '2026-12-28', quadrant: 'not_urgent_not_important' },
    { id: 't2', title: '紧急独立任务', deadline: '2027-01-02', quadrant: 'urgent_important' },
    { id: 'p1', title: '主任务', deadline: '2027-01-20', quadrant: 'important_not_urgent' },
    { id: 'c1', title: '子任务早', parentId: 'p1', parentTitle: '主任务', deadline: '2026-12-29', quadrant: 'important_not_urgent' },
    { id: 'c2', title: '子任务晚', parentId: 'p1', parentTitle: '主任务', deadline: '2027-01-03', quadrant: 'important_not_urgent' },
    { id: 'c3', title: '子任务越界', parentId: 'p1', parentTitle: '主任务', deadline: '2027-01-10', quadrant: 'important_not_urgent' },
    {},
    { id: 't3', title: '越界任务', deadline: '2027-01-04', quadrant: 'urgent_important' }
  ]
  const result = agenda(next, specs, tasks, tasks)
  assert.equal(result.map(x => x.date).join(','), '2026-12-28,2026-12-29,2026-12-30,2026-12-30,2026-12-31,2027-01-02,2027-01-03,2027-01-03')
  assert.equal(result.map(x => x.type).join(','), '任务截止,需求下发,计划验收,需求下发,计划验收,任务截止,计划上线,任务截止')
  assert.equal(result[1].version, 'V2')
  assert.equal(result[1].count, 1)
  assert.equal(result[3].version, 'V3')
  assert.equal(result[3].count, 0)
  assert.equal(result[4].spec.itemId, 3)
  assert.equal(result[6].count, 2)
  // 任务仍按父任务聚合: t1(12-28) > t2(01-02) > p1(01-03，由下周子任务带出)
  assert.equal(result.filter(x => x.task).map(x => x.task.id).join(','), 't1,t2,p1')
  const p1 = result.find(x => x.task && x.task.id === 'p1')
  assert.equal(p1.parentDueInWeek, false)
  // 子任务仅保留下周到期且按 deadline 降序: c2(01-03) > c1(12-29)
  assert.equal(p1.subtasks.map(s => s.id).join(','), 'c2,c1')
})

test('buildTaskGroups counts by parent, sorts ongoing parents by urgency desc, and sorts ongoing subtasks: undated by createdAt desc first, then deadline desc', () => {
  const data = {
    completedAffairs: [
      { key: 'dp1', title: '本周完成父任务', completedDate: '2026-12-24', quadrant: 'important_not_urgent', pzTask: { id: 'dp1', quadrant: 'important_not_urgent' } },
      { key: 'ds1', title: '已完成子任务', completedDate: '2026-12-23', deadline: '2026-12-26', parentTitle: '常规父任务', pzTask: { id: 'ds1', parentId: 'op_low', deadline: '2026-12-26' } }
    ],
    otherAffairs: [
      { key: 'op_low', title: '常规父任务', deadline: '2026-12-30', quadrant: 'not_urgent_not_important', pzTask: { id: 'op_low', quadrant: 'not_urgent_not_important' } },
      { key: 'op_high', title: '紧急重要父任务', deadline: '2027-01-05', quadrant: 'urgent_important', pzTask: { id: 'op_high', quadrant: 'urgent_important' } },
      { key: 'os_late', title: '未完成晚截止子任务', deadline: '2026-12-31', parentTitle: '常规父任务', pzTask: { id: 'os_late', parentId: 'op_low', deadline: '2026-12-31' } },
      { key: 'os_nodate', title: '未完成无截止子任务', createdAt: '2026-12-20T08:00:00Z', deadline: '', parentTitle: '常规父任务', pzTask: { id: 'os_nodate', parentId: 'op_low' } },
      { key: 'os_nodate_new', title: '未完成无截止新子任务', deadline: '', parentTitle: '常规父任务', pzTask: { id: 'os_nodate_new', parentId: 'op_low', createdAt: '2026-12-25T08:00:00Z' } }
    ]
  }
  const { done, ongoing } = buildTaskGroups(data)
  assert.equal(done.length, 1)
  assert.equal(done[0].parent.key, 'dp1')
  // 进行中父任务严格按紧要度降序: 紧急重要 > 常规（即使常规带子任务）
  assert.equal(ongoing.map(g => g.parent.key).join(','), 'op_high,op_low')
  // 进行中父任务的子任务：无 deadline 的按 createdAt 降序排在前面，有 deadline 的按 deadline 降序
  assert.deepEqual(
    Array.from(ongoing[1].subtasks, s => [s.row.key, s.completedThisWeek]),
    [
      ['os_nodate_new', false],
      ['os_nodate', false],
      ['os_late', false],
      ['ds1', true]
    ]
  )
})

test('sortTasksByParentAndUrgency clusters parent-child tasks and orders by urgency without using dates', () => {
  const { sortTasksByParentAndUrgency } = window.KorinReport
  const rows = [
    { key: 'a', title: '独立常规早日期', completedDate: '2026-12-21', quadrant: 'not_urgent_not_important', pzTask: { id: 'a', quadrant: 'not_urgent_not_important' } },
    { key: 'b', title: '独立紧急晚日期', completedDate: '2026-12-25', quadrant: 'urgent_important', pzTask: { id: 'b', quadrant: 'urgent_important' } },
    { key: 'c2', title: '子任务常规', completedDate: '2026-12-22', quadrant: 'not_urgent_not_important', parentTitle: '父任务P', pzTask: { id: 'c2', parentId: 'p', quadrant: 'not_urgent_not_important' } },
    { key: 'c1', title: '子任务紧急', completedDate: '2026-12-24', quadrant: 'urgent_important', parentTitle: '父任务P', pzTask: { id: 'c1', parentId: 'p', quadrant: 'urgent_important' } },
    { key: 'p', title: '父任务P', completedDate: '2026-12-23', quadrant: 'important_not_urgent', pzTask: { id: 'p', quadrant: 'important_not_urgent' } }
  ]
  const sorted = sortTasksByParentAndUrgency(rows, rows)
  assert.equal(sorted.map(r => r.key).join(','), 'p,c1,c2,b,a')
})

test('assigned tasks keep stakeholders, quadrant and actual assigner independently of the OKR', () => {
  const badges = window.KorinReport.taskBadges({
    isAssigned:true, relation:'主管指派', pzTask:{
      stakeholders:['中台', ' 中台 ', '产品组'], okrName:'交付', quadrant:'urgent_important',
      originalAssigned:{ assignedBy:'小林' }
    }
  })
  assert.equal(badges.map(b => b.text).join('|'), '中台、产品组|紧急且重要|小林指派')
})

test('no fabricated priority or name for incomplete data, and historical fields still display', () => {
  const {taskBadges} = window.KorinReport
  assert.equal(taskBadges({pzTask:{okrName:'评审'}, relation:'评审', quadrant:'not_urgent_not_important'}).length, 0)
  assert.equal(taskBadges({isAssigned:true, relation:'主管指派'}).map(b => b.text).join(), '已指派')
  assert.equal(taskBadges({relation:'运营', quadrantLabel:'重要'}).map(b => b.text).join('|'), '运营|重要不紧急')
  assert.equal(taskBadges({pzTask:{assignerName:'小王',quadrant:'q3',stakeholders:'A，B'}}).map(b => b.text).join('|'), 'A、B|紧急不重要|小王指派')
})

test('priority wording and colour family are canonical for current and legacy labels', () => {
  const {taskBadges} = window.KorinReport
  const expected = {
    urgent_important: ['critical', '紧急且重要'],
    important_not_urgent: ['important', '重要不紧急'],
    urgent_not_important: ['urgent', '紧急不重要'],
    not_urgent_not_important: ['normal', '不紧急不重要']
  }
  for (const [quadrant, [kind, text]] of Object.entries(expected)) {
    const badge = taskBadges({pzTask:{quadrant}}).find(b => b.kind === kind)
    assert.ok(badge, quadrant)
    assert.equal(badge.text, text)
  }
  for (const [label, kind, text] of [['紧急重要','critical','紧急且重要'],['重要','important','重要不紧急'],['紧急','urgent','紧急不重要'],['常规','normal','不紧急不重要'],['一般','normal','不紧急不重要']]) {
    const badge = taskBadges({quadrantLabel:label}).find(b => b.kind === kind)
    assert.ok(badge, label)
    assert.equal(badge.text, text)
  }
})

test('adopted assignments use source parties only if the local list is empty', () => {
  const task = {sourceAssignedId:'a', stakeholders:[], __assignedStakeholders:['运营']}
  const badges = () => window.KorinReport.taskBadges({pzTask:task})
  assert.equal(badges()[0].text, '运营')
  task.stakeholders = ['研发']
  assert.equal(badges()[0].text, '研发')
})
