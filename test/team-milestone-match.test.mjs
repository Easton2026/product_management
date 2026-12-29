import test from 'node:test'
import assert from 'node:assert/strict'
import { flattenTeamMilestones, findTeamMilestone } from '../core/team-milestone-match.js'

const team = [
  { id: 'tm-jusbuddy', title: '【一横·JusBuddy】完成 JusLink CLI 能力开放，覆盖 JusLink 平台、智链平台的核心产品，完成 3～5 个高频业务查询的 AI 场景验证；完成不少于 2 个供应链业务插件的开发与验证', okrName: '核心产品线规划与 AI-Native 重构' },
  { id: 'tm-tms-p0', title: '【三纵·国际运输TMS】协助完成国际运输 TMS P0（海运进出口）规划和上线', okrName: '核心产品线规划与 AI-Native 重构' },
  { id: 'tm-tms-4pl', title: '【三纵·国际运输TMS】推进 4PL 打通 JusGo，推动国际运输 TMS 方案的完整性', okrName: '核心产品线规划与 AI-Native 重构' },
  { id: 'tm-control-tower', title: '【三纵·物流控制塔】完成美墨控制塔项目上线；发布中墨走廊晴雨表；实现历史业务单据追踪覆盖率≥80%，完成 3 家船司、5 家货代数据自主采集', okrName: '核心产品线规划与 AI-Native 重构' },
  { id: 'tm-self', title: '【自营】自营专项：中越 P0/P1、MLB PVD 一期收尾、3 单生成 ASN 与 eVMI 读写分离', okrName: '核心产品线规划与 AI-Native 重构' },
  { id: 'tm-demo', title: '配合更新juslink产品介绍与演示视频', okrName: '商业化方案支撑与AI新产品客户落地' },
  { id: 'tm-poc', title: '配合华工、康宁AI新项目及兄弟单位/美墨/越南BU需求挖掘与POC原型输出', okrName: '商业化方案支撑与AI新产品客户落地' },
  { id: 'tm-pom', title: '配合POM—ideas WMS园区庶务仓需求对接、方案评估与系统落地', okrName: '商业化方案支撑与AI新产品客户落地' },
  { id: 'tm-board', title: '主管以编程方式建立产品规划部管理看板', okrName: '团队AI工程化提效与技术创新' },
  { id: 'tm-cli-ai', title: '固化产品侧 CLI+AI 原型快速交付工作流，UI Skill 产出 ≥5 个大版本，且设计/切图/原型交付提效 ≥20%', okrName: '团队AI工程化提效与技术创新' },
  { id: 'tm-align', title: '组织 JusLink 2027 战略与产品规划部年度重点对齐，明确 6 名 PM 和 1 个 UI 团队的分工与跨产品线协同机制', okrName: '产品规划部组织建设与AI团队升级' },
  { id: 'tm-ai-coding', title: '完成 AI Coding POC 基础建设：引入团队可用的 AI Coding 工具与样板场景，明确使用边界、操作指引和 POC 交付标准，完成 1～2 个产品团队样板 POC', okrName: '产品规划部组织建设与AI团队升级' },
  { id: 'tm-model', title: '形成产品团队能力模型初版，明确 AI Coding、MCP/Agent、业务穿透等关键能力要求', okrName: '产品规划部组织建设与AI团队升级' },
]

const pick = task => findTeamMilestone(task, team)?.id || null

test('flattens grouped team milestones into a flat list', () => {
  const flat = flattenTeamMilestones({ ok: true, data: { okrs: [{ okrId: 'o1', okrName: '方向', milestones: [{ id: 'm1', title: '里程碑' }] }] } })
  assert.equal(flat.length, 1)
  assert.equal(flat[0].okrName, '方向')
  assert.equal(flat[0].id, 'm1')
})

test('uses the personal OKR to map control-tower and data-asset work to the control-tower supervisor milestone', () => {
  assert.equal(pick({ title: '天眼货代追踪 v1.12.0 上线', okrName: '核心物流数据资产与应用建设' }), 'tm-control-tower')
  assert.equal(pick({ title: '控制塔风险预警中心产品架构规划方案', okrName: '物流控制塔产品升级与业务落地' }), 'tm-control-tower')
  assert.equal(pick({ title: '跟进JUSDA自营接口上线时间', okrName: '核心物流数据资产与应用建设' }), 'tm-control-tower')
})

test('matches content keywords for team AI, JusBuddy and self-operated milestones', () => {
  assert.equal(pick({ title: 'AI Coding 样板 POC' }), 'tm-ai-coding')
  assert.equal(pick({ title: 'AI Coding 交付标准固化' }), 'tm-ai-coding')
  assert.equal(pick({ title: 'CLI+AI 原型工作流固化' }), 'tm-cli-ai')
  assert.equal(pick({ title: 'MCP/Agent 能力应用' }), 'tm-model')
  assert.equal(pick({ title: '业务穿透能力沉淀' }), 'tm-model')
  assert.equal(pick({ title: 'JusBuddy/MCP：梳理各个系统能够CLI/MCP化的内容一起review' }), 'tm-jusbuddy')
  assert.equal(pick({ title: 'ideasTMS 对接空运事件（关联项目MLB PVD）' }), 'tm-self')
  assert.equal(pick({ title: '完成OKR制定与编写' }), 'tm-align')
})

test('matches supervisor milestones from PZ task steps and returns null for unrelated work', () => {
  assert.equal(pick({ title: '整理汇总2027年GEIC所有AI项目集并完成项目登记', steps: [{ title: '更新项目：物流控制塔智能分析排障助手' }] }), 'tm-control-tower')
  assert.equal(pick({ title: '资质合规（产品）：ISO 27701 认证' }), null)
  assert.equal(pick({ title: '编制营销活动中心关注微信服务号和绑定微信账号的模板内容' }), null)
})

test('an explicit valid teamMilestoneId wins and unknown ids are ignored for matching', () => {
  assert.equal(pick({ title: '任意标题', teamMilestoneId: 'tm-model' }), 'tm-model')
  assert.equal(pick({ title: '任意无关标题', teamMilestoneId: 'not-a-real-id' }), null)
})
