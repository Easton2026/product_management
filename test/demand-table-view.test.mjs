import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const window = { React: {} }
runInNewContext(readFileSync(new URL('../web/src/components/demand-table-view.js', import.meta.url), 'utf8'), { window })
const { buildMilestoneMetaMap, resolveMilestoneGroupMeta, summarizeModules, formatMonthDay } = window.KorinDemandTable

test('milestone group header uses the milestone dictionary quarter and target date', () => {
  const milestones = [{ name: '完成 3 家船司、5 家货代数据自主采集。', quarter: '2027-Q1', targetDate: '2027-03-31' }]
  const map = buildMilestoneMetaMap(milestones, { '数据服务': milestones })
  const meta = map['完成 3 家船司、5 家货代数据自主采集。']
  const group = resolveMilestoneGroupMeta(meta, [{ quarter: '2026-Q4' }, { quarter: '2026-Q4' }])

  assert.equal(group.quarter, '2027-Q1')
  assert.equal(group.targetDate, '2027-03-31')
})

test('milestone group header falls back to the demand quarter only when milestone metadata is missing', () => {
  const group = resolveMilestoneGroupMeta(null, [{ quarter: '2026-Q4' }])

  assert.equal(group.quarter, '2026-Q4')
  assert.equal(group.targetDate, '')
})

test('module summary shows the first module and counts the remaining modules as +n', () => {
  const summary = value => {
    const s = summarizeModules(value)
    return [s.first, s.extra, s.title]
  }
  assert.deepEqual(summary(['货代追踪', '船司追踪', '关务追踪']), ['货代追踪', 2, '货代追踪、船司追踪、关务追踪'])
  assert.deepEqual(summary('货代追踪, 关务追踪'), ['货代追踪', 1, '货代追踪、关务追踪'])
  assert.deepEqual(summary(['货代追踪']), ['货代追踪', 0, '货代追踪'])
  assert.deepEqual(summary([]), ['', 0, ''])
})

test('schedule dates display month and day only', () => {
  assert.equal(formatMonthDay('2027-01-09'), '01-09')
  assert.equal(formatMonthDay('2026-12-31'), '12-31')
  assert.equal(formatMonthDay(''), '')
})
