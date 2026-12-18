import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const window = {}
runInNewContext(readFileSync(new URL('../web/src/demand-meta.js', import.meta.url), 'utf8'), { window })
const { read, localStamp } = window.KorinDemandMeta

test('new specs retain local creation time across edits', () => {
  const spec = { ...localStamp(new Date(2026, 11, 18, 0, 5)), demand_fields: { requester: '  张三 ' } }
  assert.equal(read(spec).created, '2026-12-18 00:05')
  assert.equal(read(spec).requester, '张三')
  spec.updated_at = '2026-12-20'
  assert.equal(read(spec).created, '2026-12-18 00:05')
})

test('legacy dates keep their precision and other contacts are not requesters', () => {
  const spec = { created_at: '2026-12-01', demand_fields: { owner: '李四', business_side: '部门', received_date: '2026-11-20' } }
  assert.equal(read(spec).created, '2026-12-01')
  assert.equal(read(spec).requester, '')
  delete spec.created_at
  assert.equal(read(spec).created, '')
})

test('only recognized sub-spec IDs provide a fallback, without changing records', () => {
  const id = new Date(2026, 11, 7, 10, 24).getTime() + '_a1bz'
  const spec = { id, demand_fields: { parent_id: 'p' } }
  assert.equal(read(spec).created, '2026-12-07 10:24')
  assert.equal(read(spec).inferred, true)
  assert.equal(spec.created_at, undefined)
  assert.equal(read({ id }).created, '')
  assert.equal(read({ ...spec, id: 'wecom-123' }).created, '')
  assert.equal(read({ ...spec, created_at: '2026-12-08' }).inferred, false)
})
