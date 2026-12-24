import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openCoreStudioDatabase, readCoreStudioSnapshot } from '../core/database.js'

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

test('P0-5b: revision conflict blocks stale saves and missing baseRevision without altering tables, history or meta', t => {
  const dir = mkdtempSync(join(tmpdir(), 'korin-rev-'))
  const connA = openCoreStudioDatabase(dir)
  const connB = openCoreStudioDatabase(dir)
  t.after(() => {
    connA.close()
    connB.close()
    rmSync(dir, { recursive: true, force: true })
  })

  const snap0 = connA.loadAll()
  assert.ok(snap0.revision && snap0.revision.startsWith('rev_'))

  // Missing baseRevision rejected when requireBaseRevision: true
  assert.throws(
    () => connA.saveAll(seed, { requireBaseRevision: true }),
    (err) => err && err.status === 409 && err.code === 'REVISION_REQUIRED'
  )

  // Save with valid baseRevision succeeds and returns new revision
  const res1 = connA.saveAll({ ...seed, baseRevision: snap0.revision }, { requireBaseRevision: true })
  assert.equal(res1.ok, true)
  assert.notEqual(res1.revision, snap0.revision)

  // Connection A reads rev1, Connection B writes rev2
  const snapA = connA.loadAll()
  assert.equal(snapA.revision, res1.revision)
  const snapB = connB.loadAll()
  const res2 = connB.saveAll(
    { ...seed, records: [{ id: 'r1', title: 'from-B' }, { id: 'r2' }], baseRevision: snapB.revision },
    { requireBaseRevision: true }
  )
  assert.notEqual(res2.revision, snapA.revision)

  const dbRo = new DatabaseSync(connA.dbPath, { readOnly: true })
  const historyBefore = dbRo.prepare('SELECT count(*) AS n FROM payload_history').get().n
  const metaBefore = dbRo.prepare('SELECT * FROM app_meta ORDER BY key').all()
  const stateBefore = connB.loadAll()

  // Connection A tries to write using stale revision -> 409 SNAPSHOT_CONFLICT
  assert.throws(
    () => connA.saveAll(
      { ...seed, records: [{ id: 'r1', title: 'stale-A' }, { id: 'r2' }], baseRevision: snapA.revision },
      { requireBaseRevision: true }
    ),
    (err) => err && err.status === 409 && err.code === 'SNAPSHOT_CONFLICT'
  )

  // Verify zero mutation to tables, payload_history, and app_meta
  assert.deepEqual(connB.loadAll(), stateBefore)
  assert.equal(dbRo.prepare('SELECT count(*) AS n FROM payload_history').get().n, historyBefore)
  assert.deepEqual(dbRo.prepare('SELECT * FROM app_meta ORDER BY key').all(), metaBefore)
  dbRo.close()
})

test('P0-4: readCoreStudioSnapshot reads empty dir without creating files, sees active WAL frames, and rejects busy/changing DB', t => {
  const emptyDir = mkdtempSync(join(tmpdir(), 'korin-ro-empty-'))
  t.after(() => rmSync(emptyDir, { recursive: true, force: true }))

  const emptySnap = readCoreStudioSnapshot(emptyDir)
  assert.equal(emptySnap.dbExists, false)
  assert.deepEqual(emptySnap.records, [])
  assert.equal(existsSync(join(emptyDir, 'data')), false)
  assert.equal(existsSync(join(emptyDir, 'attachments')), false)

  // Active WAL frames written on an open connection must be visible to readCoreStudioSnapshot
  const walDir = mkdtempSync(join(tmpdir(), 'korin-ro-wal-'))
  const store = openCoreStudioDatabase(walDir)
  t.after(() => {
    store.close()
    rmSync(walDir, { recursive: true, force: true })
  })
  store.saveAll({
    records: [{ id: 'wal_1', title: 'WAL 最新记录', tags: '智链平台' }],
    specials: [],
    versions: [],
  })
  const mtimeBefore = statSync(store.dbPath).mtimeMs
  const walSnap = readCoreStudioSnapshot(walDir)
  assert.equal(walSnap.dbExists, true)
  assert.equal(walSnap.records.length, 1)
  assert.equal(walSnap.records[0].title, 'WAL 最新记录')
  assert.equal(statSync(store.dbPath).mtimeMs, mtimeBefore)

  // Source changes mid-copy -> SNAPSHOT_BUSY
  assert.throws(
    () => readCoreStudioSnapshot(walDir, {
      afterCopyHook: () => {
        store.saveAll({
          records: [{ id: 'wal_1', title: '并发变更' }],
          specials: [],
          versions: [],
        })
      },
    }),
    (err) => err && err.code === 'SNAPSHOT_BUSY' && err.exitCode === 1
  )

  // Hot rollback journal -> SNAPSHOT_BUSY
  const journalPath = `${store.dbPath}-journal`
  writeFileSync(journalPath, 'hot-journal-bytes', 'utf8')
  assert.throws(
    () => readCoreStudioSnapshot(walDir),
    (err) => err && err.code === 'SNAPSHOT_BUSY' && err.exitCode === 1
  )
  rmSync(journalPath, { force: true })
})

test('P1-9 & P1-15: loadAll preserves SQLite rowid order (not key-sorted), corrupt DB returns DATA_READ_FAILED, and B add/delete triggers conflict', t => {
  const dir = mkdtempSync(join(tmpdir(), 'korin-order-'))
  const connA = openCoreStudioDatabase(dir)
  const connB = openCoreStudioDatabase(dir)
  t.after(() => {
    connA.close()
    connB.close()
    rmSync(dir, { recursive: true, force: true })
  })

  connA.saveAll({
    records: [{ id: 'z' }, { id: 'a' }, { id: 'a1' }],
    specials: [],
    versions: [],
  })
  // Business order must remain z, a, a1 (SQLite rowid order)
  assert.deepEqual(connA.loadAll().records.map((r) => r.id), ['z', 'a', 'a1'])

  // B adds a record -> A's stale save fails with SNAPSHOT_CONFLICT without altering tables/history/meta
  const snapA = connA.loadAll()
  connB.saveAll({
    records: [...snapA.records, { id: 'b_added' }],
    specials: [],
    versions: [],
    baseRevision: snapA.revision,
  })
  const beforeAddConflict = connB.loadAll()
  assert.throws(
    () => connA.saveAll({ records: snapA.records, specials: [], versions: [], baseRevision: snapA.revision }),
    (err) => err && err.status === 409 && err.code === 'SNAPSHOT_CONFLICT'
  )
  const afterAddConflict = connB.loadAll()
  assert.deepEqual(afterAddConflict.records, beforeAddConflict.records)
  assert.equal(afterAddConflict.revision, beforeAddConflict.revision)

  // B deletes a record -> A's stale save fails with SNAPSHOT_CONFLICT without altering tables/history/meta
  const snapA2 = connA.loadAll()
  connB.saveAll({
    records: snapA2.records.filter((r) => r.id !== 'b_added'),
    specials: [],
    versions: [],
    deletedKeys: { records: ['b_added'] },
    baseRevision: snapA2.revision,
  })
  const beforeDelConflict = connB.loadAll()
  assert.throws(
    () => connA.saveAll({ records: snapA2.records, specials: [], versions: [], baseRevision: snapA2.revision }),
    (err) => err && err.status === 409 && err.code === 'SNAPSHOT_CONFLICT'
  )
  const afterDelConflict = connB.loadAll()
  assert.deepEqual(afterDelConflict.records, beforeDelConflict.records)
  assert.equal(afterDelConflict.revision, beforeDelConflict.revision)

  // Corrupt DB file -> readCoreStudioSnapshot returns 1/DATA_READ_FAILED (not ERR_SQLITE_ERROR)
  const corruptDir = mkdtempSync(join(tmpdir(), 'korin-corrupt-'))
  t.after(() => rmSync(corruptDir, { recursive: true, force: true }))
  const s = openCoreStudioDatabase(corruptDir)
  const badDbPath = s.dbPath
  s.close()
  writeFileSync(badDbPath, 'not-a-valid-sqlite-database-header', 'utf8')
  assert.throws(
    () => readCoreStudioSnapshot(corruptDir),
    (err) => err && err.code === 'DATA_READ_FAILED' && err.exitCode === 1
  )
})
