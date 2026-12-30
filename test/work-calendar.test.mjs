import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const window = {}
runInNewContext(readFileSync(new URL('../web/src/components/work-calendar.js', import.meta.url), 'utf8'), { window })
const {
  buildCalendarData,
  buildDemandEvents,
  buildMonthCells,
  startOfWeekKey,
  buildRangeCells,
  compareCalendarEvents,
  filterCalendarEvents,
} = window.KorinWorkCalendar

const task = (id, extra = {}) => ({
  id,
  title: id,
  status: 'todo',
  deadline: '',
  parentId: '',
  ...extra,
})

test('demand nodes use dev/test/acceptance/launch dates, merge same-day nodes, and skip cancelled demands', () => {
  const items = [
    {
      id: 'd1', title: '需求A', tags: '业务中台', status: '研发中',
      demand_fields: {
        dev_date: '2027-01-09', sit_date: '2027-01-09',
        acceptance_date: '2027-01-12', planned_launch_date: '2027-01-12',
      },
    },
    {
      id: 'd2', title: '已取消需求', tags: '业务中台', status: '已取消',
      demand_fields: { dev_date: '2027-01-09' },
    },
  ]
  const events = buildDemandEvents(items, [])
  assert.equal(events.length, 2)
  const jan9 = events.find(e => e.date === '2027-01-09')
  assert.equal(jan9.title, '需求A')
  assert.deepEqual([...jan9.nodes], ['dev', 'sit'])
  const jan12 = events.find(e => e.date === '2027-01-12')
  assert.deepEqual([...jan12.nodes], ['acceptance', 'launch'])
})

test('demand acceptance/release falls back to the linked version dates like the product list', () => {
  const items = [{
    id: 'd1', title: '需求B', tags: '业务中台', status: '设计中',
    demand_fields: { dev_date: '2027-01-03', sit_date: '2027-01-04' },
  }]
  const versions = [{
    id: 'v1', version_no: 'V1.10.0', linked_demand_ids: ['d1'],
    fields: { acceptance_date: '2027-01-10', planned_launch_time: '2027-01-12' },
  }]
  const events = buildDemandEvents(items, versions)
  assert.deepEqual(Array.from(events, e => e.date).sort(), ['2027-01-03', '2027-01-04', '2027-01-10', '2027-01-12'])
  assert.deepEqual([...events.find(e => e.date === '2027-01-10').nodes], ['acceptance'])
  assert.deepEqual([...events.find(e => e.date === '2027-01-12').nodes], ['launch'])
})

test('leaf tasks show on their own deadline; a parent only falls back when none of its children has a deadline', () => {
  const tasks = [
    task('parentWithDatedChild', { deadline: '2026-12-30' }),
    task('datedChild', { parentId: 'parentWithDatedChild', deadline: '2026-12-30' }),
    task('undatedChild', { parentId: 'parentWithDatedChild' }),
    task('parentFallback', { deadline: '2026-12-31' }),
    task('undatedChildA', { parentId: 'parentFallback' }),
    task('undatedChildB', { parentId: 'parentFallback' }),
    task('undatedParent'),
    task('undatedChildOfUndatedParent', { parentId: 'undatedParent' }),
    task('leafNoDeadline'),
    task('completedTask', { deadline: '2026-12-30', status: 'done' }),
  ]
  const data = buildCalendarData(tasks, [], [], '2026-12-29')
  const dec30 = data.eventsByDate['2026-12-30'] || []
  assert.deepEqual(Array.from(dec30.filter(e => e.type === 'task'), e => e.task.id), ['datedChild'])
  const dec31 = data.eventsByDate['2026-12-31'] || []
  assert.deepEqual(Array.from(dec31.filter(e => e.type === 'task'), e => e.task.id), ['parentFallback'])
  assert.equal(dec31.find(e => e.type === 'task').fallbackParent, true)
  assert.equal(dec31.find(e => e.type === 'task').overdue, false)

  const undated = new Set(data.noDeadlineTasks.map(t => t.id))
  assert.ok(undated.has('undatedChild'))
  assert.ok(undated.has('undatedChildA'))
  assert.ok(undated.has('undatedChildB'))
  assert.ok(undated.has('undatedParent'))
  assert.ok(undated.has('undatedChildOfUndatedParent'))
  assert.ok(undated.has('leafNoDeadline'))
  assert.equal(undated.has('parentFallback'), false)
  assert.equal(undated.has('parentWithDatedChild'), false)
  assert.equal(undated.has('completedTask'), false)
})

test('same-day order is overdue tasks, other tasks by priority, then demand nodes', () => {
  const ordered = [
    { type: 'demand', id: 'd1', title: '需求', date: '2026-12-29' },
    { type: 'task', id: 'normal', title: '普通', overdue: false, task: { priorityScore: 20 } },
    { type: 'task', id: 'overdue', title: '逾期', overdue: true, task: { priorityScore: 1 } },
    { type: 'task', id: 'urgent', title: '重要', overdue: false, task: { priorityScore: 90 } },
  ]
  ordered.sort(compareCalendarEvents)
  assert.deepEqual(ordered.map(e => e.id), ['overdue', 'urgent', 'normal', 'd1'])
})

test('month grid starts on Monday and covers 6 weeks', () => {
  const cells = buildMonthCells(2026, 11)
  assert.equal(cells.length, 42)
  assert.equal(cells[0].key, '2026-11-30')
  assert.equal(cells[0].date.getDay(), 1)
  assert.equal(cells[41].key, '2027-01-10')
  assert.equal(cells.find(c => c.key === '2026-12-29').inMonth, true)
  assert.equal(cells.find(c => c.key === '2026-11-30').inMonth, false)
})

test('default calendar range starts on the Monday of the week containing today and shows four weeks', () => {
  assert.equal(startOfWeekKey('2026-12-30'), '2026-12-28')
  assert.equal(startOfWeekKey('2026-12-28'), '2026-12-28')
  assert.equal(startOfWeekKey('2027-01-03'), '2026-12-28')
  const cells = buildRangeCells(startOfWeekKey('2026-12-30'))
  assert.equal(cells.length, 28)
  assert.equal(cells[0].key, '2026-12-28')
  assert.equal(cells[0].date.getDay(), 1)
  assert.equal(cells[27].key, '2027-01-24')
  assert.ok(cells.some(c => c.key === '2026-12-30'))
})

test('legend filter shows only matching event type, and clears back to all events', () => {
  const events = [{ id: 't1', type: 'task' }, { id: 'd1', type: 'demand' }, { id: 'd2', type: 'demand' }]
  assert.deepEqual(Array.from(filterCalendarEvents(events, 'task'), e => e.id), ['t1'])
  assert.deepEqual(Array.from(filterCalendarEvents(events, 'demand'), e => e.id), ['d1', 'd2'])
  assert.deepEqual(Array.from(filterCalendarEvents(events, ''), e => e.id), ['t1', 'd1', 'd2'])
})
