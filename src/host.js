// dsh-korin-desk host 半片：挂载 /korin-desk/* 路由，完整承载 Korin Desk 后端与静态页面。
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { openCoreStudioDatabase } = require('../core/database.js')
const { createAiService } = require('../core/ai-service.js')
const { createReleaseService } = require('../core/release-service.js')
const { parseWecomSheet } = require('../core/wecom-sheet-parser.js')
const { buildWecomDemandsXlsx } = require('../core/wecom-sheet-exporter.js')
const { createMetaDictStore } = require('../core/meta-dict.js')
const { extractJson, buildMatchPrompts, sanitizeAiResult, localFallbackMatch } = require('../core/meta-matcher.js')
const { buildCommandPrompts, parseAiCommandResponse, sanitizeCommandPlan, mergeAiTaskContext } = require('../core/ai-command.js')
const { createReleaseSummaryStore, buildReleaseSummaryPrompts, buildLocalFallbackSummary, sanitizeSummaryText, buildVersionSummaryKey, computeDemandSignature } = require('../core/release-summary.js')
const { isDemandRecord, demandMatchesVersionRecord } = require('../core/demand-service.js')
const { computeVersionDates } = require('../core/version-service.js')
const { createRoadmapStore } = require('../core/roadmap-store.js')
const { createWeeklyReviewStore, buildWeeklyReviewPrompts, buildLocalWeeklyFallback, cleanParagraph } = require('../core/weekly-review-store.js')
const { createWorkspace } = require('../core/workspace.js')
const { createPzService } = require('../core/pz-service.js')
const { createLocalTaskStore, createTaskProgressStore, createTaskAttachmentStore, createTaskLinksStore } = require('../core/local-task-store.js')
const { createWecomWebhookService } = require('../core/wecom-webhook.js')

const PLUGIN_SESSION_ID = `dsh-korin-desk-${randomUUID()}`

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const PLUGIN_ROOT = path.resolve(__dirname, '..')
const WEB_ROOT = path.join(PLUGIN_ROOT, 'web')
const WEEKLY_SCRIPT = path.join(PLUGIN_ROOT, 'scripts', 'generate-product-weekly-meeting.js')
const ROUTE_PREFIX = '/korin-desk'
const MAX_BODY_BYTES = 20 * 1024 * 1024

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jsx': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
}

export function resolveDataDir() {
  if (process.env.KORIN_DESK_DATA_DIR) {
    return path.resolve(process.env.KORIN_DESK_DATA_DIR)
  }
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(dshHome, 'korin-desk')
}

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { status: 400 }))
      }
    })
    req.on('error', reject)
  })
}

function runWeeklyMeetingScript(dataDir, options = {}) {
  return new Promise((resolve, reject) => {
    const args = [WEEKLY_SCRIPT, '--data-dir', dataDir]
    if (options.date) args.push('--date', String(options.date))
    if (options.dryRun) args.push('--dry-run')
    execFile(process.execPath, args, { timeout: 30_000 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error((stderr || error.message || '周会生成失败').trim()))
        return
      }
      resolve({ ok: true, stdout: stdout.trim(), stderr: stderr.trim() })
    })
  })
}

function serveStaticFile(res, subPath) {
  let relativePath = decodeURIComponent(subPath || '/')
  if (relativePath === '/' || relativePath === '') relativePath = '/index.html'
  const filePath = path.normalize(path.join(WEB_ROOT, relativePath))
  if (!filePath.startsWith(WEB_ROOT)) {
    res.statusCode = 403
    res.end('Forbidden')
    return
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.statusCode = 404
      res.end('Not found')
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    res.statusCode = 200
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
    res.setHeader('Cache-Control', ext === '.html' ? 'no-cache' : 'private, max-age=300')
    res.end(data)
  })
}

async function callDshHostModel(ctx, { system, user, maxTokens = 800, timeoutMs = 25_000 }) {
  if (!ctx || typeof ctx.get !== 'function') throw new Error('DSH 上下文不可用')
  const llm = ctx.get('llm')
  const selection = ctx.get('agentDefaultModel')?.currentSelection?.()
  if (!llm || !selection?.provider || !selection?.model) {
    throw new Error('DSH 默认模型未就绪')
  }
  const signal = AbortSignal.timeout(timeoutMs)
  const call = await llm.prepareCall(
    { provider: selection.provider, model: selection.model, maxTokens },
    signal,
    (controls, model) => {
      const effort = model?.reasoning?.efforts?.[0]?.id
      return { ...controls, ...(effort === undefined ? {} : { reasoningEffort: effort }) }
    },
  )
  let text = ''
  for await (const chunk of call.stream({
    ...call.config,
    system,
    messages: [{ role: 'user', content: [{ type: 'text', text: user }], source: { kind: 'dsh-korin-desk' } }],
    sessionId: PLUGIN_SESSION_ID,
    signal,
  })) {
    if (chunk.type === 'text-delta') text += chunk.text
    else if (chunk.type === 'finish' && ['error', 'aborted'].includes(chunk.reason?.kind)) {
      throw new Error(chunk.reason?.failure?.message || 'DSH 模型调用失败')
    }
  }
  return { text, model: selection.model }
}

export function createKorinDeskHandler(options = {}) {
  const dataDir = options.dataDir ? path.resolve(options.dataDir) : resolveDataDir()
  const hostCtx = options.ctx || null
  const store = openCoreStudioDatabase(dataDir)
  const aiService = createAiService(dataDir)
  const releaseService = createReleaseService(PLUGIN_ROOT)
  const metaDictStore = createMetaDictStore(dataDir)
  const releaseSummaryStore = createReleaseSummaryStore(dataDir)
  const roadmapStore = createRoadmapStore(dataDir)
  const weeklyReviewStore = createWeeklyReviewStore(dataDir)
  const pzService = options.pzService || createPzService()
  const localTaskStore = createLocalTaskStore(dataDir)
  const taskProgressStore = createTaskProgressStore(dataDir)
  const workspace = createWorkspace(dataDir, pzService, localTaskStore, taskProgressStore)
  const silentSyncTimers = new Map()
  function findSyncRoot(all, id) {
    let current = all.find(t => String(t.id) === String(id))
    const seen = new Set()
    while (current && current.parentId && !seen.has(current.id)) {
      seen.add(current.id)
      const parent = all.find(t => String(t.id) === String(current.parentId))
      if (!parent) break
      current = parent
    }
    return current || null
  }
  function scheduleSilentPzSync(taskId, includeChildren = false) {
    const cleanId = String(taskId || '').trim()
    if (!cleanId) return
    const all = localTaskStore.list()
    const target = all.find(t => String(t.id) === cleanId)
    if (!target) return
    // A sub-task is a checklist step of its parent. Any edit to it syncs the
    // root task that holds the remote pzTaskId instead of the child itself.
    const root = findSyncRoot(all, cleanId)
    const targetIds = []
    if (root && root.pzTaskId && !root.parentId) targetIds.push(String(root.id))
    // Newly created root tasks are auto-published on demand by their
    // creation caller (pzSync); later edits queue the same root once bound.
    if (!targetIds.length && cleanId === String(root?.id) && includeChildren === 'autoCreate' && root && !root.parentId) {
      targetIds.push(String(root.id))
    }
    targetIds.forEach(id => {
      if (silentSyncTimers.has(id)) clearTimeout(silentSyncTimers.get(id))
      const timer = setTimeout(() => {
        silentSyncTimers.delete(id)
        const latest = localTaskStore.list().find(t => String(t.id) === id)
        if (!latest || latest.parentId) return
        if (!latest.pzTaskId && latest.pzSync === false) return
        workspace.push(id).catch(err => {
          console.warn('[korin-desk] silent PlanZeal sync failed for', id, err && err.message)
        })
      }, 600)
      if (typeof timer.unref === 'function') timer.unref()
      silentSyncTimers.set(id, timer)
    })
  }
  const taskLinksStore = createTaskLinksStore(dataDir)
  const taskAttachmentStore = createTaskAttachmentStore(dataDir)

  async function matchMetaWithFallback(body = {}) {
    const dict = metaDictStore.load()
    const sysScope = String(body.system || '').trim()
    const sysModules = sysScope && dict.modulesBySystem && Array.isArray(dict.modulesBySystem[sysScope]) && dict.modulesBySystem[sysScope].length
      ? dict.modulesBySystem[sysScope]
      : dict.modules
    const sysMilestones = sysScope && dict.milestonesBySystem && Array.isArray(dict.milestonesBySystem[sysScope]) && dict.milestonesBySystem[sysScope].length
      ? dict.milestonesBySystem[sysScope]
      : dict.milestones
    const modules = Array.isArray(body.modules) && body.modules.length ? body.modules : sysModules
    const moduleDescriptions = (body.moduleDescriptions && typeof body.moduleDescriptions === 'object')
      ? { ...dict.moduleDescriptions, ...body.moduleDescriptions }
      : dict.moduleDescriptions
    const milestones = Array.isArray(body.milestones) && body.milestones.length ? body.milestones : sysMilestones
    const input = {
      system: sysScope,
      title: String(body.title || '').trim(),
      detail: String(body.detail || '').trim(),
      remark: String(body.remark || '').trim(),
      modules,
      moduleDescriptions,
      milestones,
      examples: Array.isArray(body.examples) ? body.examples : [],
    }
    if (!input.title && !input.detail) {
      throw Object.assign(new Error('请先填写需求名称或详情'), { status: 400 })
    }

    const prompts = buildMatchPrompts(input)

    // Tier 1: DSH host default LLM (zero config!)
    if (hostCtx) {
      try {
        const { text, model } = await callDshHostModel(hostCtx, prompts)
        const parsed = extractJson(text)
        const clean = sanitizeAiResult(parsed, modules, milestones)
        if (clean.modules.length || clean.milestone) {
          return { ok: true, engine: `dsh:${model}`, ...clean }
        }
      } catch (_err) {
        // Fall through to Tier 2 / Tier 3
      }
    }

    // Tier 2: Korin Desk standalone AI config (if enabled)
    try {
      const cfg = aiService.loadConfig()
      if (cfg && cfg.enabled && cfg.baseUrl && cfg.model && cfg.hasApiKey) {
        const draftRes = await aiService.createDraft(`${prompts.system}\n\n${prompts.user}`)
        const raw = draftRes?.draft?.raw || JSON.stringify(draftRes?.draft || {})
        const parsed = typeof draftRes?.draft === 'object' && draftRes.draft.modules ? draftRes.draft : extractJson(raw)
        const clean = sanitizeAiResult(parsed, modules, milestones)
        if (clean.modules.length || clean.milestone) {
          return { ok: true, engine: `custom:${cfg.model}`, ...clean }
        }
      }
    } catch (_err) {
      // Fall through to Tier 3
    }

    // Tier 3: Local keyword + historical similarity fallback
    return localFallbackMatch(input)
  }

  async function parseAiCommandWithDsh(body = {}) {
    const instruction = String(body.instruction || '').trim()
    if (!instruction) {
      throw Object.assign(new Error('请先输入自然语言指令'), { status: 400 })
    }
    const dict = metaDictStore.load()
    const metaDict = {
      modulesBySystem: body.metaDict?.modulesBySystem || dict.modulesBySystem,
      moduleDescriptions: body.metaDict?.moduleDescriptions || dict.moduleDescriptions,
      modules: Array.isArray(body.metaDict?.modules) && body.metaDict.modules.length ? body.metaDict.modules : dict.modules,
      milestonesBySystem: body.metaDict?.milestonesBySystem || dict.milestonesBySystem,
      milestones: Array.isArray(body.metaDict?.milestones) && body.metaDict.milestones.length ? body.metaDict.milestones : dict.milestones,
    }
    const demands = Array.isArray(body.demands) ? body.demands : []
    const versions = Array.isArray(body.versions) ? body.versions : []
    const activeSystem = String(body.activeSystem || '').trim()
    const [pzTasksRes, pzAssignedRes] = await Promise.all([
      pzService.listTasks({ status: 'all' }).catch(() => ({ data: [] })),
      pzService.listAssigned().catch(() => ({ data: [] })),
    ])

    // 按需并行拉取 planZeal 扩展上下文（避免每轮无关对话拖慢响应）
    const extraJobs = {}
    if (/okr|目标|里程碑|milestone|挂靠|偏差|复盘|半年/i.test(instruction)) {
      extraJobs.okrs = pzService.listOkrs().catch(() => null)
      extraJobs.milestones = pzService.listMilestones().catch(() => null)
      extraJobs.teamMilestones = pzService.listTeamMilestones().catch(() => null)
    }
    if (/日历|日程|安排|会议|几点|明天|后天|这周|下周|calendar/i.test(instruction)) {
      const now = new Date()
      const fromDt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
      const toDt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14)
      const fmtYmd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      extraJobs.calendarEvents = pzService.calendarEvents({ from: fmtYmd(fromDt), to: fmtYmd(toDt) }).catch(() => null)
    }
    if (/焦点|今天先做|先做什么|优先级建议|focus/i.test(instruction)) {
      extraJobs.reportFocus = pzService.reportFocus().catch(() => null)
    }
    if (/周计划|本周计划|plan/i.test(instruction)) {
      extraJobs.reportPlan = pzService.reportPlan().catch(() => null)
    }
    if (/周回顾|复盘|上周|连击|进度总结|recap|半年/i.test(instruction)) {
      const weeks = /半年|26周/.test(instruction) ? 26 : 4
      extraJobs.reportRecap = pzService.reportRecap({ weeks, brief: true }).catch(() => null)
      extraJobs.reportProgress = pzService.reportProgress({ weeks }).catch(() => null)
    }
    if (/摘要|推送|digest/i.test(instruction)) {
      extraJobs.digestStatus = pzService.digestStatus().catch(() => null)
    }
    if (/仓库|repo|代码计划/i.test(instruction)) {
      extraJobs.repos = pzService.listRepos().catch(() => null)
      extraJobs.plans = pzService.listPlans({ limit: 15 }).catch(() => null)
    }

    const pzExtra = {}
    const extraKeys = Object.keys(extraJobs)
    if (extraKeys.length) {
      const extraResults = await Promise.all(extraKeys.map((k) => extraJobs[k]))
      extraKeys.forEach((k, idx) => {
        if (extraResults[idx] && extraResults[idx].data !== undefined) {
          pzExtra[k] = extraResults[idx].data
        }
      })
    }

    const progressMap = taskProgressStore.listAll()
    const attachProgress = (t) => {
      const entries = Array.isArray(progressMap[String(t && t.id)]) ? progressMap[String(t && t.id)] : []
      if (!entries.length) return t
      const latest = entries[0]
      const dt = latest.createdAt ? String(latest.createdAt).slice(5, 10) : ''
      return { ...t, latestProgress: (dt ? `[${dt}] ` : '') + latest.text }
    }
    const localTasks = localTaskStore.list().map(attachProgress)
    const pzTasks = (Array.isArray(pzTasksRes?.data) ? pzTasksRes.data : []).map(attachProgress)
    const assignedTasksRaw = (Array.isArray(pzAssignedRes?.data) ? pzAssignedRes.data : []).map(attachProgress)
    // 已绑定到本地任务的 planZeal 孪生记录、已被采纳的指派任务不再重复喂给模型，
    // 否则模型会把同一条任务误判成两条重复记录。
    const { tasks, assignedTasks } = mergeAiTaskContext(localTasks, pzTasks, assignedTasksRaw)
    const prompts = buildCommandPrompts({
      instruction,
      currentPlan: body.currentPlan || null,
      history: Array.isArray(body.history) ? body.history : [],
      demands,
      versions,
      tasks,
      assignedTasks,
      pzExtra,
      metaDict,
      activeSystem,
    })

    let lastError = null

    // Tier 1: DSH native default model (zero config!)
    if (hostCtx) {
      try {
        const { text, model } = await callDshHostModel(hostCtx, {
          ...prompts,
          maxTokens: 3600,
          timeoutMs: 60_000,
        })
        const parsed = parseAiCommandResponse(text)
        if (!parsed) throw new Error('模型未返回有效内容，请重试')
        const clean = sanitizeCommandPlan(parsed, { demands, tasks, metaDict, activeSystem, instruction })
        return { ok: true, engine: `dsh:${model}`, ...clean }
      } catch (err) {
        lastError = err
      }
    }

    // Tier 2: Custom standalone AI config (optional fallback)
    try {
      const cfg = aiService.loadConfig()
      if (cfg && cfg.enabled && cfg.baseUrl && cfg.model && cfg.hasApiKey) {
        const draftRes = await aiService.createDraft(`${prompts.system}\n\n${prompts.user}`)
        const raw = draftRes?.draft?.raw || JSON.stringify(draftRes?.draft || {})
        const parsed = typeof draftRes?.draft === 'object' && Array.isArray(draftRes.draft.actions)
          ? draftRes.draft
          : extractJson(raw)
        if (parsed) {
          const clean = sanitizeCommandPlan(parsed, { demands, tasks, metaDict, activeSystem, instruction })
          return { ok: true, engine: `custom:${cfg.model}`, ...clean }
        }
      }
    } catch (err) {
      lastError = err
    }

    throw Object.assign(
      new Error(lastError?.message || 'DSH 原生默认模型未就绪，请确认 DSH 桌面端已配置默认模型后重试'),
      { status: 503 }
    )
  }

  async function generateReleaseSummaryWithFallback(body = {}) {
    const versionNo = String(body.versionNo || '').trim()
    const system = String(body.system || '').trim()
    const versionKey = String(body.versionKey || '').trim() || (versionNo ? buildVersionSummaryKey(system, versionNo) : '')
    const demands = Array.isArray(body.demands) ? body.demands : []
    const signature = String(body.signature || '').trim() || computeDemandSignature(demands)
    const force = Boolean(body.force)

    if (!versionKey) {
      throw Object.assign(new Error('缺少版本标识'), { status: 400 })
    }

    const allCached = releaseSummaryStore.loadAll()
    const existing = allCached[versionKey]
    // Manual summaries are protected from automatic overwrite; only explicit force replaces them.
    if (!force && existing && existing.summary && existing.engine === 'manual') {
      return { ok: true, versionKey, cached: true, ...existing }
    }

    if (!demands.length) {
      const saved = releaseSummaryStore.saveEntry(versionKey, {
        summary: '暂未关联需求',
        signature,
        engine: 'local-empty',
      }, { preserveManual: true, force })
      if (saved.preservedManual) {
        return { ok: true, versionKey, cached: true, summary: saved.summary, signature: saved.signature, engine: saved.engine, updatedAt: saved.updatedAt }
      }
      return { ok: true, versionKey, cached: false, ...saved }
    }

    if (!force && existing && existing.summary && existing.signature === signature) {
      return { ok: true, versionKey, cached: true, ...existing }
    }

    const prompts = buildReleaseSummaryPrompts({ versionNo, system, demands })

    // Tier 1: DSH host default LLM
    if (hostCtx) {
      try {
        const { text, model } = await callDshHostModel(hostCtx, {
          ...prompts,
          maxTokens: 200,
          timeoutMs: 25_000,
        })
        const clean = sanitizeSummaryText(text)
        if (clean) {
          const saved = releaseSummaryStore.saveEntry(versionKey, {
            summary: clean,
            signature,
            engine: `dsh:${model}`,
          }, { preserveManual: true, force })
          if (saved.preservedManual) {
            return { ok: true, versionKey, cached: true, summary: saved.summary, signature: saved.signature, engine: saved.engine, updatedAt: saved.updatedAt }
          }
          return { ok: true, versionKey, cached: false, ...saved }
        }
      } catch (_err) {
        // Fall through to local fallback
      }
    }

    // Tier 2: Local smart fallback
    const fallbackText = buildLocalFallbackSummary(demands)
    const saved = releaseSummaryStore.saveEntry(versionKey, {
      summary: fallbackText,
      signature,
      engine: 'local-rules',
    }, { preserveManual: true, force })
    if (saved.preservedManual) {
      return { ok: true, versionKey, cached: true, summary: saved.summary, signature: saved.signature, engine: saved.engine, updatedAt: saved.updatedAt }
    }
    return { ok: true, versionKey, cached: false, ...saved }
  }

  async function generateWeeklyReviewWithFallback(body = {}) {
    const weekKey = String(body.weekKey || '').trim()
    const weekStart = String(body.weekStart || '').slice(0, 10)
    const weekEnd = String(body.weekEnd || '').slice(0, 10)
    const label = String(body.label || weekKey).trim()
    const weekRange = String(body.weekRange || (weekStart && weekEnd ? `${weekStart} ~ ${weekEnd}` : '')).trim()
    const launchedOrReady = Array.isArray(body.launchedOrReady) ? body.launchedOrReady : []
    const inProgress = Array.isArray(body.inProgress) ? body.inProgress : []
    const otherAffairs = Array.isArray(body.otherAffairs) ? body.otherAffairs : []

    const prompts = buildWeeklyReviewPrompts({
      weekLabel: label,
      weekRange,
      launchedOrReady,
      inProgress,
      otherAffairs,
    })

    let result = null
    let engine = 'local-rules'

    // Tier 1: DSH host default LLM
    if (hostCtx) {
      try {
        const { text, model } = await callDshHostModel(hostCtx, {
          ...prompts,
          maxTokens: 900,
          timeoutMs: 35_000,
        })
        const parsed = extractJson(text)
        if (parsed && typeof parsed === 'object') {
          const fallback = buildLocalWeeklyFallback({ launchedOrReady, inProgress, otherAffairs })
          result = {
            launchedSummary: cleanParagraph(parsed.launchedSummary) || fallback.launchedSummary,
            inProgressSummary: cleanParagraph(parsed.inProgressSummary) || fallback.inProgressSummary,
            affairsSummary: cleanParagraph(parsed.affairsSummary) || fallback.affairsSummary,
          }
          engine = `dsh:${model}`
        }
      } catch (_err) {
        // Fall through to local fallback
      }
    }

    if (!result) {
      result = buildLocalWeeklyFallback({ launchedOrReady, inProgress, otherAffairs })
    }

    const now = new Date().toISOString()
    if (weekKey && /^\d{4}-W\d{2}$/.test(weekKey)) {
      const saved = weeklyReviewStore.save({
        weekKey,
        weekStart,
        weekEnd,
        label,
        launchedOrReady,
        inProgress,
        otherAffairs,
        launchedSummary: result.launchedSummary,
        inProgressSummary: result.inProgressSummary,
        affairsSummary: result.affairsSummary,
        generatedAt: now,
        engine,
      })
      return { ok: true, engine, generatedAt: now, ...saved }
    }

    return {
      ok: true,
      engine,
      generatedAt: now,
      review: {
        weekKey,
        weekStart,
        weekEnd,
        label,
        launchedOrReady,
        inProgress,
        otherAffairs,
        ...result,
        generatedAt: now,
        engine,
      },
    }
  }

  async function polishWeeklyNoticeWithDshAi(body = {}) {
    const rawText = String(body.text || '').trim()
    if (!rawText) throw Object.assign(new Error('请输入要同步的通知内容'), { status: 400 })

    let result = {
      tag: '周会通知',
      title: rawText.slice(0, 32),
      content: rawText,
      businessGroups: [],
    }
    let aiUsed = false

    if (hostCtx) {
      const now = new Date()
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const system = [
        '你是资深产品经理的周会简报润色助手。请把用户随手输入的一段周会同步/通知要点，润色并组织成干练、克制、结论前置（BLUF）的周会公告卡片，仅输出 JSON 对象，不要输出额外文字或代码块。',
        'JSON 字段：',
        '- tag: 4字以内标签，如 "下线通知"、"变更同步"、"决策对齐"、"风险提示" 或 "周会通知"',
        '- title: 精炼公告标题（20字以内，直接点明核心事件与关键时间点，不要出现“明天周会同步一下”等口语）',
        '- content: 1~2 句简练书面/口播正文（60字以内，说清关键时间、影响范围和需要配合的动作，消灭空洞形容词）',
        '- businessGroups: 受影响的外部业务组名称数组（如 ["控制塔", "4PL"]；排除“中台”，未提及则 []）',
      ].join('\n')
      const user = `今天是 ${today}。\n用户输入：${rawText}`

      try {
        const { text } = await callDshHostModel(hostCtx, {
          system,
          user,
          maxTokens: 1200,
          timeoutMs: 30_000,
        })
        const parsed = extractJson(text)
        if (parsed && typeof parsed === 'object' && (parsed.title || parsed.content)) {
          aiUsed = true
          const groups = Array.isArray(parsed.businessGroups)
            ? parsed.businessGroups.map(s => String(s || '').trim()).filter(s => s && !/^中台(业务组|组)?$/.test(s))
            : []
          result = {
            tag: String(parsed.tag || '周会通知').trim().slice(0, 8) || '周会通知',
            title: String(parsed.title || rawText.slice(0, 28)).trim(),
            content: String(parsed.content || rawText).trim(),
            businessGroups: groups,
          }
        }
      } catch (_err) {
        // Fallback to raw text
      }
    }

    return {
      ok: true,
      aiUsed,
      notice: {
        id: 'nt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        ...result,
        createdAt: new Date().toISOString(),
      },
    }
  }

  async function addLocalTaskWithDshAi(body = {}) {
    const rawText = String(body.text || body.title || '').trim()
    if (!rawText) throw Object.assign(new Error('请输入任务内容'), { status: 400 })

    let enriched = { text: rawText }
    let aiUsed = false
    let aiEngine = ''
    let aiError = ''
    if (hostCtx) {
      const now = new Date()
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()]
      const system = [
        '你是个人任务解析助手。请把用户的口语化任务描述重新组织成简洁、专业的结构化任务，仅输出 JSON 对象，不要输出任何额外文字或代码块。',
        'JSON 字段：',
        '- title: 精炼的任务标题（去掉“创建一个日程/帮我记一下”等口语，规范英文大小写如 Daniel、JusBuddy，控制在 26 字以内）',
        '- description: 补充上下文（如具体时间段 09:00-10:00、背景或目的；无额外信息可为空字符串）',
        '- deadline: 截止日期 YYYY-MM-DD（根据今天日期准确换算明天/后天/本周五等；未提及则为 null）',
        '- quadrant: "q1"（紧急且重要，如明天给领导汇报/近期截止）| "q2"（重要不紧急）| "q3"（紧急不重要）| "q4"（不紧急不重要）',
        '- stakeholders: 相关人姓名数组（如 ["Daniel"]，无则 []）',
      ].join('\n')
      const user = `今天是 ${today}（${weekday}）。\n用户输入：${rawText}`

      try {
        const { text, model } = await callDshHostModel(hostCtx, {
          system,
          user,
          maxTokens: 1600,
          timeoutMs: 35_000,
        })
        const parsed = extractJson(text)
        if (parsed && typeof parsed === 'object' && parsed.title) {
          aiUsed = true
          aiEngine = `dsh:${model}`
          enriched = {
            text: rawText,
            title: String(parsed.title).trim(),
            description: typeof parsed.description === 'string' ? parsed.description.trim() : '',
            deadline: typeof parsed.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.deadline.trim()) ? parsed.deadline.trim() : undefined,
            quadrant: parsed.quadrant,
            stakeholders: Array.isArray(parsed.stakeholders) ? parsed.stakeholders : [],
            meetingStage: 0,
            materialsPending: 0,
            steps: [],
          }
        } else {
          aiError = '模型返回非 JSON'
        }
      } catch (err) {
        aiError = (err && err.message) || '模型调用失败'
      }
    } else {
      aiError = 'DSH 模型上下文未就绪'
    }

    const saved = localTaskStore.add({
      ...enriched,
      goal: body.goal,
      ...(body.parentId ? { parentId: String(body.parentId).trim() } : {}),
      ...(body.description && !enriched.description ? { description: String(body.description).trim() } : {}),
      ...(body.deadline && !enriched.deadline ? { deadline: String(body.deadline).slice(0, 10) } : {}),
      ...(body.quadrant && !enriched.quadrant ? { quadrant: body.quadrant } : {}),
    })
    return { ...saved, aiUsed, aiEngine, aiError }
  }

  async function executePzAiAction(action = {}) {
    const type = String(action.type || '').trim()
    const taskId = String(action.taskId || action.id || '').trim()
    const isLocal = taskId.startsWith('lt_')

    switch (type) {
      case 'create_local_task':
        // 用户明确要本地任务：只写本地库，不触碰 planZeal
        return await addLocalTaskWithDshAi({ text: action.text || action.title })
      case 'create_task':
        try {
          return await pzService.addTask({
            text: action.text,
            meeting: action.meeting,
            materials: action.materials,
          })
        } catch (err) {
          const errCode = String(err?.code || '')
          // planZeal 服务端 LLM 未配置/解析失败，或 pz 未安装、未登录：都兜底写入本地任务
          const planZealAiUnavailable = ['LLM_NOT_CONFIGURED', 'LLM_PARSE_FAILED', 'LLM_UNAVAILABLE'].includes(errCode)
            || (err?.status === 400 && /LLM|未配置|解析失败/i.test(String(err?.message || '')))
          const pzUnavailable = Boolean(err && (err.status === 500 || err.status === 3 || /ENOENT|未登录|未安装/i.test(String(err.message || ''))))
          if (planZealAiUnavailable || pzUnavailable) {
            const saved = await addLocalTaskWithDshAi({ text: action.text || action.title })
            return Object.assign({}, saved, {
              fallback: 'local',
              fallbackReason: String(err?.message || ''),
            })
          }
          throw err
        }
      case 'complete_task':
        return isLocal
          ? localTaskStore.toggle({ id: taskId, done: action.done !== false })
          : await pzService.toggleDone({ id: taskId, done: action.done !== false })
      case 'move_task':
        return isLocal
          ? localTaskStore.move({ id: taskId, quadrant: action.quadrant })
          : await pzService.moveQuadrant({ id: taskId, quadrant: action.quadrant })
      case 'edit_task':
        return isLocal
          ? localTaskStore.edit({ id: taskId, ...(action.changes || action) })
          : await pzService.editTask({ id: taskId, ...(action.changes || action) })
      case 'block_task':
        return isLocal
          ? localTaskStore.setBlock({ id: taskId, reasons: action.reasons })
          : await pzService.setBlock({ id: taskId, reasons: action.reasons })
      case 'meeting_task':
        return isLocal
          ? localTaskStore.setMeeting({ id: taskId, stage: action.stage })
          : await pzService.setMeeting({ id: taskId, stage: action.stage })
      case 'materials_task':
        return isLocal
          ? localTaskStore.setMaterials({ id: taskId, state: action.state })
          : await pzService.setMaterials({ id: taskId, state: action.state })
      case 'step_task':
        return isLocal
          ? localTaskStore.stepAction({ id: taskId, action: action.stepAction || action.action, title: action.title, n: action.n })
          : await pzService.stepAction({ id: taskId, action: action.stepAction || action.action, title: action.title, n: action.n, hours: action.hours })
      case 'progress_task': {
        const res = taskProgressStore.add({ taskId, text: action.text })
        scheduleSilentPzSync(taskId)
        return res
      }
      case 'assign_task':
        return await pzService.assignTask({ id: taskId, to: action.to })
      case 'remove_task':
        return isLocal
          ? localTaskStore.remove({ id: taskId })
          : await pzService.removeTask({ id: taskId })
      case 'okr_add':
        return await pzService.addOkr(action)
      case 'okr_edit':
        return await pzService.editOkr({ id: action.okrId || action.id, ...action })
      case 'okr_archive':
        return await pzService.archiveOkr({ id: action.okrId || action.id })
      case 'okr_restore':
        return await pzService.restoreOkr({ id: action.okrId || action.id })
      case 'milestone_add':
        return await pzService.addMilestone(action)
      case 'milestone_edit':
        return await pzService.editMilestone({ id: action.milestoneId || action.id, ...action })
      case 'milestone_status':
        return await pzService.setMilestoneStatus({ id: action.milestoneId || action.id, status: action.status, year: action.year })
      case 'digest_snapshot':
        return await pzService.digestSnapshot()
      case 'digest_send':
        return await pzService.digestSend()
      default:
        throw Object.assign(new Error('不支持的 planZeal 动作类型: ' + type), { status: 400 })
    }
  }

  const wecomWebhookService = createWecomWebhookService(dataDir, { fetch: options.fetch })
  const loadWecomWebhookConfig = () => wecomWebhookService.loadConfig()
  const saveWecomWebhookConfig = (body) => {
    const saved = wecomWebhookService.saveConfig(body)
    return { ok: true, config: saved.config }
  }
  const sendWecomWebhookNotification = (body) => wecomWebhookService.sendNotification(body, { allowDefault: false })

  async function handleRequest(req, res) {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    const rawPathname = url.pathname || '/'

    if (rawPathname === ROUTE_PREFIX) {
      res.statusCode = 302
      res.setHeader('Location', `${ROUTE_PREFIX}/index.html`)
      res.end()
      return
    }

    const subPath = rawPathname.startsWith(ROUTE_PREFIX)
      ? rawPathname.slice(ROUTE_PREFIX.length) || '/'
      : rawPathname

    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (subPath.startsWith('/api/')) {
      try {
        if (req.method === 'GET' && subPath === '/api/health') {
          return sendJson(res, 200, { ok: true, plugin: 'dsh-korin-desk', dataDir })
        }
        if (req.method === 'GET' && subPath === '/api/load-all') {
          return sendJson(res, 200, store.loadAll())
        }
        if (req.method === 'GET' && subPath === '/api/storage-info') {
          return sendJson(res, 200, {
            dbPath: store.dbPath,
            attachmentsDir: store.attachmentsDir,
            portableDataDir: dataDir,
          })
        }
        if (req.method === 'POST' && subPath === '/api/save-all') {
          const payload = await readJsonBody(req)
          // Enforce baseRevision 409 FIRST inside BEGIN IMMEDIATE, then validate version linked_demand_ids (400)
          // so missing/stale revision always returns 409 and non-array/invalid/non-demand linked_demand_ids returns 400.
          const validatePayload = () => {
            if (!payload || !Array.isArray(payload.records) || !Array.isArray(payload.versions)) return
            const dict = metaDictStore.load()
            const demandIdSet = new Set(
              payload.records
                .filter(r => r && r.id !== undefined && isDemandRecord(r, dict))
                .map(r => String(r.id))
            )
            for (const ver of payload.versions) {
              if (!ver || typeof ver !== 'object') continue
              if (ver.linked_demand_ids !== undefined && !Array.isArray(ver.linked_demand_ids)) {
                throw Object.assign(
                  new Error(`版本 ${ver.version_no || ver.id || ''} 的 linked_demand_ids 必须为数组`),
                  { status: 400 }
                )
              }
              const explicitIds = Array.isArray(ver.linked_demand_ids) ? ver.linked_demand_ids : []
              const badIds = []
              for (const rawId of explicitIds) {
                if (typeof rawId !== 'string' || !rawId.trim()) {
                  badIds.push(String(rawId ?? ''))
                  continue
                }
                const id = rawId.trim()
                if (!demandIdSet.has(id)) badIds.push(id)
              }
              if (badIds.length) {
                throw Object.assign(
                  new Error(`版本 ${ver.version_no || ver.id || ''} 包含无效或非需求关联 ID：${badIds.join(', ')}`),
                  { status: 400 }
                )
              }
              const matched = payload.records.filter(r => isDemandRecord(r, dict) && demandMatchesVersionRecord(r, ver, dict))
              computeVersionDates(ver, matched)
            }
          }
          return sendJson(res, 200, store.saveAll(payload, { requireBaseRevision: true, validate: validatePayload }))
        }
        if (req.method === 'GET' && subPath === '/api/ai/config') {
          return sendJson(res, 200, aiService.loadConfig())
        }
        if (req.method === 'POST' && subPath === '/api/ai/config') {
          return sendJson(res, 200, aiService.saveConfig(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/ai/test') {
          return sendJson(res, 200, await aiService.testConnection())
        }
        if (req.method === 'POST' && subPath === '/api/ai/draft') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, await aiService.createDraft(body.text || '', metaDictStore.load().systems))
        }
        if (req.method === 'POST' && subPath === '/api/ai/work-summary') {
          return sendJson(res, 200, await aiService.createWorkSummary(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/ai/demand-value') {
          return sendJson(res, 200, await aiService.createDemandValueDraft(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/release-documents') {
          return sendJson(res, 200, releaseService.createDocuments(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/wecom-import/parse') {
          return sendJson(res, 200, parseWecomSheet(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/wecom-export') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, buildWecomDemandsXlsx({
            demands: Array.isArray(body.demands) ? body.demands : [],
            systemLabel: body.systemLabel || '',
            metaDict: metaDictStore.load(),
          }))
        }
        if (req.method === 'GET' && subPath === '/api/meta-dict') {
          return sendJson(res, 200, metaDictStore.load())
        }
        if (req.method === 'POST' && subPath === '/api/meta-dict') {
          return sendJson(res, 200, metaDictStore.save(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/ai/match-meta') {
          return sendJson(res, 200, await matchMetaWithFallback(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/ai/command') {
          return sendJson(res, 200, await parseAiCommandWithDsh(await readJsonBody(req)))
        }
        if (req.method === 'GET' && subPath === '/api/release-summaries') {
          return sendJson(res, 200, { summaries: releaseSummaryStore.loadAll() })
        }
        if (req.method === 'POST' && subPath === '/api/ai/release-summary') {
          return sendJson(res, 200, await generateReleaseSummaryWithFallback(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/weekly-meeting') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, await runWeeklyMeetingScript(dataDir, body))
        }
        if (req.method === 'GET' && subPath === '/api/roadmaps') {
          return sendJson(res, 200, { roadmaps: roadmapStore.list() })
        }
        if (req.method === 'POST' && subPath === '/api/roadmaps') {
          return sendJson(res, 200, roadmapStore.create(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/roadmaps/update') {
          return sendJson(res, 200, roadmapStore.update(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/roadmaps/sync') {
          return sendJson(res, 200, roadmapStore.syncFromSource(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/roadmaps/delete') {
          return sendJson(res, 200, roadmapStore.remove(await readJsonBody(req)))
        }
        if (req.method === 'GET' && subPath === '/api/weekly-reviews') {
          return sendJson(res, 200, { reviews: weeklyReviewStore.list() })
        }
        if (req.method === 'POST' && subPath === '/api/weekly-reviews/save') {
          return sendJson(res, 200, weeklyReviewStore.save(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/weekly-reviews/delete') {
          return sendJson(res, 200, weeklyReviewStore.remove(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/ai/weekly-review') {
          return sendJson(res, 200, await generateWeeklyReviewWithFallback(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/ai/weekly-notice') {
          return sendJson(res, 200, await polishWeeklyNoticeWithDshAi(await readJsonBody(req)))
        }
        if (req.method === 'GET' && subPath === '/api/pz/whoami') {
          return sendJson(res, 200, await pzService.whoami())
        }
        if (req.method === 'GET' && subPath === '/api/pz/tasks') {
          const status = url.searchParams.get('status') || 'all'
          const result = await pzService.listTasks({ status, unlimited: status === 'all' })
          const linksMap = taskLinksStore.listAll()
          if (result && Array.isArray(result.data)) {
            result.data = workspace.filterTasks(result.data).map((t) => {
              const extra = t && t.id ? linksMap[t.id] : null
              if (extra && Array.isArray(extra.blockerReasons) && extra.blockerReasons.length > 0) {
                return {
                  ...t,
                  blockedReasons: extra.blockerReasons,
                  blockerType: extra.blockerType === 'blocker' ? 'blocker' : 'waiting',
                }
              }
              return t
            })
          }
          return sendJson(res, 200, result)
        }
        if (req.method === 'GET' && subPath === '/api/pz/assigned') {
          return sendJson(res, 200, await pzService.listAssigned())
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/add') {
          return sendJson(res, 200, await pzService.addTask(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/toggle') {
          return sendJson(res, 200, await pzService.toggleDone(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/move') {
          return sendJson(res, 200, await pzService.moveQuadrant(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/edit') {
          return sendJson(res, 200, await pzService.editTask(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/block') {
          const body = await readJsonBody(req)
          const id = String(body.id || '').trim()
          const reasons = Array.isArray(body.reasons)
            ? body.reasons.map(r => String(r || '').trim()).filter(r => r && r !== 'none')
            : []
          const blockerType = body.blockerType === 'blocker' ? 'blocker' : 'waiting'
          const saved = taskLinksStore.setBlocker({ taskId: id, reasons, blockerType })
          if (reasons.length === 0 && id) {
            await pzService.setBlock({ id, reasons: ['none'] }).catch(() => {})
          }
          return sendJson(res, 200, saved)
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/meeting') {
          return sendJson(res, 200, await pzService.setMeeting(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/materials') {
          return sendJson(res, 200, await pzService.setMaterials(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/step') {
          return sendJson(res, 200, await pzService.stepAction(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/tasks/rm') {
          return sendJson(res, 200, await pzService.removeTask(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/pz/execute-action') {
          return sendJson(res, 200, await executePzAiAction(await readJsonBody(req)))
        }
        if (req.method === 'GET' && subPath === '/api/pz/meta') {
          const year = Number(url.searchParams.get('year')) || undefined
          return sendJson(res, 200, await workspace.meta(year, url.searchParams.get('offline') === '1'))
        }
        if (req.method === 'POST' && subPath === '/api/goals/save') {
          return sendJson(res, 200, workspace.save(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/goals/publish') {
          return sendJson(res, 200, await workspace.publishGoal((await readJsonBody(req)).id))
        }
        if (req.method === 'POST' && subPath === '/api/goals/delete') {
          return sendJson(res, 200, await workspace.deleteGoal((await readJsonBody(req)).id))
        }
        if (req.method === 'POST' && subPath === '/api/goals/milestone/delete') {
          return sendJson(res, 200, await workspace.deleteMilestone(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/tasks/stage') {
          return sendJson(res, 200, { ok: true, data: workspace.stage((await readJsonBody(req)).id) })
        }
        if (req.method === 'POST' && subPath === '/api/tasks/reconcile') {
          return sendJson(res, 200, workspace.reconcile(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/tasks/pull') {
          return sendJson(res, 200, workspace.pull((await readJsonBody(req)).id))
        }
        if (req.method === 'POST' && subPath === '/api/tasks/promote-to-pz') {
          return sendJson(res, 200, await workspace.push((await readJsonBody(req)).localTaskId))
        }
        if (req.method === 'POST' && subPath === '/api/tasks/convert-to-local') {
          const body = await readJsonBody(req)
          const pzTask = body.pzTask && typeof body.pzTask === 'object' ? body.pzTask : null
          if (!pzTask || !pzTask.title) return sendJson(res, 400, { error: '缺少原任务数据' })
          const converted = localTaskStore.convertFromPz(pzTask)
          const newId = converted.data.id
          if (pzTask.id) {
            taskProgressStore.migrateTaskId(pzTask.id, newId)
            taskAttachmentStore.migrateTaskId(pzTask.id, newId)
            taskLinksStore.migrateTaskId(pzTask.id, newId)
            if (body.removeFromPz) {
              await pzService.removeTask({ id: pzTask.id }).catch(() => {})
            }
          }
          return sendJson(res, 200, { ok: true, data: converted.data, newTaskId: newId })
        }
        if (req.method === 'GET' && subPath === '/api/local-tasks') {
          return sendJson(res, 200, { ok: true, data: localTaskStore.list() })
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/add') {
          const body = await readJsonBody(req)
          const resData = await addLocalTaskWithDshAi(body)
          if (body.pzSync && resData && resData.data && resData.data.id) {
            scheduleSilentPzSync(resData.data.id, 'autoCreate')
          }
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/add-sub') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.addSubTask(body)
          scheduleSilentPzSync(body.parentId)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/adopt-assigned') {
          return sendJson(res, 200, localTaskStore.adoptAssigned(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/toggle') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.toggle(body)
          scheduleSilentPzSync(body.id)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/move') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.move(body)
          scheduleSilentPzSync(body.id, true)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/edit') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.edit(body)
          scheduleSilentPzSync(body.id, true)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/block') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.setBlock(body)
          scheduleSilentPzSync(body.id)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/meeting') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.setMeeting(body)
          scheduleSilentPzSync(body.id)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/materials') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.setMaterials(body)
          scheduleSilentPzSync(body.id)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/step') {
          const body = await readJsonBody(req)
          const resData = localTaskStore.stepAction(body)
          scheduleSilentPzSync(body.id)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/local-tasks/rm') {
          return sendJson(res, 200, localTaskStore.remove(await readJsonBody(req)))
        }
        if (req.method === 'GET' && subPath === '/api/task-progress') {
          return sendJson(res, 200, { ok: true, progressMap: taskProgressStore.listAll() })
        }
        if (req.method === 'GET' && subPath === '/api/task-links') {
          return sendJson(res, 200, { ok: true, linksMap: taskLinksStore.listAll() })
        }
        if (req.method === 'POST' && subPath === '/api/task-links/set') {
          return sendJson(res, 200, taskLinksStore.setLinks(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/task-progress/add') {
          const body = await readJsonBody(req)
          const resData = taskProgressStore.add(body)
          scheduleSilentPzSync(body.taskId)
          return sendJson(res, 200, resData)
        }
        if (req.method === 'POST' && subPath === '/api/task-progress/rm') {
          return sendJson(res, 200, taskProgressStore.remove(await readJsonBody(req)))
        }
        if (req.method === 'GET' && subPath === '/api/task-attachments') {
          return sendJson(res, 200, { ok: true, attachmentsMap: taskAttachmentStore.listAll() })
        }
        if (req.method === 'POST' && subPath === '/api/task-attachments/add') {
          return sendJson(res, 200, taskAttachmentStore.add(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/task-attachments/rm') {
          return sendJson(res, 200, taskAttachmentStore.remove(await readJsonBody(req)))
        }
        const taskAttachMatch = req.method === 'GET' && subPath.match(/^\/api\/task-attachments\/([a-zA-Z0-9_-]+)\/view$/)
        if (taskAttachMatch) {
          const { meta, buffer } = taskAttachmentStore.getFile(taskAttachMatch[1])
          const isDownload = url.searchParams.get('download') === '1'
          res.statusCode = 200
          res.setHeader('Content-Type', meta.mime || 'application/octet-stream')
          res.setHeader('Cache-Control', 'no-store')
          const safeName = encodeURIComponent(meta.name || meta.id)
          res.setHeader('Content-Disposition', `${isDownload ? 'attachment' : 'inline'}; filename*=UTF-8''${safeName}`)
          res.end(buffer)
          return
        }
        if (req.method === 'GET' && subPath === '/api/plugin/version-check') {
          const readPkgVer = () => {
            try { return String(JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'package.json'), 'utf8')).version || '1.0.0') } catch { return '1.0.0' }
          }
          const runGitCmd = (args) => new Promise((resolve) => {
            execFile('git', args, { cwd: PLUGIN_ROOT, timeout: 12000, windowsHide: true }, (err, stdout, stderr) => {
              resolve({ ok: !err, stdout: String(stdout || '').trim(), stderr: String(stderr || '').trim() })
            })
          })
          const currentVersion = readPkgVer()
          const isGitRepo = fs.existsSync(path.join(PLUGIN_ROOT, '.git'))
          let currentCommit = ''
          let remoteCommit = ''
          let remoteCommitFull = ''
          let remoteVersion = ''
          let checkError = ''
          if (isGitRepo) {
            const cur = await runGitCmd(['rev-parse', '--short=7', 'HEAD'])
            if (cur.ok) currentCommit = cur.stdout
            const rem = await runGitCmd(['ls-remote', 'origin', 'HEAD'])
            if (rem.ok && rem.stdout) {
              remoteCommitFull = rem.stdout.split(/\s+/)[0]
              remoteCommit = remoteCommitFull.slice(0, 7)
            } else if (!rem.ok) {
              checkError = rem.stderr || 'Cannot reach GitHub remote'
            }
          }
          try {
            const ctrl = new AbortController()
            const timer = setTimeout(() => ctrl.abort(), 6000)
            const resp = await fetch('https://raw.githubusercontent.com/Easton2026/product_management/main/package.json', { signal: ctrl.signal })
            clearTimeout(timer)
            if (resp.ok) {
              const rPkg = await resp.json()
              if (rPkg && rPkg.version) remoteVersion = String(rPkg.version)
            }
          } catch {}
          const hasUpdate = Boolean(
            (remoteCommit && currentCommit && remoteCommit !== currentCommit) ||
            (remoteVersion && remoteVersion !== currentVersion)
          )
          // List the commits one would get when updating: compare local HEAD
          // with origin/main (or fetch when the local repo has no remote ref).
          let changes = []
          if (isGitRepo && hasUpdate) {
            try {
              const curFull = await runGitCmd(['rev-parse', 'HEAD'])
              if (curFull.ok && remoteCommitFull) {
                const ctrl = new AbortController()
                const timer = setTimeout(() => ctrl.abort(), 8000)
                const resp = await fetch(
                  'https://api.github.com/repos/Easton2026/product_management/compare/' + curFull.stdout + '...' + remoteCommitFull,
                  { signal: ctrl.signal, headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'korin-desk' } }
                )
                clearTimeout(timer)
                if (resp.ok) {
                  const cmp = await resp.json()
                  if (cmp && Array.isArray(cmp.commits)) {
                    changes = cmp.commits
                      .map(c => ({ sha: String(c.sha || '').slice(0, 7), message: String(c.commit && c.commit.message || '').split(/\r?\n/)[0].trim() }))
                      .filter(c => c.message)
                  }
                }
              }
            } catch {}
          }
          return sendJson(res, 200, {
            ok: true,
            currentVersion,
            remoteVersion,
            currentCommit,
            remoteCommit,
            isGitRepo,
            hasUpdate,
            changes,
            checkError: (!remoteCommit && !remoteVersion) ? (checkError || 'Repository may be private or offline') : '',
          })
        }
        if (req.method === 'POST' && subPath === '/api/plugin/update') {
          const isGitRepo = fs.existsSync(path.join(PLUGIN_ROOT, '.git'))
          if (!isGitRepo) {
            return sendJson(res, 400, { error: 'This installation is not a Git repository. Please reinstall the latest version from GitHub.' })
          }
          const readPkgVer = () => {
            try { return String(JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'package.json'), 'utf8')).version || '1.0.0') } catch { return '1.0.0' }
          }
          const previousVersion = readPkgVer()
          const pullRes = await new Promise((resolve) => {
            execFile('git', ['pull', '--ff-only', 'origin', 'main'], { cwd: PLUGIN_ROOT, timeout: 25000, windowsHide: true }, (err, stdout, stderr) => {
              resolve({ ok: !err, stdout: String(stdout || '').trim(), stderr: String(stderr || '').trim() })
            })
          })
          if (!pullRes.ok) {
            return sendJson(res, 500, { error: pullRes.stderr || 'git pull failed' })
          }
          const newVersion = readPkgVer()
          return sendJson(res, 200, {
            ok: true,
            previousVersion,
            newVersion,
            output: pullRes.stdout || 'Already up to date.',
            needsRestart: true,
          })
        }
        if (req.method === 'GET' && subPath === '/api/wecom-webhooks/config') {
          return sendJson(res, 200, loadWecomWebhookConfig())
        }
        if (req.method === 'POST' && subPath === '/api/wecom-webhooks/config') {
          return sendJson(res, 200, saveWecomWebhookConfig(await readJsonBody(req)))
        }
        if (req.method === 'POST' && subPath === '/api/wecom-webhooks/send') {
          return sendJson(res, 200, await sendWecomWebhookNotification(await readJsonBody(req)))
        }
        const roadmapViewMatch = req.method === 'GET' && subPath.match(/^\/api\/roadmaps\/([a-zA-Z0-9_-]+)\/view$/)
        if (roadmapViewMatch) {
          const { html } = roadmapStore.getHtml(roadmapViewMatch[1])
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(html)
          return
        }
        return sendJson(res, 404, { error: 'API not found' })
      } catch (error) {
        const status = error && error.status ? error.status : 500
        const SAFE_SAVE_ALL_CODES = new Set(['REVISION_REQUIRED', 'SNAPSHOT_CONFLICT', 'EMPTY_OVERWRITE_BLOCKED'])
        const errBody = { error: error && error.message ? error.message : String(error) }
        if (
          req.method === 'POST' &&
          subPath === '/api/save-all' &&
          status === 409 &&
          error &&
          error.code &&
          SAFE_SAVE_ALL_CODES.has(error.code)
        ) {
          errBody.code = error.code
        }
        return sendJson(res, status, errBody)
      }
    }

    return serveStaticFile(res, subPath)
  }

  return {
    dataDir,
    store,
    handleRequest,
    close() {
      store.close()
    },
  }
}

export const name = 'dsh-korin-desk'

export default {
  inject: ['webServer'],
  apply(ctx) {
    const runtime = createKorinDeskHandler({ ctx })

    ctx.effect(() => {
      const disposeRoute = ctx.webServer.register({
        kind: 'prefix',
        path: ROUTE_PREFIX,
        // DSH 0.3 起路由准入由 webServer 统一处理（默认即 required），
        // 旧版手写的 connection.requestRejection 已不存在，这里显式声明即可。
        auth: 'required',
        handler: async (req, res) => {
          try {
            await runtime.handleRequest(req, res)
          } catch (error) {
            if (res.headersSent) {
              res.end()
              return
            }
            sendJson(res, error?.status || 500, { error: error?.message || String(error) })
          }
        },
      })
      return () => {
        if (typeof disposeRoute === 'function') disposeRoute()
        runtime.close()
      }
    }, 'dsh-korin-desk: /korin-desk routes')
  },
}
