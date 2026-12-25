import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const window = { React: {}, KorinI18n: { isZh: () => true } }
for (const name of ['weekly-release-brief', 'weekly-report']) {
  runInNewContext(readFileSync(new URL('../web/src/components/' + name + '.js', import.meta.url), 'utf8'), { window })
}
const { overview, agenda } = window.KorinReport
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

test('agenda places releases before tasks and sorts tasks by parent group and urgency instead of date', () => {
  const specs = [
    { itemId: 1, versionNo: 'V1', launchDate: '2027-01-03', acceptanceDate: '2026-12-30' },
    { itemId: 2, versionNo: 'V1', launchDate: '2027-01-03', acceptanceDate: '2026-12-27' },
    { itemId: 3, title: '独立需求', acceptanceDate: '2026-12-31' }
  ]
  const tasks = [
    { id: 't1', title: '常规独立任务', deadline: '2026-12-28', quadrant: 'not_urgent_not_important' },
    { id: 't2', title: '紧急独立任务', deadline: '2027-01-02', quadrant: 'urgent_important' },
    { id: 'c1', title: '子任务A', parentId: 'p1', parentTitle: '主任务', deadline: '2027-01-03', quadrant: 'important_not_urgent' },
    {},
    { id: 't3', title: '越界任务', deadline: '2027-01-04', quadrant: 'urgent_important' }
  ]
  const result = agenda(next, specs, tasks)
  assert.equal(result.map(x => x.type).join(','), '计划上线,计划验收,计划验收,任务截止,任务截止,任务截止')
  assert.equal(result[0].count, 2)
  assert.equal(result[2].spec.itemId, 3)
  assert.equal(result.slice(3).map(x => x.task.id).join(','), 'c1,t2,t1')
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
  assert.equal(badges.map(b => b.text).join('|'), '中台、产品组|紧急重要|小林指派')
})

test('no fabricated priority or name for incomplete data, and historical fields still display', () => {
  const {taskBadges} = window.KorinReport
  assert.equal(taskBadges({pzTask:{okrName:'评审'}, relation:'评审', quadrant:'not_urgent_not_important'}).length, 0)
  assert.equal(taskBadges({isAssigned:true, relation:'主管指派'}).map(b => b.text).join(), '已指派')
  assert.equal(taskBadges({relation:'运营', quadrantLabel:'重要'}).map(b => b.text).join('|'), '运营|重要')
  assert.equal(taskBadges({pzTask:{assignerName:'小王',quadrant:'q3',stakeholders:'A，B'}}).map(b => b.text).join('|'), 'A、B|紧急|小王指派')
})

test('adopted assignments use source parties only if the local list is empty', () => {
  const task = {sourceAssignedId:'a', stakeholders:[], __assignedStakeholders:['运营']}
  const badges = () => window.KorinReport.taskBadges({pzTask:task})
  assert.equal(badges()[0].text, '运营')
  task.stakeholders = ['研发']
  assert.equal(badges()[0].text, '研发')
})
