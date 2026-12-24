const fs = require('node:fs')
const path = require('node:path')

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
}

function getIsoWeeksInYear(year) {
  // Dec 28 is always in the final ISO week of the year.
  const d = new Date(Date.UTC(year, 11, 28))
  const dayNum = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - dayNum + 3)
  const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4))
  const firstDayNum = (firstThu.getUTCDay() + 6) % 7
  firstThu.setUTCDate(firstThu.getUTCDate() - firstDayNum + 3)
  return 1 + Math.round((d - firstThu) / (7 * 24 * 60 * 60 * 1000))
}

function sanitizeWeekKey(raw) {
  const s = String(raw || '').trim()
  const m = s.match(/^(\d{4})-W(\d{2})$/)
  if (!m) throw Object.assign(new Error('无效的周次标识（需如 2026-W49）'), { status: 400, exitCode: 2, code: 'INVALID_WEEK' })
  const year = Number(m[1])
  const week = Number(m[2])
  const maxWeek = getIsoWeeksInYear(year)
  if (year < 2000 || year > 2200 || week < 1 || week > maxWeek) {
    throw Object.assign(new Error(`无效的 ISO 周次：${s}（${year} 年有效范围为 W01–W${String(maxWeek).padStart(2, '0')}）`), {
      status: 400,
      exitCode: 2,
      code: 'INVALID_WEEK',
    })
  }
  return s
}

function cleanParagraph(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function uniqueStrings(arr) {
  const seen = new Set()
  const out = []
  for (const v of arr || []) {
    const s = String(v || '').trim()
    if (s && !seen.has(s)) {
      seen.add(s)
      out.push(s)
    }
  }
  return out
}

function buildWeeklyReviewPrompts({ weekLabel, weekRange, launchedOrReady = [], inProgress = [], otherAffairs = [] }) {
  const system = [
    '你是资深产品经理的周会汇报助手。前端卡片上方已经高亮列出了所有版本号和需求名称，因此你的总结绝对不要重复罗列需求名称。',
    '请把三类事项分别浓缩成 1~2 句极简、克制的中文结论（每段严格控制在 35~65 字以内）。',
    '严格要求：',
    '1. 仅输出 JSON 对象，包含 launchedSummary、inProgressSummary、affairsSummary 三个字符串字段，不要输出任何额外文字或代码块。',
    '2. 禁止使用编号、列表符号或 Markdown 语法（禁止 1. / - / * / **）。',
    '3. launchedSummary：只说清对哪些业务组有影响、验收/上线节奏以及是否有阻断或待确认项；若无需求写“本周暂无上线或可验收需求。”。',
    '4. inProgressSummary：只说清当前在研需求的推进节奏、影响哪些业务组，以及是否存在卡点/阻断；若无需求写“当前暂无进行中需求。”。',
    '5. affairsSummary：用一句话概括在办事务的重点与是否存在阻断；若无事务写“本周暂无其他在办事务。”。',
  ].join('\n')

  const fmtDemand = (d) => {
    const parts = [
      d.system ? `[${d.system}]` : '',
      d.versionNo ? `(${d.versionNo})` : '',
      d.title || '未命名需求',
      d.launchDate ? `上线:${d.launchDate}` : '',
      d.acceptanceDate ? `可验收:${d.acceptanceDate}` : '',
      d.status ? `状态:${d.status}` : '',
      Array.isArray(d.businessGroups) && d.businessGroups.length ? `影响业务组:${d.businessGroups.join('、')}` : '影响业务组:未标注',
      Array.isArray(d.blockers) && d.blockers.length ? `卡点/阻断:${d.blockers.join('；')}` : '卡点/阻断:无',
    ].filter(Boolean)
    return parts.join(' ')
  }

  const fmtAffair = (a) => {
    const parts = [
      a.title || '未命名事务',
      a.parentTitle ? `上级任务:${a.parentTitle}` : '',
      a.status ? `(${a.status})` : '',
      a.relation ? `关联:${a.relation}` : '',
      a.summary ? `进展:${String(a.summary).slice(0, 80)}` : '',
    ].filter(Boolean)
    return parts.join(' ')
  }

  const user = [
    `汇报周期：${weekLabel || ''}（${weekRange || ''}）`,
    '',
    `【一、本周上线 / 可验收（${launchedOrReady.length} 项）】`,
    launchedOrReady.length ? launchedOrReady.map(fmtDemand).join('\n') : '无',
    '',
    `【二、当前进行中（${inProgress.length} 项）】`,
    inProgress.length ? inProgress.map(fmtDemand).join('\n') : '无',
    '',
    `【三、其他在办事务（${otherAffairs.length} 项）】`,
    otherAffairs.length ? otherAffairs.map(fmtAffair).join('\n') : '无',
  ].join('\n')

  return { system, user }
}

function buildLocalWeeklyFallback({ launchedOrReady = [], inProgress = [], otherAffairs = [] }) {
  let launchedSummary = '本周暂无上线或可验收需求。'
  if (launchedOrReady.length) {
    const groups = uniqueStrings(launchedOrReady.flatMap(d => d.businessGroups || []))
    const blockers = uniqueStrings(launchedOrReady.flatMap(d => d.blockers || []))
    const groupText = groups.length ? `影响 ${groups.join('、')}` : '暂未标注跨业务组影响'
    const blockText = blockers.length ? `，存在卡点：${blockers[0]}。` : '，当前推进正常，暂无阻断。'
    launchedSummary = `${groupText}${blockText}`
  }

  let inProgressSummary = '当前暂无进行中需求。'
  if (inProgress.length) {
    const groups = uniqueStrings(inProgress.flatMap(d => d.businessGroups || []))
    const blockers = uniqueStrings(inProgress.flatMap(d => d.blockers || []))
    const groupText = groups.length ? `涉及 ${groups.join('、')}` : '暂未标注影响业务组'
    const blockText = blockers.length ? `，需关注阻断：${blockers[0]}。` : '，整体按计划推进，暂无阻断。'
    inProgressSummary = `${groupText}${blockText}`
  }

  let affairsSummary = '本周暂无其他在办事务。'
  if (otherAffairs.length) {
    const relations = uniqueStrings(otherAffairs.map(a => a.relation))
    const relText = relations.length ? `涉及 ${relations.slice(0, 3).join('、')} 等方向，` : ''
    affairsSummary = `${relText}共 ${otherAffairs.length} 项持续跟进中，暂无阻断。`
  }

  return { launchedSummary, inProgressSummary, affairsSummary }
}

function createWeeklyReviewStore(dataDir) {
  const rootDir = path.join(dataDir, 'weekly-reviews')
  const indexFile = path.join(rootDir, 'index.json')

  function readAllRaw({ strict = false } = {}) {
    if (!fs.existsSync(indexFile)) return []
    try {
      const parsed = JSON.parse(fs.readFileSync(indexFile, 'utf8'))
      if (!Array.isArray(parsed)) {
        if (strict) {
          throw Object.assign(new Error(`周报复盘索引格式损坏：${indexFile}`), {
            exitCode: 1,
            code: 'DATA_READ_FAILED',
          })
        }
        return []
      }
      return parsed
    } catch (err) {
      if (strict) {
        if (err && err.code === 'DATA_READ_FAILED') throw err
        throw Object.assign(new Error(`读取周报复盘失败：${err.message}`), {
          exitCode: 1,
          code: 'DATA_READ_FAILED',
        })
      }
      return []
    }
  }

  function writeAll(list) {
    ensureDir(rootDir)
    const sorted = [...list].sort((a, b) => String(b.weekKey || '').localeCompare(String(a.weekKey || '')))
    fs.writeFileSync(indexFile, JSON.stringify(sorted, null, 2), 'utf8')
    return sorted
  }

  function list(options = {}) {
    return readAllRaw(options).sort((a, b) => String(b.weekKey || '').localeCompare(String(a.weekKey || '')))
  }

  function save(payload = {}) {
    const weekKey = sanitizeWeekKey(payload.weekKey)
    const all = readAllRaw()
    const now = new Date().toISOString()
    const idx = all.findIndex(r => r.weekKey === weekKey)
    const prev = idx >= 0 ? all[idx] : null

    const record = {
      weekKey,
      weekStart: String(payload.weekStart || (prev && prev.weekStart) || '').slice(0, 10),
      weekEnd: String(payload.weekEnd || (prev && prev.weekEnd) || '').slice(0, 10),
      label: String(payload.label || (prev && prev.label) || weekKey),
      launchedOrReady: Array.isArray(payload.launchedOrReady) ? payload.launchedOrReady : (prev ? prev.launchedOrReady : []),
      inProgress: Array.isArray(payload.inProgress) ? payload.inProgress : (prev ? prev.inProgress : []),
      otherAffairs: Array.isArray(payload.otherAffairs) ? payload.otherAffairs : (prev ? prev.otherAffairs : []),
      launchedSummary: typeof payload.launchedSummary === 'string' ? payload.launchedSummary : (prev && typeof prev.launchedSummary === 'string' ? prev.launchedSummary : ''),
      inProgressSummary: typeof payload.inProgressSummary === 'string' ? payload.inProgressSummary : (prev && typeof prev.inProgressSummary === 'string' ? prev.inProgressSummary : ''),
      affairsSummary: typeof payload.affairsSummary === 'string' ? payload.affairsSummary : (prev && typeof prev.affairsSummary === 'string' ? prev.affairsSummary : ''),
      ragStatus: ['on_track', 'at_risk', 'blocked'].includes(payload.ragStatus) ? payload.ragStatus : ((prev && prev.ragStatus) || 'on_track'),
      blockersNote: typeof payload.blockersNote === 'string' ? payload.blockersNote : (prev && typeof prev.blockersNote === 'string' ? prev.blockersNote : ''),
      notices: Array.isArray(payload.notices) ? payload.notices : (prev && Array.isArray(prev.notices) ? prev.notices : []),
      generatedAt: String(payload.generatedAt || (prev && prev.generatedAt) || now),
      engine: String(payload.engine || (prev && prev.engine) || 'manual'),
      savedAt: (prev && prev.savedAt) || now,
      updatedAt: now,
    }

    if (idx >= 0) {
      all[idx] = record
    } else {
      all.unshift(record)
    }

    const sorted = writeAll(all)
    return { review: record, reviews: sorted }
  }

  function remove(payload = {}) {
    const weekKey = sanitizeWeekKey(payload.weekKey)
    const all = readAllRaw()
    const next = all.filter(r => r.weekKey !== weekKey)
    const sorted = writeAll(next)
    return { ok: true, reviews: sorted }
  }

  return {
    rootDir,
    indexFile,
    list,
    save,
    remove,
  }
}

module.exports = {
  createWeeklyReviewStore,
  buildWeeklyReviewPrompts,
  buildLocalWeeklyFallback,
  cleanParagraph,
  sanitizeWeekKey,
}
