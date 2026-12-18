import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openCoreStudioDatabase } from '../core/database.js'

const seed = {
  records: [{ id: 'r1' }, { id: 'r2' }],
  specials: [{ name: 's1' }],
  versions: [{ id: 1 }]
}
const empty = { records: [], specials: [], versions: [] }

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'korin-db-'))
  const store = openCoreStudioDatabase(dir)
  const db = new DatabaseSync(store.dbPath, { readOnly: true })
  t.after(() => {
    db.close()
    store.close()
    rmSync(dir, { recursive: true, force: true })
  })
  return { store, db }
}

test('reject incomplete, invalid and unexpected empty saves without changing any table', t => {
  const { store, db } = fixture(t)
  store.saveAll(seed)
  const before = store.loadAll()
  const meta = () => db.prepare('SELECT * FROM app_meta ORDER BY key').all()
  const previousMeta = meta()
  for (const [payload, status] of [
    [null, 400], [{}, 400], [empty, 409],
    [{ ...seed, records: [], deletedKeys: { records: ['r1'] } }, 409],
    [{ ...seed, specials: [] }, 409],
    [{ ...seed, records: [{ id: 'new' }], versions: [] }, 409],
    [{ ...seed, records: [{ id: 'new' }], versions: undefined }, 400],
    [{ ...seed, specials: [null] }, 400],
    [{ ...seed, records: [{}] }, 400],
    [{ ...seed, versions: [{ id: 1 }, { id: '1' }] }, 400]
  ]) {
    assert.throws(() => store.saveAll(payload), { status })
    assert.deepEqual(store.loadAll(), before)
    assert.deepEqual(meta(), previousMeta)
    assert.equal(db.prepare('SELECT count(*) AS n FROM payload_history').get().n, 0)
  }
})

test('allow an empty first run, edits, and intentional deletion of the last rows', t => {
  const { store, db } = fixture(t)
  store.saveAll(empty)
  store.saveAll(seed)
  store.saveAll({ ...seed, records: [{ id: 'r1', title: 'edited' }] })
  assert.equal(store.loadAll().records[0].title, 'edited')
  store.saveAll({ ...empty, deletedKeys: { records: ['r1'], specials: ['s1'], versions: ['1'] } })
  store.saveAll(empty)
  for (const key of Object.keys(empty)) assert.deepEqual(store.loadAll()[key], [])
  assert.equal(db.prepare('SELECT count(*) AS n FROM payload_history').get().n, 5)
})
