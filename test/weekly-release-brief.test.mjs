import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const window = { React: {}, KorinI18n: { isZh: () => true } }
runInNewContext(readFileSync(new URL('../web/src/components/weekly-release-brief.js', import.meta.url), 'utf8'), { window })
const { groupReleases, splitNote, notes } = window.KorinWeeklyBrief

test('merge cross-system specs by release, without converting scheduled work into UAT', () => {
  const rows = ['订单查询性能优化', '列表性能优化', '物料数据同步', '客户公司新增字段', '用户登录', '账号时区', '权限管理', '租户授权'].map((title, i) => ({
    itemId: i+1, title, versionNo: '客户平台 V1.2.3', system: i < 4 ? '基础平台' : '客户平台',
    status: '研发中', businessGroups: i < 4 ? ['甲组'] : ['乙组', '甲组']
  }))
  const data = { launchedOrReady: rows, inProgress: [
    { ...rows[0], key: 'dup' },
    { itemId: 9, title: '网关', versionNo: '业务平台 V1.2.3', versionStatus: '已上线', status: '验收中',
      summary: '统一网关 【卡点/备注】等待放行 验收日：2026-12-15', blockers: ['等待放行'] }
  ] }
  const original = JSON.stringify(data)
  const groups = groupReleases(data)
  assert.equal(groups.length, 2)
  const [risk, work] = groups
  assert.equal(risk.states.get('验收中'), 1)
  assert.equal(risk.issues.size, 1)
  assert.equal(risk.issues.get('等待放行').length, 1)
  assert.equal(risk.rows[0].summary, '统一网关')
  assert.equal(work.states.get('研发中'), 8)
  assert.equal(work.business.join('、'), '甲组、乙组')
  assert.equal(work.themes.map(t => t.label + t.rows.length).join(','), '性能优化2,主数据2,账号与权限4')
  assert.equal(JSON.stringify(data), original)
})

test('bare version numbers stay distinct by system, mixed status and unassigned specs stay visible', () => {
  assert.equal(groupReleases({}).length, 0)
  const groups = groupReleases({ inProgress: [
    { itemId: '1', system: 'A', versionNo: 'V2.0', title: '换肤', moduleName: '外观', status: '测试中' },
    { itemId: '2', system: 'B', versionNo: 'V2.0', title: '排版' },
    { itemId: '3', system: 'A', versionNo: 'V2.0', title: '颜色', moduleName: '外观', status: '已上线' },
    { itemId: '4', system: 'A', title: '导出' }
  ] })
  assert.equal(groups.length, 3)
  assert.equal(groups[0].states.size, 2)
  assert.equal(groups[0].themes[0].label, '外观')
  assert.equal(groups[0].themes[0].rows.length, 2)
  assert.equal(groups[2].version, '')
  assert.equal(groups[2].themes[0].label, '其他需求')
})

test('discard date suffixes and empty markers but keep actual coordination notes', () => {
  const parsed = splitNote('描述 【卡点/备注】缺少权限 上线日：2026-12-31')
  assert.equal(parsed.summary, '描述')
  assert.equal(parsed.notes[0], '缺少权限')
  assert.equal(notes(['暂无', '无卡点', '—', '已解决', '缺少权限', '缺少权限']).join(''), '缺少权限')
})

test('releases sort by status descending: 已上线 > 验收中 > 测试中 > 研发中 > 设计中 > 规划中 > 未关联版本', () => {
  const groups = groupReleases({ inProgress: [
    { itemId: '1', system: 'A', versionNo: 'V1', title: '规划项', status: '规划中' },
    { itemId: '2', system: 'A', versionNo: 'V2', title: '研发项', status: '研发中' },
    { itemId: '3', system: 'A', versionNo: 'V3', title: '测试项', status: '测试中' },
    { itemId: '4', system: 'A', versionNo: 'V4', title: '验收项', status: '验收中' },
    { itemId: '5', system: 'A', versionNo: 'V5', title: '上线项', status: '已上线' },
    { itemId: '6', system: 'A', title: '未排版本', status: '已上线' },
    { itemId: '7', system: 'A', versionNo: 'V1.5', title: '设计项', status: '设计中' }
  ] })
  assert.equal(groups.map(g => g.version).join(','), 'V5,V4,V3,V2,V1.5,V1,')
})
