import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

function loadWithExports(relPath, exportExpr, extraCtx = {}) {
  const src = readFileSync(new URL(relPath, import.meta.url), 'utf8')
  const patched = src.replace(/\}\)\(\);\s*$/, `\n  window.__TEST_EXPORTS__ = (${exportExpr});\n})();\n`)
  const win = Object.assign(
    {
      React: {
        createElement: () => null,
        useState: (v) => [v, () => {}],
        useMemo: (fn) => fn(),
        useEffect: () => {},
        useRef: (v) => ({ current: v })
      },
      ReactDOM: {},
      KorinI18n: { isZh: () => true }
    },
    extraCtx.window || {}
  )
  const ctx = Object.assign({ window: win, location: { pathname: '/korin-desk/' }, localStorage: { getItem: () => null } }, extraCtx, { window: win })
  runInNewContext(patched, ctx)
  return win.__TEST_EXPORTS__
}

test('releases-calendar-view & version-modals include 规划中 and rename 需求输出中 to 设计中', () => {
  const cal = loadWithExports('../web/src/components/releases-calendar-view.js', '{ STATUS_OPTIONS, normalizeVersionStatus, getStatusStyle }')
  const modal = loadWithExports('../web/src/components/version-modals.js', '{ VERSION_STATUS_OPTIONS, normalizeStatus, getStatusStyle }')

  const expected = ['规划中', '设计中', '研发中', '测试中', '验收中', '已上线', '已取消']
  assert.deepEqual(Array.from(cal.STATUS_OPTIONS), expected)
  assert.deepEqual(Array.from(modal.VERSION_STATUS_OPTIONS), expected)

  for (const fn of [cal.normalizeVersionStatus, modal.normalizeStatus]) {
    assert.equal(fn(''), '规划中')
    assert.equal(fn('规划中'), '规划中')
    assert.equal(fn('设计中'), '设计中')
    assert.equal(fn('需求输出中'), '设计中')
    assert.equal(fn('需求中'), '设计中')
    assert.equal(fn('需求设计中'), '设计中')
    assert.equal(fn('待研发就绪'), '设计中')
    assert.equal(fn('研发中'), '研发中')
    assert.equal(fn('测试中'), '测试中')
    assert.equal(fn('验收中'), '验收中')
    assert.equal(fn('已上线'), '已上线')
    assert.equal(fn('已取消'), '已取消')
  }

  assert.equal(cal.getStatusStyle('规划中').shortLabel, 'Plan')
  assert.equal(cal.getStatusStyle('设计中').shortLabel, 'Design')
  assert.notEqual(cal.getStatusStyle('规划中').color, cal.getStatusStyle('设计中').color)
  assert.notEqual(modal.getStatusStyle('规划中').color, modal.getStatusStyle('设计中').color)
})

test('demand views keep 规划中 even when versioned and normalize 需求输出中 to 设计中', () => {
  const tbl = loadWithExports('../web/src/components/demand-table-view.js', '{ STATUS_OPTIONS, normalizeRowStatus }')
  const detail = loadWithExports('../web/src/components/demand-detail-view.js', '{ STATUS_OPTIONS, normalizeStatus }')
  const create = loadWithExports('../web/src/components/demand-create-modal.js', '{ STATUS_OPTIONS }')

  const expected = ['规划中', '设计中', '研发中', '测试中', '验收中', '已上线', '已取消']
  assert.deepEqual(Array.from(tbl.STATUS_OPTIONS), expected)
  assert.deepEqual(Array.from(detail.STATUS_OPTIONS), expected)
  assert.deepEqual(Array.from(create.STATUS_OPTIONS), expected)

  const plannedWithVersion = {
    id: 'd1',
    status: '规划中',
    demand_fields: { status: '规划中', iteration_version: 'V2.1' }
  }
  assert.equal(tbl.normalizeRowStatus(plannedWithVersion), '规划中')
  assert.equal(detail.normalizeStatus(plannedWithVersion), '规划中')

  const legacySpecOut = {
    id: 'd2',
    status: '需求输出中',
    demand_fields: { status: '需求输出中', iteration_version: 'V2.1' }
  }
  assert.equal(tbl.normalizeRowStatus(legacySpecOut), '设计中')
  assert.equal(detail.normalizeStatus(legacySpecOut), '设计中')

  // Verify demand-table-view does not coerce versioned 规划中 demands into 设计中 or include 规划中 in in_progress
  const tableSrc = readFileSync(new URL('../web/src/components/demand-table-view.js', import.meta.url), 'utf8')
  assert.equal(tableSrc.includes('需求输出中'), false)
  assert.equal(tableSrc.includes("if (version && status === '规划中')"), false)
  assert.match(tableSrc, /subView === 'in_progress' && !\(r\.status === '设计中' \|\| r\.status === '研发中' \|\| r\.status === '测试中' \|\| r\.status === '验收中'\)/)
})

test('weekly-review-view excludes 规划中 versions & demands from inProgress and normalizes 需求输出中 to 设计中', () => {
  const weekly = loadWithExports(
    '../web/src/components/weekly-review-view.js',
    '{ normalizeInProgressStatus, extractLiveWeeklyData }',
    { window: { KorinWeeklyBrief: { splitNote: () => ({ summary: '', notes: [] }), notes: (arr) => arr || [] } } }
  )

  assert.equal(weekly.normalizeInProgressStatus('规划中'), '')
  assert.equal(weekly.normalizeInProgressStatus('设计中'), '设计中')
  assert.equal(weekly.normalizeInProgressStatus('需求输出中'), '设计中')
  assert.equal(weekly.normalizeInProgressStatus('待研发就绪'), '设计中')
  assert.equal(weekly.normalizeInProgressStatus('研发中'), '研发中')

  const items = [
    { id: '1', title: '规划版本下的规划需求', tags: '智链平台', status: '规划中', demand_fields: { system: '智链平台', status: '规划中', iteration_version: 'V3.0' } },
    { id: '2', title: '无显式状态挂规划版本', tags: '智链平台', status: '', demand_fields: { system: '智链平台', iteration_version: 'V3.0' } },
    { id: '3', title: '设计中需求', tags: '智链平台', status: '设计中', demand_fields: { system: '智链平台', status: '设计中', iteration_version: 'V2.9' } },
    { id: '4', title: '历史需求输出中需求', tags: '智链平台', status: '需求输出中', demand_fields: { system: '智链平台', status: '需求输出中', iteration_version: 'V2.9' } },
    { id: '5', title: '研发中需求', tags: '智链平台', status: '研发中', demand_fields: { system: '智链平台', status: '研发中', iteration_version: 'V2.8' } }
  ]
  const versions = [
    { id: 'v30', version_no: 'V3.0', system: '智链平台', status: '规划中', linked_demand_ids: ['1', '2'], fields: { version_no: 'V3.0', status: '规划中' } },
    { id: 'v29', version_no: 'V2.9', system: '智链平台', status: '设计中', linked_demand_ids: ['3', '4'], fields: { version_no: 'V2.9', status: '设计中' } },
    { id: 'v28', version_no: 'V2.8', system: '智链平台', status: '研发中', linked_demand_ids: ['5'], fields: { version_no: 'V2.8', status: '研发中' } }
  ]
  const weekMeta = { weekStart: '2026-12-21', weekEnd: '2026-12-27' }
  const res = weekly.extractLiveWeeklyData(items, versions, [], [], weekMeta, [], false)

  assert.deepEqual(
    Array.from(res.inProgress, (r) => [String(r.itemId), r.status]),
    [
      ['5', '研发中'],
      ['3', '设计中'],
      ['4', '设计中']
    ]
  )

  // scheduleOnly (下周安排) includes versions whose dispatch_date / acceptance_date / planned_launch_time falls in next week
  const nextWeekMeta = { weekStart: '2026-12-28', weekEnd: '2027-01-03' }
  const nextVersions = [
    { id: 'v_disp', version_no: 'V3.1', system: '智链平台', status: '设计中', linked_demand_ids: ['3'], fields: { version_no: 'V3.1', status: '设计中', dispatch_date: '2026-12-30' } },
    { id: 'v_empty', version_no: 'V3.2', system: '智链平台', status: '规划中', linked_demand_ids: [], fields: { version_no: 'V3.2', status: '规划中', dispatch_date: '2027-01-02' } }
  ]
  const nextRes = weekly.extractLiveWeeklyData(items, nextVersions, [], [], nextWeekMeta, [], true)
  assert.deepEqual(
    Array.from(nextRes.launchedOrReady, (r) => [r.versionNo, r.dispatchDate, Boolean(r.versionOnly)]),
    [
      ['V3.1', '2026-12-30', false],
      ['V3.2', '2027-01-02', true]
    ]
  )
})

test('KorinLabels maps 规划中/设计中 and legacy 需求输出中 cleanly in zh and en', () => {
  const src = readFileSync(new URL('../web/src/local-api-bridge.js', import.meta.url), 'utf8')
  let isZh = true
  const win = {
    KorinI18n: { isZh: () => isZh },
    CoreStudioDesktopApi: {}
  }
  runInNewContext(src, { window: win, location: { pathname: '/korin-desk/' } })

  assert.equal(win.KorinLabels.status('规划中'), '规划中')
  assert.equal(win.KorinLabels.status('设计中'), '设计中')
  assert.equal(win.KorinLabels.status('需求输出中'), '设计中')
  assert.equal(win.KorinLabels.status('Design'), '设计中')

  isZh = false
  assert.equal(win.KorinLabels.status('规划中'), 'Planned')
  assert.equal(win.KorinLabels.status('设计中'), 'Design')
  assert.equal(win.KorinLabels.status('需求输出中'), 'Design')
})
