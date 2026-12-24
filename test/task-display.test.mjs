import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const window = { React: {}, KorinI18n: { isZh: () => true } }
runInNewContext(readFileSync(new URL('../web/src/task-display.js', import.meta.url), 'utf8'), { window })
for (const name of ['weekly-release-brief', 'weekly-report']) {
  runInNewContext(readFileSync(new URL('../web/src/components/' + name + '.js', import.meta.url), 'utf8'), { window })
}
const { withParentTitles, parentTitleOf, label } = window.KorinTaskDisplay
const { taskParentTitle, taskDisplayTitle } = window.KorinReport

test('sub-task display objects carry the parent task title', () => {
  const parent = { id: 'p1', title: '父任务' }
  const child = { id: 'c1', parentId: 'p1', title: '子任务' }
  const other = { id: 'x1', title: '独立任务' }
  const enriched = withParentTitles([parent, child, other])

  assert.equal(enriched[0], parent)
  assert.equal(enriched[1].parentTitle, '父任务')
  assert.equal(enriched[1].title, '子任务')
  assert.equal(enriched[2], other)
})

test('labels show parent and child titles together', () => {
  const tasks = [{ id: 'p1', title: '父任务' }, { id: 'c1', parentId: 'p1', title: '子任务' }, { id: 't1', title: '独立任务' }]

  assert.equal(label(tasks[1], tasks), '父任务 / 子任务')
  assert.equal(label(tasks[2], tasks), '独立任务')
  assert.equal(parentTitleOf({ id: 'c1', parentId: 'p1', title: '子任务', parentTitle: '已带父标题' }, []), '已带父标题')
})

test('weekly report resolves parent title for archived task rows from pzTask.parentId', () => {
  const parentRow = { title: '天眼货代追踪（EI、DHL…）', pzTask: { id: 'p1', title: '天眼货代追踪（EI、DHL…）' } }
  const childRow = { title: '天眼货代追踪 JUSDA', pzTask: { id: 'c1', parentId: 'p1', title: '天眼货代追踪 JUSDA' } }

  assert.equal(taskParentTitle(childRow, [parentRow, childRow]), '天眼货代追踪（EI、DHL…）')
  assert.equal(taskDisplayTitle(childRow, [parentRow, childRow]), '天眼货代追踪（EI、DHL…） / 天眼货代追踪 JUSDA')
  assert.equal(taskDisplayTitle(parentRow, [parentRow, childRow]), parentRow.title)
})
