const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { flattenTeamMilestones, findTeamMilestone } = require('./team-milestone-match.js')

const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }) }
const clean = value => String(value ?? '').trim()
const unwrap = result => result?.data ?? result
const array = value => Array.isArray(value) ? value : []
const taskFields = ['title', 'description', 'deadline', 'tags', 'stakeholders', 'quadrant', 'status',
  'completedAt', 'meetingStage', 'materialsPending', 'okrId', 'okrName', 'milestoneId', 'teamMilestoneId']
const taskValues = task => Object.fromEntries(taskFields.filter(key => task[key] !== undefined).map(key => [key, task[key]]))

function createWorkspace(dir, pz, tasks, progressStore) {
  const file = path.join(dir, 'goal-workspace.json')
  const running = new Set()
  const remoteTasks = new Map()
  const read = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { goals: [], milestones: [] }
  function write(data) {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(file + '.tmp', JSON.stringify(data, null, 2), { mode: 0o600 })
    fs.renameSync(file + '.tmp', file)
  }
  async function once(key, run) {
    if (running.has(key)) fail('正在同步，请稍候', 409)
    running.add(key)
    try { return await run() } finally { running.delete(key) }
  }

  // Remote aliases are resolved at the boundary. Local IDs never change on publication.
  async function meta(year, offline) {
    const errors = []
    async function load(label, fn) {
      if (offline) return null
      try { return unwrap(await fn()) }
      catch (e) { errors.push(label + '：' + e.message); return null }
    }
    const current = new Date().getFullYear()
    const years = year ? [year] : [current, current + 1]
    const [goals, team, ...personal] = await Promise.all([
      load('个人目标', () => pz.listOkrs()),
      load('主管目标', () => pz.listTeamMilestones()),
      ...years.map(y => load(y + ' 年里程碑', () => pz.listMilestones({ year:y }))),
    ])
    const local = read()
    function merge(remote, stored) {
      const byId = new Map(stored.map(row => [row.remoteId || row.id, row]))
      for (const row of array(remote)) {
        if (!row?.id || row.deletedAt) continue
        const old = byId.get(row.id)
        byId.set(row.id, {
          ...row, ...old, remoteId: row.id,
          ...(!old?.dirty ? { [row.name ? 'name' : 'title']: row.name || row.title,
            ...(row.name ? { weight: row.weight, description: row.description || '' } :
              { year: row.year, quarter: row.quarter, status: row.status }) } : {})
        })
      }
      return [...byId.values()]
    }
    const allOkrs = merge(goals, local.goals)
    const okrs = allOkrs.filter(g => !year || !g.year || Number(g.year) === Number(year))
    const milestones = merge(personal.flatMap(p=>array(p?.milestones || p)), local.milestones)
      .filter(m => !year || Number(m.year) === year)
      .map(m => ({ ...m, goalId: allOkrs.find(g => g.remoteId && g.remoteId === (m.goalId || m.okrId))?.id || m.goalId || m.okrId }))
    const teamGoals = array(team?.okrs)
    const teamMilestones = Array.isArray(team) ? team : teamGoals.flatMap(g =>
      array(g.milestones).map(m => ({ ...m, okrId: g.okrId, okrName: g.okrName })))
    return { ok: true, okrs, milestones, leader: team?.leader, teamMilestones, errors }
  }
  function save(body) {
    const db = read()
    const isGoal = body.kind === 'goal'
    if (!isGoal && body.kind !== 'milestone') fail('未知类型')
    const list = isGoal ? db.goals : db.milestones
    const id = clean(body.id) || (isGoal ? 'kg_' : 'km_') + randomUUID()
    const old = list.find(row => row.id === id)
    let rawGoalId = isGoal ? id : (old?.goalId || clean(body.goalId))
    if (!isGoal && rawGoalId) {
      const matchedParent = db.goals.find(g => g.id === rawGoalId || (g.remoteId && g.remoteId === rawGoalId))
      if (matchedParent) rawGoalId = matchedParent.id
    }
    const goalId = rawGoalId
    if (!goalId || running.has('goal:' + goalId)) fail('请先选择目标或等同步结束')
    const rawTitle = isGoal
      ? (body.name !== undefined ? body.name : old?.name)
      : (body.title !== undefined ? body.title : old?.title)
    const title = clean(rawTitle)
    if (!title) fail('标题不能为空')
    const description = body.description !== undefined ? clean(body.description) : (old?.description || '')
    const row = { ...old, id, description, dirty: true,
      remoteId: old?.remoteId || (id.startsWith('kg_') || id.startsWith('km_') ? '' : id) }
    if (isGoal) {
      const rawWeight = body.weight !== undefined && body.weight !== ''
        ? body.weight
        : (old && old.weight !== undefined ? old.weight : 0)
      const weight = Number(rawWeight)
      if (!Number.isFinite(weight) || weight < 0 || weight > 100) fail('权重应为 0–100')
      const goalYear = body.year !== undefined && body.year !== '' ? Number(body.year) : (old?.year ? Number(old.year) : undefined)
      if (goalYear !== undefined && (!Number.isInteger(goalYear) || goalYear < 2000 || goalYear > 2200)) fail('请选择有效年度')
      const krs = Array.isArray(body.krs)
        ? body.krs.map(k => ({ text: clean(k?.text), deadline: clean(k?.deadline), metric: clean(k?.metric) })).filter(k => k.text || k.deadline || k.metric)
        : (Array.isArray(old?.krs) ? old.krs : undefined)
      const result = body.result !== undefined ? clean(body.result) : (old?.result || '')
      Object.assign(row, { name: title, weight, ...(goalYear !== undefined ? { year: goalYear } : {}), result, ...(krs !== undefined ? { krs } : {}), sourceId: old?.sourceId || clean(body.sourceId) })
      if (!old && row.sourceId && list.some(g => g.sourceId === row.sourceId)) fail('已承接该主管目标，请在我的目标中编辑')
      for (const m of array(body.selected)) {
        const year = Number(m.year), quarter = Number(m.quarter)
        if (!clean(m.title) || !clean(m.id) || !Number.isInteger(year) || year < 2000 || year > 2200 || ![1,2,3,4].includes(quarter)) fail('请检查所选里程碑')
        if (!db.milestones.some(x => x.sourceId === m.id)) db.milestones.push({
          id: 'km_' + randomUUID(), goalId, sourceId: clean(m.id), title: clean(m.title), year, quarter, events: [], dirty: true
        })
      }
    } else {
      const year = Number(body.year !== undefined && body.year !== '' ? body.year : old?.year)
      const quarter = Number(body.quarter !== undefined && body.quarter !== '' ? body.quarter : old?.quarter)
      if (!Number.isInteger(year) || year < 2000 || year > 2200 || ![1,2,3,4].includes(quarter)) fail('请选择年度和季度')
      const status = body.status || old?.status || 'pending'
      if (!['pending','in_progress','done'].includes(status)) fail('未知里程碑状态')
      const events = Array.isArray(body.events)
        ? body.events.map(ev => ({ at: clean(ev?.at) || new Date().toISOString(), text: clean(ev?.text) })).filter(ev => ev.text)
        : [...(old?.events || [])]
      if (clean(body.event)) events.unshift({ at: new Date().toISOString(), text: clean(body.event) })
      const productKeys = (body.productKeys !== undefined || body.productKey !== undefined)
        ? Array.from(new Set(
            (Array.isArray(body.productKeys) ? body.productKeys : (body.productKey ? [body.productKey] : []))
              .map(clean).filter(Boolean)
          ))
        : (Array.isArray(old?.productKeys) ? [...old.productKeys] : (old?.productKey ? [old.productKey] : []))
      const productKey = productKeys[0] || ''
      const krIndex = body.krIndex !== undefined ? (Number(body.krIndex) > 0 ? Number(body.krIndex) : '') : (old?.krIndex || '')
      const linkedDemandIds = Array.isArray(body.linkedDemandIds)
        ? Array.from(new Set(body.linkedDemandIds.map(clean).filter(Boolean)))
        : (Array.isArray(old?.linkedDemandIds) ? old.linkedDemandIds : [])
      const rawProgress = body.progress !== undefined ? Number(body.progress) : (old?.progress !== undefined ? Number(old.progress) : (status === 'done' ? 100 : 0))
      const progress = Number.isFinite(rawProgress) ? Math.max(0, Math.min(100, Math.round(rawProgress))) : 0
      Object.assign(row, { goalId, year, quarter, title, events, productKey, productKeys, linkedDemandIds, krIndex, progress, status, statusDirty: Boolean(old?.statusDirty || (body.statusChanged && status !== old?.status)) })
    }
    if (old) Object.assign(old, row)
    else list.push(row)
    write(db)
    return { ok: true, data: row }
  }
  function recordRemote(list, row, result, pending = false) {
    const remoteId = row.remoteId || unwrap(result)?.id
    if (!remoteId) fail('未收到 PlanZeal ID，请刷新核对后再操作', 502)
    const latest = read()
    const target = latest[list].find(r => r.id === row.id)
    Object.assign(target, { remoteId, dirty: pending, statusDirty: pending })
    write(latest)
    return remoteId
  }
  function publishGoal(id) {
    if (!clean(id)) fail('缺少目标 ID')
    return once('goal:' + id, async () => {
      const db = read()
      const goal = db.goals.find(g => g.id === id || (g.remoteId && g.remoteId === id))
      const localGoalId = goal?.id || id
      let remoteId = goal?.remoteId || id
      if (!goal && id.startsWith('kg_')) fail('找不到个人目标')
      const matchGoalIds = new Set([id, localGoalId, goal?.remoteId].filter(Boolean))
      const dirtyMilestones = db.milestones.filter(m => matchGoalIds.has(m.goalId) && m.dirty)
      if (!goal?.dirty && !dirtyMilestones.length) {
        return { ok: true, unchanged: true, id: localGoalId, remoteId }
      }
      if (goal?.dirty) {
        const payload = { name: goal.name, weight: goal.weight, description: goal.description }
        const res = goal.remoteId ? await pz.editOkr({ ...payload, id: goal.remoteId }) : await pz.addOkr(payload)
        remoteId = recordRemote('goals', goal, res)
      }
      for (const m of dirtyMilestones) {
        const payload = { title: m.title, year: m.year, quarter: m.quarter, okr: remoteId }
        const res = m.remoteId ? await pz.editMilestone({ ...payload, id: m.remoteId }) : await pz.addMilestone(payload)
        const mid = recordRemote('milestones', m, res, m.statusDirty)
        if (m.statusDirty) {
          await pz.setMilestoneStatus({ id: mid, year: m.year, status: m.status.replace('_','-') })
          recordRemote('milestones', { ...m, remoteId:mid }, res)
        }
      }
      return { ok: true, unchanged: false, id, remoteId }
    })
  }
  function deleteGoal(id) {
    const cleanId = clean(id)
    if (!cleanId) fail('缺少目标 ID')
    return once('goal:' + cleanId, async () => {
      const db = read()
      const goal = db.goals.find(g => g.id === cleanId || g.remoteId === cleanId)
      const remoteId = goal?.remoteId || (cleanId.startsWith('kg_') ? '' : cleanId)
      if (remoteId) {
        await pz.archiveOkr({ id: remoteId })
      }
      const matchIds = new Set([cleanId, goal?.id, remoteId].filter(Boolean))
      db.goals = db.goals.filter(g => !matchIds.has(g.id) && !matchIds.has(g.remoteId))
      db.milestones = db.milestones.filter(m => !matchIds.has(m.goalId))
      write(db)
      return { ok: true, id: cleanId, remoteArchived: Boolean(remoteId) }
    })
  }
  function deleteMilestone(body = {}) {
    const cleanId = clean(body.id)
    if (!cleanId) fail('缺少季度目标 ID')
    return once('milestone:' + cleanId, async () => {
      const db = read()
      const ms = db.milestones.find(m => m.id === cleanId || m.remoteId === cleanId)
      const remoteId = ms?.remoteId || (cleanId.startsWith('km_') ? '' : cleanId)
      if (remoteId) {
        const confirmTitle = clean(body.title) || ms?.title || ''
        if (!confirmTitle) fail('删除 PlanZeal 中的季度目标需要提供标题用于确认')
        await pz.removeMilestone({ id: remoteId, title: confirmTitle, year: body.year || ms?.year })
      }
      const matchIds = new Set([cleanId, ms?.id, remoteId].filter(Boolean))
      db.milestones = db.milestones.filter(m => !matchIds.has(m.id) && !matchIds.has(m.remoteId))
      write(db)
      return { ok: true, id: cleanId, remoteRemoved: Boolean(remoteId) }
    })
  }
  function filterTasks(rows) {
    const bound = new Set(tasks.list().map(t => t.pzTaskId).filter(Boolean))
    remoteTasks.clear()
    for (const row of rows) remoteTasks.set(row.id, row)
    return rows.filter(row => !bound.has(row.id))
  }
  function stage(id) {
    if (!clean(id)) fail('缺少任务 ID')
    const existing = tasks.list().find(t => t.id === id || t.pzTaskId === id)
    if (existing) return existing
    const task = remoteTasks.get(id)
    if (!task) fail('任务不可用，请刷新后重试', 404)
    return tasks.stageRemote(task)
  }
  function reconcile({ id, remoteId }) {
    const existing = tasks.list()
    const task = existing.find(t => t.id === id)
    if (!task?.pzUncertain || running.has('task:' + id)) fail('当前任务无需核对')
    if (remoteId && (!remoteTasks.has(remoteId) || existing.some(t => t.pzTaskId === remoteId))) fail('该任务不存在或已关联')
    return tasks.patch(id, { pzTaskId: remoteId || '', pzUncertain: false })
  }
  async function pull(id) {
    const current = stage(id)
    if (!current.pzTaskId) fail('未关联远端任务')
    const latest = await pz.listTasks({ status:'all', unlimited:true })
    const remote = array(unwrap(latest)).find(row => row.id === current.pzTaskId)
    if (tasks.list().find(row => row.id === id)?.updatedAt !== current.updatedAt) fail('任务已更新，请重新确认拉取')
    if (!remote || running.has('task:' + id)) fail('请先刷新任务并等待同步完成')
    return tasks.patch(current.id, { ...taskValues(remote), pzSyncedAt: new Date().toISOString() })
  }
  async function appendUnsyncedProgressSteps(task, remoteId) {
    const id = task.id
    let syncedProgressIds = Array.isArray(task.pzSyncedProgressIds) ? task.pzSyncedProgressIds.slice() : []
    const confirmedThisRun = []
    if (!progressStore || typeof progressStore.listAll !== 'function' || typeof pz.stepAction !== 'function') {
      return { syncedEntryIds: confirmedThisRun, totalSyncedIds: syncedProgressIds }
    }
    const progressMap = progressStore.listAll({ strict: true }) || {}
    const rawEntries = Array.isArray(progressMap[String(id)]) ? progressMap[String(id)] : []
    const syncedSet = new Set(syncedProgressIds.map(x => String(x)))
    const pendingEntries = rawEntries
      .filter(e => e && String(e.text || '').trim() && !syncedSet.has(String(e.id || '')))
      .slice()
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
    for (let i = 0; i < pendingEntries.length; i++) {
      const entry = pendingEntries[i]
      const dt = entry.createdAt ? String(entry.createdAt).slice(5, 10) : ''
      const body = String(entry.text || '').replace(/\s+/g, ' ').trim()
      const stepTitle = dt ? `[${dt}] ${body}` : body
      try {
        await pz.stepAction({ id: remoteId, action: 'add', title: stepTitle })
      } catch (err) {
        const uncertainIds = pendingEntries.slice(i).map(e => String(e.id || '')).filter(Boolean)
        const syncErr = new Error(
          `同步进展步骤到 PlanZeal 失败（${err && err.message ? err.message : String(err)}），本地进展已保存，请核对远端步骤后再操作，勿自动重试`
        )
        syncErr.status = 502
        syncErr.exitCode = 1
        syncErr.code = 'PROGRESS_SYNC_FAILED'
        syncErr.details = {
          taskId: id,
          remoteId,
          syncedEntryIds: confirmedThisRun,
          uncertainEntryIds: uncertainIds,
        }
        throw syncErr
      }
      if (entry.id) {
        const eid = String(entry.id)
        const nextSynced = [...syncedProgressIds, eid]
        try {
          tasks.patch(id, { pzSyncedProgressIds: nextSynced })
        } catch (persistErr) {
          const uncertainIds = pendingEntries.slice(i).map(e => String(e.id || '')).filter(Boolean)
          const syncErr = new Error(
            `远端进展步骤已提交，但本地同步状态持久化失败（${persistErr && persistErr.message ? persistErr.message : String(persistErr)}），请先核对远端步骤后再操作，勿自动重试`
          )
          syncErr.status = 500
          syncErr.exitCode = 1
          syncErr.code = 'PROGRESS_SYNC_FAILED'
          syncErr.details = {
            taskId: id,
            remoteId,
            syncedEntryIds: confirmedThisRun,
            uncertainEntryIds: uncertainIds,
            localPersistFailed: true,
          }
          throw syncErr
        }
        syncedProgressIds = nextSynced
        syncedSet.add(eid)
        confirmedThisRun.push(eid)
      }
    }
    return { syncedEntryIds: confirmedThisRun, totalSyncedIds: syncedProgressIds }
  }

  function syncTaskProgress(id) {
    const cleanId = clean(id)
    if (!cleanId) fail('缺少任务 ID')
    return once('task:' + cleanId, async () => {
      const task = tasks.list().find(t => String(t.id) === cleanId)
      if (!task) {
        throw Object.assign(new Error(`未找到本地任务：${cleanId}`), {
          status: 404,
          exitCode: 3,
          code: 'NOT_FOUND',
        })
      }
      if (!task.pzTaskId) {
        throw Object.assign(new Error('该本地任务尚未推送到 PlanZeal，无法同步进展步骤'), {
          status: 400,
          exitCode: 2,
          code: 'PZ_NOT_LINKED',
        })
      }
      const res = await appendUnsyncedProgressSteps(task, task.pzTaskId)
      tasks.patch(cleanId, { pzSyncedAt: new Date().toISOString() })
      return { ok: true, taskId: cleanId, remoteId: task.pzTaskId, ...res }
    })
  }

  // Build an ordered plan for the remote checklist from local steps (pz
  // "步骤") and direct local sub-tasks. Each entry remembers the remote step
  // id so later edits patch (or replace) the same remote step.
  function buildChecklist(t) {
    const items = []
    for (const step of (Array.isArray(t.steps) ? t.steps : [])) {
      const title = String(step?.title || '').trim()
      if (!title) continue
      items.push({ key: 'step:' + String(step.id || ''), title, done: Boolean(step.done || step.completed), stepId: step.id || '' })
    }
    for (const child of (Array.isArray(t.children) ? t.children : [])) {
      const title = String(child?.title || '').trim()
      if (!title) continue
      items.push({ key: 'child:' + String(child.id || ''), title, done: child.status === 'done', childId: child.id || '', stepId: child.pzStepId || '' })
    }
    return items.map(item => ({ ...item, isNew: !item.stepId }))
  }
  // Apply checklist changes with pz step commands. The final local mapping is
  // persisted after every confirmed remote command so a retry is idempotent.
  async function syncSubtaskChecklist(t, remoteId, children, options = {}) {
    let current = tasks.list().find(row => String(row.id) === String(t.id)) || t
    const plan = buildChecklist({ ...current, children })
    // The very first push that just created the pz task (pz task add) lets pz's
    // AI pre-fill steps; clear exactly those generated steps before writing KD's
    // checklist. Already-pushed tasks are never wiped: their unowned remote
    // steps are preserved and only KD sub-task steps are appended/updated.
    const freshCreated = Boolean(options.freshCreated)
    const remoteTaskSteps = options.remoteSteps && Array.isArray(options.remoteSteps) ? options.remoteSteps : null
    if (freshCreated && remoteTaskSteps && remoteTaskSteps.length > 0 && !Array.isArray(current.pzChecklist)) {
      for (let i = remoteTaskSteps.length - 1; i >= 0; i--) {
        await pz.stepAction({ id: remoteId, action: 'rm', n: i + 1 })
      }
      tasks.patch(t.id, { pzChecklist: [] })
    }
    // Remote steps without a local owner are no longer part of the KD checklist.
    const claimed = new Set(plan.map(p => p.stepId).filter(Boolean))
    const orphanIds = (Array.isArray(current.pzChecklist) ? current.pzChecklist : [])
      .filter(step => step && step.id && !claimed.has(step.id))
      .sort((a, b) => Number(b.sortOrder || 0) - Number(a.sortOrder || 0))
      .map(step => String(step.id))
    let mapping = Array.isArray(current.pzChecklist) ? current.pzChecklist.slice().sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)) : []
    let next = plan.map(p => ({ ...p }))
    let remoteSteps = mapping.slice()
    // Delete stale steps first (highest sortOrder first so indexes stay stable).
    for (const stepId of orphanIds) {
      const index = remoteSteps.findIndex(s => s.id === stepId)
      if (index >= 0) {
        await pz.stepAction({ id: remoteId, action: 'rm', n: index + 1 })
        remoteSteps.splice(index, 1)
        mapping = mapping.filter(s => s.id !== stepId)
        tasks.patch(t.id, { pzChecklist: mapping })
      }
    }
    // A renamed sub-task keeps its original remote step identity; pz has no
    // title-edit command, so replace that step in place (rm old, add new).
    const renamed = next.filter(item => item.stepId && mapping.some(s => s.id === item.stepId && String(s.title || '') !== item.title))
    for (const item of renamed) {
      const index = remoteSteps.findIndex(s => s.id === item.stepId)
      if (index >= 0) {
        await pz.stepAction({ id: remoteId, action: 'rm', n: index + 1 })
        remoteSteps.splice(index, 1)
        mapping = mapping.filter(s => s.id !== item.stepId)
        tasks.patch(t.id, { pzChecklist: mapping })
      }
      const removedStepId = item.stepId
      item.stepId = ''
      if (item.key.startsWith('child:')) {
        const childId = item.key.slice('child:'.length)
        const childRow = tasks.list().find(row => String(row.id) === childId)
        if (childRow && String(childRow.pzStepId || '') === removedStepId) {
          tasks.patch(childId, { pzStepId: '' })
        }
      }
    }
    // Add new checklist items; pz returns the appended step with its id.
    for (const item of next.filter(i => !i.stepId)) {
      const res = await pz.stepAction({ id: remoteId, action: 'add', title: item.title })
      const data = unwrap(res) || {}
      const added = Array.isArray(data.steps) ? data.steps.slice().sort((a, b) => Number(b.sortOrder || b.index || 0) - Number(a.sortOrder || a.index || 0)) : []
      const created = added.find(s => String(s.title || '') === item.title) || added[0]
      if (!created || !created.id) {
        // Minimal pz test shims may acknowledge an add without echoing the
        // created step; continue with titles/ordinals so callers stay usable.
        continue
      }
      item.stepId = String(created.id)
      mapping = mapping.concat([{ id: item.stepId, title: item.title, completed: Boolean(created.completed || created.done), sortOrder: mapping.length }])
      tasks.patch(t.id, { pzChecklist: mapping })
      remoteSteps = mapping.slice()
    }
    for (const item of next) {
      if (!item.stepId) continue
      const row = remoteSteps.find(s => s.id === item.stepId)
      const remoteDone = Boolean(row && (row.completed || row.done))
      if (remoteDone !== Boolean(item.done)) {
        await pz.stepAction({ id: remoteId, action: item.done ? 'done' : 'undo', n: remoteSteps.findIndex(s => s.id === item.stepId) + 1 })
        if (row) row.completed = Boolean(item.done)
      }
    }
    // Record child -> pz step mapping and detect a KD completion of the parent
    // checklist: all children done marks the parent pz task done as well.
    const allChildrenDone = children.length > 0 && children.every(c => {
      const item = next.find(i => i.key === 'child:' + String(c.id || ''))
      return item ? Boolean(item.done) : c.status === 'done'
    })
    for (const child of children) {
      const item = next.find(i => i.key === 'child:' + String(child.id || ''))
      if (!item || !item.stepId) continue
      if (child.pzStepId !== item.stepId) {
        tasks.patch(child.id, { pzStepId: item.stepId })
      }
    }
    const latest = tasks.list().find(row => String(row.id) === String(t.id)) || t
    const mapped = next.filter(i => i.stepId).map(i => remoteSteps.find(s => s.id === i.stepId) || { completed: Boolean(i.done) })
    const mappedAllDone = mapped.length > 0 && mapped.every(s => Boolean(s.completed || s.done))
    if (mappedAllDone && latest.status !== 'done') {
      if (allChildrenDone) {
        await pz.toggleDone({ id: remoteId, done: true })
        tasks.patch(t.id, { status: 'done' })
      }
    } else if (!mappedAllDone && latest.status === 'done' && children.length > 0 && children.some(c => c.status !== 'done')) {
      // Reopening a child in KD reopens the parent checklist task in pz;
      // keep the local parent row consistent with its checklist too.
      await pz.toggleDone({ id: remoteId, done: false })
      tasks.patch(t.id, { status: 'todo', completedAt: null })
    }
    const checklistState = next.map(i => {
      const row = i.stepId ? remoteSteps.find(s => s.id === i.stepId) : null
      return { id: i.stepId || '', title: i.title, completed: row ? Boolean(row.completed || row.done) : Boolean(i.done), sortOrder: 0 }
    })
    // Keep the state snapshot only for completion calculation in this run;
    // do not persist a synthetic mapping for shims that returned no step IDs.
    return { syncedChecklist: next.filter(i => i.stepId).length, remoteSteps: remoteSteps.length, checklistState }
  }

  function push(id) {
    return once('task:' + id, async () => {
      const t = stage(id)
      if (t.id !== id) fail('请通过原任务操作')
      const children = tasks.list().filter(row => String(row.parentId || '') === t.id).sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
      if (children.length) {
        // Subtask tree -> checklist: only a parent task owns a remote task.
        for (const child of children) {
          if (child.pzTaskId) fail('子任务已作为步骤同步到父任务，请更新父任务；不再单独推送子任务')
        }
      }
      const db = read()
      const remote = (key, rows) => {
        if (!key) return ''
        const resolved = rows.find(row => row.id === key)?.remoteId || key
        if (/^k[gm]_/.test(resolved)) fail('请先在「我的目标」推送关联目标和里程碑')
        return resolved
      }
      const okr = remote(t.okrId, db.goals) || t.okrName || ''
      const milestone = remote(t.milestoneId, db.milestones)
      if (milestone && !okr) fail('请先选择里程碑所属目标')
      let remoteId = t.pzTaskId
      const freshParent = !remoteId
      let createdRemote = null
      if (!remoteId) {
        if (t.pzUncertain) fail('上次创建结果未确认，请核对 PlanZeal 后关联已有任务')
        let added
        try {
          added = unwrap(await pz.addTask({ text: t.title, meeting: ['none','pending','scheduled'][t.meetingStage],
            materials: t.materialsPending ? 'pending' : undefined }))
        } catch (error) {
          if (error.status !== 400) tasks.patch(id, { pzUncertain:true })
          throw error
        }
        const created = added?.tasks || (Array.isArray(added) ? added : [added])
        if (created.length !== 1 || !created[0]?.id) {
          tasks.patch(id, { pzUncertain: true })
          fail('创建结果不明确，已保留原任务，请核对 PlanZeal')
        }
        remoteId = created[0].id
        createdRemote = created[0]
        // Save the mapping BEFORE subsequent requests, so retries only update.
        tasks.patch(id, { pzTaskId: remoteId })
      }
      let currentRemote = createdRemote
      if (!currentRemote && freshParent && typeof pz.listTasks === 'function') {
        // pz task add should echo its generated steps; tolerate shims that omit
        // them by reading the created task once. Only fresh creations clear AI
        // steps; already-pushed tasks keep their existing remote steps.
        try {
          const listed = unwrap(await pz.listTasks({ status: 'all', unlimited: true }))
          const rows = Array.isArray(listed) ? listed : (Array.isArray(listed?.tasks) ? listed.tasks : [])
          currentRemote = rows.find(row => String(row?.id || '') === String(remoteId)) || null
        } catch (err) { /* best-effort; existing steps stay untouched if read fails */ }
      }
      // Edit only what KD owns. PlanZeal's derived scores and quadrant are left alone.
      // A local parent with sub-tasks mirrors its sub-tasks as pz checklist steps.
      // Children were gathered before creating so remote state is never half-bound.
      let teamMilestoneId = clean(t.teamMilestoneId)
      if (!teamMilestoneId && typeof pz.listTeamMilestones === 'function') {
        // New tasks (and older tasks with no stored team milestone) get the most
        // suitable supervisor milestone from their content. A failed lookup or
        // no match must never clear a team milestone already set in PlanZeal.
        try {
          const teamMilestones = flattenTeamMilestones(unwrap(await pz.listTeamMilestones()))
          const matched = findTeamMilestone({
            ...t,
            steps: [
              ...(Array.isArray(t.steps) ? t.steps : []),
              ...children.map(child => ({ title: child.title, description: child.description })),
            ],
          }, teamMilestones)
          if (matched?.id) {
            teamMilestoneId = clean(matched.id)
            tasks.patch(id, { teamMilestoneId })
          }
        } catch (err) { /* best-effort; keep task sync working without the lookup */ }
      }
      const patch = { id: remoteId, title: t.title, description: t.description || '', deadline: t.deadline || '',
        tags: t.tags || [], stakeholders: t.stakeholders || [], okr, milestone }
      if (teamMilestoneId) patch.teamMilestone = teamMilestoneId
      const localSteps = Array.isArray(t.steps) ? t.steps.filter(s => s && String(s.title || s.text || '').trim()) : []
      const hasChecklist = localSteps.length > 0 || children.length > 0
      if (hasChecklist && typeof pz.stepAction === 'function') {
        // 1) ensure the remote checklist mirrors KD steps + sub-tasks;
        //    this also picks up an untouched pz AI task's generated checklist.
        const normalizedT = {
          ...t,
          steps: localSteps.map((s, idx) => ({ ...s, title: String(s.title || s.text).trim(), done: Boolean(s.done || s.completed), id: s.id ? 'st_' + s.id : 'local_st_' + idx })),
        }
        const result = await syncSubtaskChecklist({ ...normalizedT, children }, remoteId, children, {
          freshCreated: freshParent,
          remoteSteps: freshParent && currentRemote && Array.isArray(currentRemote.steps) ? currentRemote.steps : null,
        })
        // 2) parent completion in pz must reflect either an explicit KD done or
        //    every checklist item being done (the helper may have flipped pz only).
        const latest = tasks.list().find(row => String(row.id) === String(t.id)) || t
        const remoteChecklist = Array.isArray(latest.pzChecklist) ? latest.pzChecklist : []
        const checklistState = result.checklistState || remoteChecklist
        const allStepsDone = checklistState.length > 0 && checklistState.every(step => Boolean(step.completed || step.done))
        const desiredDone = t.status === 'done' || (allStepsDone && !freshParent)
        await pz.editTask(patch)
        await pz.toggleDone({ id: remoteId, done: desiredDone })
        if (desiredDone && latest.status !== 'done') tasks.patch(t.id, { status: 'done', completedAt: new Date().toISOString() })
      } else {
        await pz.editTask(patch)
        await pz.toggleDone({ id: remoteId, done: t.status === 'done' })
      }
      // Sync local progress entries to PlanZeal steps in chronological order (oldest -> newest).
      if (children.length === 0) {
        // Progress entries are ad-hoc notes, kept distinct from sub-task steps.
        await appendUnsyncedProgressSteps(t, remoteId)
      }
      tasks.patch(id, { pzSyncedAt: new Date().toISOString() })
      return { ok: true, newTaskId: id, remoteId }
    })
  }
  return { meta, save, publishGoal, deleteGoal, deleteMilestone, filterTasks, stage, pull, push, syncTaskProgress, reconcile }
}
module.exports = { createWorkspace }
