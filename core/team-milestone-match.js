// Pick the most suitable supervisor (team) milestone from a PZ task's content.
// Team milestones are read from `pz team milestones`; rules target their current
// wording instead of hard-coding IDs so renamed/rotated milestones still work.

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim()

function flattenTeamMilestones(response) {
  const data = response && response.data !== undefined ? response.data : response
  if (Array.isArray(data)) return data
  const okrs = Array.isArray(data?.okrs) ? data.okrs : []
  return okrs.flatMap(group => (Array.isArray(group.milestones) ? group.milestones : []).map(m => ({
    ...m,
    okrName: m.okrName || group.okrName || '',
    okrId: m.okrId || group.okrId || '',
  })))
}

function taskText(task) {
  const parts = [
    task?.title,
    task?.description,
    task?.okrName,
    task?.latestProgress,
    ...(Array.isArray(task?.steps) ? task.steps.map(s => s?.title || s?.text || s) : []),
  ]
  return parts.map(clean).filter(Boolean).join('\n')
}

function contentRules() {
  return [
    // AI Coding POC / delivery standards -> AI Coding POC milestone
    { find: /AI\s*Coding\s*POC|AI\s*Coding\s*样板/i, test: /AI\s*Coding|样板\s*POC|POC.*(?:交付标准|基础建设)/i },
    { find: /CLI\s*[+＋]\s*AI|固化产品侧\s*CLI/i, test: /CLI\s*[+＋]\s*AI|原型快速交付工作流|UI\s*Skill|工作流.*复盘|年度复盘.*工作流/i },
    { find: /形成产品团队能力模型|能力模型初版/i, test: /能力模型|MCP\s*[\/、]?\s*Agent|业务穿透/i },
    { find: /JusBuddy.*CLI|【一横·JusBuddy】/i, test: /JusBuddy|CLI|MCP|供应链.*插件|高频.*查询/i },
    { find: /【自营】|自营专项/i, test: /MLB\s*PVD|自营专项|eVMI|ASN\b|中越\s*P0/i },
    { find: /年度重点对齐|分工与跨产品线协同机制/i, test: /年度.*(?:对齐|重点)|战略大会|OKR.*(?:制定|编写)|协作机制/i },
    { find: /管理看板/i, test: /管理看板|编程方式.*管理/i },
    { find: /juslink产品介绍|演示视频/i, test: /juslink.*(?:产品介绍|演示视频)|演示视频/i },
    { find: /华工|康宁/i, test: /华工|康宁|美墨.*越南.*BU|越南.*BU.*POC|需求挖掘.*POC/i },
    { find: /\bPOM\b|园区庶务仓|ideas\s*WMS/i, test: /\bPOM\b|ideas\s*WMS|园区庶务仓|庶务仓/i },
    { find: /4PL.*JusGo|推进\s*4PL/i, test: /4PL|JusGo/i },
    { find: /国际运输\s*TMS|国际运输TMS/i, test: /国际运输\s*TMS|ideasTMS|\bTMS\b/i },
    { find: /物流控制塔/i, test: /物流控制塔|美墨|中墨|晴雨表|运输追踪|货代|船司|单号识别|覆盖率|数据资产|数据采集|风险预警|Trace.*Tracking|JUSDA|末端配送|物料追踪|异常归因|控制塔|采购订单|采购跟单|GEIC.*AI\s*项目/i },
  ]
}

function findTeamMilestone(task, teamMilestones) {
  const milestones = Array.isArray(teamMilestones) ? teamMilestones : []
  if (!milestones.length) return null
  const explicit = clean(task?.teamMilestoneId)
  if (explicit) {
    const existing = milestones.find(m => clean(m.id) === explicit)
    if (existing) return existing
  }
  const okrName = clean(task?.okrName)
  // The two core delivery OKRs roll up to the supervisor's logistics control
  // tower milestone. This is stronger than loose keyword matching and keeps
  // the task's personal milestone/OKR untouched.
  if (/物流控制塔产品升级与业务落地|核心物流数据资产与应用建设/.test(okrName)) {
    const controlTower = milestones.find(m => /物流控制塔/.test(`${m.okrName || ''} ${m.title || ''}`))
    if (controlTower) return controlTower
  }
  const text = taskText(task)
  for (const rule of contentRules()) {
    if (rule.test && !rule.test.test(text)) continue
    if (rule.find && !rule.test && !(rule.find.test(clean(task?.title)) || rule.find.test(text))) continue
    const found = milestones.find(m => rule.find.test(`${m.title || ''}\n${m.okrName || ''}`))
    if (found) return found
  }
  return null
}

module.exports = { flattenTeamMilestones, taskText, findTeamMilestone }
