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

test('agenda includes only dated events within next week and groups each version by date and stage', () => {
  const specs = [
    { itemId: 1, versionNo: 'V1', launchDate: '2027-01-03', acceptanceDate: '2026-12-30' },
    { itemId: 2, versionNo: 'V1', launchDate: '2027-01-03', acceptanceDate: '2026-12-27' },
    { itemId: 3, title: '独立需求', acceptanceDate: '2026-12-31' }
  ]
  const tasks = [{ deadline: '2026-12-28' }, {}, { deadline: '2027-01-04' }]
  const result = agenda(next, specs, tasks)
  assert.equal(result.map(x => x.type).join(','), '任务截止,计划验收,计划验收,计划上线')
  assert.equal(result[2].spec.itemId, 3)
  assert.equal(result[3].count, 2)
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
